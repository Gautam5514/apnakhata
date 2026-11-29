/** One test for each failure found in review. */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/index.js';
import { runAutoReminders, scheduleReminders } from '../src/jobs/autoReminders.js';
import { backUp, cleanUp } from '../src/jobs/housekeeping.js';
import { plainName, settleInterrupted } from '../src/modules/remind.js';
import { change, rows, seedBook, startServer } from './helpers.js';

const DEVICE = 'device-one-0001';

describe('sync survives lost replies and moves', () => {
  let app;
  let token;
  let book;
  before(async () => {
    app = await startServer();
    token = (await app.signIn('9000000001')).token;
    book = await seedBook(app, token);
  });
  after(() => app.close());

  const push = async (deviceId, ...changes) =>
    (await app.call('POST', '/v1/sync/push', { token, body: { deviceId, changes } })).data.results;
  const rev = (table, id) => app.db.get(`SELECT rev FROM ${table} WHERE id = ?`, id).rev;
  const txn = (extra) => rows.txn(book.txn, book.book, book.party, extra);

  it('accepts a newer edit from a device that never heard the last reply', async () => {
    const base = rev('txn', book.txn);
    await push(DEVICE, change('txn', txn({ amount_paise: 500000, version: 2 }), base)); // reply "lost"
    const [corrected] = await push(DEVICE, change('txn', txn({ amount_paise: 50000, version: 3 }), base));
    assert.equal(corrected.status, 'applied');
    const [deleted] = await push(DEVICE, change('txn', txn({ amount_paise: 50000, version: 4, deleted_at: 5 }), base));
    assert.equal(deleted.status, 'applied');
    // another device using that old base still loses
    const [other] = await push('device-two-0002', change('txn', txn({ amount_paise: 1, version: 5 }), base));
    assert.equal(other.status, 'conflict');
  });

  it('keeps the other device safe once someone else has written in between', async () => {
    const base = rev('txn', book.txn);
    await push(DEVICE, change('txn', txn({ amount_paise: 100, version: 6 }), base));
    await push('device-two-0002', change('txn', txn({ amount_paise: 200, version: 7 }), rev('txn', book.txn)));
    const [stale] = await push(DEVICE, change('txn', txn({ amount_paise: 300, version: 8 }), base));
    assert.equal(stale.status, 'conflict');
    assert.equal(stale.row.amount_paise, 200);
  });

  it('moves all of a person\'s history in one step', async () => {
    await push(DEVICE, change('cashbook_entry', rows.cash('c1', book.book, { source_txn_id: book.txn })),
      change('reminder', rows.reminder('r1', book.book, book.party)));
    const link = await app.call('POST', `/v1/books/${book.book}/parties/${book.party}/share-links`, { token, body: {} });
    await push(DEVICE, change('business', rows.business('second')));
    const party = app.db.get('SELECT * FROM party WHERE id = ?', book.party);
    const [moved] = await push(DEVICE, change('party', rows.party(book.party, 'second', { version: 2 }), party.rev));
    assert.equal(moved.status, 'applied');
    for (const table of ['txn', 'cashbook_entry', 'reminder']) {
      assert.deepEqual(app.db.all(`SELECT DISTINCT business_id AS b FROM ${table}`).map((r) => r.b), ['second'], table);
    }
    assert.equal((await app.call('GET', new URL(link.data.url).pathname)).status, 404);
  });

  it('reports disk trouble as a server error and keeps working afterwards', () => {
    const db = openDatabase(':memory:');
    const real = db.exec;
    // a COMMIT that fails must not corrupt the transaction depth
    assert.throws(() => db.transaction(() => {
      db.run("INSERT INTO daily_count VALUES ('x', 'd', 1)");
      real('ROLLBACK');
    }), /transaction/);
    assert.equal(db.transaction(() => db.countToday('y', 'd')), 1);
    db.close();
  });

  it('keeps the same server id for as long as the database lives', async () => {
    const signedIn = await app.signIn('9000000001');
    assert.equal(signedIn.serverId, app.db.serverId());
    assert.match(signedIn.serverId, /^[0-9a-f]{32}$/);
  });
});

