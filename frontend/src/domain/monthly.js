/**
 * Loans (EMIs) and "what do I have to pay this month".
 * A period is 'YYYY-MM'. A loan owes `emi_paise` for every period from
 * `start_month`, for `months` periods (or until closed when months is empty).
 */
import { addDays, fromISODate, toISODate } from './dates';

export const monthOf = (iso) => iso.slice(0, 7);

export function addMonths(period, count) {
  const [year, month] = period.split('-').map(Number);
  return toISODate(new Date(year, month - 1 + count, 1)).slice(0, 7);
}

export const endOfMonth = (period) => addDays(`${addMonths(period, 1)}-01`, -1);

/** The due day, moved back when the month is shorter (31 -> 30 or 28). */
export function dueDateIn(period, day) {
  const last = fromISODate(endOfMonth(period)).getDate();
  return `${period}-${String(Math.min(day, last)).padStart(2, '0')}`;
}

export const lastPeriod = (loan) => (loan.months ? addMonths(loan.start_month, loan.months - 1) : null);

/**
 * Per period: how much was paid, and the instalment that applied when it was paid.
 * A later change of EMI must not turn a settled month back into a debt.
 */
export function periodTotals(loan, payments) {
  const totals = new Map();
  for (const p of payments) {
    if (p.loan_id !== loan.id || p.deleted_at) continue;
    const entry = totals.get(p.period) || { paid: 0, billed: null };
    entry.paid += p.amount_paise;
    if (p.due_paise) entry.billed = entry.billed === null ? p.due_paise : Math.min(entry.billed, p.due_paise);
    totals.set(p.period, entry);
  }
  return totals;
}

function instalment(loan, totals, period) {
  const { paid = 0, billed = null } = totals.get(period) || {};
  const required = billed === null ? loan.emi_paise : Math.min(loan.emi_paise, billed);
  return { period, date: dueDateIn(period, loan.due_day), paid, required, remaining: Math.max(0, required - paid) };
}

/** Periods from the start up to `until`, each with what is still unpaid. */
export function schedule(loan, payments, until) {
  const totals = periodTotals(loan, payments);
  const end = lastPeriod(loan);
  const rows = [];
  for (let period = loan.start_month; period <= until && (!end || period <= end); period = addMonths(period, 1)) {
    rows.push(instalment(loan, totals, period));
  }
  return rows;
}

/** The next `count` unpaid instalments dated `from` or later. */
export function upcomingInstalments(loan, payments, from, count) {
  if (loan.closed_at) return [];
  const totals = periodTotals(loan, payments);
  const end = lastPeriod(loan);
  const first = loan.start_month > monthOf(from) ? loan.start_month : monthOf(from);
  const rows = [];
  for (let i = 0, period = first; rows.length < count && i < 600 && (!end || period <= end); i += 1, period = addMonths(period, 1)) {
    const row = instalment(loan, totals, period);
    if (row.remaining && row.date >= from) rows.push(row);
  }
  return rows;
}

export function loanStatus(loan, payments, today) {
  const current = monthOf(today);
  const totals = periodTotals(loan, payments);
  const totalPaid = [...totals.values()].reduce((sum, v) => sum + v.paid, 0);
  const whole = loan.months ? schedule(loan, payments, lastPeriod(loan)) : null;
  const left = whole ? whole.reduce((sum, r) => sum + r.remaining, 0) : null;
  const completed = Boolean(loan.closed_at) || left === 0;

  const rows = schedule(loan, payments, current);
  const open = completed ? [] : rows.filter((r) => r.remaining > 0);
  const payThisMonth = open.reduce((sum, r) => sum + r.remaining, 0);
  const overdue = open.filter((r) => r.date < today).reduce((sum, r) => sum + r.remaining, 0);

  // The first unpaid instalment, which may lie in a later month.
  let next = open[0] || null;
  if (!next && !completed) next = upcomingInstalments(loan, payments, `${addMonths(current, 1)}-01`, 1)[0] || null;
  return { totalPaid, left, completed, payThisMonth, overdue, next, paidThisMonth: totals.get(current)?.paid || 0 };
}

/** Splits a payment over unpaid instalments, oldest first. */
export function allocate(loan, payments, amountPaise) {
  const totals = periodTotals(loan, payments);
  const end = lastPeriod(loan);
  const parts = [];
  let rest = amountPaise;
  for (let i = 0, period = loan.start_month; rest > 0 && i < 600 && (!end || period <= end); i += 1, period = addMonths(period, 1)) {
    const { remaining, required } = instalment(loan, totals, period);
    if (!remaining) continue;
    const part = Math.min(rest, remaining);
    parts.push({ period, amountPaise: part, duePaise: required });
    rest -= part;
  }
  return parts;
}

/** Everything to pay (and to collect) by the end of this month, soonest first. */
export function monthOverview({ loans, payments, parties, today }) {
  const end = endOfMonth(monthOf(today));
  const pay = [];
  const collect = [];
  for (const loan of loans) {
    const status = loanStatus(loan, payments, today);
    if (!status.payThisMonth) continue;
    pay.push({
      key: loan.id, type: 'loan', id: loan.id, title: loan.name, date: status.next.date,
      amount: status.payThisMonth, overdue: status.overdue > 0,
    });
  }
  for (const p of parties) {
    if (!p.due_date || p.due_date > end || !p.balance_paise) continue;
    const item = { key: p.id, type: 'person', id: p.id, title: p.name, date: p.due_date, amount: Math.abs(p.balance_paise), overdue: p.due_date < today };
    (p.balance_paise < 0 ? pay : collect).push(item);
  }
  const bySoonest = (a, b) => a.date.localeCompare(b.date) || b.amount - a.amount;
  pay.sort(bySoonest);
  collect.sort(bySoonest);
  return { pay, collect, payTotal: pay.reduce((sum, i) => sum + i.amount, 0) };
}

/**
 * Phone alerts: the day before and on the day. Loans are planned several months
 * ahead so reminders continue even if the app is not opened.
 */
export function upcomingAlerts({ loans, payments, parties, today, limit = 60, monthsAhead = 4 }) {
  const alerts = [];
  const add = (kind, name, date, amount) => {
    for (const [on, early] of [[addDays(date, -1), true], [date, false]]) {
      if (on >= today) alerts.push({ kind, name, on, early, amount });
    }
  };
  for (const loan of loans) {
    for (const row of upcomingInstalments(loan, payments, today, monthsAhead)) add('loan', loan.name, row.date, row.remaining);
  }
  for (const p of parties) {
    if (!p.due_date || !p.balance_paise) continue;
    const kind = p.balance_paise > 0 ? 'collect' : 'pay';
    const amount = Math.abs(p.balance_paise);
    if (p.due_date >= today) add(kind, p.name, p.due_date, amount);
    // A missed date gets a nudge tomorrow and again a week on.
    else for (const days of [1, 7]) alerts.push({ kind, name: p.name, on: addDays(today, days), early: false, late: true, amount });
  }
  return alerts.sort((a, b) => a.on.localeCompare(b.on)).slice(0, limit);
}
