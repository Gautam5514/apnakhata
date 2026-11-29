/** Numbered migrations tracked with PRAGMA user_version. Never edit a shipped step. */

const TABLES_V1 = `
CREATE TABLE business (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT, address TEXT, upi_vpa TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);

CREATE TABLE party (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  kind TEXT NOT NULL CHECK (kind IN ('CUSTOMER','SUPPLIER')), name TEXT NOT NULL, phone TEXT, address TEXT,
  reminder_lang TEXT, version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, archived_at INTEGER, deleted_at INTEGER);

CREATE TABLE txn (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  party_id TEXT NOT NULL REFERENCES party(id),
  direction TEXT NOT NULL CHECK (direction IN ('GAVE','GOT')),
  amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
  entry_date TEXT NOT NULL, note TEXT, attachment_path TEXT, is_opening INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);

CREATE TABLE cashbook_entry (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  direction TEXT NOT NULL CHECK (direction IN ('IN','OUT')),
  amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
  mode TEXT NOT NULL CHECK (mode IN ('CASH','ONLINE')), note TEXT, entry_date TEXT NOT NULL,
  source_txn_id TEXT REFERENCES txn(id), version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);

CREATE TABLE reminder (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  party_id TEXT NOT NULL REFERENCES party(id), due_date TEXT,
  channel TEXT CHECK (channel IN ('WHATSAPP','SMS','SHARE','LOCAL')),
  status TEXT NOT NULL CHECK (status IN ('SCHEDULED','OPENED','DONE','CANCELLED')),
  notification_id TEXT,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);

CREATE TABLE audit_log (seq INTEGER PRIMARY KEY AUTOINCREMENT, entity TEXT NOT NULL, entity_id TEXT NOT NULL,
  action TEXT NOT NULL, before_json TEXT, after_json TEXT, at INTEGER NOT NULL);

CREATE TABLE setting (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE INDEX ix_party ON party(business_id, kind) WHERE deleted_at IS NULL;
CREATE INDEX ix_txn_party ON txn(party_id, entry_date, created_at) WHERE deleted_at IS NULL;
CREATE INDEX ix_txn_day ON txn(business_id, entry_date) WHERE deleted_at IS NULL;
CREATE INDEX ix_cash_day ON cashbook_entry(business_id, entry_date) WHERE deleted_at IS NULL;
CREATE INDEX ix_audit ON audit_log(entity, entity_id);
CREATE UNIQUE INDEX ux_cash_source ON cashbook_entry(source_txn_id)
  WHERE source_txn_id IS NOT NULL AND deleted_at IS NULL;
CREATE UNIQUE INDEX ux_due ON reminder(party_id) WHERE status = 'SCHEDULED' AND deleted_at IS NULL;
`;

const AUDITED = {
  txn: ['business_id', 'party_id', 'direction', 'amount_paise', 'entry_date', 'note', 'attachment_path', 'version'],
  party: ['business_id', 'kind', 'name', 'phone', 'address', 'archived_at', 'version'],
  cashbook_entry: ['business_id', 'direction', 'amount_paise', 'mode', 'entry_date', 'note', 'version'],
};

const jsonOf = (row, columns) => `json_object(${columns.map((c) => `'${c}', ${row}.${c}`).join(', ')})`;

const triggerNames = [];
const triggerSql = [];
const addTrigger = (name, body) => {
  triggerNames.push(name);
  triggerSql.push(`CREATE TRIGGER IF NOT EXISTS ${name} ${body};`);
};

for (const [table, columns] of Object.entries(AUDITED)) {
  addTrigger(
    `${table}_audit_i`,
    `AFTER INSERT ON ${table} BEGIN
      INSERT INTO audit_log(entity, entity_id, action, after_json, at)
      VALUES ('${table}', NEW.id, 'CREATE', ${jsonOf('NEW', columns)}, NEW.created_at);
    END`,
  );
  addTrigger(
    `${table}_audit_u`,
    `AFTER UPDATE ON ${table} BEGIN
      INSERT INTO audit_log(entity, entity_id, action, before_json, after_json, at)
      VALUES ('${table}', OLD.id,
        CASE WHEN OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN 'DELETE'
             WHEN OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN 'RESTORE'
             ELSE 'UPDATE' END,
        ${jsonOf('OLD', columns)}, ${jsonOf('NEW', columns)}, NEW.updated_at);
    END`,
  );
  addTrigger(`${table}_no_delete`, `BEFORE DELETE ON ${table} BEGIN SELECT RAISE(ABORT, 'soft delete only'); END`);
}
addTrigger('audit_no_update', `BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT, 'append only'); END`);
addTrigger('audit_no_delete', `BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT, 'append only'); END`);

export const CREATE_TRIGGERS = triggerSql.join('\n');
export const DROP_TRIGGERS = triggerNames.map((n) => `DROP TRIGGER IF EXISTS ${n};`).join('\n');

const SYNC_V2 = `
CREATE TABLE sync_state (entity TEXT NOT NULL, id TEXT NOT NULL, rev INTEGER NOT NULL, snapshot TEXT NOT NULL,
  PRIMARY KEY (entity, id));
`;

const MONEY_V3 = `
ALTER TABLE party ADD COLUMN email TEXT;
ALTER TABLE party ADD COLUMN remind_every INTEGER;
ALTER TABLE party ADD COLUMN remind_from TEXT;
ALTER TABLE party ADD COLUMN remind_via TEXT;

CREATE TABLE expense (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
  category TEXT NOT NULL, note TEXT, spent_on TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);

CREATE TABLE loan (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  name TEXT NOT NULL, lender TEXT, kind TEXT NOT NULL,
  emi_paise INTEGER NOT NULL CHECK (typeof(emi_paise)='integer' AND emi_paise > 0),
  due_day INTEGER NOT NULL CHECK (due_day BETWEEN 1 AND 31), start_month TEXT NOT NULL, months INTEGER, note TEXT,
  closed_at INTEGER, version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);

CREATE TABLE loan_payment (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id),
  loan_id TEXT NOT NULL REFERENCES loan(id), period TEXT NOT NULL,
  amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
  paid_on TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER);

CREATE INDEX ix_expense_day ON expense(business_id, spent_on) WHERE deleted_at IS NULL;
CREATE INDEX ix_payment_loan ON loan_payment(loan_id, period) WHERE deleted_at IS NULL;
`;

const ROBUST_V4 = `
ALTER TABLE loan_payment ADD COLUMN due_paise INTEGER;
UPDATE loan_payment SET due_paise = (SELECT emi_paise FROM loan WHERE loan.id = loan_id);

-- Sync bookkeeping is kept per account, so switching accounts forgets nothing.
CREATE TABLE sync_state_v4 (owner TEXT NOT NULL, entity TEXT NOT NULL, id TEXT NOT NULL, rev INTEGER NOT NULL,
  snapshot TEXT NOT NULL, PRIMARY KEY (owner, entity, id));
INSERT INTO sync_state_v4 (owner, entity, id, rev, snapshot)
  SELECT COALESCE((SELECT json_extract(value, '$') FROM setting WHERE key = 'syncOwner'), ''), entity, id, rev, snapshot FROM sync_state;
DROP TABLE sync_state;
ALTER TABLE sync_state_v4 RENAME TO sync_state;
`;

export const MIGRATIONS = [`${TABLES_V1}\n${CREATE_TRIGGERS}`, SYNC_V2, MONEY_V3, ROBUST_V4];

export async function migrate(db) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync('PRAGMA user_version');
  for (let version = row.user_version; version < MIGRATIONS.length; version += 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
