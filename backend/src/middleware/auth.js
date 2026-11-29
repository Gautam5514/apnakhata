import { sha256 } from '../lib/crypto.js';
import { forbidden, notFound, unauthorized } from '../lib/errors.js';

const RANK = { viewer: 1, editor: 2, owner: 3 };
const TOUCH_EVERY_MS = 60 * 60_000;

/** Requires `Authorization: Bearer <token>`; sessions slide while in use. */
export function requireAuth({ db, config }) {
  return (req, res, next) => {
    const token = /^Bearer ([A-Za-z0-9_-]{20,200})$/.exec(req.get('authorization') || '')?.[1];
    if (!token) return next(unauthorized());
    const now = Date.now();
    const session = db.get('SELECT * FROM session WHERE token_hash = ? AND expires_at > ?', sha256(token), now);
    if (!session) return next(unauthorized());
    if (now - session.last_seen_at > TOUCH_EVERY_MS) {
      db.run('UPDATE session SET last_seen_at = ?, expires_at = ? WHERE id = ?', now, now + config.sessionDays * 86_400_000, session.id);
    }
    req.sessionId = session.id;
    req.userId = session.user_id;
    return next();
  };
}

export const roleOf = (db, bookId, userId) =>
  db.get('SELECT role FROM membership WHERE business_id = ? AND user_id = ?', bookId, userId)?.role ?? null;

export const atLeast = (role, needed) => (RANK[role] || 0) >= RANK[needed];

/** Guards a /:bookId route. Strangers get "not found" so ids cannot be probed. */
export function requireRole(db, needed) {
  return (req, res, next) => {
    const role = roleOf(db, req.params.bookId, req.userId);
    if (!role) return next(notFound('Book not found'));
    if (!atLeast(role, needed)) return next(forbidden(`Only an ${needed} can do this`));
    req.role = role;
    return next();
  };
}
