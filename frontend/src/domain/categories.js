export const EXPENSE_CATEGORIES = ['FOOD', 'TRAVEL', 'RENT', 'BILLS', 'SHOPPING', 'HEALTH', 'EDUCATION', 'OTHER'];
export const LOAN_KINDS = ['VEHICLE', 'HOME', 'PERSONAL', 'EDUCATION', 'OTHER'];

/** Largest spending first, with each category's share of the total. */
export function byCategory(expenses) {
  const sums = new Map();
  for (const e of expenses) sums.set(e.category, (sums.get(e.category) || 0) + e.amount_paise);
  const total = [...sums.values()].reduce((a, b) => a + b, 0);
  return [...sums]
    .map(([category, paise]) => ({ category, paise, share: total ? paise / total : 0 }))
    .sort((a, b) => b.paise - a.paise);
}
