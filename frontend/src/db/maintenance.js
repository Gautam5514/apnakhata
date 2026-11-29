/** Backup, restore and erase. These are the only paths that bypass the delete guards. */
import { BACKUP_TABLES, buildBackup, parseBackup, partyBalances } from '../domain/backup';
import { CREATE_TRIGGERS, DROP_TRIGGERS } from './schema';

export async function exportBackup(db) {
  const tables = {};
  for (const name of BACKUP_TABLES) tables[name] = await db.getAllAsync(`SELECT * FROM ${name}`);
  return buildBackup(tables, new Date().toISOString());
}

async function wipe(db) {
  await db.execAsync(DROP_TRIGGERS);
  for (const name of [...BACKUP_TABLES].reverse()) await db.execAsync(`DELETE FROM ${name}`);
}

/**
 * Must run inside `write()`. Everything happens in one transaction, so a failed
 * check rolls back and the existing ledger stays untouched.
 */
export async function restoreBackup(db, text) {
  const data = parseBackup(text);
  await wipe(db);
  for (const name of BACKUP_TABLES) {
    const columns = (await db.getAllAsync(`PRAGMA table_info(${name})`)).map((c) => c.name);
    for (const row of data.tables[name]) {
      const keys = columns.filter((c) => c in row);
      await db.runAsync(
        `INSERT INTO ${name} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
        keys.map((k) => row[k]),
      );
    }
  }
  // Older files did not record what each instalment was billed at.
  await db.runAsync('UPDATE loan_payment SET due_paise = (SELECT emi_paise FROM loan WHERE loan.id = loan_id) WHERE due_paise IS NULL');
  // The restored rows have no link to any online copy; signing in again compares afresh.
  await db.execAsync('DELETE FROM sync_state');
  const expected = partyBalances(data.tables.txn);
  const actual = partyBalances(await db.getAllAsync('SELECT * FROM txn'));
  if (JSON.stringify(Object.entries(expected).sort()) !== JSON.stringify(Object.entries(actual).sort())) {
    throw new Error('backupMismatch');
  }
  await db.execAsync(CREATE_TRIGGERS);
  return data.tables.business.find((b) => !b.deleted_at)?.id ?? null;
}

/** Must run inside `write()`. */
export async function eraseAll(db) {
  await wipe(db);
  await db.execAsync('DELETE FROM setting');
  await db.execAsync('DELETE FROM sync_state');
  await db.execAsync(CREATE_TRIGGERS);
}
