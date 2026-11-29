import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db/index.js';
import { scheduleReminders } from './jobs/autoReminders.js';
import { scheduleHousekeeping } from './jobs/housekeeping.js';
import { createMailer } from './providers/email.js';
import { createPush } from './providers/push.js';
import { createSms } from './providers/sms.js';

const logger = console;
const config = loadConfig();
const db = openDatabase(config.databasePath);
const deps = { db, config, logger, sms: createSms(config, logger), mailer: createMailer(config, logger), push: createPush(config, logger) };

const server = createApp(deps).listen(config.port, config.host, (error) => {
  if (error) {
    logger.error(error.code === 'EADDRINUSE' ? `Port ${config.port} is already in use. Is the server already running?` : error);
    process.exit(1);
  }
  logger.info(`Saakh API listening on http://${config.host}:${config.port} (${config.production ? 'production' : 'development'})`);
  if (!config.production && config.smsProvider === 'console') logger.info('Login codes are printed here instead of being sent.');
  logger.info(`Automatic reminders: ${config.autoReminders ? 'on' : 'off'} (SMS: ${config.smsProvider}, email: ${config.emailProvider})`);
  logger.info(`Push notifications: ${config.pushProvider}`);
});
// Slow or stuck clients must not hold connections open.
server.requestTimeout = 30_000;
server.headersTimeout = 15_000;

const stopHousekeeping = scheduleHousekeeping(deps);
const stopReminders = config.autoReminders ? scheduleReminders(deps) : async () => {};

let closing = false;
async function shutDown(reason, code) {
  if (closing) return;
  closing = true;
  logger.info(`Shutting down (${reason})`);
  setTimeout(() => process.exit(1), 40_000).unref();
  stopHousekeeping();
  const closed = new Promise((resolve) => server.close(resolve));
  server.closeIdleConnections();
  // Wait for a message already being sent before closing the database.
  await Promise.allSettled([stopReminders(), closed]);
  db.close();
  process.exit(code);
}

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => shutDown(signal, 0));
// An unknown error leaves unknown state: log it, close cleanly and let the supervisor restart.
for (const event of ['uncaughtException', 'unhandledRejection']) {
  process.on(event, (error) => {
    logger.error(`${event}:`, error);
    shutDown(event, 1);
  });
}
