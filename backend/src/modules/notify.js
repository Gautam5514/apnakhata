/**
 * What people are told about while the app is closed, in the language their phone registered with.
 * Sending never delays or fails the request that caused it.
 */
import { formatINR } from '../lib/ledger.js';

const TEXT = {
  en: {
    entry: (v) => `${v.who} added: ${v.amount} ${v.direction === 'GAVE' ? 'given to' : 'received from'} ${v.party}`,
    entries: (v) => `${v.who} added ${v.count} entries`,
    invite: (v) => `${v.who} invited you to ${v.book}`,
    joined: (v) => `${v.who} joined ${v.book}`,
    reminder: (v) => `Reminder sent to ${v.party} for ${v.amount}`,
  },
  hi: {
    entry: (v) => (v.direction === 'GAVE' ? `${v.who} ने जोड़ा: ${v.party} को ${v.amount} दिए` : `${v.who} ने जोड़ा: ${v.party} से ${v.amount} मिले`),
    entries: (v) => `${v.who} ने ${v.count} एंट्री जोड़ीं`,
    invite: (v) => `${v.who} ने आपको ${v.book} में बुलाया`,
    joined: (v) => `${v.who} ${v.book} से जुड़े`,
    reminder: (v) => `${v.party} को ${v.amount} की याद भेजी गई`,
  },
};

// Names are typed by other people; keep them to one short line.
const clean = (value) => Array.from(String(value ?? '').replace(/\s+/g, ' ').trim()).slice(0, 40).join('');

/** How a person appears to others: their name, else their number, else their Google address. */
export function displayName(db, userId) {
  const user = db.get('SELECT name, phone, email FROM user WHERE id = ?', userId);
  return clean(user?.name || (user?.phone ? `+${user.phone}` : user?.email) || 'Someone');
}

/**
 * Sends one notification to every phone of `userIds`. `values` fill the sentence;
 * `data` travels with it so a tap opens the right screen. The promise never rejects.
 */
export function notify({ db, push, logger }, userIds, kind, values, data = {}) {
  const ids = [...new Set(userIds)].filter(Boolean);
  if (!push?.available || !ids.length) return Promise.resolve();
  const devices = db.all(`SELECT token, lang FROM device WHERE user_id IN (${ids.map(() => '?').join(', ')})`, ...ids);
  const filled = {
    ...values,
    who: clean(values.who), party: clean(values.party), book: clean(values.book),
    amount: values.amountPaise === undefined ? undefined : formatINR(values.amountPaise),
  };
  return Promise.all(devices.map(async ({ token, lang }) => {
    try {
      const message = { title: filled.book || 'Saakh', body: (TEXT[lang] || TEXT.en)[kind](filled), data: { kind, ...data } };
      if ((await push.send(token, message)) === 'gone') db.run('DELETE FROM device WHERE token = ?', token);
    } catch (error) {
      logger.error('Push not sent:', error.message);
    }
  }));
}

/** Tells the other members of each book about entries someone has just added. */
export function notifyNewEntries(deps, userId, created) {
  const { db } = deps;
  const byBook = new Map();
  for (const row of created) byBook.set(row.business_id, [...(byBook.get(row.business_id) || []), row]);
  const sends = [];
  for (const [bookId, entries] of byBook) {
    const others = db.all('SELECT user_id FROM membership WHERE business_id = ? AND user_id != ?', bookId, userId).map((m) => m.user_id);
    if (!others.length) continue;
    const book = db.get('SELECT name FROM business WHERE id = ?', bookId)?.name;
    const who = displayName(db, userId);
    if (entries.length > 1) {
      sends.push(notify(deps, others, 'entries', { who, book, count: entries.length }, { bookId, path: '/' }));
      continue;
    }
    const [entry] = entries;
    const party = db.get('SELECT name FROM party WHERE id = ?', entry.party_id)?.name;
    sends.push(notify(
      deps, others, 'entry', { who, book, party, direction: entry.direction, amountPaise: entry.amount_paise },
      { bookId, partyId: entry.party_id, path: `/party/${entry.party_id}` },
    ));
  }
  return Promise.all(sends);
}
