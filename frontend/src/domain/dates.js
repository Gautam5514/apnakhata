/** Business dates are local 'YYYY-MM-DD' strings; instants are epoch ms. */

const pad = (n) => String(n).padStart(2, '0');

export const toISODate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function fromISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso, days) {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export const startOfMonth = (iso) => `${iso.slice(0, 7)}-01`;

const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्तू', 'नव', 'दिस'],
};
export const WEEKDAYS = {
  en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
};

export const monthName = (index, lang = 'en') => (MONTHS[lang] || MONTHS.en)[index];

/** "29 Nov 2026" */
export function formatDate(iso, lang = 'en', { year = true } = {}) {
  const d = fromISODate(iso);
  return `${d.getDate()} ${monthName(d.getMonth(), lang)}${year ? ` ${d.getFullYear()}` : ''}`;
}

/** "Today", "Yesterday" or a date. `words` supplies translated labels. */
export function friendlyDate(iso, lang, words, today = toISODate()) {
  if (iso === today) return words.today;
  if (iso === addDays(today, -1)) return words.yesterday;
  if (iso === addDays(today, 1)) return words.tomorrow;
  return formatDate(iso, lang, { year: iso.slice(0, 4) !== today.slice(0, 4) });
}

export function formatTime(ms) {
  const d = new Date(ms);
  const h = d.getHours() % 12 || 12;
  return `${h}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
}

/** Cells for a month calendar; null pads the first week. */
export function monthGrid(year, month) {
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells = Array(first).fill(null);
  for (let d = 1; d <= days; d += 1) cells.push(toISODate(new Date(year, month, d)));
  while (cells.length % 7) cells.push(null);
  return cells;
}
