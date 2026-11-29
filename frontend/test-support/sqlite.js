/** The slice of the expo-sqlite API the app uses, on Node's built-in SQLite (tests only). */
const { DatabaseSync } = require('node:sqlite');

export function openDb() {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON');
  return {
    execAsync: async (sql) => raw.exec(sql),
    runAsync: async (sql, args = []) => raw.prepare(sql).run(...args),
    getAllAsync: async (sql, args = []) => raw.prepare(sql).all(...args).map((r) => ({ ...r })),
    getFirstAsync: async (sql, args = []) => {
      const row = raw.prepare(sql).get(...args);
      return row ? { ...row } : null;
    },
    async withTransactionAsync(task) {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (error) {
        raw.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
