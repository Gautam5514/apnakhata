/** Columns that travel to the server. Device-only fields (photo path, alert ids) stay local. */
const stamps = ['created_at', 'updated_at', 'deleted_at'];

export const SYNC_COLUMNS = {
  business: ['id', 'name', 'phone', 'address', 'upi_vpa', ...stamps],
  party: ['id', 'business_id', 'kind', 'name', 'phone', 'email', 'address', 'reminder_lang', 'remind_every', 'remind_from', 'remind_via', 'version', 'archived_at', ...stamps],
  txn: ['id', 'business_id', 'party_id', 'direction', 'amount_paise', 'entry_date', 'note', 'is_opening', 'version', ...stamps],
  cashbook_entry: ['id', 'business_id', 'direction', 'amount_paise', 'mode', 'note', 'entry_date', 'source_txn_id', 'version', ...stamps],
  reminder: ['id', 'business_id', 'party_id', 'due_date', 'channel', 'status', ...stamps],
  expense: ['id', 'business_id', 'amount_paise', 'category', 'note', 'spent_on', 'version', ...stamps],
  loan: ['id', 'business_id', 'name', 'lender', 'kind', 'emi_paise', 'due_day', 'start_month', 'months', 'note', 'closed_at', 'version', ...stamps],
  loan_payment: ['id', 'business_id', 'loan_id', 'period', 'amount_paise', 'due_paise', 'paid_on', 'version', ...stamps],
};

/** Parents first. */
export const SYNC_ENTITIES = Object.keys(SYNC_COLUMNS);

export const snapshot = (entity, row) => JSON.stringify(SYNC_COLUMNS[entity].map((c) => row[c] ?? null));

export const isRemoval = (row) => Boolean(row.deleted_at) || row.status === 'CANCELLED' || row.status === 'DONE';

/** Plain http is accepted only for this computer or a private network. */
export function normaliseServerUrl(input) {
  const url = String(input || '').trim().replace(/\/+$/, '');
  const match = /^(https?):\/\/(\[[0-9a-fA-F:]+\]|[A-Za-z0-9.-]+)(:\d{1,5})?(\/[^\s?#]*)?$/.exec(url);
  if (!match) return null;
  const [, scheme, host] = match;
  const local = /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|[A-Za-z0-9-]+\.local)$/.test(host);
  return scheme === 'https' || local ? url : null;
}
