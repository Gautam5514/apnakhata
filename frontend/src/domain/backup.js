/** Pure backup format: versioned JSON with a checksum, soft-deleted rows included. */
import { balanceOf } from './balance';

export const BACKUP_FORMAT = 'saakh-backup';
export const SCHEMA_VERSION = 2;

/** Parents come before children so restore satisfies foreign keys. */
export const BACKUP_TABLES = ['business', 'party', 'txn', 'cashbook_entry', 'reminder', 'expense', 'loan', 'loan_payment', 'audit_log'];
const ADDED_IN_V2 = ['expense', 'loan', 'loan_payment'];

/** FNV-1a. Detects corruption and hand edits; it is not a security signature. */
export function checksum(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function buildBackup(tables, exportedAt) {
  return JSON.stringify({
    format: BACKUP_FORMAT,
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    checksum: checksum(JSON.stringify(tables)),
    tables,
  });
}

/** Throws an Error whose message is an i18n key. */
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('backupNotValid');
  }
  if (data?.format !== BACKUP_FORMAT || !data.tables) throw new Error('backupNotValid');
  if (data.schemaVersion > SCHEMA_VERSION) throw new Error('backupTooNew');
  if (data.checksum !== checksum(JSON.stringify(data.tables))) throw new Error('backupDamaged');
  // Older files simply have no expenses or loans.
  if (data.schemaVersion < 2) for (const name of ADDED_IN_V2) data.tables[name] = [];
  if (!BACKUP_TABLES.every((name) => Array.isArray(data.tables[name]))) throw new Error('backupNotValid');
  if (!data.tables.business.length) throw new Error('backupNotValid');
  return data;
}

/** Balance per party id, used to verify a restore before committing it. */
export function partyBalances(txns) {
  const groups = new Map();
  for (const t of txns) {
    if (t.deleted_at) continue;
    if (!groups.has(t.party_id)) groups.set(t.party_id, []);
    groups.get(t.party_id).push(t);
  }
  return Object.fromEntries([...groups].map(([id, rows]) => [id, balanceOf(rows)]));
}
