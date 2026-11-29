/**
 * Local alerts on this phone. Loaded lazily because the module is limited inside
 * Expo Go on Android; a failure only skips the alerts.
 */
import { fromISODate } from '../domain/dates';

const load = () => {
  try {
    return require('expo-notifications');
  } catch {
    return null;
  }
};

let queue = Promise.resolve();
let latest = 0;

/**
 * Cancels what was scheduled and schedules `alerts`: [{ on, title, body }].
 * Calls run one after another, and an older list is dropped once a newer one waits.
 */
export function replaceAlerts(alerts) {
  latest += 1;
  const mine = latest;
  queue = queue.then(() => (mine === latest ? schedule(alerts, () => mine === latest) : null));
  return queue;
}

async function schedule(alerts, current) {
  const Notifications = load();
  if (!Notifications) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!alerts.length) return;
    await Notifications.setNotificationChannelAsync?.('money', {
      name: 'Payments and collections',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    const permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return;
    for (const alert of alerts) {
      if (!current()) return;
      const date = fromISODate(alert.on);
      date.setHours(10, 0, 0, 0);
      if (date.getTime() <= Date.now()) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: alert.title, body: alert.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'money' },
      });
    }
  } catch (error) {
    console.warn('Could not schedule alerts', error);
  }
}

export async function cancelAllReminders() {
  latest += 1;
  await queue;
  await load()?.cancelAllScheduledNotificationsAsync().catch(() => {});
}
