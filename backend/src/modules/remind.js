/**
 * Reminders to someone who owes money. The wording is fixed so the service cannot
 * be used to send arbitrary messages, sends are capped per sender and recipient,
 * and every message carries a link that stops further messages from that sender.
 */
import { Router } from 'express';
import { z } from 'zod';

import { newToken, sha256 } from '../lib/crypto.js';
import { ApiError, badRequest } from '../lib/errors.js';
import { escapeHtml, formatINR } from '../lib/ledger.js';
import { localParts } from '../lib/time.js';
import { countryAllowed, normalisePhone, parse } from '../lib/validate.js';
import { requireRole } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { findParty, listEntries } from './reports.js';

export const MAX_ATTEMPTS = 3;
const SEND_TIMEOUT_MS = 30_000;

// Keep the body in step with the app preview (frontend/src/domain/reminderMessage.js).
const TEXT = {
  en: {
    subject: (v) => `Payment reminder from ${v.from}`,
    body: (v) => `Hi ${v.name}, this is a reminder from ${v.from}: ${v.amount} that you took is still pending. Please pay when you can.`,
    footer: (v) => `Sent through Saakh for ${v.sender}.${v.stop ? ` Stop these messages: ${v.stop}` : ''}`,
  },
  hi: {
    subject: (v) => `${v.from} की तरफ़ से भुगतान की याद`,
    body: (v) => `${v.name} जी, ${v.from} की तरफ़ से याद दिलाना: आपके लिए हुए ${v.amount} अभी बाक़ी हैं। कृपया जल्द चुका दें।`,
    footer: (v) => `Saakh से ${v.sender} के लिए भेजा गया।${v.stop ? ` ये संदेश बंद करें: ${v.stop}` : ''}`,
  },
};

// Words that a phone or mail app would turn into a link. Initials such as "M.K." pass.
const LINKISH = [
  /[\p{L}\p{M}\p{N}-]{2,}\.[\p{L}\p{M}]{2,}/u,
  /[\p{L}\p{N}-]\.(com|net|org|info|xyz|top|app|biz|online|site|co|in|io|ly|me)(?![\p{L}])/iu,
  /\p{N}+(\.\p{N}+){2,}/u,
  /^(https?|www)\b/i,
];

/**
 * Names are typed by users and end up in someone else's inbox, so only plain
 * words survive: no web or IP addresses, phone numbers, symbols or new lines.
 */
export function plainName(value) {
  let text = String(value || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} &'.,()-]/gu, ' ');
  text = text
    .split(/\s+/)
    .filter((word) => !LINKISH.some((pattern) => pattern.test(word)))
    .join(' ');
  if ((text.match(/\p{N}/gu) || []).length >= 6) text = text.replace(/\p{N}/gu, '');
  return Array.from(text.replace(/\s+/g, ' ').trim()).slice(0, 40).join('');
}

/** Identifies a sender in the send log and opt-outs. It outlives the account, so limits survive a delete. */
const senderKey = (owner) => sha256(owner.phone ?? `google:${owner.google_uid}`);

export function buildReminder(lang, { name, from, amountPaise, senderPhone, senderEmail, stopUrl }) {
  const text = TEXT[lang] || TEXT.en;
  const values = { name: plainName(name), from: plainName(from), amount: formatINR(amountPaise), sender: senderPhone ? `+${senderPhone}` : senderEmail, stop: stopUrl };
  return { subject: text.subject(values), body: `${text.body(values)}\n${text.footer(values)}` };
}

export function addressFor(config, party, channel) {
  if (channel === 'SMS') {
    const number = normalisePhone(party.phone);
    return number && countryAllowed(config, number) ? number : '';
  }
  const email = String(party.email || '').trim().toLowerCase();
  return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(email) ? email : '';
}

export const balanceOf = (db, partyId) => listEntries(db, partyId).at(-1)?.running_paise ?? 0;

const withTimeout = (promise, ms) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out')), ms);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });

/**
 * Re-reads the account, claims today's slot, then sends. Returns 'sent', 'test',
 * 'failed', or why nothing was sent: 'not_owed', 'no_address', 'channel_off',
 * 'opted_out', 'rule_off', 'limit'.
 */
