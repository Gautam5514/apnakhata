import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';

import { pushDestination } from '../domain/push';
import { getPushToken, onPushOpened, onPushReceived, onPushToken, pushSupported, showPushWhileOpen } from '../services/push';
import { useSettings } from '../store/settings';
import { authed, syncNow } from './sync';

/**
 * While signed in, this phone is registered for push notifications in the app's language.
 * Signing out ends the session, and the server forgets the phone with it.
 */
export function usePush() {
  const db = useSQLiteContext();
  const accountId = useSettings((s) => s.account?.id);
  const lang = useSettings((s) => s.language);

  useEffect(() => {
    if (!pushSupported || !accountId) return undefined;
    let live = true;
    const register = (token) => authed(db, '/v1/me/device', { method: 'PUT', body: { token, platform: 'android', lang } }).catch(() => {});
    getPushToken().then((token) => live && token && register(token));
    const stop = onPushToken(register);
    return () => {
      live = false;
      stop();
    };
  }, [db, accountId, lang]);

  useEffect(() => {
    if (!pushSupported) return undefined;
    showPushWhileOpen();
    const fetchNews = () => syncNow(db).catch(() => {});
    const stopReceived = onPushReceived(fetchNews);
    // What the notification is about is downloaded before its screen opens.
    const stopOpened = onPushOpened((data) => {
      const path = pushDestination(data);
      fetchNews().then(() => path && useSettings.getState().onboarded && router.push(path));
    });
    return () => {
      stopReceived();
      stopOpened();
    };
  }, [db]);
}
