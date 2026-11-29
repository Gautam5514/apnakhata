import { notFound } from '../lib/errors.js';

export const unknownRoute = (req, res, next) => next(notFound('Unknown route'));

/** Never leaks stack traces or SQL to clients. */
export function errorHandler(logger) {
  // Express recognises error handlers by their four arguments.
  return (error, req, res, _next) => {
    if (error.type === 'entity.too.large') {
      return res.status(413).json({ error: { code: 'too_large', message: 'Request is too large' } });
    }
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'bad_json', message: 'Body is not valid JSON' } });
    }
    if (error.status && error.code) {
      return res.status(error.status).json({ error: { code: error.code, message: error.message, ...error.details && { details: error.details } } });
    }
    logger.error(`${req.requestId ?? ''} ${req.method} ${req.route?.path ?? ''} failed:`, error);
    return res.status(500).json({ error: { code: 'internal', message: 'Something went wrong', requestId: req.requestId } });
  };
}
