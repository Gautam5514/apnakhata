/**
 * SMS delivery is pluggable. `webhook` POSTs {to, message} to your gateway adapter
 * (MSG91, Twilio, ...). In India, commercial SMS also needs DLT-registered templates.
 */
export function createSms(config, logger = console) {
  if (config.smsProvider === 'webhook') {
    return {
      available: true,
      test: false,
      async send(to, message) {
        const response = await fetch(config.smsWebhookUrl, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            ...config.smsWebhookToken && { authorization: `Bearer ${config.smsWebhookToken}` },
          },
          body: JSON.stringify({ to: `+${to}`, message }),
          signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) throw new Error(`SMS gateway answered ${response.status}`);
      },
    };
  }
  return {
    available: true,
    test: true,
    async send(to, message) {
      logger.info(`[sms:console] to +${to}: ${message}`);
    },
  };
}
