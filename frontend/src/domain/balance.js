/**
 * balance = sum(GAVE) - sum(GOT)
 *   > 0  you will get (the party owes you)
 *   < 0  you will give (advance, or you owe the supplier)
 *   = 0  settled
 */

export const GAVE = 'GAVE';
export const GOT = 'GOT';

export const signed = (txn) => (txn.direction === GAVE ? txn.amount_paise : -txn.amount_paise);

export const balanceOf = (txns) => txns.reduce((sum, t) => sum + signed(t), 0);

export const balanceState = (paise) => (paise > 0 ? 'get' : paise < 0 ? 'give' : 'settled');

const chronological = (a, b) =>
  a.entry_date.localeCompare(b.entry_date) || a.created_at - b.created_at || a.id.localeCompare(b.id);

/** Oldest-first running balance, returned newest-first for the ledger screen. */
export function withRunningBalance(txns) {
  let running = 0;
  return [...txns]
    .sort(chronological)
    .map((t) => {
      running += signed(t);
      return { ...t, running_paise: running };
    })
    .reverse();
}

/** Receivables and payables are never netted against each other. */
export function dashboardTotals(parties) {
  let toCollect = 0;
  let toPay = 0;
  for (const p of parties) {
    if (p.balance_paise > 0) toCollect += p.balance_paise;
    else toPay -= p.balance_paise;
  }
  return { toCollect, toPay };
}

export function sumByDirection(txns) {
  let gave = 0;
  let got = 0;
  for (const t of txns) {
    if (t.direction === GAVE) gave += t.amount_paise;
    else got += t.amount_paise;
  }
  return { gave, got, net: gave - got };
}

export const SORTS = {
  recent: (a, b) => b.last_activity - a.last_activity,
  amount: (a, b) => Math.abs(b.balance_paise) - Math.abs(a.balance_paise),
  name: (a, b) => a.name.localeCompare(b.name),
  oldest: (a, b) => a.last_activity - b.last_activity,
};

export function filterParties(parties, { query = '', filter = 'all', sort = 'recent', today }) {
  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  return parties
    .filter((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !(digits && (p.phone || '').replace(/\D/g, '').includes(digits))) return false;
      if (filter === 'get') return p.balance_paise > 0;
      if (filter === 'give') return p.balance_paise < 0;
      if (filter === 'settled') return p.balance_paise === 0;
      if (filter === 'due') return Boolean(p.due_date) && p.due_date <= today && p.balance_paise > 0;
      if (filter === 'upcoming') return Boolean(p.due_date) && p.due_date > today && p.balance_paise > 0;
      return true;
    })
    .sort(SORTS[sort] || SORTS.recent);
}
