/** The only module that writes SQL for the ledger. */
import * as Crypto from 'expo-crypto';

import { clip } from '../domain/limits';

const id = () => Crypto.randomUUID();
const now = () => Date.now();
const clean = (value, field = 'note') => clip(value, field);

function assertAmount(paise) {
  if (!Number.isSafeInteger(paise) || paise <= 0) throw new Error('invalidAmount');
}

// ---------- books ----------

export const listBooks = (db) =>
  db.getAllAsync('SELECT * FROM business WHERE deleted_at IS NULL ORDER BY created_at');

export async function createBook(db, { name, phone }) {
  const bookId = id();
  const at = now();
  await db.runAsync(
    'INSERT INTO business (id, name, phone, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    [bookId, clip(name, 'name'), clean(phone, 'phone'), at, at],
  );
  return bookId;
}

export const updateBook = (db, bookId, { name, phone, address, upi_vpa }) =>
  db.runAsync('UPDATE business SET name = ?, phone = ?, address = ?, upi_vpa = ?, updated_at = ? WHERE id = ?', [
    clip(name, 'name'), clean(phone, 'phone'), clean(address, 'address'), clean(upi_vpa, 'vpa'), now(), bookId,
  ]);

export async function deleteBook(db, bookId) {
  // Cancelled due dates have their phone notifications removed by the app shell.
  await db.runAsync(`UPDATE reminder SET status = 'CANCELLED', updated_at = ? WHERE business_id = ? AND status = 'SCHEDULED'`, [now(), bookId]);
  await db.runAsync('UPDATE business SET deleted_at = ?, updated_at = ? WHERE id = ?', [now(), now(), bookId]);
}

// ---------- parties ----------

const PARTY_SELECT = `
  SELECT p.*,
    COALESCE(SUM(CASE t.direction WHEN 'GAVE' THEN t.amount_paise WHEN 'GOT' THEN -t.amount_paise END), 0) AS balance_paise,
    COALESCE(MAX(t.created_at), p.created_at) AS last_activity,
    COUNT(t.id) AS entry_count,
    (SELECT r.due_date FROM reminder r WHERE r.party_id = p.id AND r.status = 'SCHEDULED' AND r.deleted_at IS NULL) AS due_date
  FROM party p
  LEFT JOIN txn t ON t.party_id = p.id AND t.deleted_at IS NULL`;

export const listParties = (db, bookId, kind, { archived = false } = {}) =>
  db.getAllAsync(
    `${PARTY_SELECT}
     WHERE p.business_id = ? AND p.deleted_at IS NULL AND p.archived_at IS ${archived ? 'NOT NULL' : 'NULL'}
       ${kind ? 'AND p.kind = ?' : ''}
     GROUP BY p.id ORDER BY last_activity DESC`,
    kind ? [bookId, kind] : [bookId],
  );

export const getParty = (db, partyId) =>
  db.getFirstAsync(`${PARTY_SELECT} WHERE p.id = ? AND p.deleted_at IS NULL GROUP BY p.id`, [partyId]);

export async function createParty(db, { bookId, kind = 'CUSTOMER', name, phone, email, address, opening }) {
  const partyId = id();
  const at = now();
  await db.runAsync(
    'INSERT INTO party (id, business_id, kind, name, phone, email, address, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [partyId, bookId, kind, clip(name, 'name'), clean(phone, 'phone'), clean(email, 'email'), clean(address, 'address'), at, at],
  );
  if (opening?.amountPaise > 0) {
    await createTxn(db, {
      bookId, partyId, direction: opening.direction, amountPaise: opening.amountPaise,
      entryDate: opening.entryDate, isOpening: true,
    });
  }
  return partyId;
}

export const updateParty = (db, partyId, { name, phone, email, address, kind, reminder_lang }) =>
  db.runAsync(
    `UPDATE party SET name = ?, phone = ?, email = ?, address = ?, kind = ?, reminder_lang = ?,
       version = version + 1, updated_at = ? WHERE id = ?`,
    [clip(name, 'name'), clean(phone, 'phone'), clean(email, 'email'), clean(address, 'address'), kind, reminder_lang || null, now(), partyId],
  );

