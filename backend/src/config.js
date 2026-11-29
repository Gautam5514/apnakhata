import { randomBytes } from 'node:crypto';

const LOOPBACK = new Set(['127.0.0.1', '::1', 'localhost']);
const flag = (value) => value === 'true' || value === '1';

/** Reads and validates configuration. Fails at start-up rather than at first request. */
export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  const host = env.HOST || '127.0.0.1';
  const port = Number(env.PORT || 4000);
  const config = {
    production,
    host,
    port,
    publicUrl: (env.PUBLIC_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
    databasePath: env.DATABASE_PATH || './data/saakh.db',
    uploadDir: env.UPLOAD_DIR || './data/uploads',
    secret: env.APP_SECRET || '',
    corsOrigins: (env.CORS_ORIGINS || (production ? '' : 'http://localhost:8081'))
      .split(',').map((s) => s.trim()).filter(Boolean),
    smsProvider: env.SMS_PROVIDER || 'console',
    smsWebhookUrl: env.SMS_WEBHOOK_URL || '',
    smsWebhookToken: env.SMS_WEBHOOK_TOKEN || '',
    emailProvider: env.EMAIL_PROVIDER || (production ? 'none' : 'console'),
    smtpUrl: env.SMTP_URL || '',
    emailFrom: env.EMAIL_FROM || '',
    // Empty turns Google sign-in off.
    firebaseProjectId: (env.FIREBASE_PROJECT_ID || '').trim(),
    pushProvider: env.PUSH_PROVIDER || (production ? 'none' : 'console'),
    fcmServiceAccountFile: env.FCM_SERVICE_ACCOUNT_FILE || '',
    devOtpInResponse: flag(env.DEV_OTP_IN_RESPONSE),
    autoReminders: flag(env.AUTO_REMINDERS),
    smsCountryCodes: (env.SMS_COUNTRY_CODES || '91').split(',').map((s) => s.trim()).filter(Boolean),
    maxOtpPerDay: Number(env.MAX_OTP_PER_DAY || 500),
    backupDir: env.BACKUP_DIR ?? './data/backups',
    backupsToKeep: Number(env.BACKUPS_TO_KEEP || 7),
    logRequests: env.LOG_REQUESTS !== 'false',
    timezone: env.TIMEZONE || 'Asia/Kolkata',
    trustProxy: Number(env.TRUST_PROXY || 0),
    otp: { ttlMs: 5 * 60_000, cooldownMs: 30_000, windowMs: 60 * 60_000, maxSendsPerWindow: 5, maxAttempts: 5 },
    sessionDays: 60,
    maxUploadBytes: 5 * 1024 * 1024,
    // Limits that keep reminders from being used to pester people.
    reminders: { maxPerRule: 12, perOwnerPerDay: 50, perRecipientPerDay: 2 },
    rateLimits: { otpRequest: 20, otpVerify: 60, google: 30, api: 600, share: 120, windowMs: 10 * 60_000 },
  };

  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT is not valid');
  if (!['console', 'webhook'].includes(config.smsProvider)) throw new Error('SMS_PROVIDER must be console or webhook');
  if (config.smsProvider === 'webhook' && !config.smsWebhookUrl) throw new Error('SMS_WEBHOOK_URL is required');
  if (!['console', 'smtp', 'none'].includes(config.emailProvider)) throw new Error('EMAIL_PROVIDER must be console, smtp or none');
  if (config.emailProvider === 'smtp' && (!config.smtpUrl || !config.emailFrom)) throw new Error('SMTP_URL and EMAIL_FROM are required');
  if (config.firebaseProjectId && !/^[a-z0-9-]{4,40}$/.test(config.firebaseProjectId)) throw new Error('FIREBASE_PROJECT_ID is not a valid project id');
  if (!['console', 'fcm', 'none'].includes(config.pushProvider)) throw new Error('PUSH_PROVIDER must be console, fcm or none');
  if (config.pushProvider === 'fcm' && !config.fcmServiceAccountFile) throw new Error('FCM_SERVICE_ACCOUNT_FILE is required');
  if (!Number.isInteger(config.maxOtpPerDay) || config.maxOtpPerDay < 1) throw new Error('MAX_OTP_PER_DAY must be a positive number');
  if (!Number.isInteger(config.backupsToKeep) || config.backupsToKeep < 1) throw new Error('BACKUPS_TO_KEEP must be a positive number');
  if (!config.smsCountryCodes.every((code) => /^\d{1,3}$/.test(code))) throw new Error('SMS_COUNTRY_CODES must be digits, comma separated');
  try {
    new Intl.DateTimeFormat('en', { timeZone: config.timezone });
  } catch {
    throw new Error('TIMEZONE is not a known time zone');
  }
  if (config.devOtpInResponse && (production || !LOOPBACK.has(host))) {
    throw new Error('DEV_OTP_IN_RESPONSE is only allowed in development on a loopback HOST');
  }
  if (production) {
    if (config.secret.length < 32) throw new Error('APP_SECRET must be at least 32 characters in production');
    if (config.smsProvider === 'console') throw new Error('The console SMS provider would log login codes; use webhook in production');
    if (config.pushProvider === 'console') throw new Error('The console push provider would log customer data; use fcm or none');
    if (config.emailProvider === 'console') throw new Error('The console email provider would log customer data; use smtp or none');
    if (!config.publicUrl.startsWith('https://')) throw new Error('PUBLIC_URL must use https in production');
  }
  // Development without a secret: pending login codes simply expire on restart.
  if (!config.secret) config.secret = randomBytes(48).toString('base64url');
  return config;
}
