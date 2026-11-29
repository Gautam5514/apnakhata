import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { loadConfig } from '../src/config.js';
import { runAutoReminders } from '../src/jobs/autoReminders.js';
import { createFcm, createPush, readServiceAccount } from '../src/providers/push.js';
import { change, rows, seedBook, startServer } from './helpers.js';

const TOKEN = (name) => `fcm-token-${name}-${'x'.repeat(20)}`;

describe('push notifications', () => {
  let app;
  let owner;
  let staff;
  before(async () => {
    app = await startServer();
    owner = await app.signIn('9000000101');
    staff = await app.signIn('9000000102');
    await app.call('PATCH', '/v1/me', { token: staff.token, body: { name: 'Ravi' } });
  });
  after(() => app.close());

  const register = (who, name, lang = 'en') => app.call('PUT', '/v1/me/device', { token: who.token, body: { token: TOKEN(name), platform: 'android', lang } });
  const take = () => app.pushes.splice(0);

  it('registers one phone per session and forgets it on sign-out', async () => {
    assert.equal((await register(owner, 'owner')).status, 204);
    assert.equal((await register(owner, 'owner-new')).status, 204);
    assert.deepEqual(app.db.all('SELECT token FROM device WHERE user_id = ?', owner.user.id).map((d) => d.token), [TOKEN('owner-new')]);

    // The same phone signing in as someone else takes its token along.
    const other = await app.signIn('9000000103');
    await register(other, 'owner-new');
    assert.equal(app.db.get('SELECT user_id FROM device WHERE token = ?', TOKEN('owner-new')).user_id, other.user.id);
    await app.call('POST', '/v1/auth/logout', { token: other.token });
    assert.equal(app.db.get('SELECT COUNT(*) AS n FROM device').n, 0);

    assert.equal((await app.call('PUT', '/v1/me/device', { token: owner.token, body: { token: 'short', platform: 'android' } })).status, 400);
    assert.equal((await app.call('PUT', '/v1/me/device', { token: owner.token, body: { token: TOKEN('a'), platform: 'windows' } })).status, 400);
    assert.equal((await app.call('PUT', '/v1/me/device', { body: { token: TOKEN('a'), platform: 'android' } })).status, 401);
    await register(owner, 'owner');
    assert.equal((await app.call('DELETE', '/v1/me/device', { token: owner.token })).status, 204);
    assert.equal(app.db.get('SELECT COUNT(*) AS n FROM device').n, 0);
  });

  it('tells an invited person, then the owner when they join', async () => {
    await seedBook(app, owner.token, 'p');
    await register(owner, 'owner');
    await register(staff, 'staff', 'hi');
    take();

    await app.call('POST', '/v1/books/p-book/members', { token: owner.token, body: { phone: '9000000102', role: 'editor' } });
    const [invite] = take();
    assert.deepEqual([invite.token, invite.title, invite.body], [TOKEN('staff'), 'Shop', '+919000000101 ने आपको Shop में बुलाया']);
    assert.deepEqual(invite.data, { kind: 'invite', bookId: 'p-book', path: '/account' });

    // Inviting a number nobody uses sends nothing.
    await app.call('POST', '/v1/books/p-book/members', { token: owner.token, body: { phone: '9000000199', role: 'viewer' } });
    assert.deepEqual(take(), []);

    await app.call('POST', '/v1/invites/p-book/accept', { token: staff.token });
    const [joined] = take();
    assert.deepEqual([joined.token, joined.body, joined.data.kind], [TOKEN('owner'), 'Ravi joined Shop', 'joined']);
  });

  it('tells the other members about new entries, once', async () => {
    const entry = change('txn', rows.txn('p-txn-2', 'p-book', 'p-party', { direction: 'GOT', amount_paise: 45000 }));
    await app.call('POST', '/v1/sync/push', { token: staff.token, body: { changes: [entry] } });
    const sent = take();
    assert.deepEqual(sent.map((m) => m.token), [TOKEN('owner')]);
    assert.equal(sent[0].title, 'Shop');
    assert.match(sent[0].body, /^Ravi added: ₹\s?450(\.00)? received from Asha$/);
    assert.deepEqual(sent[0].data, { kind: 'entry', bookId: 'p-book', partyId: 'p-party', path: '/party/p-party' });

    // A retry of the same upload, an edit and a removal are not news.
    await app.call('POST', '/v1/sync/push', { token: staff.token, body: { changes: [entry] } });
    const stored = app.db.get("SELECT rev FROM txn WHERE id = 'p-txn-2'");
    await app.call('POST', '/v1/sync/push', { token: staff.token, body: { changes: [change('txn', { ...entry.row, note: 'edited' }, stored.rev)] } });
    assert.deepEqual(take(), []);

    // Several at once become one message; the owner's own entries go to the staff phone.
    await app.call('POST', '/v1/sync/push', { token: owner.token, body: { changes: [
      change('txn', rows.txn('p-txn-3', 'p-book', 'p-party')), change('txn', rows.txn('p-txn-4', 'p-book', 'p-party')),
    ] } });
    const many = take();
    assert.deepEqual(many.map((m) => [m.token, m.body, m.data.kind]), [[TOKEN('staff'), '+919000000101 ने 2 एंट्री जोड़ीं', 'entries']]);
  });

  it('says nothing about a book nobody else is in, and drops phones that are gone', async () => {
    const solo = await app.signIn('9000000104');
    await register(solo, 'solo');
    await seedBook(app, solo.token, 's');
    assert.deepEqual(take(), []);

    await app.call('PUT', '/v1/me/device', { token: owner.token, body: { token: `${TOKEN('owner')}-gone`, platform: 'android' } });
    await app.call('POST', '/v1/sync/push', { token: staff.token, body: { changes: [change('txn', rows.txn('p-txn-5', 'p-book', 'p-party'))] } });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(app.db.get('SELECT COUNT(*) AS n FROM device WHERE user_id = ?', owner.user.id).n, 0);
    await register(owner, 'owner');
    take();
  });

  it('tells the owner when an automatic reminder goes out', async () => {
    await app.call('POST', '/v1/sync/push', { token: owner.token, body: { changes: [
      change('party', rows.party('p-auto', 'p-book', { name: 'Meena', remind_every: 0, remind_from: '2026-11-01', remind_via: 'SMS' })),
      change('txn', rows.txn('p-auto-txn', 'p-book', 'p-auto', { amount_paise: 120000 })),
    ] } });
    take();
    assert.equal(await runAutoReminders(app, '2026-11-20'), 1);
    const [told] = take().filter((m) => m.data.kind === 'reminder');
    assert.equal(told.token, TOKEN('owner'));
    assert.match(told.body, /^Reminder sent to Meena for ₹\s?1,200(\.00)?$/);
    assert.equal(told.data.path, '/party/p-auto');
  });

  it('keeps working when delivery fails or push is off', async () => {
    const errors = [];
    const broken = await startServer({}, { push: { available: true, send: async () => { throw new Error('FCM down'); } }, logger: { info() {}, error: (...a) => errors.push(a.join(' ')) } });
    try {
      const a = await broken.signIn('9000000111');
      const b = await broken.signIn('9000000112');
      await seedBook(broken, a.token, 'x');
      await broken.call('POST', '/v1/books/x-book/members', { token: a.token, body: { phone: '9000000112', role: 'editor' } });
      await broken.call('POST', '/v1/invites/x-book/accept', { token: b.token });
      await broken.call('PUT', '/v1/me/device', { token: a.token, body: { token: TOKEN('a'), platform: 'android' } });
      const reply = await broken.call('POST', '/v1/sync/push', { token: b.token, body: { changes: [change('txn', rows.txn('x-2', 'x-book', 'x-party'))] } });
      assert.equal(reply.data.results[0].status, 'applied');
      await new Promise((resolve) => setImmediate(resolve));
      assert.match(errors.join('\n'), /Push not sent: FCM down/);
      assert.equal(broken.db.get('SELECT COUNT(*) AS n FROM device').n, 1);
    } finally {
      await broken.close();
    }
  });
});

