import { Router } from 'express';
import { z } from 'zod';

import { hashOtp, newId, newOtp, newToken, safeEqual, sha256 } from '../lib/crypto.js';
import { ApiError, badRequest, notFound, tooMany } from '../lib/errors.js';
import { createFirebaseVerifier } from '../lib/firebaseToken.js';
import { localParts } from '../lib/time.js';
import { countryAllowed, parse, phone } from '../lib/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';

const requestBody = z.object({ phone });
const verifyBody = z.object({ phone, code: z.string().regex(/^\d{6}$/), device: z.string().trim().max(80).optional() });
const googleBody = z.object({ idToken: z.string().min(100).max(4096), device: z.string().trim().max(80).optional() });
const invalidCode = () => new ApiError(401, 'invalid_code', 'That code is wrong or has expired');

/** Decides atomically whether a new code may be sent, and stores it. */
function admitSend({ db, config }, number, code, now) {
  const { ttlMs, cooldownMs, windowMs, maxSendsPerWindow } = config.otp;
  return db.transaction(() => {
    const row = db.get('SELECT * FROM otp_challenge WHERE phone = ?', number);
    const fresh = !row || now - row.window_started_at >= windowMs;
    if (row && now - row.last_sent_at < cooldownMs) {
      throw tooMany('otp_cooldown', Math.ceil((row.last_sent_at + cooldownMs - now) / 1000));
    }
    if (!fresh && row.sends >= maxSendsPerWindow) {
      throw tooMany('otp_limit', Math.ceil((row.window_started_at + windowMs - now) / 1000));
    }
    // A ceiling on total spend, whatever the number or address.
    if (db.countToday('otp', localParts(config.timezone, new Date(now)).date) > config.maxOtpPerDay) throw tooMany('otp_limit', 3600);
    db.run(
      `INSERT INTO otp_challenge (phone, code_hash, expires_at, attempts, last_sent_at, window_started_at, sends)
       VALUES (?, ?, ?, 0, ?, ?, ?)
       ON CONFLICT(phone) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0,
         last_sent_at = excluded.last_sent_at, window_started_at = excluded.window_started_at, sends = excluded.sends`,
      number, hashOtp(config.secret, number, code), now + ttlMs, now, fresh ? now : row.window_started_at, fresh ? 1 : row.sends + 1,
    );
  });
}

/** Counts the attempt first, then compares; a correct code works exactly once. */
function consumeCode({ db, config }, number, code, now) {
  const ok = db.transaction(() => {
    const row = db.get('SELECT * FROM otp_challenge WHERE phone = ?', number);
    if (!row?.code_hash || row.expires_at <= now || row.attempts >= config.otp.maxAttempts) return false;
    db.run('UPDATE otp_challenge SET attempts = attempts + 1 WHERE phone = ?', number);
    if (!safeEqual(row.code_hash, hashOtp(config.secret, number, code))) return false;
    // Keep the send counters so verifying does not reset the hourly limit.
    db.run('UPDATE otp_challenge SET code_hash = NULL WHERE phone = ?', number);
    return true;
  });
  if (!ok) throw invalidCode();
}

/** Starts a session and clears this person's expired ones. Call inside a transaction. */
function openSession({ db, config }, userId, device, now) {
  const token = newToken();
  const expiresAt = now + config.sessionDays * 86_400_000;
  db.run('DELETE FROM session WHERE user_id = ? AND expires_at <= ?', userId, now);
  db.run(
    'INSERT INTO session (id, user_id, token_hash, device, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    newId(), userId, sha256(token), device || null, now, now, expiresAt,
  );
  return { token, expiresAt };
}

const loginReply = (db, user) => ({
  token: user.token,
  expiresAt: user.expiresAt,
  serverId: db.serverId(),
  user: { id: user.id, phone: user.phone, email: user.email ?? null, name: user.name },
});

export function authRoutes(deps) {
  const { db, config, sms } = deps;
  const router = Router();
  const auth = requireAuth(deps);
  const { rateLimits } = config;

  router.post('/otp/request', rateLimit({ max: rateLimits.otpRequest, windowMs: rateLimits.windowMs }), async (req, res) => {
    const { phone: number } = parse(requestBody, req.body);
    if (!countryAllowed(config, number)) throw badRequest('Login is not available for this country code');
    const code = newOtp();
    admitSend(deps, number, code, Date.now());
    try {
      await sms.send(number, `${code} is your Saakh login code. It expires in 5 minutes. Do not share it.`);
    } catch (error) {
      deps.logger.error('OTP delivery failed:', error.message);
      throw new ApiError(502, 'sms_failed', 'The code could not be sent. Try again shortly.');
    }
    res.status(202).json({
      sent: true,
      resendAfter: config.otp.cooldownMs / 1000,
      ...config.devOtpInResponse && { devCode: code },
    });
  });

  router.post('/otp/verify', rateLimit({ max: rateLimits.otpVerify, windowMs: rateLimits.windowMs }), (req, res) => {
    const { phone: number, code, device } = parse(verifyBody, req.body);
    const now = Date.now();
    consumeCode(deps, number, code, now);
    const user = db.transaction(() => {
      let found = db.get('SELECT * FROM user WHERE phone = ?', number);
      if (!found) {
        found = { id: newId(), phone: number, name: null, email: null };
        db.run('INSERT INTO user (id, phone, created_at) VALUES (?, ?, ?)', found.id, number, now);
      }
      return { ...found, ...openSession(deps, found.id, device, now) };
    });
    res.json(loginReply(db, user));
  });

  // Firebase has already checked the Google account; this exchanges its proof for a Saakh session.
  const verifyGoogle = deps.verifyGoogle || (config.firebaseProjectId ? createFirebaseVerifier({ projectId: config.firebaseProjectId }) : null);

  router.post('/google', rateLimit({ max: rateLimits.google, windowMs: rateLimits.windowMs }), async (req, res) => {
    const { idToken, device } = parse(googleBody, req.body);
    if (!verifyGoogle) throw new ApiError(503, 'google_off', 'Google sign-in is not set up on this server');
    const google = await verifyGoogle(idToken);
    const now = Date.now();
    const user = db.transaction(() => {
      let found = db.get('SELECT * FROM user WHERE google_uid = ?', google.uid);
      if (!found) {
        found = { id: newId(), phone: null, name: google.name, email: google.email };
        db.run('INSERT INTO user (id, google_uid, email, name, created_at) VALUES (?, ?, ?, ?, ?)', found.id, google.uid, google.email, google.name, now);
      } else if (found.email !== google.email) {
        // The address on a Google account can change; the account itself is the same.
        db.run('UPDATE user SET email = ? WHERE id = ?', google.email, found.id);
        found.email = google.email;
      }
      return { ...found, ...openSession(deps, found.id, device, now) };
    });
    res.json(loginReply(db, user));
  });

  router.post('/logout', auth, (req, res) => {
    db.run('DELETE FROM session WHERE id = ?', req.sessionId);
    res.status(204).end();
  });

  router.get('/sessions', auth, (req, res) => {
    const sessions = db.all(
      'SELECT id, device, created_at, last_seen_at FROM session WHERE user_id = ? AND expires_at > ? ORDER BY last_seen_at DESC',
      req.userId, Date.now(),
    );
    res.json({ sessions: sessions.map((s) => ({ ...s, current: s.id === req.sessionId })) });
  });

  router.delete('/sessions/:sessionId', auth, (req, res) => {
    const { changes } = db.run('DELETE FROM session WHERE id = ? AND user_id = ?', req.params.sessionId, req.userId);
    if (!changes) throw notFound('Session not found');
    res.status(204).end();
  });

  return router;
}
