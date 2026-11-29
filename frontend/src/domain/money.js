/** Money is always an integer number of paise. Never use floats for storage. */

export const MAX_PAISE = 99_999_999_999; // ₹99,99,99,999.99

/** Indian digit grouping: 1234567 -> "12,34,567". */
export function groupIndian(digits) {
  const head = digits.slice(0, -3);
  const tail = digits.slice(-3);
  return head ? `${head.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${tail}` : tail;
}

/** formatINR(123456750) -> "₹12,34,567.50". Paise are hidden when zero. */
export function formatINR(paise, { symbol = true, sign = false } = {}) {
  const negative = paise < 0;
  const abs = Math.abs(Math.round(paise));
  const rupees = groupIndian(String(Math.floor(abs / 100)));
  const rest = abs % 100;
  const fraction = rest ? `.${String(rest).padStart(2, '0')}` : '';
  const prefix = negative ? '-' : sign && paise > 0 ? '+' : '';
  return `${prefix}${symbol ? '₹' : ''}${rupees}${fraction}`;
}

/** Plain decimal rupees for CSV and UPI links: 123450 -> "1234.50". */
export function paiseToDecimal(paise) {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(Math.round(paise));
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** "1,234.5" -> 123450. Returns null for anything that is not a plain amount. */
export function parseRupees(input) {
  const match = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(String(input).replace(/,/g, '').trim());
  return match ? Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0')) : null;
}
