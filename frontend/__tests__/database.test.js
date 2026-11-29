/** @jest-environment node */
/** Runs the real schema and repositories on Node's built-in SQLite. */
import { eraseAll, exportBackup, restoreBackup } from '../src/db/maintenance';
import * as money from '../src/db/moneyRepos';
import * as repo from '../src/db/repos';
import { MIGRATIONS, migrate } from '../src/db/schema';
import { seedSampleData } from '../src/db/seed';
import { checksum } from '../src/domain/backup';
import { withRunningBalance } from '../src/domain/balance';
import { openDb } from '../test-support/sqlite';

jest.mock('expo-crypto', () => ({ randomUUID: () => require('node:crypto').randomUUID() }));

let db;
let bookId;
let partyId;
beforeEach(async () => {
  db = openDb();
  await migrate(db);
  bookId = await repo.createBook(db, { name: 'Shop' });
  partyId = await repo.createParty(db, { bookId, kind: 'CUSTOMER', name: 'Asha' });
});

const add = (direction, rupees, entryDate, extra) =>
  repo.createTxn(db, { bookId, partyId, direction, amountPaise: rupees * 100, entryDate, ...extra });
const balance = async () => (await repo.getParty(db, partyId)).balance_paise / 100;

it('keeps balances correct through delete, undo and a back-dated entry', async () => {
  await add('GAVE', 450, '2026-11-02');
  const second = await add('GOT', 250, '2026-11-03');
  await add('GAVE', 155, '2026-11-04');
  await add('GOT', 75, '2026-11-05');
  expect(await balance()).toBe(280);
  await repo.deleteTxn(db, second);
  expect(await balance()).toBe(530);
  await repo.restoreTxn(db, second);
  expect(await balance()).toBe(280);
  await add('GOT', 500, '2026-11-01');
  expect(await balance()).toBe(-220);
  const rows = withRunningBalance(await repo.listTxns(db, partyId)).reverse();
  expect(rows.map((r) => r.running_paise / 100)).toEqual([-500, -50, -300, -145, -220]);
});

it('rejects bad amounts and blocks hard deletes and audit edits', async () => {
  await expect(add('GAVE', 0, '2026-11-02')).rejects.toThrow('invalidAmount');
  const id = await add('GAVE', 10, '2026-11-02');
  await expect(db.runAsync('DELETE FROM txn WHERE id = ?', [id])).rejects.toThrow('soft delete only');
  await expect(db.runAsync('DELETE FROM audit_log')).rejects.toThrow('append only');
  await expect(db.runAsync("UPDATE audit_log SET action = 'X'")).rejects.toThrow('append only');
});

it('records an audit trail for each change', async () => {
  const id = await add('GAVE', 10, '2026-11-02');
  await repo.updateTxn(db, id, { direction: 'GAVE', amountPaise: 2000, entryDate: '2026-11-02' });
  await repo.deleteTxn(db, id);
  await repo.restoreTxn(db, id);
  expect((await repo.history(db, 'txn', id)).map((r) => r.action)).toEqual(['RESTORE', 'DELETE', 'UPDATE', 'CREATE']);
});

it('keeps the linked cashbook row in step with its entry', async () => {
  const id = await add('GOT', 100, '2026-11-02', { inCashbook: true });
  const cash = async () => (await repo.cashDay(db, bookId, '2026-11-02')).closing / 100;
  expect(await cash()).toBe(100);
  await repo.updateTxn(db, id, { direction: 'GOT', amountPaise: 15000, entryDate: '2026-11-02', inCashbook: true });
  expect(await cash()).toBe(150);
  await repo.deleteTxn(db, id);
  expect(await cash()).toBe(0);
  await repo.restoreTxn(db, id);
  expect(await cash()).toBe(150);
  await repo.updateTxn(db, id, { direction: 'GOT', amountPaise: 15000, entryDate: '2026-11-02', inCashbook: false });
  await repo.deleteTxn(db, id);
  await repo.restoreTxn(db, id);
  expect(await cash()).toBe(0);
});

it('carries only cash, not online money, into cash in hand', async () => {
  await repo.saveCash(db, { bookId, direction: 'IN', amountPaise: 50000, mode: 'CASH', entryDate: '2026-11-01' });
  await repo.saveCash(db, { bookId, direction: 'IN', amountPaise: 9000, mode: 'ONLINE', entryDate: '2026-11-02' });
  await repo.saveCash(db, { bookId, direction: 'OUT', amountPaise: 2000, mode: 'CASH', entryDate: '2026-11-02' });
  expect(await repo.cashDay(db, bookId, '2026-11-02')).toMatchObject({ opening: 50000, totalIn: 9000, totalOut: 2000, closing: 48000 });
});

it('archives only settled accounts and restores them on a new entry', async () => {
  await add('GAVE', 10, '2026-11-02');
  await expect(repo.setArchived(db, partyId, true)).rejects.toThrow('archiveOnlySettled');
  await add('GOT', 10, '2026-11-03');
  await repo.setArchived(db, partyId, true);
  expect(await repo.listParties(db, bookId, 'CUSTOMER')).toHaveLength(0);
  await add('GAVE', 5, '2026-11-04');
  expect(await repo.listParties(db, bookId, 'CUSTOMER')).toHaveLength(1);
});