/**
 * Automatic reminders sent by the server. `rule` of null turns them off.
 * `lang` fixes the message language to what was previewed, unless already chosen.
 */
export const setAutoReminder = (db, partyId, rule) =>
  db.runAsync(
    `UPDATE party SET remind_every = ?, remind_from = ?, remind_via = ?, reminder_lang = COALESCE(reminder_lang, ?),
       version = version + 1, updated_at = ? WHERE id = ?`,
    [rule ? rule.every : null, rule ? rule.from : null, rule ? rule.via : null, rule?.lang ?? null, now(), partyId],
  );

/** Moves a party and all its history to another book. */
export async function moveParty(db, partyId, bookId) {
  const at = now();
  await db.runAsync('UPDATE party SET business_id = ?, version = version + 1, updated_at = ? WHERE id = ?', [bookId, at, partyId]);
  await db.runAsync(
    `UPDATE cashbook_entry SET business_id = ?, version = version + 1, updated_at = ?
     WHERE source_txn_id IN (SELECT id FROM txn WHERE party_id = ?)`,
    [bookId, at, partyId],
  );
  await db.runAsync('UPDATE txn SET business_id = ?, version = version + 1, updated_at = ? WHERE party_id = ?', [bookId, at, partyId]);
  await db.runAsync('UPDATE reminder SET business_id = ?, updated_at = ? WHERE party_id = ?', [bookId, at, partyId]);
}

export async function setArchived(db, partyId, archived) {
  if (archived) {
    const party = await getParty(db, partyId);
    if (party.balance_paise !== 0) throw new Error('archiveOnlySettled');
  }
  await db.runAsync('UPDATE party SET archived_at = ?, version = version + 1, updated_at = ? WHERE id = ?', [
    archived ? now() : null, now(), partyId,
  ]);
}

// The collection date stays with the account, so restoring brings it back.
export async function deleteParty(db, partyId) {
  await db.runAsync('UPDATE party SET deleted_at = ?, version = version + 1, updated_at = ? WHERE id = ?', [now(), now(), partyId]);
}

export const restoreParty = (db, partyId) =>
  db.runAsync('UPDATE party SET deleted_at = NULL, version = version + 1, updated_at = ? WHERE id = ?', [now(), partyId]);

// ---------- entries ----------

export const listTxns = (db, partyId) =>
  db.getAllAsync('SELECT * FROM txn WHERE party_id = ? AND deleted_at IS NULL ORDER BY entry_date, created_at, id', [partyId]);

export const getTxn = (db, txnId) =>
  db.getFirstAsync(
    `SELECT t.*, p.name AS party_name, p.kind AS party_kind,
       EXISTS (SELECT 1 FROM cashbook_entry c WHERE c.source_txn_id = t.id AND c.deleted_at IS NULL) AS in_cashbook
     FROM txn t JOIN party p ON p.id = t.party_id WHERE t.id = ?`,
    [txnId],
  );

/** Entries of one book (optionally one party) in a date range, oldest first. */
export function listReportRows(db, { bookId, partyId, from, to }) {
  const where = ['t.business_id = ?', 't.deleted_at IS NULL', 'p.deleted_at IS NULL'];
  const args = [bookId];
  if (partyId) { where.push('t.party_id = ?'); args.push(partyId); }
  if (from) { where.push('t.entry_date >= ?'); args.push(from); }
  if (to) { where.push('t.entry_date <= ?'); args.push(to); }
  return db.getAllAsync(
    `SELECT t.*, p.name AS party_name FROM txn t JOIN party p ON p.id = t.party_id
     WHERE ${where.join(' AND ')} ORDER BY t.entry_date, t.created_at, t.id`,
    args,
  );
}

