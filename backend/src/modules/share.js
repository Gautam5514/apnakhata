/** Read-only statement links a shop can send to a customer. */
import { Router } from 'express';
import { z } from 'zod';

import { newId, newToken, sha256 } from '../lib/crypto.js';
import { notFound } from '../lib/errors.js';
import { escapeHtml, formatINR } from '../lib/ledger.js';
import { parse } from '../lib/validate.js';
import { requireRole } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { findParty, listEntries } from './reports.js';

const createBody = z.object({ days: z.number().int().min(1).max(90).default(30), lang: z.enum(['en', 'hi']).default('en') });

const WORDS = {
  en: { title: 'Account statement', due: 'You need to pay', credit: 'Paid in advance', settled: 'Settled', date: 'Date', gave: 'Given to you', got: 'Received from you', balance: 'Balance', note: 'This page is read-only. Contact the business if something looks wrong.' },
  hi: { title: 'खाता विवरण', due: 'आपको देना है', credit: 'पहले से जमा', settled: 'हिसाब बराबर', date: 'तारीख़', gave: 'आपको दिया', got: 'आपसे मिला', balance: 'बाक़ी', note: 'यह पेज सिर्फ़ पढ़ने के लिए है। कुछ ग़लत लगे तो दुकान से बात करें।' },
};

/** Written from the customer's side: a positive balance is what they owe. */
function page({ lang, business, party, entries }) {
  const w = WORDS[lang];
  const balance = entries.at(-1)?.running_paise ?? 0;
  const label = balance > 0 ? w.due : balance < 0 ? w.credit : w.settled;
  const day = new Intl.DateTimeFormat(`${lang}-IN`, { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });
  const rows = [...entries].reverse().map((e) => `<tr><td><span class="d">${day.format(new Date(`${e.entry_date}T00:00:00Z`))}</span>${e.note ? `<br>${escapeHtml(e.note)}` : ''}</td>
    <td class="n gave">${e.direction === 'GAVE' ? formatINR(e.amount_paise) : ''}</td>
    <td class="n got">${e.direction === 'GOT' ? formatINR(e.amount_paise) : ''}</td>
    <td class="n">${formatINR(e.running_paise)}</td></tr>`).join('');
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${w.title}</title><style>
body{font-family:system-ui,'Noto Sans Devanagari',sans-serif;background:#F7F5F0;color:#1B1A22;margin:0;padding:16px}
main{max-width:640px;margin:0 auto}.d{white-space:nowrap;color:#514E5C}td{overflow-wrap:anywhere;vertical-align:top}.card{background:#fff;border:1px solid #E4E0D8;border-radius:16px;padding:20px;margin-bottom:12px}.wrap{padding:8px 12px}
h1{font-size:20px;color:#3B2F6B;margin:0}.muted{color:#686473;font-size:13px}.big{font-size:34px;font-weight:700}
.wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:8px 4px;border-bottom:1px solid #E4E0D8;text-align:left}
.n{text-align:right;white-space:nowrap}.gave{color:#A93C0C}.got{color:#00695C}</style></head><body><main>
<div class="card"><h1>${escapeHtml(business.name)}</h1><div class="muted">${w.title} · ${escapeHtml(party.name)}</div></div>
<div class="card"><div class="muted">${label}</div><div class="big">${formatINR(Math.abs(balance))}</div></div>
<div class="card wrap"><table><thead><tr><th>${w.date}</th><th class="n">${w.gave}</th><th class="n">${w.got}</th><th class="n">${w.balance}</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="muted">${w.note}</p></main></body></html>`;
}

/** Public, no sign-in. Mounted at /s. */
export function publicShareRoutes({ db, config }) {
  const router = Router();
  router.get('/:token', rateLimit({ max: config.rateLimits.share, windowMs: config.rateLimits.windowMs }), (req, res) => {
    const link = db.get(
      'SELECT * FROM share_link WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > ?', sha256(req.params.token), Date.now(),
    );
    const party = link && db.get('SELECT * FROM party WHERE id = ? AND business_id = ? AND deleted_at IS NULL', link.party_id, link.business_id);
    const business = party && db.get('SELECT * FROM business WHERE id = ? AND deleted_at IS NULL', link.business_id);
    res.set({
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex, nofollow',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
    });
    if (!business) return res.status(404).type('html').send('<!doctype html><meta charset="utf-8"><title>Not available</title><p>This link is not available.</p>');
    db.run('UPDATE share_link SET views = views + 1, last_viewed_at = ? WHERE id = ?', Date.now(), link.id);
    return res.type('html').send(page({ lang: link.lang, business, party, entries: listEntries(db, party.id) }));
  });
  return router;
}

/** Mounted at /v1/books. */
export function shareRoutes({ db, config }) {
  const router = Router();

  router.post('/:bookId/parties/:partyId/share-links', requireRole(db, 'editor'), (req, res) => {
    const { days, lang } = parse(createBody, req.body);
    const party = findParty(db, req.params.bookId, req.params.partyId);
    const token = newToken();
    const id = newId();
    const now = Date.now();
    const expiresAt = now + days * 86_400_000;
    db.run(
      'INSERT INTO share_link (id, business_id, party_id, token_hash, lang, created_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      id, req.params.bookId, party.id, sha256(token), lang, req.userId, now, expiresAt,
    );
    // The token is shown only now; only its hash is stored.
    res.status(201).json({ id, url: `${config.publicUrl}/s/${token}`, expiresAt });
  });

  router.get('/:bookId/share-links', requireRole(db, 'viewer'), (req, res) => {
    res.json({
      links: db.all(
        `SELECT id, party_id, created_at, expires_at, views, last_viewed_at FROM share_link
         WHERE business_id = ? AND revoked_at IS NULL AND expires_at > ? ORDER BY created_at DESC`,
        req.params.bookId, Date.now(),
      ),
    });
  });

  router.delete('/:bookId/share-links/:linkId', requireRole(db, 'editor'), (req, res) => {
    const { changes } = db.run(
      'UPDATE share_link SET revoked_at = ? WHERE id = ? AND business_id = ? AND revoked_at IS NULL',
      Date.now(), req.params.linkId, req.params.bookId,
    );
    if (!changes) throw notFound('Link not found');
    res.status(204).end();
  });

  return router;
}