it('clears the collection date once settled', async () => {
  await add('GAVE', 10, '2026-11-02');
  await repo.setDueDate(db, { bookId, partyId, dueDate: '2026-12-01' });
  expect((await repo.getParty(db, partyId)).due_date).toBe('2026-12-01');
  await add('GOT', 10, '2026-11-03');
  expect((await repo.getParty(db, partyId)).due_date).toBeNull();
  expect(await repo.listDueParties(db)).toEqual([]);
});

it('moves a party with its history and totals', async () => {
  await add('GAVE', 90, '2026-11-02', { inCashbook: true });
  const other = await repo.createBook(db, { name: 'Second' });
  await repo.moveParty(db, partyId, other);
  expect(await repo.listParties(db, bookId, 'CUSTOMER')).toHaveLength(0);
  expect((await repo.listParties(db, other, 'CUSTOMER'))[0].balance_paise).toBe(9000);
  expect((await repo.cashDay(db, other, '2026-11-02')).totalOut).toBe(9000);
});

it('restores a backup exactly, without duplicating the audit log', async () => {
  await seedSampleData(db, bookId);
  const before = await repo.listParties(db, bookId);
  const auditCount = (await db.getAllAsync('SELECT * FROM audit_log')).length;
  const text = await exportBackup(db);
  await add('GAVE', 999, '2026-11-02');
  await db.withTransactionAsync(() => restoreBackup(db, text));
  expect(await repo.listParties(db, bookId)).toEqual(before);
  expect(await db.getAllAsync('SELECT * FROM audit_log')).toHaveLength(auditCount);
  await expect(db.runAsync('DELETE FROM txn')).rejects.toThrow('soft delete only');
});

it('leaves the ledger untouched when a restore fails', async () => {
  await add('GAVE', 10, '2026-11-02');
  await expect(db.withTransactionAsync(() => restoreBackup(db, '{"format":"other"}'))).rejects.toThrow('backupNotValid');
  expect(await balance()).toBe(10);
});

it('erases everything and re-arms the guards', async () => {
  await add('GAVE', 10, '2026-11-02');
  await db.withTransactionAsync(() => eraseAll(db));
  expect(await repo.listBooks(db)).toHaveLength(0);
  expect(await db.getAllAsync('SELECT * FROM audit_log')).toHaveLength(0);
  bookId = await repo.createBook(db, { name: 'Again' });
  partyId = await repo.createParty(db, { bookId, kind: 'CUSTOMER', name: 'B' });
  await add('GAVE', 1, '2026-11-02');
  await expect(db.runAsync('DELETE FROM txn')).rejects.toThrow('soft delete only');
});

it('keeps a payment date on money you owe, and drops it when the direction flips', async () => {
  await add('GOT', 500, '2026-11-02');
  await repo.setDueDate(db, { bookId, partyId, dueDate: '2026-12-01' });
  await add('GOT', 100, '2026-11-03');
  expect((await repo.getParty(db, partyId)).due_date).toBe('2026-12-01');
  expect(await repo.listDueParties(db)).toMatchObject([{ name: 'Asha', balance_paise: -60000 }]);
  await add('GAVE', 900, '2026-11-04');
  expect((await repo.getParty(db, partyId)).due_date).toBeNull();
});

it('stops automatic reminders once the money is back', async () => {
  await add('GAVE', 100, '2026-11-02');
  await repo.setAutoReminder(db, partyId, { every: 7, from: '2026-11-05', via: 'SMS' });
  await add('GOT', 40, '2026-11-03');
  expect((await repo.getParty(db, partyId)).remind_every).toBe(7);
  await add('GOT', 60, '2026-11-04');
  expect((await repo.getParty(db, partyId)).remind_every).toBeNull();
});

it('records loan payments and expenses, with soft delete', async () => {
  const loanId = await money.saveLoan(db, { bookId, name: 'Car', kind: 'VEHICLE', emiPaise: 500000, dueDay: 5, startMonth: '2026-11', months: 12 });
  await expect(money.saveLoan(db, { bookId, name: 'x', kind: 'OTHER', emiPaise: 1, dueDay: 40, startMonth: '2026-11' })).rejects.toThrow('invalidDay');
  const ids = await money.recordPayment(db, { loanId, amountPaise: 500000, paidOn: '2026-11-05' });
  expect(await money.listPayments(db, bookId)).toHaveLength(1);
  await money.removePayments(db, ids);
  expect(await money.listPayments(db, bookId)).toHaveLength(0);
  const expense = await money.saveExpense(db, { bookId, amountPaise: 2500, category: 'FOOD', spentOn: '2026-11-30' });
  expect(await money.listExpenses(db, bookId, '2026-11')).toHaveLength(1);
  expect(await money.listExpenses(db, bookId, '2026-12')).toHaveLength(0);
  await money.setExpenseDeleted(db, expense, true);
  expect(await money.listExpenses(db, bookId, '2026-11')).toHaveLength(0);
});

