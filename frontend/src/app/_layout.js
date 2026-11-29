import {
  IBMPlexSansDevanagari_400Regular,
  IBMPlexSansDevanagari_500Medium,
  IBMPlexSansDevanagari_600SemiBold,
  IBMPlexSansDevanagari_700Bold,
  useFonts,
} from '@expo-google-fonts/ibm-plex-sans-devanagari';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { AppState, Modal, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { readSettings } from '../db/repos';
import { migrate } from '../db/schema';
import { LockScreen } from '../features/LockScreen';
import { useAutoSync } from '../features/sync';
import { useAlerts } from '../features/useAlerts';
import { usePush } from '../features/usePush';
import { hasPin } from '../services/lock';
import { hydrateSettings, useSettings } from '../store/settings';
import { useUi } from '../store/ui';
import { ConfirmHost, ToastHost } from '../ui/Overlays';
import { sizes, useTheme } from '../ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const LOCK_AFTER_MS = 30_000;

// Every ledger route must be listed so it stays unreachable before onboarding.
const SCREENS = [
  'party/new', 'party/[id]/index', 'party/[id]/settings', 'party/[id]/remind', 'party/[id]/qr', 'entry/[id]',
  'report', 'reminders', 'business', 'security', 'backup', 'trash', 'archived', 'account',
  'party/[id]/auto', 'cashbook', 'pick', 'loan/new', 'loan/[id]',
];

async function prepare(db) {
  await migrate(db);
  hydrateSettings(await readSettings(db));
  const pinned = await hasPin();
  useUi.setState({ hasPin: pinned, locked: pinned });
}

/** Locks again when the app returns after a while in the background. */
function useAutoLock() {
  useEffect(() => {
    let leftAt = null;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') leftAt = Date.now();
      if (state === 'active' && leftAt) {
        if (useUi.getState().hasPin && Date.now() - leftAt > LOCK_AFTER_MS) useUi.setState({ locked: true });
        leftAt = null;
      }
    });
    return () => subscription.remove();
  }, []);
}

function Navigator() {
  const { c, isDark } = useTheme();
  const onboarded = useSettings((s) => s.onboarded);
  const locked = useUi((s) => s.locked);
  const [unlockedOnce, setUnlockedOnce] = useState(!locked);
  useAutoLock();
  useAutoSync();
  useAlerts();
  usePush();

  if (!locked && !unlockedOnce) setUnlockedOnce(true);
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c.bg]);
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  // Nothing from the ledger is mounted before the first unlock.
  if (!unlockedOnce) return <LockScreen />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" />
          {SCREENS.map((name) => (
            <Stack.Screen key={name} name={name} />
          ))}
          <Stack.Screen name="entry/new" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="cash/new" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="expense/new" options={{ animation: 'slide_from_bottom' }} />
        </Stack.Protected>
      </Stack>
      <ToastHost />
      <ConfirmHost />
      {locked ? (
        <Modal visible animationType="fade" onRequestClose={() => {}} statusBarTranslucent>
          <LockScreen />
        </Modal>
      ) : null}
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    IBMPlexSansDevanagari_400Regular,
    IBMPlexSansDevanagari_500Medium,
    IBMPlexSansDevanagari_600SemiBold,
    IBMPlexSansDevanagari_700Bold,
  });
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <View style={styles.frame}>
          <View style={styles.column}>
            <SQLiteProvider databaseName="saakh.db" onInit={prepare}>
              <Navigator />
            </SQLiteProvider>
          </View>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // On wide web screens the app sits in a phone-width column.
  frame: { flex: 1, alignItems: 'center', backgroundColor: Platform.OS === 'web' ? '#17151F' : undefined },
  column: { flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? sizes.maxWidth - 80 : undefined, overflow: 'hidden' },
});
