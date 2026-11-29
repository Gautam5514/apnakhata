/** A screen lock with a salted PIN hash and a retry delay. It does not encrypt data. */
import * as Crypto from 'expo-crypto';

import { readRecord, removeRecord, writeRecord } from './pinStore';

export const MAX_FREE_TRIES = 5;

const hash = (salt, pin) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

export const hasPin = async () => Boolean(await readRecord());

export async function setPin(pin) {
  const salt = Crypto.randomUUID();
  await writeRecord({ salt, hash: await hash(salt, pin), fails: 0, until: 0 });
}

export const clearPin = removeRecord;

/** @returns {Promise<{ok: boolean, waitSeconds: number}>} */
export async function verifyPin(pin) {
  const record = await readRecord();
  if (!record) return { ok: true, waitSeconds: 0 };
  const remaining = Math.ceil((record.until - Date.now()) / 1000);
  if (remaining > 0) return { ok: false, waitSeconds: remaining };
  if ((await hash(record.salt, pin)) === record.hash) {
    await writeRecord({ ...record, fails: 0, until: 0 });
    return { ok: true, waitSeconds: 0 };
  }
  const fails = record.fails + 1;
  const waitSeconds = fails >= MAX_FREE_TRIES ? 30 * (fails - MAX_FREE_TRIES + 1) : 0;
  await writeRecord({ ...record, fails, until: Date.now() + waitSeconds * 1000 });
  return { ok: false, waitSeconds };
}
