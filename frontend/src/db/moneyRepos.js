/** Expenses, loans and loan payments. Rows are soft-deleted like the rest of the ledger. */
import * as Crypto from 'expo-crypto';

import { allocate } from '../domain/monthly';
import { clip } from '../domain/limits';

const id = () => Crypto.randomUUID();
const now = () => Date.now();
const clean = (value, field = 'note') => clip(value, field);

function assertAmount(paise) {
  if (!Number.isSafeInteger(paise) || paise <= 0) throw new Error('invalidAmount');
}

const setDeleted = (table) => (db, rowId, deleted) =>
  db.runAsync(`UPDATE ${table} SET deleted_at = ?, version = version + 1, updated_at = ? WHERE id = ?`, [
    deleted ? now() : null, now(), rowId,
  ]);

// ---------- expenses ----------

export const listExpenses = (db, bookId, period) =>
  db.getAllAsync(
    `SELECT * FROM expense WHERE business_id = ? AND deleted_at IS NULL AND spent_on BETWEEN ? AND ?
     ORDER BY spent_on DESC, created_at DESC`,
    [bookId, `${period}-01`, `${period}-31`],
  );

export const getExpense = (db, expenseId) => db.getFirstAsync('SELECT * FROM expense WHERE id = ?', [expenseId]);

export async function saveExpense(db, { id: expenseId, bookId, amountPaise, category, note, spentOn }) {
  assertAmount(amountPaise);
  const at = now();
  if (expenseId) {
    await db.runAsync(
      `UPDATE expense SET amount_paise = ?, category = ?, note = ?, spent_on = ?, version = version + 1, updated_at = ? WHERE id = ?`,
      [amountPaise, category, clean(note), spentOn, at, expenseId],
    );
    return expenseId;
  }
  const newId = id();
  await db.runAsync(
    'INSERT INTO expense (id, business_id, amount_paise, category, note, spent_on, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [newId, bookId, amountPaise, category, clean(note), spentOn, at, at],
  );
  return newId;
}

export const setExpenseDeleted = setDeleted('expense');

// ---------- loans ----------

export const listLoans = (db, bookId) =>
  db.getAllAsync('SELECT * FROM loan WHERE business_id = ? AND deleted_at IS NULL ORDER BY created_at', [bookId]);

export const listPayments = (db, bookId) =>
  db.getAllAsync('SELECT * FROM loan_payment WHERE business_id = ? AND deleted_at IS NULL ORDER BY period, created_at', [bookId]);

export const getLoan = (db, loanId) => db.getFirstAsync('SELECT * FROM loan WHERE id = ?', [loanId]);

export async function saveLoan(db, { id: loanId, bookId, name, lender, kind, emiPaise, dueDay, startMonth, months, note }) {
  assertAmount(emiPaise);
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) throw new Error('invalidDay');
  const at = now();
  // Once something is paid the first month is fixed, or paid months would slide out of the plan.
  const paid = loanId ? await db.getFirstAsync('SELECT COUNT(*) AS c FROM loan_payment WHERE loan_id = ? AND deleted_at IS NULL', [loanId]) : null;
  if (paid?.c) {
    const current = await db.getFirstAsync('SELECT start_month FROM loan WHERE id = ?', [loanId]);
    startMonth = current.start_month;
  }
  const values = [clip(name, 'name'), clean(lender, 'name'), kind, emiPaise, dueDay, startMonth, months || null, clean(note)];
  if (loanId) {
    await db.runAsync(
      `UPDATE loan SET name = ?, lender = ?, kind = ?, emi_paise = ?, due_day = ?, start_month = ?, months = ?, note = ?,
         version = version + 1, updated_at = ? WHERE id = ?`,
      [...values, at, loanId],
    );
    return loanId;
  }
  const newId = id();
  await db.runAsync(
    `INSERT INTO loan (name, lender, kind, emi_paise, due_day, start_month, months, note, id, business_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [...values, newId, bookId, at, at],
  );
  return newId;
}

export const setLoanClosed = (db, loanId, closed) =>
  db.runAsync('UPDATE loan SET closed_at = ?, version = version + 1, updated_at = ? WHERE id = ?', [closed ? now() : null, now(), loanId]);

export const setLoanDeleted = setDeleted('loan');

/**
 * Allocates `amountPaise` to the oldest unpaid instalments, using what is in the
 * database at this moment. `expected` is what the screen showed as already paid:
 * if that changed (a double tap, or a payment synced meanwhile) nothing is added.
 */
export async function recordPayment(db, { loanId, amountPaise, paidOn, expected }) {
  assertAmount(amountPaise);
  const loan = await db.getFirstAsync('SELECT * FROM loan WHERE id = ? AND deleted_at IS NULL', [loanId]);
  if (!loan) throw new Error('somethingWrong');
  const payments = await db.getAllAsync('SELECT * FROM loan_payment WHERE loan_id = ? AND deleted_at IS NULL', [loanId]);
  if (expected !== undefined && payments.reduce((sum, p) => sum + p.amount_paise, 0) !== expected) throw new Error('paymentChanged');
  const ids = [];
  for (const part of allocate(loan, payments, amountPaise)) {
    const newId = id();
    const at = now();
    await db.runAsync(
      `INSERT INTO loan_payment (id, business_id, loan_id, period, amount_paise, due_paise, paid_on, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId, loan.business_id, loanId, part.period, part.amountPaise, part.duePaise, paidOn, at, at],
    );
    ids.push(newId);
  }
  return ids;
}

export const restorePayment = (db, paymentId) => setDeleted('loan_payment')(db, paymentId, false);

export async function removePayments(db, ids) {
  for (const paymentId of ids) await setDeleted('loan_payment')(db, paymentId, true);
}

/** Loans and payments of every book, for phone alerts. */
export async function allLoans(db) {
  return {
    loans: await db.getAllAsync(
      'SELECT l.* FROM loan l JOIN business b ON b.id = l.business_id WHERE l.deleted_at IS NULL AND b.deleted_at IS NULL',
    ),
    payments: await db.getAllAsync('SELECT * FROM loan_payment WHERE deleted_at IS NULL'),
  };
}
