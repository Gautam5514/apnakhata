/**
 * balance = sum(GAVE) - sum(GOT). Above zero is "to collect", below zero "to pay".
 * Amounts are integer paise. These rules mirror the app; keep the two in step.
 */
export const signed = (t) => (t.direction === 'GAVE' ? t.amount_paise : -t.amount_paise);

export function withRunningBalance(oldestFirst) {
  let running = 0;
  return oldestFirst.map((t) => {
    running += signed(t);
    return { ...t, running_paise: running };
  });
}

export function formatINR(paise) {
  const abs = Math.abs(paise);
  const digits = String(Math.floor(abs / 100));
  const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const rest = abs % 100;
  return `${paise < 0 ? '-' : ''}₹${head ? `${head},` : ''}${digits.slice(-3)}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
}

export const paiseToDecimal = (paise) =>
  `${paise < 0 ? '-' : ''}${Math.floor(Math.abs(paise) / 100)}.${String(Math.abs(paise) % 100).padStart(2, '0')}`;

export function csvCell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
