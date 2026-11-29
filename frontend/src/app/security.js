import { Fingerprint, KeyRound, LockOpen } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { PinPad } from '../features/PinPad';
import { useT } from '../i18n';
import { authenticate, biometricsReady } from '../services/biometrics';
import { haptics } from '../services/haptics';
import { clearPin, setPin, verifyPin } from '../services/lock';
import { useSaveSettings, useSettings } from '../store/settings';
import { showToast, useUi } from '../store/ui';
import { Card, ListRow } from '../ui/controls';
import { Header, Screen, goBack } from '../ui/Screen';
import { T } from '../ui/Text';
import { space } from '../ui/theme';

/** Steps: menu, verify (before changing or removing), create, confirm. */
export default function Security() {
  const { t } = useT();
  const hasPin = useUi((s) => s.hasPin);
  const biometrics = useSettings((s) => s.biometrics);
  const save = useSaveSettings();
  const [step, setStep] = useState(() => ({ name: hasPin ? 'menu' : 'create' }));
  const [message, setMessage] = useState('');
  const [bioAvailable, setBioAvailable] = useState(false);

  useEffect(() => {
    biometricsReady().then(setBioAvailable);
  }, []);

  const go = (next) => {
    setMessage('');
    setStep(next);
  };

  const verify = async (pin) => {
    const result = await verifyPin(pin);
    if (!result.ok) {
      haptics.warning();
      setMessage(result.waitSeconds ? t('pinWait', { seconds: result.waitSeconds }) : t('pinWrong'));
      return;
    }
    if (step.then === 'change') {
      go({ name: 'create' });
      return;
    }
    await clearPin();
    useUi.setState({ hasPin: false });
    await save({ biometrics: false });
    showToast(t('pinRemoved'));
    goBack();
  };

  const confirm = async (pin) => {
    if (pin !== step.pin) {
      haptics.warning();
      setStep({ name: 'create' });
      setMessage(t('pinMismatch'));
      return;
    }
    await setPin(pin);
    useUi.setState({ hasPin: true });
    haptics.success();
    showToast(t('pinSet'));
    go({ name: 'menu' });
  };

  const toggleBiometrics = async (value) => {
    if (value && !(await authenticate(t('unlock')))) return;
    save({ biometrics: value });
  };

  return (
    <Screen scroll header={<Header title={t('appLock')} />}>
      {step.name === 'menu' ? (
        <Card raised={false}>
          <ListRow icon={KeyRound} title={t('changePin')} onPress={() => go({ name: 'verify', then: 'change' })} />
          {bioAvailable ? <ListRow icon={Fingerprint} title={t('useBiometrics')} toggle={Boolean(biometrics)} onToggle={toggleBiometrics} /> : null}
          <ListRow icon={LockOpen} title={t('turnOffLock')} onPress={() => go({ name: 'verify', then: 'remove' })} last />
        </Card>
      ) : (
        <View style={{ paddingTop: space.xxl }}>
          <PinPad
            key={step.name}
            title={t({ verify: 'enterPin', create: 'createPin', confirm: 'confirmPin' }[step.name])}
            message={message}
            onComplete={(pin) => {
              if (step.name === 'verify') verify(pin);
              else if (step.name === 'create') go({ name: 'confirm', pin });
              else confirm(pin);
            }}
          />
        </View>
      )}
      <T variant="caption" color="text3" center>
        {t('lockNote')}
      </T>
    </Screen>
  );
}