export async function sendReminder(deps, partyId, channel, today, { manual = false } = {}) {
  const { db, config, sms, mailer, logger } = deps;
  const provider = channel === 'SMS' ? sms : mailer;
  if (!provider.available) return 'channel_off';

  // Everything is read and claimed in one step, immediately before sending.
  const claim = db.transaction(() => {
    const party = db.get(
      `SELECT p.*, b.name AS book_name, u.phone AS owner_phone, u.email AS owner_email, u.google_uid AS owner_google FROM party p
       JOIN business b ON b.id = p.business_id JOIN user u ON u.id = b.owner_id
       WHERE p.id = ? AND p.deleted_at IS NULL AND b.deleted_at IS NULL`,
      partyId,
    );
    if (!party) return { stop: 'not_owed' };
    if (!manual && (party.remind_every === null || party.archived_at || !party.remind_from || party.remind_from > today)) {
      return { stop: 'rule_off' };
    }
    const balance = balanceOf(db, partyId);
    if (balance <= 0) return { stop: 'not_owed' };
    const address = addressFor(config, party, channel);
    if (!address) return { stop: 'no_address' };
    const ownerKey = senderKey({ phone: party.owner_phone, google_uid: party.owner_google });
    const recipient = sha256(address);
    if (db.get('SELECT 1 AS x FROM optout WHERE owner_key = ? AND recipient_hash = ?', ownerKey, recipient)) return { stop: 'opted_out' };

    const earlier = db.get(
      'SELECT id, status, attempts FROM reminder_send WHERE party_id = ? AND channel = ? AND sent_on = ?', partyId, channel, today,
    );
    if (earlier && (earlier.status !== 'failed' || earlier.attempts >= MAX_ATTEMPTS)) return { stop: 'limit' };
    const used = (column, value) =>
      db.get(`SELECT COUNT(*) AS c FROM reminder_send WHERE ${column} = ? AND sent_on = ? AND status != 'failed'`, value, today).c;
    const { perOwnerPerDay, perRecipientPerDay } = config.reminders;
    if (used('owner_key', ownerKey) >= perOwnerPerDay || used('recipient_hash', recipient) >= perRecipientPerDay) return { stop: 'limit' };

    let id = earlier?.id;
    if (earlier) {
      db.run(
        `UPDATE reminder_send SET status = 'sending', attempts = attempts + 1, recipient_hash = ?, manual = ?, rule_from = ?, at = ? WHERE id = ?`,
        recipient, manual ? 1 : 0, manual ? null : party.remind_from, Date.now(), id,
      );
    } else {
      id = db.run(
        `INSERT INTO reminder_send (party_id, owner_key, channel, recipient_hash, rule_from, manual, sent_on, status, at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'sending', ?)`,
        partyId, ownerKey, channel, recipient, manual ? null : party.remind_from, manual ? 1 : 0, today, Date.now(),
      ).lastInsertRowid;
    }
    const token = newToken();
    db.run('INSERT INTO optout_link (token_hash, owner_key, recipient_hash, created_at) VALUES (?, ?, ?, ?)', sha256(token), ownerKey, recipient, Date.now());
    return { id, party, balance, address, stopUrl: `${config.publicUrl}/u/${token}` };
  });
  if (claim.stop) return claim.stop;

  const { party, balance, address, stopUrl, id } = claim;
  const message = buildReminder(party.reminder_lang || 'en', {
    name: party.name, from: party.book_name, amountPaise: balance, senderPhone: party.owner_phone, senderEmail: party.owner_email, stopUrl,
  });
  let status = provider.test ? 'test' : 'sent';
  try {
    await withTimeout(
      channel === 'SMS' ? sms.send(address, message.body) : mailer.send(address, message.subject, message.body),
      SEND_TIMEOUT_MS,
    );
  } catch (error) {
    status = 'failed';
    logger.error('Reminder failed:', error.message);
  }
  db.run('UPDATE reminder_send SET status = ? WHERE id = ?', status, id);
  return status;
}

/** A send interrupted by a crash may or may not have gone out: never repeat it. */
export const settleInterrupted = (db, olderThanMs = 10 * 60_000) =>
  db.run("UPDATE reminder_send SET status = 'unknown' WHERE status = 'sending' AND at < ?", Date.now() - olderThanMs).changes;

