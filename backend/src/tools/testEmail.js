/**
 * Sends one test email with the settings in .env, to prove SMTP works before
 * reminders depend on it:   npm run email:test -- you@example.com
 */
import { loadConfig } from '../config.js';
import { createMailer } from '../providers/email.js';

const to = process.argv[2];
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to || '')) {
  console.error('Give the address to send to:  npm run email:test -- you@example.com');
  process.exit(1);
}
const config = loadConfig();
if (config.emailProvider !== 'smtp') {
  console.error(`EMAIL_PROVIDER is "${config.emailProvider}". Set EMAIL_PROVIDER=smtp, SMTP_URL and EMAIL_FROM in backend/.env first.`);
  process.exit(1);
}
try {
  await createMailer(config).send(to, 'Saakh email test', 'This is a test from your Saakh server. Email reminders are ready to send.');
  console.log(`Sent to ${to} from ${config.emailFrom}. Check the inbox (and the spam folder).`);
} catch (error) {
  // Never print the SMTP URL: it holds the password.
  console.error(`Not sent: ${error.code || ''} ${error.response || error.message}`.trim());
  process.exit(1);
}
