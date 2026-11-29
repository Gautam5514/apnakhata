import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '../i18n';
import { authenticate, biometricsReady } from '../services/biometrics';
import { haptics } from '../services/haptics';
import { verifyPin } from '../services/lock';
import { useSettings } from '../store/settings';
import { useUi } from '../store/ui';
import { Logo } from '../ui/Logo';
import { space, useTheme } from '../ui/theme';
import { PinPad } from './PinPad';

const unlock = () => useUi.setState({ locked: false });

export function LockScreen() {
  const { c } = useTheme();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const allowBiometrics = useSettings((s) => s.biometrics);
  const [canUseBiometrics, setCanUse] = useState(false);
  const [message, setMessage] = useState('');
  const [wait, setWait] = useState(0);

  const tryBiometrics = async () => {
    if (await authenticate(t('unlock'))) unlock();
  };

  useEffect(() => {
    if (!allowBiometrics) return;
    biometricsReady().then((ready) => {
      setCanUse(ready);
      if (ready) tryBiometrics();
    });
    // Prompt once, when the lock screen first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const check = async (pin) => {
    const result = await verifyPin(pin);
    if (result.ok) {
      unlock();
      return;
    }
    haptics.warning();
    setWait(result.waitSeconds);
    setMessage(result.waitSeconds ? '' : t('pinWrong'));
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center', alignItems: 'center', padding: space.xl, paddingTop: insets.top + space.xl, gap: space.xxl }}>
      <Logo size={68} />
      <PinPad
        title={t('enterPin')}
        message={wait > 0 ? t('pinWait', { seconds: wait }) : message}
        disabled={wait > 0}
        onComplete={check}
        onBiometric={canUseBiometrics ? tryBiometrics : undefined}
      />
    </View>
  );
}