/** Balance carried in from before `from`. */
export async function openingBalance(db, { bookId, partyId, from }) {
  if (!from) return 0;
  const row = await db.getFirstAsync(
    `SELECT COALESCE(SUM(CASE t.direction WHEN 'GAVE' THEN t.amount_paise ELSE -t.amount_paise END), 0) AS value
     FROM txn t JOIN party p ON p.id = t.party_id
     WHERE t.business_id = ? AND t.deleted_at IS NULL AND p.deleted_at IS NULL AND t.entry_date < ?
       ${partyId ? 'AND t.party_id = ?' : ''}`,
    partyId ? [bookId, from, partyId] : [bookId, from],
  );
  return row.value;
}

async function syncCashRow(db, txnId, inCashbook) {
  const txn = await db.getFirstAsync('SELECT * FROM txn WHERE id = ?', [txnId]);
  const linked = await db.getFirstAsync('SELECT id FROM cashbook_entry WHERE source_txn_id = ? AND deleted_at IS NULL', [txnId]);
  const at = now();
  const direction = txn.direction === 'GAVE' ? 'OUT' : 'IN';
  const wanted = inCashbook && !txn.deleted_at;
  if (wanted && linked) {
    await db.runAsync(
      `UPDATE cashbook_entry SET direction = ?, amount_paise = ?, entry_date = ?, note = ?,
         version = version + 1, updated_at = ? WHERE id = ?`,
      [direction, txn.amount_paise, txn.entry_date, txn.note, at, linked.id],
    );
  } else if (wanted) {
    await db.runAsync(
      `INSERT INTO cashbook_entry (id, business_id, direction, amount_paise, mode, note, entry_date, source_txn_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'CASH', ?, ?, ?, ?, ?)`,
      [id(), txn.business_id, direction, txn.amount_paise, txn.note, txn.entry_date, txnId, at, at],
    );
  } else if (linked) {
    // A row removed with its entry stays linked so a restore can revive it.
    // A row the user switched off is detached for good.
    await db.runAsync(
      `UPDATE cashbook_entry SET deleted_at = ?, source_txn_id = CASE WHEN ? THEN source_txn_id ELSE NULL END,
         version = version + 1, updated_at = ? WHERE id = ?`,
      [at, txn.deleted_at ? 1 : 0, at, linked.id],
    );
  }
}

const balanceNow = async (db, partyId) => (await getParty(db, partyId))?.balance_paise ?? 0;

/**
 * Only a new entry ends a collection date or reminder rule, because only that
 * means money moved. Edits, deletes and undo leave them in place: they are
 * ignored while nothing is owed, and come back if the correction is undone.
 */
async function afterNewEntry(db, partyId, before) {
  const party = await getParty(db, partyId);
  if (!party) return;
  const settledOrFlipped = party.balance_paise === 0 || (before !== 0 && Math.sign(before) !== Math.sign(party.balance_paise));
  // A debt that starts fresh does not inherit the dates of an earlier one.
  const startsAfresh = before === 0;
  if ((settledOrFlipped || startsAfresh) && party.due_date) await clearDueDate(db, partyId, 'DONE');
  if ((party.balance_paise <= 0 || before <= 0) && party.remind_every !== null) await setAutoReminder(db, partyId, null);
}

/** A change brings an archived account back if it is no longer settled. */
async function reviveIfOwing(db, partyId) {
  const party = await getParty(db, partyId);
  if (party?.archived_at && party.balance_paise !== 0) await setArchived(db, partyId, false);
}

