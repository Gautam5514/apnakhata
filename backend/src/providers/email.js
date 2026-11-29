/**
 * Email delivery. `smtp` uses any SMTP account; `console` only prints (development);
 * `none` turns email reminders off.
 */
import nodemailer from 'nodemailer';

export function createMailer(config, logger = console) {
  if (config.emailProvider === 'smtp') {
    const transport = nodemailer.createTransport({
      url: config.smtpUrl, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
    });
    return {
      available: true,
      test: false,
      send: (to, subject, text) => transport.sendMail({ from: config.emailFrom, to, subject, text }),
    };
  }
  const printing = config.emailProvider === 'console';
  return {
    available: printing,
    test: printing,
    async send(to, subject, text) {
      logger.info(`[email:console] to ${to} | ${subject}\n${text}`);
    },
  };
}