describe('reminder reliability and consent', () => {
  let app;
  let token;
  let book;
  let fail = 0;
  before(async () => {
    app = await startServer();
    token = (await app.signIn('9000000001')).token;
    book = await seedBook(app, token);
    const send = app.sms.send;
    app.sms.send = async (...args) => {
      if (fail > 0) {
        fail -= 1;
        throw new Error('gateway down');
      }
      return send(...args);
    };
  });
  after(() => app.close());

  const deps = () => ({ db: app.db, config: app.config, sms: app.sms, mailer: app.mailer, logger: app.logger });
  const reset = (rule) => {
    app.db.run('DELETE FROM reminder_send');
    app.db.run('UPDATE party SET remind_every = ?, remind_from = ?, remind_via = ?, archived_at = NULL WHERE id = ?',
      rule.every, rule.from, rule.via ?? 'SMS', book.party);
  };
  const sendNow = () => app.call('POST', `/v1/books/${book.book}/parties/${book.party}/remind`, { token, body: { channel: 'SMS' } });

  it('retries a failed "once" reminder, at most three times a day', async () => {
    reset({ every: 0, from: '2027-01-01' });
    fail = 2;
    assert.equal(await runAutoReminders(deps(), '2027-01-01'), 0);
    assert.equal(await runAutoReminders(deps(), '2027-01-01'), 0);
    assert.equal(await runAutoReminders(deps(), '2027-01-01'), 1);
    assert.equal(await runAutoReminders(deps(), '2027-01-02'), 0);
    reset({ every: 0, from: '2027-02-01' });
    fail = 10;
    for (let i = 0; i < 6; i += 1) await runAutoReminders(deps(), '2027-02-01');
    assert.equal(fail, 7, 'three attempts only');
    fail = 0;
    assert.equal(await runAutoReminders(deps(), '2027-02-02'), 1, 'tried again the next day');
  });

  it('does not let an early manual send cancel the scheduled one', async () => {
    reset({ every: 0, from: '2027-03-10' });
    assert.equal((await sendNow()).status, 201);
    app.db.run("UPDATE reminder_send SET sent_on = '2027-03-01'");
    assert.equal(await runAutoReminders(deps(), '2027-03-10'), 1);
  });

  it('never repeats a send that was interrupted', async () => {
    reset({ every: 0, from: '2027-04-01' });
    await runAutoReminders(deps(), '2027-04-01');
    app.db.run("UPDATE reminder_send SET status = 'sending', at = 0");
    assert.equal(settleInterrupted(app.db), 1);
    assert.equal(await runAutoReminders(deps(), '2027-04-02'), 0);
  });

  it('rechecks each rule and the clock before every message', async () => {
    reset({ every: 7, from: '2027-05-01' });
    assert.equal(await runAutoReminders(deps(), '2027-05-01', () => false), 0);
    let hour = 11;
    const now = () => new Date(Date.UTC(2027, 4, 1, hour - 5, -30));
    const count = app.outbox.length;
    hour = 21; // outside sending hours in India
    const stop = scheduleReminders({ ...deps(), config: app.config }, { now });
    await stop();
    assert.equal(app.outbox.length, count);
  });

  it('lets the recipient stop messages, and only after confirming', async () => {
    reset({ every: 3, from: '2027-06-01' });
    await runAutoReminders(deps(), '2027-06-01');
    const path = new URL(/(http\S+\/u\/\S+)/.exec(app.outbox.at(-1).message)[1]).pathname;
    assert.equal((await app.call('GET', path)).status, 200);
    assert.equal(app.db.get('SELECT COUNT(*) AS c FROM optout').c, 0, 'opening the link changes nothing');
    assert.equal((await app.call('POST', path)).status, 200);
    assert.equal(await runAutoReminders(deps(), '2027-06-10'), 0);
    const manual = await sendNow();
    assert.equal(manual.data.error.code, 'opted_out');
    app.db.run('DELETE FROM optout');
  });

  it('keeps limits after the account is deleted', async () => {
    app.db.run('DELETE FROM reminder_send');
    const statuses = [];
    for (let round = 0; round < 4; round += 1) {
      const t = (await app.signIn('9000000007')).token;
      const b = await seedBook(app, t, `round${round}`);
      statuses.push((await app.call('POST', `/v1/books/${b.book}/parties/${b.party}/remind`, { token: t, body: { channel: 'SMS' } })).status);
      await app.call('DELETE', '/v1/me', { token: t, body: { confirm: 'DELETE' } });
    }
    assert.deepEqual(statuses, [201, 201, 429, 429]);
  });

  it('keeps only plain words from names', () => {
    for (const bad of ['evil.info/pay', 'claim-kyc.top/x', '203.0.113.7/pay', 'call 98765 43210', 'www.x.com', 'a@b.com']) {
      assert.ok(!/\.(info|top|com)|\d{3}|\/|@/.test(plainName(`Ram ${bad}`)), bad);
    }
    assert.equal(plainName('M.K. Traders & Sons (Delhi)'), 'M.K. Traders & Sons (Delhi)');
    assert.equal(plainName('रमेश कुमार'), 'रमेश कुमार');
  });
});

