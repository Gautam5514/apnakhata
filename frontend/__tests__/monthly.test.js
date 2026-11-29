/** @jest-environment node */
import { byCategory } from '../src/domain/categories';
import { addMonths, allocate, dueDateIn, loanStatus, monthOverview, upcomingAlerts } from '../src/domain/monthly';

const loan = (extra) => ({ id: 'l', name: 'Bike', emi_paise: 300000, due_day: 5, start_month: '2026-09', months: 6, closed_at: null, ...extra });
const paid = (period, rupees) => ({ loan_id: 'l', period, amount_paise: rupees * 100 });

describe('loan months', () => {
  it('handles short months and year ends', () => {
    expect(dueDateIn('2027-02', 31)).toBe('2027-02-28');
    expect(dueDateIn('2028-02', 30)).toBe('2028-02-29');
    expect(addMonths('2026-11', 3)).toBe('2027-02');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
  });

  it('adds late instalments to this month', () => {
    const status = loanStatus(loan(), [paid('2026-09', 3000)], '2026-11-02');
    expect(status.payThisMonth).toBe(600000); // October (late) and November
    expect(status.overdue).toBe(300000); // November is not due until the 5th
    expect(status.next).toMatchObject({ period: '2026-10', date: '2026-10-05' });
    expect(status.left).toBe(1500000);
  });

  it('shows the next month once this one is paid, and finishes', () => {
    const upToDate = [paid('2026-09', 3000), paid('2026-10', 3000), paid('2026-11', 3000)];
    const status = loanStatus(loan(), upToDate, '2026-11-20');
    expect(status).toMatchObject({ payThisMonth: 0, overdue: 0, completed: false });
    expect(status.next.date).toBe('2026-12-05');
    const done = loanStatus(loan({ months: 3 }), upToDate, '2026-11-20');
    expect(done).toMatchObject({ completed: true, left: 0, payThisMonth: 0, next: null });
  });

  it('does not ask for a loan that has not started or was closed', () => {
    expect(loanStatus(loan({ start_month: '2027-01' }), [], '2026-11-20')).toMatchObject({ payThisMonth: 0, next: { date: '2027-01-05' } });
    expect(loanStatus(loan({ closed_at: 1 }), [], '2026-11-20').payThisMonth).toBe(0);
  });

  it('spreads a payment over the oldest unpaid months and never overpays', () => {
    expect(allocate(loan(), [paid('2026-09', 1000)], 700000)).toEqual([
      { period: '2026-09', amountPaise: 200000, duePaise: 300000 },
      { period: '2026-10', amountPaise: 300000, duePaise: 300000 },
      { period: '2026-11', amountPaise: 200000, duePaise: 300000 },
    ]);
    const total = allocate(loan({ months: 2 }), [], 99999999).reduce((s, p) => s + p.amountPaise, 0);
    expect(total).toBe(600000);
  });
});

describe('this month in one place', () => {
  const parties = [
    { id: 'a', name: 'Friend', balance_paise: -50000, due_date: '2026-11-25' },
    { id: 'b', name: 'Later', balance_paise: -70000, due_date: '2026-12-02' },
    { id: 'c', name: 'Owes me', balance_paise: 20000, due_date: '2026-11-10' },
  ];
  const input = { loans: [loan({ start_month: '2026-11' })], payments: [], parties, today: '2026-11-20' };

  it('totals what to pay and keeps what to collect separate', () => {
    const overview = monthOverview(input);
    expect(overview.pay.map((i) => i.title)).toEqual(['Bike', 'Friend']);
    expect(overview.payTotal).toBe(350000);
    expect(overview.collect.map((i) => [i.title, i.overdue])).toEqual([['Owes me', true]]);
  });

  it('plans alerts the day before and on the day, only in the future', () => {
    const alerts = upcomingAlerts(input);
    expect(alerts.filter((a) => a.name === 'Friend').map((a) => a.on)).toEqual(['2026-11-24', '2026-11-25']);
    // the unpaid November instalment is past, so planning starts in December and runs four months ahead
    const bike = alerts.filter((a) => a.name === 'Bike').map((a) => a.on);
    expect(bike.slice(0, 4)).toEqual(['2026-12-04', '2026-12-05', '2027-01-04', '2027-01-05']);
    expect(bike).toHaveLength(8);
    // a missed date is nudged tomorrow and a week later
    expect(alerts.filter((a) => a.name === 'Owes me').map((a) => [a.on, a.late])).toEqual([['2026-11-21', true], ['2026-11-27', true]]);
  });

  it('ranks spending by category', () => {
    expect(byCategory([{ category: 'FOOD', amount_paise: 100 }, { category: 'RENT', amount_paise: 300 }]).map((r) => [r.category, r.share]))
      .toEqual([['RENT', 0.75], ['FOOD', 0.25]]);
  });
});

describe('editing a loan after payments', () => {
  const billed = (period, rupees, due = rupees) => ({ loan_id: 'l', period, amount_paise: rupees * 100, due_paise: due * 100 });
  const three = (emi) => loan({ emi_paise: emi, start_month: '2026-09', months: 3 });
  const twoPaid = [billed('2026-09', 1000), billed('2026-10', 1000)];

  it('does not call a loan finished while a month is unpaid after the EMI drops', () => {
    const status = loanStatus(three(60000), twoPaid, '2026-11-29');
    expect(status).toMatchObject({ completed: false, left: 60000, payThisMonth: 60000 });
  });

  it('keeps settled months settled when the EMI rises', () => {
    const status = loanStatus(three(120000), twoPaid, '2026-11-29');
    expect(status).toMatchObject({ overdue: 120000, payThisMonth: 120000, left: 120000 });
    expect(status.next.period).toBe('2026-11');
  });

  it('still owes the rest of a part-paid month at the amount billed', () => {
    const status = loanStatus(three(120000), [billed('2026-09', 400, 1000)], '2026-09-01');
    expect(status.next.remaining).toBe(60000);
  });

  it('alerts for this month even when an older one is unpaid', () => {
    const dues = upcomingAlerts({ loans: [loan({ due_day: 30, start_month: '2026-10' })], payments: [], parties: [], today: '2026-11-29' });
    expect(dues.slice(0, 2).map((a) => a.on)).toEqual(['2026-11-29', '2026-11-30']);
  });

  it('plans nothing for a closed loan', () => {
    expect(upcomingAlerts({ loans: [loan({ closed_at: 1 })], payments: [], parties: [], today: '2026-11-29' })).toEqual([]);
  });
});
