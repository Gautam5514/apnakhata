/**
 * Push notifications to phones, so people hear about changes while the app is closed.
 * `fcm` sends through Firebase Cloud Messaging (free) with a service account key;
 * `console` prints them (development); `none` turns them off.
 *
 * `send(token, message)` resolves to 'sent', or 'gone' when the phone no longer has the app.
 */
import { sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

export function readServiceAccount(file) {
  let account;
  try {
    account = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`FCM_SERVICE_ACCOUNT_FILE could not be read: ${error.message}`);
  }
  if (account.type !== 'service_account' || !account.project_id || !account.client_email || !account.private_key) {
    throw new Error('FCM_SERVICE_ACCOUNT_FILE is not a Firebase service account key');
  }
  return account;
}

export function createFcm(account, { fetchImpl = fetch, now = Date.now } = {}) {
  let access = { token: null, expiresAt: 0 };

  /** Google access tokens last an hour; one is shared by every send until it is nearly spent. */
  async function accessToken() {
    if (now() < access.expiresAt - 60_000) return access.token;
    const issued = Math.floor(now() / 1000);
    const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
      iss: account.client_email, scope: SCOPE, aud: TOKEN_URL, iat: issued, exp: issued + 3600,
    })}`;
    const assertion = `${unsigned}.${sign('RSA-SHA256', Buffer.from(unsigned), account.private_key).toString('base64url')}`;
    const response = await fetchImpl(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
      signal: AbortSignal.timeout(10_000),
    });
    const reply = await response.json().catch(() => ({}));
    if (!response.ok || !reply.access_token) throw new Error(`Google refused the service account (${reply.error || response.status})`);
    access = { token: reply.access_token, expiresAt: now() + (Number(reply.expires_in) || 3600) * 1000 };
    return access.token;
  }

  return {
    available: true,
    test: false,
    /** `dryRun` asks Firebase to check the message and token without delivering it. */
    async send(token, { title, body, data = {}, channel = 'activity' }, { dryRun = false } = {}) {
      const response = await fetchImpl(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${await accessToken()}` },
        body: JSON.stringify({
          validate_only: dryRun,
          message: {
            token,
            // A "notification" message is shown by the phone itself, even when the app is not running.
            notification: { title, body },
            data: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, String(value)])),
            android: { priority: 'HIGH', notification: { channel_id: channel } },
          },
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (response.ok) return 'sent';
      const error = (await response.json().catch(() => ({}))).error || {};
      const code = error.details?.find((d) => d.errorCode)?.errorCode || error.status;
      // The app was removed or its token replaced: stop sending to this one.
      if (response.status === 404 || code === 'UNREGISTERED' || (code === 'INVALID_ARGUMENT' && /registration token/i.test(error.message || ''))) return 'gone';
      throw new Error(`FCM answered ${response.status} ${code || ''}`.trim());
    },
  };
}

export function createPush(config, logger = console) {
  if (config.pushProvider === 'fcm') return createFcm(readServiceAccount(config.fcmServiceAccountFile));
  if (config.pushProvider === 'none') return { available: false, test: false, send: async () => 'sent' };
  return {
    available: true,
    test: true,
    async send(token, { title, body }) {
      logger.info(`[push:console] to …${token.slice(-8)}: ${title} — ${body}`);
      return 'sent';
    },
  };
}
