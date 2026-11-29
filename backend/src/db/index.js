/** Thin wrapper over Node's built-in SQLite. All statements are parameterised. */
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { MIGRATIONS } from './migrations.js';

export function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const raw = new DatabaseSync(path);
  raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA secure_delete = ON;');

  const statements = new Map();
  const prepare = (sql) => {
    if (!statements.has(sql)) statements.set(sql, raw.prepare(sql));
    return statements.get(sql);
  };
  let depth = 0;

  const db = {
    exec: (sql) => raw.exec(sql),
    run: (sql, ...args) => prepare(sql).run(...args),
    get: (sql, ...args) => {
      const row = prepare(sql).get(...args);
      return row ? { ...row } : null;
    },
    all: (sql, ...args) => prepare(sql).all(...args).map((row) => ({ ...row })),
    /** Synchronous transaction; nests with savepoints. `task` must not await. */
    transaction(task) {
      const nested = depth > 0;
      const name = `s${depth}`;
      raw.exec(nested ? `SAVEPOINT ${name}` : 'BEGIN IMMEDIATE');
      depth += 1;
      try {
        const result = task();
        raw.exec(nested ? `RELEASE ${name}` : 'COMMIT');
        return result;
      } catch (error) {
        try {
          raw.exec(nested ? `ROLLBACK TO ${name}; RELEASE ${name}` : 'ROLLBACK');
        } catch {
          // SQLite already rolled back (for example on a full disk); keep the first error.
        }
        throw error;
      } finally {
        depth -= 1;
      }
    },
    nextSeq: () => db.get("UPDATE counter SET value = value + 1 WHERE name = 'seq' RETURNING value").value,
    serverId: () => db.get("SELECT value FROM server_info WHERE key = 'id'").value,
    /** Adds one to a per-day counter and returns the new value. */
    countToday: (name, day) =>
      db.get(
        'INSERT INTO daily_count (name, day, value) VALUES (?, ?, 1) ON CONFLICT(name, day) DO UPDATE SET value = value + 1 RETURNING value',
        name, day,
      ).value,
    /** Consistent copy of the live database. */
    backupTo: (file) => raw.prepare('VACUUM INTO ?').run(file),
    close: () => raw.close(),
  };

  const current = db.get('PRAGMA user_version').user_version;
  for (let version = current; version < MIGRATIONS.length; version += 1) {
    const step = MIGRATIONS[version];
    const rebuild = typeof step !== 'string' && step.rebuild;
    // With foreign keys on, dropping the old table would cascade into every table that points at it.
    if (rebuild) raw.exec('PRAGMA foreign_keys = OFF');
    try {
      db.transaction(() => {
        raw.exec(typeof step === 'string' ? step : step.sql);
        if (rebuild && raw.prepare('PRAGMA foreign_key_check').all().length) throw new Error(`Migration ${version + 1} broke a reference`);
        raw.exec(`PRAGMA user_version = ${version + 1}`);
      });
    } finally {
      if (rebuild) raw.exec('PRAGMA foreign_keys = ON');
    }
  }
  return db;
}
