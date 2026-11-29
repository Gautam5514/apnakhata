/**
 * Numbered migrations tracked with PRAGMA user_version. Never edit a shipped step.
 * A step is SQL, or `{ rebuild: true, sql }` when it replaces a table that others reference.
 */
export const MIGRATIONS = [
  `
  CREATE TABLE user (id TEXT PRIMARY KEY, phone TEXT NOT NULL UNIQUE, name TEXT, created_at INTEGER NOT NULL);

  CREATE TABLE otp_challenge (phone TEXT PRIMARY KEY, code_hash TEXT, expires_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0, last_sent_at INTEGER NOT NULL, window_started_at INTEGER NOT NULL,
    sends INTEGER NOT NULL);

  CREATE TABLE session (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE, device TEXT, created_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL);

  CREATE TABLE counter (name TEXT PRIMARY KEY, value INTEGER NOT NULL);
  INSERT INTO counter VALUES ('seq', 0);

  -- rev changes only when content changes (conflict detection);
  -- server_seq also moves when a row must be sent again (pull cursor).
  CREATE TABLE business (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    name TEXT NOT NULL, phone TEXT, address TEXT, upi_vpa TEXT, auto_reminders INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER,
    rev INTEGER NOT NULL, server_seq INTEGER NOT NULL);

  CREATE TABLE membership (business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('owner','editor','viewer')), created_at INTEGER NOT NULL,
    PRIMARY KEY (business_id, user_id));

  CREATE TABLE invite (business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE, phone TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('editor','viewer')), created_at INTEGER NOT NULL,
    PRIMARY KEY (business_id, phone));

  CREATE TABLE party (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('CUSTOMER','SUPPLIER')), name TEXT NOT NULL, phone TEXT, address TEXT,
    reminder_lang TEXT, version INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
    archived_at INTEGER, deleted_at INTEGER, rev INTEGER NOT NULL, server_seq INTEGER NOT NULL);

  CREATE TABLE txn (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE,
    party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE,
    direction TEXT NOT NULL CHECK (direction IN ('GAVE','GOT')),
    amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
    entry_date TEXT NOT NULL, note TEXT, is_opening INTEGER NOT NULL, version INTEGER NOT NULL,
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER,
    rev INTEGER NOT NULL, server_seq INTEGER NOT NULL);

  CREATE TABLE cashbook_entry (id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE,
    direction TEXT NOT NULL CHECK (direction IN ('IN','OUT')),
    amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
    mode TEXT NOT NULL CHECK (mode IN ('CASH','ONLINE')), note TEXT, entry_date TEXT NOT NULL,
    source_txn_id TEXT REFERENCES txn(id) ON DELETE SET NULL, version INTEGER NOT NULL,
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER,
    rev INTEGER NOT NULL, server_seq INTEGER NOT NULL);

  CREATE TABLE reminder (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE,
    party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE, due_date TEXT,
    channel TEXT CHECK (channel IN ('WHATSAPP','SMS','SHARE','LOCAL')),
    status TEXT NOT NULL CHECK (status IN ('SCHEDULED','OPENED','DONE','CANCELLED')),
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER,
    rev INTEGER NOT NULL, server_seq INTEGER NOT NULL);

  CREATE TABLE audit_log (seq INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE, user_id TEXT, entity TEXT NOT NULL,
    entity_id TEXT NOT NULL, action TEXT NOT NULL, before_json TEXT, after_json TEXT, at INTEGER NOT NULL);

  CREATE TABLE share_link (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE,
    party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE, token_hash TEXT NOT NULL UNIQUE,
    lang TEXT NOT NULL, created_by TEXT, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
    revoked_at INTEGER, views INTEGER NOT NULL DEFAULT 0, last_viewed_at INTEGER);

  CREATE TABLE attachment (txn_id TEXT PRIMARY KEY REFERENCES txn(id) ON DELETE CASCADE,
    business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE, file_name TEXT NOT NULL,
    mime TEXT NOT NULL, size INTEGER NOT NULL, created_at INTEGER NOT NULL);

  CREATE TABLE sms_log (party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE, due_date TEXT NOT NULL,
    status TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (party_id, due_date));

  CREATE INDEX ix_session_user ON session(user_id);
  CREATE INDEX ix_member_user ON membership(user_id);
  CREATE INDEX ix_business_seq ON business(server_seq);
  CREATE INDEX ix_party_seq ON party(business_id, server_seq);
  CREATE INDEX ix_txn_seq ON txn(business_id, server_seq);
  CREATE INDEX ix_txn_party ON txn(party_id, entry_date, created_at);
  CREATE INDEX ix_cash_seq ON cashbook_entry(business_id, server_seq);
  CREATE INDEX ix_cash_day ON cashbook_entry(business_id, entry_date);
  CREATE INDEX ix_reminder_seq ON reminder(business_id, server_seq);
  CREATE UNIQUE INDEX ux_cash_source ON cashbook_entry(source_txn_id)
    WHERE source_txn_id IS NOT NULL AND deleted_at IS NULL;
  CREATE UNIQUE INDEX ux_due ON reminder(party_id) WHERE status = 'SCHEDULED' AND deleted_at IS NULL;
  `,
  `
  ALTER TABLE party ADD COLUMN email TEXT;
  ALTER TABLE party ADD COLUMN remind_every INTEGER;
  ALTER TABLE party ADD COLUMN remind_from TEXT;
  ALTER TABLE party ADD COLUMN remind_via TEXT;

  CREATE TABLE expense (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE,
    amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
    category TEXT NOT NULL, note TEXT, spent_on TEXT NOT NULL, version INTEGER NOT NULL,
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER,
    rev INTEGER NOT NULL, server_seq INTEGER NOT NULL);

  CREATE TABLE loan (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE,
    name TEXT NOT NULL, lender TEXT, kind TEXT NOT NULL,
    emi_paise INTEGER NOT NULL CHECK (typeof(emi_paise)='integer' AND emi_paise > 0),
    due_day INTEGER NOT NULL CHECK (due_day BETWEEN 1 AND 31), start_month TEXT NOT NULL, months INTEGER, note TEXT,
    closed_at INTEGER, version INTEGER NOT NULL,
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER,
    rev INTEGER NOT NULL, server_seq INTEGER NOT NULL);

  CREATE TABLE loan_payment (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES business(id) ON DELETE CASCADE,
    loan_id TEXT NOT NULL REFERENCES loan(id) ON DELETE CASCADE, period TEXT NOT NULL,
    amount_paise INTEGER NOT NULL CHECK (typeof(amount_paise)='integer' AND amount_paise > 0),
    paid_on TEXT NOT NULL, version INTEGER NOT NULL,
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER,
    rev INTEGER NOT NULL, server_seq INTEGER NOT NULL);

  -- One row per message; the unique key means a day is never sent twice.
  CREATE TABLE reminder_send (id INTEGER PRIMARY KEY AUTOINCREMENT,
    party_id TEXT NOT NULL REFERENCES party(id) ON DELETE CASCADE, owner_id TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('SMS','EMAIL')), recipient_hash TEXT NOT NULL, rule_from TEXT,
    sent_on TEXT NOT NULL, status TEXT NOT NULL, at INTEGER NOT NULL,
    UNIQUE (party_id, channel, sent_on));

  DROP TABLE sms_log;

  CREATE INDEX ix_expense_seq ON expense(business_id, server_seq);
  CREATE INDEX ix_loan_seq ON loan(business_id, server_seq);
  CREATE INDEX ix_payment_seq ON loan_payment(business_id, server_seq);
  CREATE INDEX ix_send_owner ON reminder_send(owner_id, sent_on);
  CREATE INDEX ix_send_recipient ON reminder_send(recipient_hash, sent_on);
  `,
  `
  -- Which device wrote the current revision, and from which revision.
  ALTER TABLE business ADD COLUMN writer TEXT;
  ALTER TABLE business ADD COLUMN writer_base INTEGER;
  ALTER TABLE party ADD COLUMN writer TEXT;
  ALTER TABLE party ADD COLUMN writer_base INTEGER;
  ALTER TABLE txn ADD COLUMN writer TEXT;
  ALTER TABLE txn ADD COLUMN writer_base INTEGER;
  ALTER TABLE cashbook_entry ADD COLUMN writer TEXT;
  ALTER TABLE cashbook_entry ADD COLUMN writer_base INTEGER;
  ALTER TABLE reminder ADD COLUMN writer TEXT;
  ALTER TABLE reminder ADD COLUMN writer_base INTEGER;
  ALTER TABLE expense ADD COLUMN writer TEXT;
  ALTER TABLE expense ADD COLUMN writer_base INTEGER;
  ALTER TABLE loan ADD COLUMN writer TEXT;
  ALTER TABLE loan ADD COLUMN writer_base INTEGER;
  ALTER TABLE loan_payment ADD COLUMN writer TEXT;
  ALTER TABLE loan_payment ADD COLUMN writer_base INTEGER;

  ALTER TABLE loan_payment ADD COLUMN due_paise INTEGER;

  -- Stable identity, so a phone recognises this server at a new address.
  CREATE TABLE server_info (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  INSERT INTO server_info VALUES ('id', lower(hex(randomblob(16))));

  -- The send log must outlive deleted accounts, or deleting one resets every limit.
  CREATE TABLE reminder_send_new (id INTEGER PRIMARY KEY AUTOINCREMENT, party_id TEXT NOT NULL, owner_key TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('SMS','EMAIL')), recipient_hash TEXT NOT NULL, rule_from TEXT,
    manual INTEGER NOT NULL DEFAULT 0, sent_on TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 1,
    at INTEGER NOT NULL, UNIQUE (party_id, channel, sent_on));
  INSERT INTO reminder_send_new (id, party_id, owner_key, channel, recipient_hash, rule_from, sent_on, status, at)
    SELECT id, party_id, owner_id, channel, recipient_hash, rule_from, sent_on, status, at FROM reminder_send;
  DROP TABLE reminder_send;
  ALTER TABLE reminder_send_new RENAME TO reminder_send;
  CREATE INDEX ix_send_owner ON reminder_send(owner_key, sent_on);
  CREATE INDEX ix_send_recipient ON reminder_send(recipient_hash, sent_on);

  -- People who asked a sender to stop, and the links that let them ask.
  CREATE TABLE optout_link (token_hash TEXT PRIMARY KEY, owner_key TEXT NOT NULL, recipient_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL);
  CREATE TABLE optout (owner_key TEXT NOT NULL, recipient_hash TEXT NOT NULL, at INTEGER NOT NULL,
    PRIMARY KEY (owner_key, recipient_hash));

  CREATE TABLE daily_count (name TEXT NOT NULL, day TEXT NOT NULL, value INTEGER NOT NULL, PRIMARY KEY (name, day));
  `,
  {
    // Google accounts have no phone number, so the column can no longer be required.
    // Rebuilding a table other tables point at needs foreign keys off for the duration.
    rebuild: true,
    sql: `
    CREATE TABLE user_new (id TEXT PRIMARY KEY, phone TEXT UNIQUE, name TEXT, created_at INTEGER NOT NULL,
      email TEXT, google_uid TEXT UNIQUE, CHECK (phone IS NOT NULL OR google_uid IS NOT NULL));
    INSERT INTO user_new (id, phone, name, created_at) SELECT id, phone, name, created_at FROM user;
    DROP TABLE user;
    ALTER TABLE user_new RENAME TO user;
    `,
  },
  `
  -- One row per signed-in phone that wants push notifications. It goes when the session does.
  CREATE TABLE device (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL UNIQUE REFERENCES session(id) ON DELETE CASCADE, platform TEXT NOT NULL,
    lang TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
  CREATE INDEX ix_device_user ON device(user_id);
  `,
];
