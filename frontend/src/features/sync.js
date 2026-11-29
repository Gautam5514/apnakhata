import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { useDbVersion, write } from '../db/client';
import { listBooks, writeSetting } from '../db/repos';
import { applyPulled, applyPushResults, collectDirty, forgetSyncState, renameSyncOwner, unusedLocalBooks } from '../db/syncRepo';
import * as Crypto from 'expo-crypto';
import { ApiError, request } from '../services/api';
import { clearSession, readSession, writeSession } from '../services/tokenStore';
import { useSettings } from '../store/settings';

const CHUNK = 400;
const DEBOUNCE_MS = 4000;
const RETRY_MS = 120_000;

export const useSyncStatus = create(() => ({ running: false, error: null, refused: [], overruled: 0 }));

async function remember(tx, values) {
  for (const [key, value] of Object.entries(values)) await writeSetting(tx, key, value);
}

/** Calls the signed-in server. A rejected token signs this device out. */
export async function authed(db, path, options) {
  const session = await readSession();
  if (!session) throw new ApiError(401, 'unauthorized');
  try {
    return await request(session.url, path, { ...options, token: session.token });
  } catch (error) {
    if (error.status === 401) await forget(db);
    throw error;
  }
}

/** Removes the session from this device. The ledger itself stays. */
async function forget(db, extra = {}) {
  await clearSession();
  const values = { account: null, ...extra };
  await write(db, (tx) => remember(tx, values));
  useSettings.setState(values);
}

/** A random id for this installation, so the server recognises its own retries. */
async function deviceId(db) {
  const known = useSettings.getState().deviceId;
  if (known) return known;
  const value = Crypto.randomUUID();
  useSettings.setState({ deviceId: value });
  await write(db, (tx) => writeSetting(tx, 'deviceId', value));
  return value;
}

async function pull(db) {
  const owner = useSettings.getState().syncOwner;
  let cursor = useSettings.getState().syncCursor;
  const changes = [];
  for (let more = true; more; ) {
    const page = await authed(db, `/v1/sync/pull?cursor=${cursor}&limit=500`);
    changes.push(...page.changes);
    more = page.hasMore;
    cursor = page.cursor;
  }
  // Nothing new means no write, so the screens do not refresh for no reason.
  if (!changes.length) return changes;
  const { failed } = await write(db, async (tx) => {
    const result = await applyPulled(tx, owner, changes);
    // Rows that could not be stored are asked for again next time.
    if (!result.failed) await remember(tx, { syncCursor: cursor });
    return result;
  });
  if (failed) throw new ApiError(0, 'incomplete');
  useSettings.setState({ syncCursor: cursor });
  return changes;
}

async function push(db) {
  const owner = useSettings.getState().syncOwner;
  const device = await deviceId(db);
  const dirty = await collectDirty(db, owner);
  const summary = { refused: [], overruled: 0, deferred: 0 };
  for (let start = 0; start < dirty.length; start += CHUNK) {
    const changes = dirty.slice(start, start + CHUNK);
    const { results } = await authed(db, '/v1/sync/push', { method: 'POST', body: { deviceId: device, changes } });
    // Nothing to store means no write, so refused rows do not cause endless refreshes.
    const outcome = results.every((r) => r.status === 'rejected' && !r.row)
      ? await applyPushResults(db, owner, changes, results)
      : await write(db, (tx) => applyPushResults(tx, owner, changes, results));
    summary.refused.push(...outcome.refused);
    summary.overruled += outcome.overruled;
    summary.deferred += outcome.deferred;
  }
  return summary;
}

let inFlight = null;
let again = false;

