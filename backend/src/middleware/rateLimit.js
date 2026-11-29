import { tooMany } from '../lib/errors.js';

/**
 * Fixed-window limiter held in memory: right for one process.
 * Use a shared store before running several instances.
 */
export function rateLimit({ max, windowMs, key = (req) => req.ip }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    const id = key(req);
    let entry = hits.get(id);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(id, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return next(tooMany('rate_limited', retryAfter));
    }
    return next();
  };
}
