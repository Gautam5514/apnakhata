/** Daily upkeep: removes expired data and keeps rotating database backups. */
import { chmodSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { localParts } from '../lib/time.js';

const DAY = 86_400_000;

export function cleanUp(db, now = Date.now()) {
  db.transaction(() => {
    db.run('DELETE FROM session WHERE expires_at <= ?', now);
    db.run('DELETE FROM otp_challenge WHERE expires_at <= ? AND window_started_at <= ?', now - DAY, now - DAY);
    db.run('DELETE FROM share_link WHERE expires_at <= ?', now - 30 * DAY);
    db.run('DELETE FROM reminder_send WHERE at <= ?', now - 400 * DAY);
    db.run('DELETE FROM optout_link WHERE created_at <= ?', now - 400 * DAY);
    db.run('DELETE FROM daily_count WHERE day < ?', new Date(now - 7 * DAY).toISOString().slice(0, 10));
  });
}

/** One backup per local day, written whole or not at all. Returns its path or null. */
export function backUp(db, config, now = new Date()) {
  if (!config.backupDir || config.databasePath === ':memory:') return null;
  mkdirSync(config.backupDir, { recursive: true, mode: 0o700 });
  const name = `saakh-${localParts(config.timezone, now).date}.db`;
  const existing = () => readdirSync(config.backupDir).filter((f) => /^saakh-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
  if (existing().includes(name)) return null;
  const target = join(config.backupDir, name);
  const partial = `${target}.partial`;
  rmSync(partial, { force: true });
  db.backupTo(partial);
  chmodSync(partial, 0o600);
  renameSync(partial, target);
  for (const old of existing().slice(0, -config.backupsToKeep)) rmSync(join(config.backupDir, old), { force: true });
  return target;
}

export function scheduleHousekeeping({ db, config, logger }) {
  const run = () => {
    for (const [label, task] of [['Clean-up', () => cleanUp(db)], ['Backup', () => backUp(db, config)]]) {
      try {
        task();
      } catch (error) {
        logger.error(`${label} failed:`, error.message);
      }
    }
  };
  const timer = setInterval(run, 60 * 60_000);
  timer.unref();
  run();
  return () => clearInterval(timer);
}
