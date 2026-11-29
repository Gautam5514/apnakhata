import { formatDate, friendlyDate, toISODate } from '../domain/dates';

/** Label and colour for a collection or payment date. Returns null when none applies. */
export function dueInfo(party, t, lang) {
  if (!party?.due_date || !party.balance_paise) return null;
  const pay = party.balance_paise < 0;
  const today = toISODate();
  const date = formatDate(party.due_date, lang, { year: false });
  if (party.due_date < today) return { text: t(pay ? 'payOverdue' : 'overdue', { date }), color: 'error', state: 'overdue' };
  if (party.due_date === today) return { text: t(pay ? 'payToday' : 'dueToday'), color: 'accent', state: 'today' };
  const label = friendlyDate(party.due_date, lang, { today: t('today'), yesterday: t('yesterday'), tomorrow: t('tomorrow') });
  return { text: t(pay ? 'payOn' : 'dueOn', { date: label }), color: 'text2', state: 'upcoming' };
}
