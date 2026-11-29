import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { after, before, describe, it } from 'node:test';

import { runAutoReminders } from '../src/jobs/autoReminders.js';
import { buildReminder } from '../src/modules/remind.js';
import { change, rows, seedBook, startServer } from './helpers.js';

let app;
let token;
let book;
before(async () => {
  app = await startServer();
  token = (await app.signIn('9000000001')).token;
  book = await seedBook(app, token);
  await app.call('POST', '/v1/sync/push', {
    token,
    body: { changes: [
      change('txn', rows.txn('t2', book.book, book.party, { direction: 'GOT', amount_paise: 25000, entry_date: '2026-11-03', note: '<script>alert(1)</script>' })),
      change('reminder', rows.reminder('r1', book.book, book.party, { due_date: '2026-12-01' })),
    ] },
  });
});
after(() => app.close());

const get = (path, options = {}) => app.call('GET', `/v1/books/${book.book}${path}`, { token, ...options });

describe('reports', () => {
  it('gives balances, a ledger, cashbook and CSV', async () => {
    assert.deepEqual((await get('/summary')).data.customers, { toCollect: 20000, toPay: 0 });
    const ledger = (await get(`/parties/${book.party}/ledger`)).data;
    assert.equal(ledger.balance_paise, 20000);
    assert.deepEqual(ledger.entries.map((e) => e.running_paise), [20000, 45000]);
    assert.equal((await get('/cashbook?date=2026-11-02')).data.closing_paise, 0);
    const csv = (await get('/report.csv?from=2026-11-03')).data.toString('utf8');
    assert.ok(csv.includes('"250.00"') && !csv.includes('"450.00"'));
  });
});

describe('shared statements', () => {
  it('serves an escaped read-only page until revoked or expired', async () => {
    const created = await app.call('POST', `/v1/books/${book.book}/parties/${book.party}/share-links`, { token, body: { days: 7 } });
    assert.equal(created.status, 201);
    assert.ok(created.data.url.startsWith('http://share.test/s/'));
    const path = new URL(created.data.url).pathname;
    assert.ok(!JSON.stringify(app.db.all('SELECT * FROM share_link')).includes(path.slice(3)));

    const page = await app.call('GET', path);
    const html = page.data.toString('utf8');
    assert.equal(page.status, 200);
    assert.ok(html.includes('₹200') && html.includes('&lt;script&gt;') && !html.includes('<script>'));
    assert.ok(!html.includes('9000000000'), 'no phone number on the public page');
    assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
    assert.equal(page.headers.get('cache-control'), 'no-store');

    assert.equal((await app.call('DELETE', `/v1/books/${book.book}/share-links/${created.data.id}`, { token })).status, 204);
    assert.equal((await app.call('GET', path)).status, 404);

    const second = await app.call('POST', `/v1/books/${book.book}/parties/${book.party}/share-links`, { token, body: {} });
    app.db.run('UPDATE share_link SET expires_at = 0');
    assert.equal((await app.call('GET', new URL(second.data.url).pathname)).status, 404);
  });
});

describe('bill photos', () => {
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 1)]);
  const put = (body, options = {}) =>
    app.call('PUT', `/v1/books/${book.book}/entries/${book.txn}/photo`, { token, raw: body, headers: { 'content-type': 'image/png' }, ...options });

  it('accepts real images only and serves them to members only', async () => {
    assert.equal((await put(Buffer.from('<html>not an image</html>'))).status, 400);
    assert.equal((await put(Buffer.alloc(6 * 1024 * 1024))).status, 413);
    assert.equal((await put(png)).status, 201);
    assert.equal((await put(png)).status, 201);
    assert.equal(readdirSync(app.config.uploadDir).length, 1, 'replaced photo is removed');
    const got = await get(`/entries/${book.txn}/photo`);
    assert.deepEqual(got.data, png);
    const stranger = (await app.signIn('9000000050')).token;
    assert.equal((await get(`/entries/${book.txn}/photo`, { token: stranger })).status, 404);
  });
});

