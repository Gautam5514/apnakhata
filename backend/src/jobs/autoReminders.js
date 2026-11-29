/**
 * Sends the reminders people have switched on, while money is still owed.
 * The operator must enable it with AUTO_REMINDERS=true.
 *
 * - A missed day (server off) is sent at the next run.
 * - A failed send is retried on later runs, three attempts a day.
 * - Manual sends space out repeats but do not use up a rule's allowance.
 */
import { localParts } from '../lib/time.js';
import { notify } from '../modules/notify.js';
import { balanceOf, sendReminder, settleInterrupted } from '../modules/remind.js';

export const SEND_HOURS = { from: 10, to: 19 };
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
// 'unknown' (interrupted) counts as sent, so nothing is ever repeated by mistake.
const DONE = "('sent','unknown','sending')";

function isDue(db, config, provider, rule, channel, today) {
  // Test sends stop counting once a real provider is connected.
  const done = provider.test ? "('sent','unknown','sending','test')" : DONE;
  const automatic = db.get(
    `SELECT COUNT(*) AS c FROM reminder_send WHERE party_id = ? AND channel = ? AND rule_from = ? AND manual = 0 AND status IN ${done}`,
    rule.id, channel, rule.remind_from,
  ).c;
  if (automatic >= (rule.remind_every === 0 ? 1 : config.reminders.maxPerRule)) return false;
  const last = db.get(
    `SELECT MAX(sent_on) AS day FROM reminder_send WHERE party_id = ? AND channel = ? AND sent_on >= ? AND status IN ${done}`,
    rule.id, channel, rule.remind_from,
  ).day;
  if (!last) return true;
  return rule.remind_every > 0 && daysBetween(last, today) >= rule.remind_every;
}

/** The owner hears that a reminder really went out, since it happened without them. */
function tellOwner(deps, partyId) {
  const party = deps.db.get(
    'SELECT p.name, b.id AS book_id, b.name AS book, b.owner_id FROM party p JOIN business b ON b.id = p.business_id WHERE p.id = ?', partyId,
  );
  if (!party) return;
  notify(
    deps, [party.owner_id], 'reminder', { party: party.name, book: party.book, amountPaise: balanceOf(deps.db, partyId) },
    { bookId: party.book_id, partyId, path: `/party/${partyId}` },
  );
}

/**
 * @param {string} today local date
 * @param {() => boolean} [mayContinue] checked before every send
 */
export async function runAutoReminders(deps, today, mayContinue = () => true) {
  const { db, config, sms, mailer, logger } = deps;
  settleInterrupted(db);
  const rules = db.all(
    `SELECT p.id, p.remind_every, p.remind_from, p.remind_via FROM party p JOIN business b ON b.id = p.business_id
     WHERE p.remind_every IS NOT NULL AND p.remind_from <= ? AND p.deleted_at IS NULL AND p.archived_at IS NULL
       AND b.deleted_at IS NULL`,
    today,
  );
  let delivered = 0;
  for (const rule of rules) {
    const channels = rule.remind_via === 'BOTH' ? ['SMS', 'EMAIL'] : [rule.remind_via || 'SMS'];
    for (const channel of channels) {
      if (!mayContinue()) return delivered;
      // One broken account must not stop everyone else's reminders.
      try {
        if (!isDue(db, config, channel === 'SMS' ? sms : mailer, rule, channel, today)) continue;
        const result = await sendReminder(deps, rule.id, channel, today);
        if (result === 'sent' || result === 'test') delivered += 1;
        if (result === 'sent') tellOwner(deps, rule.id);
      } catch (error) {
        logger.error('Reminder skipped:', error.message);
      }
    }
  }
  return delivered;
}

/**
 * Runs every 15 minutes within sending hours. Runs never overlap, and `stop()`
 * waits for the message in flight.
 */
export function scheduleReminders(deps, { intervalMs = 15 * 60_000, now = () => new Date() } = {}) {
  const state = { lastRunAt: null, stopped: false, current: null };
  deps.jobs = state;
  const withinHours = (date) => {
    const parts = localParts(deps.config.timezone, now());
    return !state.stopped && parts.date === date && parts.hour >= SEND_HOURS.from && parts.hour < SEND_HOURS.to;
  };
  const run = () => {
    if (state.current || state.stopped) return state.current;
    const { date } = localParts(deps.config.timezone, now());
    state.current = (async () => {
      try {
        if (withinHours(date)) await runAutoReminders(deps, date, () => withinHours(date));
        state.lastRunAt = Date.now();
      } catch (error) {
        deps.logger.error('Reminder job failed:', error);
      } finally {
        state.current = null;
      }
    })();
    return state.current;
  };
  const timer = setInterval(run, intervalMs);
  timer.unref();
  run();
  return async () => {
    state.stopped = true;
    clearInterval(timer);
    await state.current;
  };
}