/** Upload, then download. Concurrent calls join the running one and repeat it once. */
export function syncNow(db) {
  if (inFlight) {
    again = true;
    return inFlight;
  }
  inFlight = (async () => {
    if (!useSettings.getState().account) return;
    useSyncStatus.setState({ running: true });
    try {
      let overruled = 0;
      let retried = false;
      do {
        again = false;
        const summary = await push(db);
        await pull(db);
        overruled += summary.overruled;
        useSyncStatus.setState((s) => ({ error: null, refused: summary.refused, overruled: overruled || s.overruled }));
        // The download brought what a conflict needed: settle it straight away, once.
        if (summary.deferred && !retried) {
          retried = true;
          again = true;
        }
      } while (again);
      const lastSyncAt = Date.now();
      useSettings.setState({ lastSyncAt });
      await writeSetting(db, 'lastSyncAt', lastSyncAt);
    } catch (error) {
      useSyncStatus.setState({ error: error.code || 'server' });
      throw error;
    } finally {
      useSyncStatus.setState({ running: false });
    }
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

export const requestCode = (url, phone) => request(url, '/v1/auth/otp/request', { method: 'POST', body: { phone } });

export async function signIn(db, url, phone, code) {
  await adoptSession(db, url, await request(url, '/v1/auth/otp/verify', { method: 'POST', body: { phone, code, device: 'Saakh app' } }));
}

/** `idToken` is the proof from the hosted Google sign-in page (services/googleAuth). */
export async function signInWithGoogle(db, url, idToken) {
  await adoptSession(db, url, await request(url, '/v1/auth/google', { method: 'POST', body: { idToken, device: 'Saakh app' } }));
}

/** Stores a new session and brings this device in line with the account's books. */
async function adoptSession(db, url, { token, user, serverId }) {
  await writeSession({ token, url });

  // The server's own id, so the same account is recognised at a new address.
  const owner = `${serverId || url}|${user.id}`;
  const previous = useSettings.getState().syncOwner;
  const renamed = previous && previous !== owner && previous.endsWith(`|${user.id}`) && /^https?:/.test(previous);
  const switched = previous !== owner && !renamed;
  const values = { apiUrl: url, syncOwner: owner, ...(switched ? { syncCursor: 0 } : null) };
  await write(db, async (tx) => {
    if (renamed) await renameSyncOwner(tx, previous, owner);
    await remember(tx, values);
  });
  useSettings.setState(values);
  if (switched) await adoptCloudBooks(db);

  // Marked signed in only now, so auto-sync cannot upload the starter book first.
  const account = { id: user.id, phone: user.phone, email: user.email ?? null };
  await write(db, (tx) => remember(tx, { account }));
  useSettings.setState({ account });
  await syncNow(db);
}

/** On a fresh phone, drop the empty starter book in favour of the books already online. */
async function adoptCloudBooks(db) {
  const changes = await pull(db);
  const cloud = changes.filter((c) => c.entity === 'business' && !c.row.deleted_at).map((c) => c.row.id);
  if (!cloud.length) return;
  const unused = (await unusedLocalBooks(db)).filter((b) => !cloud.includes(b.id));
  if (!unused.length) return;
  await write(db, async (tx) => {
    for (const book of unused) await tx.runAsync('UPDATE business SET deleted_at = ? WHERE id = ?', [Date.now(), book.id]);
  });
  const books = await listBooks(db);
  if (!books.some((b) => b.id === useSettings.getState().activeBookId)) {
    useSettings.setState({ activeBookId: cloud[0] });
    await write(db, (tx) => writeSetting(tx, 'activeBookId', cloud[0]));
  }
}

export async function signOut(db) {
  await authed(db, '/v1/auth/logout', { method: 'POST' }).catch(() => {});
  await forget(db);
}

/** Deletes the server account and its data. The ledger on this phone is kept. */
export async function deleteCloudAccount(db) {
  await authed(db, '/v1/me', { method: 'DELETE', body: { confirm: 'DELETE' } });
  await write(db, (tx) => forgetSyncState(tx, useSettings.getState().syncOwner));
  await forget(db, { syncOwner: null, syncCursor: 0, lastSyncAt: null });
}

/** Syncs at start-up, on return to the app, and shortly after local changes. */
export function useAutoSync() {
  const db = useSQLiteContext();
  const signedIn = useSettings((s) => Boolean(s.account));
  const version = useDbVersion((s) => s.version);

  useEffect(() => {
    if (!signedIn) return undefined;
    const timer = setTimeout(() => syncNow(db).catch(() => {}), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [db, signedIn, version]);

  useEffect(() => {
    if (!signedIn) return undefined;
    syncNow(db).catch(() => {});
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncNow(db).catch(() => {});
    });
    // Retries after a lost connection and picks up other people's changes.
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') syncNow(db).catch(() => {});
    }, RETRY_MS);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, [db, signedIn]);
}
