import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, describe, it } from 'node:test';

import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db/index.js';
import { MIGRATIONS } from '../src/db/migrations.js';
import { createFirebaseVerifier } from '../src/lib/firebaseToken.js';
import { buildReminder } from '../src/modules/remind.js';
import { change, rows, startServer } from './helpers.js';

const PROJECT = 'saakh-test';
const NOW = 1_800_000_000_000;
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const keys = [{ ...publicKey.export({ format: 'jwk' }), kid: 'key-1', alg: 'RS256', use: 'sig' }];
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** A token shaped like the ones Firebase Authentication issues after Google sign-in. */
function idToken(claims = {}, { key = privateKey, header = {} } = {}) {
  const body = `${encode({ alg: 'RS256', kid: 'key-1', typ: 'JWT', ...header })}.${encode({
    iss: `https://securetoken.google.com/${PROJECT}`, aud: PROJECT, sub: 'google-user-1', iat: NOW / 1000 - 10, exp: NOW / 1000 + 3600,
    email: 'Asha@Example.com', email_verified: true, name: 'Asha Devi', firebase: { sign_in_provider: 'google.com' }, ...claims,
  })}`;
  return `${body}.${sign('RSA-SHA256', Buffer.from(body), key).toString('base64url')}`;
}

const verifier = (extra) => createFirebaseVerifier({ projectId: PROJECT, now: () => NOW, fetchKeys: async () => ({ keys, maxAgeMs: 60_000 }), ...extra });
const rejects = (promise, code) => assert.rejects(promise, (error) => error.code === code);

describe('Firebase ID tokens', () => {
  it('accepts a Google token issued for this project', async () => {
    assert.deepEqual(await verifier()(idToken()), { uid: 'google-user-1', email: 'asha@example.com', name: 'Asha Devi' });
  });

  it('rejects tokens that are forged, expired, or meant for someone else', async () => {
    const verify = verifier();
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
    for (const token of [
      idToken({}, { key: other }),
      idToken({ aud: 'another-project' }),
      idToken({ iss: 'https://securetoken.google.com/another-project' }),
      idToken({ exp: NOW / 1000 - 3600 }),
      idToken({ iat: NOW / 1000 + 3600 }),
      idToken({ sub: '' }),
      idToken({ email_verified: false }),
      idToken({ firebase: { sign_in_provider: 'password' } }),
      idToken({}, { header: { kid: 'unknown' } }),
      idToken({}, { header: { alg: 'none' } }),
      `${idToken().split('.').slice(0, 2).join('.')}.`,
      'not-a-token',
    ]) await rejects(verify(token), 'invalid_google');
  });

  it('downloads keys once while they are fresh and reports an outage as such', async () => {
    let downloads = 0;
    const verify = verifier({ fetchKeys: async () => { downloads += 1; return { keys, maxAgeMs: 60_000 }; } });
    await verify(idToken());
    await verify(idToken());
    assert.equal(downloads, 1);
    await rejects(verifier({ fetchKeys: async () => { throw new Error('offline'); } })(idToken()), 'google_unavailable');
  });
});

describe('Google login', () => {
  let app;
  before(async () => { app = await startServer({}, { verifyGoogle: verifier() }); });
  after(() => app.close());

  const google = (claims) => app.call('POST', '/v1/auth/google', { body: { idToken: idToken(claims), device: 'Test' } });

  it('creates an account on first sign-in and returns to it afterwards', async () => {
    const first = await google();
    assert.equal(first.status, 200);
    assert.deepEqual(first.data.user, { id: first.data.user.id, phone: null, email: 'asha@example.com', name: 'Asha Devi' });
    assert.ok(!JSON.stringify(app.db.all('SELECT * FROM session')).includes(first.data.token));

    const again = await google({ email: 'new@example.com', name: 'Ignored' });
    assert.equal(again.data.user.id, first.data.user.id);
    assert.equal(again.data.user.email, 'new@example.com');
    assert.equal(again.data.user.name, 'Asha Devi');
    assert.equal((await google({ sub: 'google-user-2' })).data.user.id === first.data.user.id, false);

    const me = await app.call('GET', '/v1/me', { token: first.data.token });
    assert.equal(me.data.user.email, 'new@example.com');
  });

  it('refuses a bad token and malformed input', async () => {
    assert.equal((await google({ aud: 'another-project' })).data.error.code, 'invalid_google');
    assert.equal((await app.call('POST', '/v1/auth/google', { body: { idToken: 'short' } })).status, 400);
    assert.equal(app.db.get("SELECT COUNT(*) AS n FROM user WHERE google_uid = 'google-user-9'").n, 0);
  });

  it('lets a Google account sync, share, list people and be deleted', async () => {
    const { token, user } = (await google({ sub: 'google-user-3', email: 'owner@example.com' })).data;
    const push = await app.call('POST', '/v1/sync/push', { token, body: { changes: [
      change('business', rows.business('g-book')),
      change('party', rows.party('g-party', 'g-book', { email: 'debtor@example.com' })),
      change('txn', rows.txn('g-txn', 'g-book', 'g-party')),
    ] } });
    assert.ok(push.data.results.every((r) => r.status !== 'rejected'), JSON.stringify(push.data));

    const people = await app.call('GET', '/v1/books/g-book/members', { token });
    assert.deepEqual(people.data.members.map((m) => [m.userId, m.phone, m.email, m.role]), [[user.id, null, 'owner@example.com', 'owner']]);
    assert.deepEqual((await app.call('GET', '/v1/invites', { token })).data.invites, []);
    assert.equal((await app.call('POST', '/v1/invites/g-book/accept', { token })).status, 404);
    assert.equal((await app.call('GET', '/v1/books/g-book/parties/g-party/reminders', { token })).status, 200);

    const sent = await app.call('POST', '/v1/books/g-book/parties/g-party/remind', { token, body: { channel: 'EMAIL' } });
    assert.equal(sent.status, 201, JSON.stringify(sent.data));
    assert.match(app.emails.at(-1).text, /Sent through Saakh for owner@example\.com\./);

    // An invited phone user sees who invited them even though the owner has no number.
    await app.call('POST', '/v1/books/g-book/members', { token, body: { phone: '9000000077', role: 'viewer' } });
    const staff = await app.signIn('9000000077');
    const invite = (await app.call('GET', '/v1/invites', { token: staff.token })).data.invites[0];
    assert.deepEqual([invite.ownerPhone, invite.ownerEmail], [null, 'owner@example.com']);

    assert.equal((await app.call('DELETE', '/v1/me', { token, body: { confirm: 'DELETE' } })).status, 204);
    assert.equal(app.db.get("SELECT COUNT(*) AS n FROM business WHERE id = 'g-book'").n, 0);
  });

  it('is off until a project is configured', async () => {
    const off = await startServer();
    try {
      const reply = await off.call('POST', '/v1/auth/google', { body: { idToken: idToken() } });
      assert.deepEqual([reply.status, reply.data.error.code], [503, 'google_off']);
    } finally {
      await off.close();
    }
    assert.throws(() => loadConfig({ FIREBASE_PROJECT_ID: 'Not Valid!' }), /FIREBASE_PROJECT_ID/);
    assert.equal(loadConfig({ FIREBASE_PROJECT_ID: 'khatabook-e59e3' }).firebaseProjectId, 'khatabook-e59e3');
  });

  it('signs reminders with the phone number when there is one', () => {
    assert.match(buildReminder('en', { name: 'A', from: 'Shop', amountPaise: 100, senderPhone: '919000000001' }).body, /for \+919000000001\./);
  });
});

describe('upgrading an existing database', () => {
  it('keeps every account and reference when phone becomes optional', () => {
    const dir = mkdtempSync(join(tmpdir(), 'saakh-migrate-'));
    const file = join(dir, 'old.db');
    try {
      const old = new DatabaseSync(file);
      for (const step of MIGRATIONS.slice(0, 3)) old.exec(step);
      old.exec(`PRAGMA user_version = 3;
        INSERT INTO user VALUES ('u1', '919000000001', 'Asha', 1);
        INSERT INTO session VALUES ('s1', 'u1', 'hash', NULL, 1, 1, 9999999999999);
        INSERT INTO business (id, owner_id, name, created_at, updated_at, rev, server_seq) VALUES ('b1', 'u1', 'Shop', 1, 1, 1, 1);
        INSERT INTO membership VALUES ('b1', 'u1', 'owner', 1);`);
      old.close();

      const db = openDatabase(file);
      assert.equal(db.get('PRAGMA user_version').user_version, MIGRATIONS.length);
      assert.deepEqual(db.get("SELECT phone, name, email, google_uid FROM user WHERE id = 'u1'"), { phone: '919000000001', name: 'Asha', email: null, google_uid: null });
      assert.equal(db.get('SELECT COUNT(*) AS n FROM session').n + db.get('SELECT COUNT(*) AS n FROM membership').n, 2);
      assert.deepEqual(db.all('PRAGMA foreign_key_check'), []);
      assert.equal(db.get('PRAGMA foreign_keys').foreign_keys, 1);
      // References still point at the rebuilt table.
      assert.throws(() => db.run("INSERT INTO session VALUES ('s2', 'nobody', 'h2', NULL, 1, 1, 1)"), /FOREIGN KEY/);
      assert.throws(() => db.run("INSERT INTO user (id, created_at) VALUES ('u2', 1)"), /CHECK/);
      db.run("DELETE FROM user WHERE id = 'u1'");
      assert.equal(db.get('SELECT COUNT(*) AS n FROM session').n + db.get('SELECT COUNT(*) AS n FROM business').n, 0);
      db.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
