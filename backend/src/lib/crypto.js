import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';

export const newId = () => randomUUID();
export const newToken = () => randomBytes(32).toString('base64url');
export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const newOtp = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

/** Keyed hash, so a leaked database does not reveal six-digit codes by brute force. */
export const hashOtp = (secret, phone, code) => createHmac('sha256', secret).update(`${phone}:${code}`).digest('hex');

export function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}
