/** @jest-environment node */
/**
 * Two phones syncing through the real backend: the app's own sync client and
 * database code, against the server in ../backend started as a separate process.
 */
import { normaliseServerUrl } from '../src/domain/sync';
import * as money from '../src/db/moneyRepos';
import * as repo from '../src/db/repos';
import { migrate } from '../src/db/schema';
import { applyPulled, applyPushResults, collectDirty } from '../src/db/syncRepo';
import { openDb } from '../test-support/sqlite';

jest.mock('expo-crypto', () => ({ randomUUID: () => require('node:crypto').randomUUID() }));

const { spawn } = require('node:child_process');
const { existsSync, mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const backend = join(__dirname, '..', '..', 'backend');
const PORT = 4617;
const url = `http://127.0.0.1:${PORT}`;
const available = existsSync(join(backend, 'node_modules'));
const online = available ? describe : describe.skip;

describe('server address', () => {
  it('allows https anywhere and http only on private networks', () => {
    expect(normaliseServerUrl('https://api.example.com/')).toBe('https://api.example.com');
    expect(normaliseServerUrl('http://192.168.1.5:4000')).toBe('http://192.168.1.5:4000');
    expect(normaliseServerUrl('http://localhost:4000')).toBe('http://localhost:4000');
    expect(normaliseServerUrl('http://api.example.com')).toBeNull();
    expect(normaliseServerUrl('http://localhost@evil.example')).toBeNull();
    expect(normaliseServerUrl('ftp://localhost')).toBeNull();
  });
});

online('sync with the backend', () => {
  let server;
  let directory;
  let output = '';
  let token;

  // Node's http module: the jest preset swaps global fetch for the native one.
  const api = (path, body) =>
    new Promise((resolve, reject) => {
      const headers = { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : null) };
      const req = require('node:http').request(url + path, { method: body ? 'POST' : 'GET', headers }, (res) => {
        let text = '';
        res.on('data', (chunk) => (text += chunk));
        res.on('end', () => (res.statusCode < 300 ? resolve(JSON.parse(text)) : reject(new Error(`${res.statusCode} ${text}`))));
      });
      req.on('error', reject);
      req.end(body ? JSON.stringify(body) : undefined);
    });

  beforeAll(async () => {
    directory = mkdtempSync(join(tmpdir(), 'saakh-sync-'));
    server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'src/server.js'], {
      cwd: backend,
      env: { PATH: process.env.PATH, HOST: '127.0.0.1', PORT: String(PORT), DATABASE_PATH: join(directory, 'db.sqlite'), DEV_OTP_IN_RESPONSE: 'true' },
    });
    server.stdout.on('data', (chunk) => (output += chunk));
    server.stderr.on('data', (chunk) => (output += chunk));
    for (let i = 0; i < 100 && !output.includes('listening'); i += 1) await new Promise((r) => setTimeout(r, 100));
    if (!output.includes('listening')) throw new Error(`Backend did not start: ${output}`);
    const { devCode } = await api('/v1/auth/otp/request', { phone: '9000000001' });
    ({ token } = await api('/v1/auth/otp/verify', { phone: '9000000001', code: devCode }));
  }, 20_000);

  afterAll(() => {
    server?.kill();
    rmSync(directory, { recursive: true, force: true });
  });

  let phones = 0;
  /** The app's real sync steps. `loseReply` drops the server's answer to the upload. */
  async function phone() {
    const db = openDb();
    await migrate(db);
    phones += 1;
    const deviceId = `test-device-${String(phones).padStart(4, '0')}`;
    const owner = 'server|user';
    let cursor = 0;
    const sync = async ({ loseReply = false } = {}) => {
      const changes = await collectDirty(db, owner);
      let outcome = { overruled: 0, deferred: 0, refused: [] };
      if (changes.length) {
        const { results } = await api('/v1/sync/push', { deviceId, changes });
        if (loseReply) return { uploaded: changes.length };
        await db.withTransactionAsync(async () => (outcome = await applyPushResults(db, owner, changes, results)));
      }
      const page = await api(`/v1/sync/pull?cursor=${cursor}`);
      const { failed } = await applyPulled(db, owner, page.changes);
      if (!failed) cursor = page.cursor;
      return { uploaded: changes.length, failed, ...outcome };
    };
    return { db, sync };
  }

  const balance = async (db, partyId) => (await repo.getParty(db, partyId)).balance_paise;

  it('carries a ledger between two phones and settles conflicts the same way on both', async () => {
    const one = await phone();
    const two = await phone();
    const bookId = await repo.createBook(one.db, { name: 'Shop' });
    const partyId = await repo.createParty(one.db, { bookId, kind: 'CUSTOMER', name: 'Asha', opening: { direction: 'GAVE', amountPaise: 45000, entryDate: '2026-11-02' } });
    const entry = await repo.createTxn(one.db, { bookId, partyId, direction: 'GOT', amountPaise: 25000, entryDate: '2026-11-03', inCashbook: true });
    await repo.setDueDate(one.db, { bookId, partyId, dueDate: '2026-12-01' });
    await repo.setAutoReminder(one.db, partyId, { every: 7, from: '2026-12-02', via: 'BOTH' });
    const loanId = await money.saveLoan(one.db, { bookId, name: 'Car', kind: 'VEHICLE', emiPaise: 500000, dueDay: 5, startMonth: '2026-11', months: 12 });
    await money.recordPayment(one.db, { loanId, amountPaise: 500000, paidOn: '2026-11-05' });
    await money.saveExpense(one.db, { bookId, amountPaise: 2500, category: 'FOOD', spentOn: '2026-11-05' });

    expect(await one.sync()).toMatchObject({ refused: [], overruled: 0, failed: 0 });
    await two.sync();
    expect(await balance(two.db, partyId)).toBe(20000);
    expect((await repo.cashDay(two.db, bookId, '2026-11-03')).closing).toBe(25000);
    expect((await repo.getDue(two.db, partyId)).due_date).toBe('2026-12-01');
    expect(await repo.getParty(two.db, partyId)).toMatchObject({ remind_every: 7, remind_from: '2026-12-02', remind_via: 'BOTH' });
    expect(await money.listLoans(two.db, bookId)).toHaveLength(1);
    expect(await money.listPayments(two.db, bookId)).toHaveLength(1);
    expect(await money.listExpenses(two.db, bookId, '2026-11')).toHaveLength(1);

    // once synced, nothing is left to upload
    expect((await one.sync()).uploaded).toBe(0);
    expect((await two.sync()).uploaded).toBe(0);

    // both edit the same entry while apart: the first to arrive wins everywhere
    const edit = (db, rupees) => repo.updateTxn(db, entry, { direction: 'GOT', amountPaise: rupees * 100, entryDate: '2026-11-03', inCashbook: true });
    await edit(one.db, 300);
    await edit(two.db, 400);
    await two.sync();
    expect((await one.sync()).overruled).toBeGreaterThan(0);
    await one.sync();
    await two.sync();
    expect(await balance(one.db, partyId)).toBe(5000);
    expect(await balance(two.db, partyId)).toBe(5000);
    expect((await repo.cashDay(one.db, bookId, '2026-11-03')).closing).toBe(40000);

    // deletes travel too, and both phones set a new collection date
    await repo.deleteTxn(two.db, entry);
    await repo.setDueDate(two.db, { bookId, partyId, dueDate: '2026-12-05' });
    await repo.setDueDate(one.db, { bookId, partyId, dueDate: '2026-12-09' });
    await two.sync();
    await one.sync();
    await two.sync();
    await one.sync();
    for (const device of [one, two]) {
      expect(await balance(device.db, partyId)).toBe(45000);
      expect((await repo.getDue(device.db, partyId)).due_date).toBe('2026-12-09');
    }
    expect((await one.sync()).uploaded + (await two.sync()).uploaded).toBe(0);
  });

  it('keeps the newest edit and delete when a reply is lost', async () => {
    const one = await phone();
    const bookId = await repo.createBook(one.db, { name: 'Lost' });
    const partyId = await repo.createParty(one.db, { bookId, name: 'Bala' });
    const add = (rupees) => repo.createTxn(one.db, { bookId, partyId, direction: 'GAVE', amountPaise: rupees * 100, entryDate: '2026-11-02' });
    const first = await add(10);
    const second = await add(200);
    await one.sync();
    const edit = (rupees) => repo.updateTxn(one.db, first, { direction: 'GAVE', amountPaise: rupees * 100, entryDate: '2026-11-02' });
    await edit(5000);
    await one.sync({ loseReply: true });
    await edit(500);
    await repo.deleteTxn(one.db, second);
    expect(await one.sync()).toMatchObject({ overruled: 0 });
    const two = await phone();
    await two.sync();
    for (const device of [one, two]) expect(await balance(device.db, partyId)).toBe(50000);
  });

  it('recovers when a person moved to a book this phone has not seen', async () => {
    const one = await phone();
    const two = await phone();
    const bookId = await repo.createBook(one.db, { name: 'From' });
    const partyId = await repo.createParty(one.db, { bookId, name: 'Chitra', opening: { direction: 'GAVE', amountPaise: 46000, entryDate: '2026-11-02' } });
    await one.sync();
    await two.sync();
    const target = await repo.createBook(one.db, { name: 'To' });
    await repo.moveParty(one.db, partyId, target);
    await one.sync();
    await repo.updateParty(two.db, partyId, { name: 'Chitra D', kind: 'CUSTOMER' });
    await two.sync();
    expect(await two.sync()).toMatchObject({ deferred: 0, failed: 0 });
    expect((await two.sync()).uploaded).toBe(0);
    for (const device of [one, two]) {
      expect(await repo.getParty(device.db, partyId)).toMatchObject({ business_id: target, balance_paise: 46000 });
    }
  });
});

