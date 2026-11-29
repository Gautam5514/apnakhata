/** Clearly fictional sample data so a new user can explore. */
import { addDays, toISODate } from '../domain/dates';
import { recordPayment, saveExpense, saveLoan } from './moneyRepos';
import { createParty, createTxn, saveCash, setDueDate } from './repos';
import { addMonths, monthOf } from '../domain/monthly';

const PEOPLE = [
  { kind: 'CUSTOMER', name: 'Anita Sharma', entries: [['GAVE', 45000, 24, 'Groceries'], ['GOT', 25000, 18, 'Cash'], ['GAVE', 15500, 6, 'Rice 5 kg'], ['GOT', 7500, 1]], due: 0 },
  { kind: 'CUSTOMER', name: 'Imran Qureshi', entries: [['GAVE', 1284000, 40, 'Cement bags'], ['GOT', 500000, 12, 'UPI'], ['GAVE', 219000, 3]], due: 5 },
  { kind: 'CUSTOMER', name: 'Meena Devi', entries: [['GAVE', 64000, 9, 'Monthly ration'], ['GOT', 64000, 2]] },
  { kind: 'CUSTOMER', name: 'Joseph Mathew', entries: [['GOT', 200000, 4, 'Advance for order']] },
  { kind: 'CUSTOMER', name: 'Suresh Yadav', entries: [['GAVE', 372500, 31, 'Paint and brushes'], ['GOT', 100000, 15]], due: -3 },
  { kind: 'CUSTOMER', name: 'Fatima Sheikh', entries: [['GAVE', 89900, 0, 'Stationery']] },
  { kind: 'SUPPLIER', name: 'Gupta Wholesale', entries: [['GOT', 2450000, 20, 'Stock purchase'], ['GAVE', 1500000, 8, 'Bank transfer']] },
  { kind: 'SUPPLIER', name: 'Lakshmi Dairy', entries: [['GOT', 186000, 5, 'Milk and curd'], ['GAVE', 186000, 1]] },
];

export async function seedSampleData(db, bookId) {
  const today = toISODate();
  for (const person of PEOPLE) {
    const partyId = await createParty(db, { bookId, kind: person.kind, name: person.name });
    for (const [direction, amountPaise, daysAgo, note] of person.entries) {
      await createTxn(db, { bookId, partyId, direction, amountPaise, entryDate: addDays(today, -daysAgo), note });
    }
    if (person.due !== undefined) await setDueDate(db, { bookId, partyId, dueDate: addDays(today, person.due) });
  }
  for (const [direction, amountPaise, daysAgo, mode, note] of [
    ['IN', 500000, 1, 'CASH', 'Opening cash'],
    ['IN', 124000, 0, 'CASH', 'Counter sales'],
    ['IN', 86000, 0, 'ONLINE', 'UPI sales'],
    ['OUT', 32000, 0, 'CASH', 'Tea and transport'],
  ]) {
    await saveCash(db, { bookId, direction, amountPaise, mode, note, entryDate: addDays(today, -daysAgo) });
  }
  for (const [category, amountPaise, daysAgo, note] of [
    ['FOOD', 38000, 0, 'Dinner'], ['TRAVEL', 22000, 1, 'Petrol'], ['BILLS', 149900, 4, 'Electricity'],
    ['SHOPPING', 89900, 7, 'Clothes'], ['RENT', 850000, 12, 'Room rent'],
  ]) {
    await saveExpense(db, { bookId, category, amountPaise, note, spentOn: addDays(today, -daysAgo) });
  }
  const month = monthOf(today);
  await saveLoan(db, { bookId, name: 'Bike loan', lender: 'City Bank', kind: 'VEHICLE', emiPaise: 325000, dueDay: 5, startMonth: month, months: 18 });
  const phoneLoan = await saveLoan(db, { bookId, name: 'Phone EMI', lender: 'Store finance', kind: 'PERSONAL', emiPaise: 150000, dueDay: 28, startMonth: addMonths(month, -2), months: 6 });
  await recordPayment(db, { loanId: phoneLoan, amountPaise: 300000, paidOn: today });
}