it('restores a version 1 backup that has no expenses or loans', async () => {
  await add('GAVE', 10, '2026-11-02');
  const current = JSON.parse(await exportBackup(db));
  const tables = Object.fromEntries(Object.entries(current.tables).filter(([name]) => !['expense', 'loan', 'loan_payment'].includes(name)));
  const old = JSON.stringify({ ...current, schemaVersion: 1, tables, checksum: checksum(JSON.stringify(tables)) });
  await db.withTransactionAsync(() => restoreBackup(db, old));
  expect(await balance()).toBe(10);
});

it('records a double-tapped payment once', async () => {
  const loanId = await money.saveLoan(db, { bookId, name: 'Car', kind: 'VEHICLE', emiPaise: 100000, dueDay: 5, startMonth: '2026-11', months: 2 });
  const pay = () => money.recordPayment(db, { loanId, amountPaise: 100000, paidOn: '2026-11-05', expected: 0 });
  await pay();
  await expect(pay()).rejects.toThrow('paymentChanged');
  expect(await money.listPayments(db, bookId)).toMatchObject([{ period: '2026-11', due_paise: 100000 }]);
});

it('fixes the first month once a loan has payments', async () => {
  const input = { bookId, name: 'Car', kind: 'VEHICLE', emiPaise: 1000, dueDay: 5, startMonth: '2026-09', months: 6 };
  const loanId = await money.saveLoan(db, input);
  await money.recordPayment(db, { loanId, amountPaise: 2000, paidOn: '2026-10-05' });
  await money.saveLoan(db, { ...input, id: loanId, startMonth: '2026-11' });
  expect((await money.getLoan(db, loanId)).start_month).toBe('2026-09');
});

it('brings back dates and reminder rules when a delete or edit is undone', async () => {
  const id = await add('GAVE', 500, '2026-11-02');
  await repo.setDueDate(db, { bookId, partyId, dueDate: '2026-12-01' });
  await repo.setAutoReminder(db, partyId, { every: 7, from: '2026-12-02', via: 'SMS', lang: 'hi' });
  const expectBoth = async () =>
    expect(await repo.getParty(db, partyId)).toMatchObject({ due_date: '2026-12-01', remind_every: 7, reminder_lang: 'hi' });
  await repo.deleteTxn(db, id);
  await repo.restoreTxn(db, id);
  await expectBoth();
  const edit = (direction) => repo.updateTxn(db, id, { direction, amountPaise: 50000, entryDate: '2026-11-02' });
  await edit('GOT');
  await edit('GAVE');
  await expectBoth();
  await repo.deleteParty(db, partyId);
  await repo.restoreParty(db, partyId);
  await expectBoth();
});

it('starts a fresh debt without the old date or rule', async () => {
  const id = await add('GAVE', 500, '2026-11-02');
  await repo.setDueDate(db, { bookId, partyId, dueDate: '2026-12-01' });
  await repo.setAutoReminder(db, partyId, { every: 7, from: '2026-12-02', via: 'SMS' });
  await repo.deleteTxn(db, id);
  await add('GAVE', 90, '2026-11-20');
  expect(await repo.getParty(db, partyId)).toMatchObject({ due_date: null, remind_every: null });
});

it('trims text to what the server accepts', async () => {
  const long = await repo.createParty(db, { bookId, name: `${'N'.repeat(59)}😀 tail`, phone: '9'.repeat(40) });
  const party = await repo.getParty(db, long);
  expect(party.name).toBe('N'.repeat(59));
  expect(party.phone).toHaveLength(24);
});

it('upgrades a version 3 database without losing sync records or payments', async () => {
  const old = openDb();
  for (const step of MIGRATIONS.slice(0, 3)) await old.execAsync(step);
  await old.execAsync(`PRAGMA user_version = 3;
    INSERT INTO setting VALUES ('syncOwner', '"http://x|u1"');
    INSERT INTO sync_state VALUES ('party', 'p', 4, 'snap');
    INSERT INTO business (id, name, created_at, updated_at) VALUES ('b', 'B', 1, 1);
    INSERT INTO loan (id, business_id, name, kind, emi_paise, due_day, start_month, created_at, updated_at) VALUES ('l', 'b', 'L', 'OTHER', 700, 5, '2026-01', 1, 1);
    INSERT INTO loan_payment (id, business_id, loan_id, period, amount_paise, paid_on, created_at, updated_at) VALUES ('y', 'b', 'l', '2026-01', 700, '2026-01-05', 1, 1);`);
  await migrate(old);
  expect(await old.getAllAsync('SELECT * FROM sync_state')).toEqual([{ owner: 'http://x|u1', entity: 'party', id: 'p', rev: 4, snapshot: 'snap' }]);
  expect((await old.getFirstAsync('SELECT due_paise FROM loan_payment')).due_paise).toBe(700);
});
