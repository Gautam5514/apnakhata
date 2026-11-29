import { getLocales } from 'expo-localization';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { create } from 'zustand';

import { write } from '../db/client';
import { writeSetting } from '../db/repos';

export const defaults = () => ({
  language: getLocales()[0]?.languageCode === 'hi' ? 'hi' : 'en',
  theme: 'system',
  activeBookId: null,
  onboarded: false,
  hideAmounts: false,
  biometrics: false,
  lastBackupAt: null,
  // optional cloud sync; the session token itself lives in secure storage
  apiUrl: null,
  account: null,
  syncOwner: null,
  syncCursor: 0,
  lastSyncAt: null,
  deviceId: null,
});

export const useSettings = create(() => ({ ...defaults(), ready: false }));

export const hydrateSettings = (saved) => useSettings.setState({ ...defaults(), ...saved, ready: true });

/** Updates the UI immediately and persists to the database. */
export function useSaveSettings() {
  const db = useSQLiteContext();
  return useCallback(
    (patch) => {
      useSettings.setState(patch);
      return write(db, async (tx) => {
        for (const [key, value] of Object.entries(patch)) await writeSetting(tx, key, value);
      });
    },
    [db],
  );
}