describe('automatic reminders', () => {
  const deps = () => ({ db: app.db, config: app.config, sms: app.sms, mailer: app.mailer, logger: app.logger });
  const setRule = async (extra) => {
    const row = app.db.get('SELECT rev FROM party WHERE id = ?', book.party);
    const party = rows.party(book.party, book.book, { email: 'asha@example.com', remind_every: 7, remind_from: '2026-12-01', remind_via: 'BOTH', ...extra });
    const { data } = await app.call('POST', '/v1/sync/push', { token, body: { changes: [change('party', party, row.rev)] } });
    assert.equal(data.results[0].status, 'applied');
  };

  it('sends on the start date, repeats on schedule, and never twice in a day', async () => {
    assert.equal(await runAutoReminders(deps(), '2026-12-01'), 0, 'off until a rule is set');
    await setRule();
    assert.equal(await runAutoReminders(deps(), '2026-11-30'), 0);
    const texts = app.outbox.length;
    assert.equal(await runAutoReminders(deps(), '2026-12-01'), 2);
    assert.equal(app.outbox.at(-1).to, '919000000000');
    assert.ok(app.outbox.at(-1).message.includes('₹200 that you took is still pending'));
    assert.ok(app.outbox.at(-1).message.includes('+919000000001'), 'names the sender');
    assert.equal(app.emails.at(-1).to, 'asha@example.com');
    assert.equal(await runAutoReminders(deps(), '2026-12-01'), 0);
    assert.equal(await runAutoReminders(deps(), '2026-12-07'), 0);
    assert.equal(await runAutoReminders(deps(), '2026-12-08'), 2);
    assert.equal(app.outbox.length, texts + 2);
  });

  it('sends a "once" rule a single time and stops after the maximum', async () => {
    await setRule({ remind_every: 0, remind_from: '2027-01-01', remind_via: 'SMS' });
    assert.equal(await runAutoReminders(deps(), '2027-01-01'), 1);
    assert.equal(await runAutoReminders(deps(), '2027-02-01'), 0);
    await setRule({ remind_every: 3, remind_from: '2027-03-01', remind_via: 'SMS' });
    let total = 0;
    for (let day = 0; day < 60; day += 1) total += await runAutoReminders(deps(), new Date(Date.UTC(2027, 2, 1 + day)).toISOString().slice(0, 10));
    assert.equal(total, 12);
  });

  it('lets an editor send one now, once per day and channel', async () => {
    const path = `/parties/${book.party}/remind`;
    const send = (channel) => app.call('POST', `/v1/books/${book.book}${path}`, { token, body: { channel } });
    assert.equal((await send('EMAIL')).status, 201);
    assert.equal((await send('EMAIL')).data.error.code, 'reminder_limit');
    const state = (await get(`/parties/${book.party}/reminders`)).data;
    assert.equal(state.history[0].status, 'sent');
    assert.equal(state.automatic, false);
  });

  it('stays silent once the money is paid back', async () => {
    await setRule({ remind_from: '2027-06-01' });
    await app.call('POST', '/v1/sync/push', {
      token,
      body: { changes: [change('txn', rows.txn('settle', book.book, book.party, { direction: 'GOT', amount_paise: 20000 }))] },
    });
    assert.equal(await runAutoReminders(deps(), '2027-06-01'), 0);
  });

  it('removes links from names so messages cannot carry them', () => {
    const { body } = buildReminder('en', { name: 'Win http://bad.example now', from: 'Shop\nvisit evil.com', amountPaise: 100, senderPhone: '91' });
    assert.ok(!/http|evil\.com|bad\.example/.test(body));
  });
});

describe('account', () => {
  it('exports and then permanently deletes everything', async () => {
    const exported = await app.call('GET', '/v1/me/export', { token });
    assert.equal(exported.data.data.party.length, 1);
    assert.equal((await app.call('DELETE', '/v1/me', { token, body: {} })).status, 400);
    const photo = readdirSync(app.config.uploadDir)[0];
    assert.equal((await app.call('DELETE', '/v1/me', { token, body: { confirm: 'DELETE' } })).status, 204);
    for (const table of ['business', 'party', 'txn', 'reminder', 'expense', 'loan', 'loan_payment', 'audit_log', 'share_link', 'attachment']) {
      assert.equal(app.db.get(`SELECT COUNT(*) AS c FROM ${table}`).c, 0, table);
    }
    assert.equal(app.db.get("SELECT COUNT(*) AS c FROM user WHERE phone = '919000000001'").c, 0);
    assert.ok(!existsSync(`${app.config.uploadDir}/${photo}`));
    // the send log stays, holding only hashes, so limits cannot be reset
    const log = app.db.all('SELECT * FROM reminder_send');
    assert.ok(log.length > 0 && !JSON.stringify(log).includes('9190000'));
    assert.equal((await app.call('GET', '/v1/me', { token })).status, 401);
  });
});
