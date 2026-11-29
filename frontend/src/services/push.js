/**
 * Push notifications from the server (Firebase Cloud Messaging), which reach the phone
 * even when the app is closed. Android only, and not inside Expo Go, which cannot receive
 * them: the app has to be built (`npx expo run:android` or an EAS build).
 */
import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

export const pushSupported = Platform.OS === 'android' && !isRunningInExpoGo();

/** Must match the channel the server names (backend/src/providers/push.js). */
const CHANNEL = 'activity';

const load = () => {
  if (!pushSupported) return null;
  try {
    return require('expo-notifications');
  } catch {
    return null;
  }
};

/** While the app is open, a push still appears as a banner. */
export function showPushWhileOpen() {
  load()?.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

/** Asks for permission and returns this phone's FCM token, or null when the person says no. */
export async function getPushToken() {
  const Notifications = load();
  if (!Notifications) return null;
  try {
    // The channel comes first: Android 13 only shows its permission prompt once one exists.
    // High importance is what makes a notification drop down from the top of the screen.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Shared book activity',
      importance: Notifications.AndroidImportance.HIGH,
    });
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return null;
    return (await Notifications.getDevicePushTokenAsync()).data || null;
  } catch (error) {
    console.warn('Push is not available', error);
    return null;
  }
}

const subscribe = (start) => {
  const subscription = start(load());
  return () => subscription?.remove();
};

/** Firebase replaces a token now and then; `listener(token)` hears the new one. */
export const onPushToken = (listener) => subscribe((N) => N?.addPushTokenListener((token) => token?.data && listener(token.data)));

/** A push arrived while the app is open. */
export const onPushReceived = (listener) => subscribe((N) => N?.addNotificationReceivedListener(() => listener()));

/** The person tapped a push; `listener(data)` gets what the server attached. Covers the tap that started the app. */
export function onPushOpened(listener) {
  const Notifications = load();
  if (!Notifications) return () => {};
  const handle = (response) => {
    const content = response?.notification?.request?.content;
    const data = content?.data;
    if (data?.kind) listener(data);
  };
  try {
    handle(Notifications.getLastNotificationResponse());
    Notifications.clearLastNotificationResponse();
  } catch {
    // Nothing started the app.
  }
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  return () => subscription.remove();
}
