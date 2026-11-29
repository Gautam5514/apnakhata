import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { loadConfig } from '../src/config.js';
import { startServer } from './helpers.js';

describe('phone login', () => {
  let app;
  before(async () => { app = await startServer(); });
  after(() => app.close());

  const request = (phone) => app.call('POST', '/v1/auth/otp/request', { body: { phone } });
  const verify = (phone, code) => app.call('POST', '/v1/auth/otp/verify', { body: { phone, code } });

  it('signs in with a one-time code that works once and is never stored in the clear', async () => {
    const sent = await request('90000 00001');
    assert.equal(sent.status, 202);
    assert.equal(sent.data.devCode, undefined);
    assert.equal(app.outbox.at(-1).to, '919000000001');
    const code = app.outbox.at(-1).message.slice(0, 6);
    assert.ok(!JSON.stringify(app.db.all('SELECT * FROM otp_challenge')).includes(code));

    const first = await verify('9000000001', code);
    assert.equal(first.status, 200);
    assert.equal((await verify('9000000001', code)).status, 401);
    assert.ok(!JSON.stringify(app.db.all('SELECT * FROM session')).includes(first.data.token));

    const me = await app.call('GET', '/v1/me', { token: first.data.token });
    assert.equal(me.data.user.phone, '919000000001');
    assert.equal((await app.call('POST', '/v1/auth/logout', { token: first.data.token })).status, 204);
    assert.equal((await app.call('GET', '/v1/me', { token: first.data.token })).status, 401);
  });

  it('enforces the resend cooldown and the hourly limit', async () => {
    await request('9000000002');
    const early = await request('9000000002');
    assert.equal(early.status, 429);
    assert.equal(early.data.error.code, 'otp_cooldown');
    for (let i = 0; i < 4; i += 1) {
      app.db.run('UPDATE otp_challenge SET last_sent_at = 0 WHERE phone = ?', '919000000002');
      assert.equal((await request('9000000002')).status, 202);
    }
    app.db.run('UPDATE otp_challenge SET last_sent_at = 0 WHERE phone = ?', '919000000002');
    assert.equal((await request('9000000002')).data.error.code, 'otp_limit');
  });

  it('locks a code after five wrong guesses', async () => {
    await request('9000000003');
    const code = app.outbox.at(-1).message.slice(0, 6);
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i += 1) assert.equal((await verify('9000000003', wrong)).status, 401);
    assert.equal((await verify('9000000003', code)).status, 401);
  });

  it('rejects expired codes, bad input and missing tokens', async () => {
    await request('9000000004');
    const code = app.outbox.at(-1).message.slice(0, 6);
    app.db.run('UPDATE otp_challenge SET expires_at = 0 WHERE phone = ?', '919000000004');
    assert.equal((await verify('9000000004', code)).status, 401);
    assert.equal((await request('123')).status, 400);
    assert.equal((await app.call('GET', '/v1/me')).status, 401);
    assert.equal((await app.call('GET', '/v1/sync/pull', { token: 'x'.repeat(43) })).status, 401);
    const broken = await app.call('POST', '/v1/auth/otp/request', { raw: '{', headers: { 'content-type': 'application/json' } });
    assert.equal(broken.data.error.code, 'bad_json');
  });

  it('limits requests per address', async () => {
    const limited = await startServer({ rateLimits: { otpRequest: 2, otpVerify: 60, api: 600, share: 120, windowMs: 60_000 } });
    const send = (n) => limited.call('POST', '/v1/auth/otp/request', { body: { phone: `900000010${n}` } });
    await send(1);
    await send(2);
    const third = await send(3);
    assert.equal(third.status, 429);
    assert.ok(Number(third.headers.get('retry-after')) > 0);
    await limited.close();
  });
});

describe('configuration', () => {
  const production = { NODE_ENV: 'production', APP_SECRET: 'x'.repeat(40), SMS_PROVIDER: 'webhook', SMS_WEBHOOK_URL: 'https://sms.example', PUBLIC_URL: 'https://api.example' };

  it('refuses unsafe production settings', () => {
    assert.doesNotThrow(() => loadConfig(production));
    assert.throws(() => loadConfig({ ...production, APP_SECRET: 'short' }), /APP_SECRET/);
    assert.throws(() => loadConfig({ ...production, SMS_PROVIDER: 'console' }), /console/);
    assert.throws(() => loadConfig({ ...production, DEV_OTP_IN_RESPONSE: 'true' }), /DEV_OTP/);
    assert.throws(() => loadConfig({ ...production, PUBLIC_URL: 'http://api.example' }), /https/);
    assert.throws(() => loadConfig({ HOST: '0.0.0.0', DEV_OTP_IN_RESPONSE: 'true' }), /loopback/);
  });
});
