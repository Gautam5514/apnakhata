import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const run = (fn) => {
  if (Platform.OS === 'web') return;
  fn().catch(() => {});
};

export const haptics = {
  key: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  select: () => run(() => Haptics.selectionAsync()),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
