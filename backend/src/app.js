import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { requireAuth } from './middleware/auth.js';
import { errorHandler, unknownRoute } from './middleware/errors.js';
import { rateLimit } from './middleware/rateLimit.js';
import { requestLog } from './middleware/requestLog.js';
import { accountRoutes } from './modules/account.js';
import { attachmentRoutes } from './modules/attachments.js';
import { authRoutes } from './modules/auth.js';
import { bookRoutes, inviteRoutes } from './modules/members.js';
import { reportRoutes } from './modules/reports.js';
import { optoutRoutes, reminderRoutes } from './modules/remind.js';
import { publicShareRoutes, shareRoutes } from './modules/share.js';
import { syncRoutes } from './modules/sync.js';

/** @param {{ db, config, sms, mailer, push, logger }} deps — injected so tests can swap them. */
export function createApp(deps) {
  const { db, config } = deps;
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);
  app.use(requestLog(deps));
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: config.corsOrigins, maxAge: 600 }));

  app.get('/health', (req, res) => {
    db.get('SELECT 1 AS ok');
    res.json({ status: 'ok', reminders: config.autoReminders ? { lastRunAt: deps.jobs?.lastRunAt ?? null } : 'off' });
  });
  app.use('/u', optoutRoutes(deps));
  app.use('/s', publicShareRoutes(deps));

  app.use('/v1', express.json({ limit: '1mb' }));
  app.use('/v1/auth', authRoutes(deps));

  const signedIn = [requireAuth(deps), rateLimit({ max: config.rateLimits.api, windowMs: config.rateLimits.windowMs, key: (req) => req.userId })];
  app.use('/v1/me', signedIn, accountRoutes(deps));
  app.use('/v1/sync', signedIn, syncRoutes(deps));
  app.use('/v1/invites', signedIn, inviteRoutes(deps));
  app.use('/v1/books', signedIn, bookRoutes(deps), reportRoutes(deps), reminderRoutes(deps), shareRoutes(deps), attachmentRoutes(deps));

  app.use(unknownRoute);
  app.use(errorHandler(deps.logger));
  return app;
}
