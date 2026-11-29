/** The server's field limits. Text is trimmed to them before it is saved. */
export const LIMITS = { name: 60, phone: 24, email: 120, address: 120, note: 500, vpa: 100 };

/** Trimmed to the limit, or null when empty. Never splits an emoji or other pair. */
export function clip(value, field) {
  if (typeof value !== 'string') return null;
  let text = value.trim();
  const max = LIMITS[field];
  if (text.length > max) {
    text = text.slice(0, max);
    if (/[\uD800-\uDBFF]$/.test(text)) text = text.slice(0, -1);
    text = text.trim();
  }
  return text || null;
}