describe('Firebase Cloud Messaging', () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const account = { type: 'service_account', project_id: 'saakh-test', client_email: 'push@saakh-test.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
  const json = (status, body) => ({ ok: status < 300, status, json: async () => body });

  function fake(replies) {
    const calls = [];
    const fetchImpl = async (url, options) => {
      calls.push({ url, options });
      if (url.includes('oauth2')) return json(200, { access_token: `access-${calls.filter((c) => c.url.includes('oauth2')).length}`, expires_in: 3600 });
      return replies.shift() || json(200, { name: 'ok' });
    };
    return { calls, fetchImpl };
  }

  it('signs in as the service account once and sends a notification the phone shows by itself', async () => {
    let clock = 1_800_000_000_000;
    const { calls, fetchImpl } = fake([]);
    const fcm = createFcm(account, { fetchImpl, now: () => clock });
    assert.equal(await fcm.send('device-1', { title: 'Shop', body: 'Hello', data: { kind: 'entry', n: 2 } }), 'sent');
    assert.equal(await fcm.send('device-1', { title: 'Shop', body: 'Again' }, { dryRun: true }), 'sent');

    const [auth, first, second] = calls;
    const [head, claims, signature] = new URLSearchParams(auth.options.body).get('assertion').split('.');
    assert.ok(verify('RSA-SHA256', Buffer.from(`${head}.${claims}`), publicKey, Buffer.from(signature, 'base64url')));
    const decoded = JSON.parse(Buffer.from(claims, 'base64url'));
    assert.deepEqual([decoded.iss, decoded.scope, decoded.aud, decoded.exp - decoded.iat], [account.client_email, 'https://www.googleapis.com/auth/firebase.messaging', 'https://oauth2.googleapis.com/token', 3600]);

    assert.equal(first.url, 'https://fcm.googleapis.com/v1/projects/saakh-test/messages:send');
    assert.equal(first.options.headers.authorization, 'Bearer access-1');
    assert.deepEqual(JSON.parse(first.options.body), {
      validate_only: false,
      message: { token: 'device-1', notification: { title: 'Shop', body: 'Hello' }, data: { kind: 'entry', n: '2' }, android: { priority: 'HIGH', notification: { channel_id: 'activity' } } },
    });
    assert.equal(JSON.parse(second.options.body).validate_only, true);
    assert.equal(calls.filter((c) => c.url.includes('oauth2')).length, 1);

    clock += 3600_000;
    await fcm.send('device-1', { title: 'a', body: 'b' });
    assert.equal(calls.at(-1).options.headers.authorization, 'Bearer access-2');
  });

  it('recognises a phone that is gone and reports other failures', async () => {
    const { fetchImpl } = fake([
      json(404, { error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } }),
      json(400, { error: { status: 'INVALID_ARGUMENT', message: 'The registration token is not a valid FCM registration token' } }),
      json(400, { error: { status: 'INVALID_ARGUMENT', message: 'Invalid value at message.data' } }),
      json(503, { error: { status: 'UNAVAILABLE' } }),
    ]);
    const fcm = createFcm(account, { fetchImpl });
    const message = { title: 'a', body: 'b' };
    assert.equal(await fcm.send('t', message), 'gone');
    assert.equal(await fcm.send('t', message), 'gone');
    await assert.rejects(fcm.send('t', message), /FCM answered 400 INVALID_ARGUMENT/);
    await assert.rejects(fcm.send('t', message), /FCM answered 503 UNAVAILABLE/);
    const refused = createFcm(account, { fetchImpl: async () => json(400, { error: 'invalid_grant' }) });
    await assert.rejects(refused.send('t', message), /Google refused the service account \(invalid_grant\)/);
  });

  it('checks its settings at start-up', () => {
    const dir = mkdtempSync(join(tmpdir(), 'saakh-push-'));
    try {
      const good = join(dir, 'key.json');
      const bad = join(dir, 'bad.json');
      writeFileSync(good, JSON.stringify(account));
      writeFileSync(bad, JSON.stringify({ type: 'authorized_user' }));
      assert.equal(readServiceAccount(good).project_id, 'saakh-test');
      assert.throws(() => readServiceAccount(bad), /not a Firebase service account key/);
      assert.throws(() => readServiceAccount(join(dir, 'missing.json')), /could not be read/);
      assert.equal(createPush({ pushProvider: 'fcm', fcmServiceAccountFile: good }).available, true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    assert.equal(createPush({ pushProvider: 'none' }).available, false);
    assert.equal(createPush({ pushProvider: 'console' }, { info() {} }).test, true);
    assert.throws(() => loadConfig({ PUSH_PROVIDER: 'fcm' }), /FCM_SERVICE_ACCOUNT_FILE/);
    assert.throws(() => loadConfig({ PUSH_PROVIDER: 'carrier-pigeon' }), /PUSH_PROVIDER/);
    assert.equal(loadConfig({}).pushProvider, 'console');
  });
});
