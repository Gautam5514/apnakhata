import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/index.js';

/** A real server on a random port, with a fresh database and captured SMS. `services` replaces injected ones. */
export async function startServer(overrides = {}, services = {}) {
  const uploadDir = mkdtempSync(join(tmpdir(), 'saakh-test-'));
  const config = { ...loadConfig({ PUBLIC_URL: 'http://share.test' }), uploadDir, ...overrides };
  const db = openDatabase(':memory:');
  const outbox = [];
  const sms = { available: true, test: false, send: async (to, message) => outbox.push({ to, message }) };
  const emails = [];
  const mailer = { available: true, test: false, send: async (to, subject, text) => emails.push({ to, subject, text }) };
  const pushes = [];
  // Tokens ending in "gone" behave like a phone that removed the app.
  const push = { available: true, test: false, send: async (token, message) => (token.endsWith('gone') ? 'gone' : (pushes.push({ token, ...message }), 'sent')) };
  const logger = { info() {}, error() {} };
  const deps = { db, config, sms, mailer, push, logger, ...services };
  const server = await new Promise((resolve) => {
    const s = createApp(deps).listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  async function call(method, path, { token, body, headers, raw } = {}) {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...token && { authorization: `Bearer ${token}` },
        ...body && !raw && { 'content-type': 'application/json' },
        ...headers,
      },
      body: raw ?? (body ? JSON.stringify(body) : undefined),
    });
    const type = response.headers.get('content-type') || '';
    const data = type.includes('json') ? await response.json() : Buffer.from(await response.arrayBuffer());
    return { status: response.status, data, headers: response.headers };
  }

  async function signIn(phone) {
    // Tests sign the same number in repeatedly; skip the resend cooldown.
    db.run('DELETE FROM otp_challenge');
    await call('POST', '/v1/auth/otp/request', { body: { phone } });
    const code = outbox.at(-1).message.slice(0, 6);
    const { data } = await call('POST', '/v1/auth/otp/verify', { body: { phone, code } });
    return data;
  }

  return {
    ...deps, base, outbox, emails, pushes, call, signIn,
    async close() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      db.close();
      rmSync(uploadDir, { recursive: true, force: true });
    },
  };
}

const T = 1_700_000_000_000;
const stamps = { created_at: T, updated_at: T, deleted_at: null };

export const rows = {
  business: (id, extra) => ({ id, name: 'Shop', phone: null, address: null, upi_vpa: null, ...stamps, ...extra }),
  party: (id, business_id, extra) => ({ id, business_id, kind: 'CUSTOMER', name: 'Asha', phone: '9000000000', email: null, address: null, reminder_lang: null, remind_every: null, remind_from: null, remind_via: null, version: 1, archived_at: null, ...stamps, ...extra }),
  expense: (id, business_id, extra) => ({ id, business_id, amount_paise: 5000, category: 'FOOD', note: null, spent_on: '2026-11-02', version: 1, ...stamps, ...extra }),
  loan: (id, business_id, extra) => ({ id, business_id, name: 'Bike', lender: null, kind: 'VEHICLE', emi_paise: 325000, due_day: 5, start_month: '2026-11', months: 18, note: null, closed_at: null, version: 1, ...stamps, ...extra }),
  payment: (id, business_id, loan_id, extra) => ({ id, business_id, loan_id, period: '2026-11', amount_paise: 325000, paid_on: '2026-11-05', version: 1, ...stamps, ...extra }),
  txn: (id, business_id, party_id, extra) => ({ id, business_id, party_id, direction: 'GAVE', amount_paise: 45000, entry_date: '2026-11-02', note: null, is_opening: 0, version: 1, ...stamps, ...extra }),
  cash: (id, business_id, extra) => ({ id, business_id, direction: 'IN', amount_paise: 100, mode: 'CASH', note: null, entry_date: '2026-11-02', source_txn_id: null, version: 1, ...stamps, ...extra }),
  reminder: (id, business_id, party_id, extra) => ({ id, business_id, party_id, due_date: '2026-12-01', channel: 'LOCAL', status: 'SCHEDULED', ...stamps, ...extra }),
};

export const change = (entity, row, baseRev = null) => ({ entity, baseRev, row });

/** A book with one party and one entry, pushed by `token`. */
export async function seedBook(app, token, prefix = 'a') {
  const ids = { book: `${prefix}-book`, party: `${prefix}-party`, txn: `${prefix}-txn` };
  const { data } = await app.call('POST', '/v1/sync/push', {
    token,
    body: { changes: [
      change('business', rows.business(ids.book)),
      change('party', rows.party(ids.party, ids.book)),
      change('txn', rows.txn(ids.txn, ids.book, ids.party)),
    ] },
  });
  return { ...ids, results: data.results };
}
