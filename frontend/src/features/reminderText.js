import { formatDate, toISODate } from '../domain/dates';
import { formatINR } from '../domain/money';
import { translate } from '../i18n';
import { useSettings } from '../store/settings';

/** Exactly what the customer receives, in their reminder language. */
export function buildReminderText({ party, book, language }) {
  const lang = language || party.reminder_lang || useSettings.getState().language;
  const lines = [
    translate(lang, 'reminderText', {
      name: party.name,
      business: book?.name || '',
      amount: formatINR(party.balance_paise),
      date: formatDate(toISODate(), lang),
    }),
  ];
  if (book?.upi_vpa) lines.push(translate(lang, 'reminderUpi', { vpa: book.upi_vpa }));
  lines.push(translate(lang, 'reminderThanks'));
  return lines.join('\n');
}
