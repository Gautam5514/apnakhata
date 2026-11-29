import { addDays } from './dates';

/** Groups entries into at most `limit` day or month buckets, oldest first. */
export function activityBuckets(rows, limit = 7) {
  if (!rows.length) return { unit: 'day', buckets: [] };
  const first = rows[0].entry_date;
  const last = rows[rows.length - 1].entry_date;
  const unit = addDays(first, 45) >= last ? 'day' : 'month';
  const map = new Map();
  for (const row of rows) {
    const key = unit === 'day' ? row.entry_date : row.entry_date.slice(0, 7);
    const bucket = map.get(key) || { key, gave: 0, got: 0 };
    bucket[row.direction === 'GAVE' ? 'gave' : 'got'] += row.amount_paise;
    map.set(key, bucket);
  }
  return { unit, buckets: [...map.values()].sort((a, b) => a.key.localeCompare(b.key)).slice(-limit) };
}
