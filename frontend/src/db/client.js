/**
 * All writes go through one queue so concurrent calls cannot interleave,
 * then bump a version number that makes queries refresh.
 */
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { create } from 'zustand';

import { translate } from '../i18n';
import { useSettings } from '../store/settings';
import { showToast } from '../store/ui';

export const useDbVersion = create((set) => ({ version: 0, bump: () => set((s) => ({ version: s.version + 1 })) }));

let tail = Promise.resolve();

export function write(db, fn) {
  const run = tail.then(async () => {
    let out;
    await db.withTransactionAsync(async () => {
      out = await fn(db);
    });
    return out;
  });
  tail = run.catch(() => {});
  return run.then((value) => {
    useDbVersion.getState().bump();
    return value;
  });
}

/**
 * Runs `query(db)` and re-runs it after any write or when `deps` change.
 * Returns `{ data, loading }`; data stays on screen while refreshing.
 */
export function useQuery(query, deps = [], initial = undefined) {
  const db = useSQLiteContext();
  const version = useDbVersion((s) => s.version);
  const key = JSON.stringify(deps);
  const [state, setState] = useState({ data: initial, loading: true, key });
  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  });

  useEffect(() => {
    let live = true;
    queryRef.current(db).then(
      (data) => live && setState({ data, loading: false, key }),
      (error) => {
        console.error(error);
        if (live) setState({ data: initial, loading: false, key });
      },
    );
    return () => {
      live = false;
    };
    // `initial` is a constant fallback, so it is not a reason to re-query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, version, key]);

  // Never show another record's data while the new one loads.
  return state.key === key ? state : { data: initial, loading: true };
}

/** Returns a function that runs a repository write: `await mutate(repo.fn, args)`. */
export function useMutation() {
  const db = useSQLiteContext();
  return useCallback(
    (operation, ...args) =>
      write(db, (tx) => operation(tx, ...args)).catch((error) => {
        console.error(error);
        const lang = useSettings.getState().language;
        const key = translate(lang, error.message) === error.message ? 'somethingWrong' : error.message;
        showToast(translate(lang, key), { tone: 'error' });
        throw error;
      }),
    [db],
  );
}