/** Public pages a recipient uses to stop messages. Mounted at /u. */
export function optoutRoutes({ db, config }) {
  const router = Router();
  const limit = rateLimit({ max: config.rateLimits.share, windowMs: config.rateLimits.windowMs });
  const find = (token) => db.get('SELECT * FROM optout_link WHERE token_hash = ?', sha256(token));
  const page = (res, status, body) =>
    res
      .status(status)
      .set({
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Robots-Tag': 'noindex, nofollow',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      })
      .type('html')
      .send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Saakh reminders</title>
<body style="font-family:system-ui,sans-serif;max-width:420px;margin:32px auto;padding:0 16px;line-height:1.5">${body}</body>`);

  // Opening the link only asks: mail scanners that follow links change nothing.
  router.get('/:token', limit, (req, res) => {
    if (!find(req.params.token)) return page(res, 404, '<p>This link is not available.</p>');
    return page(res, 200, `<h1>Stop reminders?</h1><p>You will no longer receive payment reminders from this sender through Saakh.<br>इस भेजने वाले के रिमाइंडर बंद हो जाएँगे।</p>
<form method="post" action="${escapeHtml(`/u/${encodeURIComponent(req.params.token)}`)}"><button style="font-size:16px;padding:12px 20px">Stop reminders / बंद करें</button></form>`);
  });

  router.post('/:token', limit, (req, res) => {
    const link = find(req.params.token);
    if (!link) return page(res, 404, '<p>This link is not available.</p>');
    db.run('INSERT OR IGNORE INTO optout (owner_key, recipient_hash, at) VALUES (?, ?, ?)', link.owner_key, link.recipient_hash, Date.now());
    return page(res, 200, '<h1>Done</h1><p>No more reminders from this sender. रिमाइंडर बंद कर दिए गए।</p>');
  });
  return router;
}

/** Mounted at /v1/books. */
export function reminderRoutes(deps) {
  const { db, config, sms, mailer } = deps;
  const router = Router();

  router.get('/:bookId/parties/:partyId/reminders', requireRole(db, 'viewer'), (req, res) => {
    const party = findParty(db, req.params.bookId, req.params.partyId);
    const owner = db.get('SELECT u.phone, u.google_uid FROM business b JOIN user u ON u.id = b.owner_id WHERE b.id = ?', req.params.bookId);
    const optedOut = ['SMS', 'EMAIL'].filter((channel) => {
      const address = addressFor(config, party, channel);
      return address && db.get('SELECT 1 AS x FROM optout WHERE owner_key = ? AND recipient_hash = ?', senderKey(owner), sha256(address));
    });
    res.json({
      automatic: config.autoReminders,
      lastRunAt: deps.jobs?.lastRunAt ?? null,
      optedOut,
      channels: { SMS: { available: sms.available, test: sms.test }, EMAIL: { available: mailer.available, test: mailer.test } },
      history: db.all('SELECT channel, sent_on, status FROM reminder_send WHERE party_id = ? ORDER BY sent_on DESC, id DESC LIMIT 20', party.id),
    });
  });

  router.post('/:bookId/parties/:partyId/remind', requireRole(db, 'editor'), async (req, res) => {
    const { channel } = parse(z.object({ channel: z.enum(['SMS', 'EMAIL']) }), req.body);
    const party = findParty(db, req.params.bookId, req.params.partyId);
    const result = await sendReminder(deps, party.id, channel, localParts(config.timezone).date, { manual: true });
    if (result === 'limit') throw new ApiError(429, 'reminder_limit', 'Already sent today, or the daily limit is reached');
    if (result === 'channel_off') throw new ApiError(409, 'channel_off', 'This channel is not set up on the server');
    if (result === 'opted_out') throw new ApiError(409, 'opted_out', 'This person asked not to receive reminders');
    if (result === 'not_owed') throw badRequest('Nothing is owed on this account');
    if (result === 'no_address') throw badRequest(channel === 'SMS' ? 'Add a mobile number first' : 'Add an email address first');
    if (result === 'failed') throw new ApiError(502, 'send_failed', 'The reminder could not be delivered');
    res.status(201).json({ status: result });
  });

  return router;
}
