import { randomUUID } from 'node:crypto';

/** One line per request. Logs the route pattern, never ids, tokens, numbers or bodies. */
export function requestLog({ config, logger }) {
  return (req, res, next) => {
    const started = process.hrtime.bigint();
    req.requestId = randomUUID().slice(0, 8);
    res.set('X-Request-Id', req.requestId);
    if (config.logRequests) {
      res.on('finish', () => {
        const ms = Number((process.hrtime.bigint() - started) / 1_000_000n);
        const route = req.route ? `${req.baseUrl.replace(/\/[A-Za-z0-9_-]{20,}/g, '/:id')}${req.route.path}` : '(unmatched)';
        logger.info(`${req.requestId} ${req.method} ${route} ${res.statusCode} ${ms}ms`);
      });
    }
    next();
  };
}
