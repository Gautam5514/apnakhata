/** Deep links for reminders and UPI. These only open another app; they confirm nothing. */
import { paiseToDecimal } from './money';

/** Digits with country code, defaulting to India for 10-digit numbers. */
export function normalisePhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length === 10) digits = `91${digits}`;
  return digits.length >= 11 ? digits : '';
}

export const whatsappUrl = (phone, text) =>
  `https://wa.me/${normalisePhone(phone)}?text=${encodeURIComponent(text)}`;

export const isValidVpa = (vpa) => /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$/.test(vpa || '');

export function upiUri({ vpa, name, amountPaise, note }) {
  const query = [['pa', vpa], ['pn', name], ['cu', 'INR']];
  if (amountPaise > 0) query.push(['am', paiseToDecimal(amountPaise)]);
  if (note) query.push(['tn', note.slice(0, 50)]);
  return `upi://pay?${query.map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, '@')}`).join('&')}`;
}

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || '').trim());
