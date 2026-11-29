import { createPublicKey, verify } from 'node:crypto';

import { ApiError } from './errors.js';

const KEYS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const CLOCK_SKEW_S = 300;

const invalid = () => new ApiError(401, 'invalid_google', 'Google sign-in could not be confirmed. Try again.');
const decode = (part) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

/** Google's current signing keys, cached for as long as Google says they are valid. */
async function downloadKeys() {
  const response = await fetch(KEYS_URL, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Google keys: HTTP ${response.status}`);
  const maxAge = Number(/max-age=(\d+)/.exec(response.headers.get('cache-control') || '')?.[1] || 3600);
  return { keys: (await response.json()).keys, maxAgeMs: maxAge * 1000 };
}

/**
 * Checks a Firebase Authentication ID token without a service account: the signature
 * against Google's public keys, then that it was issued for this project by Google sign-in.
 * Returns `{ uid, email, name }`.
 */
export function createFirebaseVerifier({ projectId, fetchKeys = downloadKeys, now = Date.now }) {
  let cache = { keys: [], expiresAt: 0 };

  async function keyFor(kid) {
    if (now() >= cache.expiresAt || !cache.keys.some((k) => k.kid === kid)) {
      const { keys, maxAgeMs } = await fetchKeys();
      cache = { keys, expiresAt: now() + maxAgeMs };
    }
    return cache.keys.find((k) => k.kid === kid);
  }

  return async function verifyIdToken(token) {
    const parts = String(token).split('.');
    if (parts.length !== 3) throw invalid();
    let header;
    let claims;
    try {
      header = decode(parts[0]);
      claims = decode(parts[1]);
    } catch {
      throw invalid();
    }
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw invalid();

    let jwk;
    try {
      jwk = await keyFor(header.kid);
    } catch (error) {
      throw new ApiError(503, 'google_unavailable', 'Google sign-in is not reachable right now. Try again shortly.', error.message);
    }
    if (!jwk) throw invalid();
    const signed = verify(
      'RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'),
    );
    if (!signed) throw invalid();

    const seconds = now() / 1000;
    const ok = claims.aud === projectId
      && claims.iss === `https://securetoken.google.com/${projectId}`
      && typeof claims.sub === 'string' && claims.sub.length > 0 && claims.sub.length <= 128
      && Number.isFinite(claims.exp) && claims.exp > seconds - CLOCK_SKEW_S
      && Number.isFinite(claims.iat) && claims.iat < seconds + CLOCK_SKEW_S
      && claims.firebase?.sign_in_provider === 'google.com'
      && typeof claims.email === 'string' && claims.email_verified === true;
    if (!ok) throw invalid();
    return {
      uid: claims.sub,
      email: claims.email.toLowerCase().slice(0, 254),
      name: typeof claims.name === 'string' ? claims.name.trim().slice(0, 60) || null : null,
    };
  };
}