export async function createTxn(db, { bookId, partyId, direction, amountPaise, entryDate, note, attachment, isOpening, inCashbook }) {
  assertAmount(amountPaise);
  const txnId = id();
  const at = now();
  const before = await balanceNow(db, partyId);
  await db.runAsync(
    `INSERT INTO txn (id, business_id, party_id, direction, amount_paise, entry_date, note, attachment_path, is_opening, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [txnId, bookId, partyId, direction, amountPaise, entryDate, clean(note), attachment || null, isOpening ? 1 : 0, at, at],
  );
  if (inCashbook) await syncCashRow(db, txnId, true);
  await afterNewEntry(db, partyId, before);
  await reviveIfOwing(db, partyId);
  return txnId;
}

export async function updateTxn(db, txnId, { direction, amountPaise, entryDate, note, attachment, inCashbook }) {
  assertAmount(amountPaise);
  const row = await db.getFirstAsync('SELECT party_id FROM txn WHERE id = ?', [txnId]);
  await db.runAsync(
    `UPDATE txn SET direction = ?, amount_paise = ?, entry_date = ?, note = ?, attachment_path = ?,
       version = version + 1, updated_at = ? WHERE id = ?`,
    [direction, amountPaise, entryDate, clean(note), attachment || null, now(), txnId],
  );
  await syncCashRow(db, txnId, inCashbook);
  await reviveIfOwing(db, row.party_id);
  return txnId;
}

export async function deleteTxn(db, txnId) {
  const row = await db.getFirstAsync('SELECT party_id FROM txn WHERE id = ?', [txnId]);
  await db.runAsync('UPDATE txn SET deleted_at = ?, version = version + 1, updated_at = ? WHERE id = ?', [now(), now(), txnId]);
  await syncCashRow(db, txnId, false);
  await reviveIfOwing(db, row.party_id);
}

export async function restoreTxn(db, txnId) {
  const row = await db.getFirstAsync('SELECT party_id FROM txn WHERE id = ?', [txnId]);
  // A cash row removed together with the entry comes back with it.
  const revived = await db.runAsync(
    `UPDATE cashbook_entry SET deleted_at = NULL, version = version + 1, updated_at = ?
     WHERE source_txn_id = ? AND deleted_at IS NOT NULL`,
    [now(), txnId],
  );
  await db.runAsync('UPDATE txn SET deleted_at = NULL, version = version + 1, updated_at = ? WHERE id = ?', [now(), txnId]);
  if (revived.changes) await syncCashRow(db, txnId, true);
  await reviveIfOwing(db, row.party_id);
}

export const history = (db, entity, entityId) =>
  db.getAllAsync('SELECT * FROM audit_log WHERE entity = ? AND entity_id = ? ORDER BY seq DESC', [entity, entityId]);

export const listDeleted = async (db, bookId) => ({
  txns: await db.getAllAsync(
    `SELECT t.*, p.name AS party_name FROM txn t JOIN party p ON p.id = t.party_id
     WHERE t.business_id = ? AND t.deleted_at IS NOT NULL AND p.deleted_at IS NULL ORDER BY t.deleted_at DESC`,
    [bookId],
  ),
  parties: await db.getAllAsync('SELECT * FROM party WHERE business_id = ? AND deleted_at IS NOT NULL ORDER BY deleted_at DESC', [bookId]),
});

// ---------- cashbook ----------

export async function cashDay(db, bookId, date) {
  const rows = await db.getAllAsync(
    `SELECT c.*, p.name AS party_name FROM cashbook_entry c
     LEFT JOIN txn t ON t.id = c.source_txn_id LEFT JOIN party p ON p.id = t.party_id
     WHERE c.business_id = ? AND c.entry_date = ? AND c.deleted_at IS NULL ORDER BY c.created_at DESC`,
    [bookId, date],
  );
  const before = await db.getFirstAsync(
    `SELECT COALESCE(SUM(CASE direction WHEN 'IN' THEN amount_paise ELSE -amount_paise END), 0) AS value
     FROM cashbook_entry WHERE business_id = ? AND mode = 'CASH' AND entry_date < ? AND deleted_at IS NULL`,
    [bookId, date],
  );
  const sum = (direction, mode) =>
    rows.filter((r) => r.direction === direction && (!mode || r.mode === mode)).reduce((a, r) => a + r.amount_paise, 0);
  return {
    rows,
    opening: before.value,
    totalIn: sum('IN'),
    totalOut: sum('OUT'),
    closing: before.value + sum('IN', 'CASH') - sum('OUT', 'CASH'),
  };
}

export const getCash = (db, cashId) => db.getFirstAsync('SELECT * FROM cashbook_entry WHERE id = ?', [cashId]);

export async function saveCash(db, { id: cashId, bookId, direction, amountPaise, mode, note, entryDate }) {
  assertAmount(amountPaise);
  const at = now();
  if (cashId) {
    await db.runAsync(
      `UPDATE cashbook_entry SET direction = ?, amount_paise = ?, mode = ?, note = ?, entry_date = ?,
         version = version + 1, updated_at = ? WHERE id = ? AND source_txn_id IS NULL`,
      [direction, amountPaise, mode, clean(note), entryDate, at, cashId],
    );
    return cashId;
  }
  const newId = id();
  await db.runAsync(
    `INSERT INTO cashbook_entry (id, business_id, direction, amount_paise, mode, note, entry_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [newId, bookId, direction, amountPaise, mode, clean(note), entryDate, at, at],
  );
  return newId;
}

export const deleteCash = (db, cashId) =>
  db.runAsync('UPDATE cashbook_entry SET deleted_at = ?, version = version + 1, updated_at = ? WHERE id = ?', [now(), now(), cashId]);

export const restoreCash = (db, cashId) =>
  db.runAsync('UPDATE cashbook_entry SET deleted_at = NULL, version = version + 1, updated_at = ? WHERE id = ?', [now(), cashId]);

// ---------- reminders ----------

export const getDue = (db, partyId) =>
  db.getFirstAsync(`SELECT * FROM reminder WHERE party_id = ? AND status = 'SCHEDULED' AND deleted_at IS NULL`, [partyId]);

export async function clearDueDate(db, partyId, status = 'CANCELLED') {
  await db.runAsync(
    `UPDATE reminder SET status = ?, updated_at = ? WHERE party_id = ? AND status = 'SCHEDULED' AND deleted_at IS NULL`,
    [status, now(), partyId],
  );
}

export async function setDueDate(db, { bookId, partyId, dueDate }) {
  await clearDueDate(db, partyId);
  const at = now();
  await db.runAsync(
    `INSERT INTO reminder (id, business_id, party_id, due_date, channel, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'LOCAL', 'SCHEDULED', ?, ?)`,
    [id(), bookId, partyId, dueDate, at, at],
  );
}

/** Records that a share target was opened. Delivery is never known. */
export function logReminder(db, { bookId, partyId, channel }) {
  const at = now();
  return db.runAsync(
    `INSERT INTO reminder (id, business_id, party_id, channel, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'OPENED', ?, ?)`,
    [id(), bookId, partyId, channel, at, at],
  );
}

export const lastReminder = (db, partyId) =>
  db.getFirstAsync(`SELECT * FROM reminder WHERE party_id = ? AND status = 'OPENED' ORDER BY created_at DESC LIMIT 1`, [partyId]);

// ---------- settings ----------

export async function readSettings(db) {
  const rows = await db.getAllAsync('SELECT key, value FROM setting');
  return Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.value)]));
}

export const writeSetting = (db, key, value) =>
  db.runAsync('INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [
    key, JSON.stringify(value),
  ]);

/** Accounts with a due date in any book, for phone alerts. */
export const listDueParties = (db) =>
  db.getAllAsync(
    `SELECT p.name, r.due_date,
       COALESCE(SUM(CASE t.direction WHEN 'GAVE' THEN t.amount_paise WHEN 'GOT' THEN -t.amount_paise END), 0) AS balance_paise
     FROM reminder r JOIN party p ON p.id = r.party_id JOIN business b ON b.id = p.business_id
     LEFT JOIN txn t ON t.party_id = p.id AND t.deleted_at IS NULL
     WHERE r.status = 'SCHEDULED' AND r.deleted_at IS NULL AND p.deleted_at IS NULL AND b.deleted_at IS NULL
     GROUP BY p.id`,
  );