describe('access and limits', () => {
  it('revokes the links of removed or downgraded staff', async () => {
    const app = await startServer();
    const owner = (await app.signIn('9000000001')).token;
    const book = await seedBook(app, owner);
    await app.call('POST', `/v1/books/${book.book}/members`, { token: owner, body: { phone: '9000000002', role: 'editor' } });
    const staff = await app.signIn('9000000002');
    await app.call('POST', `/v1/invites/${book.book}/accept`, { token: staff.token });
    const link = await app.call('POST', `/v1/books/${book.book}/parties/${book.party}/share-links`, { token: staff.token, body: {} });
    await app.call('DELETE', `/v1/books/${book.book}/members/${staff.user.id}`, { token: owner });
    assert.equal((await app.call('GET', new URL(link.data.url).pathname)).status, 404);
    await app.close();
  });

  it('treats number variants as one, blocks other countries and caps daily codes', async () => {
    const app = await startServer({ maxOtpPerDay: 2 });
    const ask = (phone) => app.call('POST', '/v1/auth/otp/request', { body: { phone } });
    assert.equal((await ask('919000000009')).status, 202);
    assert.equal((await ask('9109000000009')).data.error.code, 'otp_cooldown');
    assert.equal((await ask('+44 7700 900123')).status, 400);
    assert.equal((await ask('9000000010')).status, 202);
    assert.equal((await ask('9000000011')).data.error.code, 'otp_limit');
    await app.close();
  });

  it('rejects bad settings at start-up', () => {
    assert.throws(() => loadConfig({ TIMEZONE: 'Mars/Base' }), /TIMEZONE/);
    assert.throws(() => loadConfig({ MAX_OTP_PER_DAY: 'many' }), /MAX_OTP/);
    assert.throws(() => loadConfig({ SMS_COUNTRY_CODES: '+91' }), /SMS_COUNTRY/);
  });

  it('writes one backup a day, keeps the newest, and cleans expired data', () => {
    const directory = mkdtempSync(join(tmpdir(), 'saakh-backup-'));
    const config = { ...loadConfig({}), databasePath: join(directory, 'live.db'), backupDir: join(directory, 'backups'), backupsToKeep: 2 };
    const db = openDatabase(config.databasePath);
    db.run("INSERT INTO user (id, phone, created_at) VALUES ('u', '919000000001', 1)");
    db.run("INSERT INTO session VALUES ('s', 'u', 'h', null, 1, 1, 2)");
    const day = (n) => new Date(Date.UTC(2027, 0, n, 6));
    const first = backUp(db, config, day(1));
    assert.ok(existsSync(first));
    assert.equal(backUp(db, config, day(1)), null);
    backUp(db, config, day(2));
    backUp(db, config, day(3));
    assert.deepEqual(readdirSync(config.backupDir).sort(), ['saakh-2027-01-02.db', 'saakh-2027-01-03.db']);
    const copy = openDatabase(join(config.backupDir, 'saakh-2027-01-03.db'));
    assert.equal(copy.get('SELECT COUNT(*) AS c FROM user').c, 1);
    copy.close();
    cleanUp(db);
    assert.equal(db.get('SELECT COUNT(*) AS c FROM session').c, 0);
    db.close();
    rmSync(directory, { recursive: true, force: true });
  });
});
