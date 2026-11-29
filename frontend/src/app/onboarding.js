import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Check, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { write } from '../db/client';
import { createBook, writeSetting } from '../db/repos';
import { seedSampleData } from '../db/seed';
import { LANGUAGES, useT } from '../i18n';
import { useSaveSettings, useSettings } from '../store/settings';
import { showToast } from '../store/ui';
import { Button, Field, Tap } from '../ui/controls';
import { Logo } from '../ui/Logo';
import { Screen } from '../ui/Screen';
import { T } from '../ui/Text';
import { radius, space, useTheme } from '../ui/theme';

export default function Onboarding() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const db = useSQLiteContext();
  const save = useSaveSettings();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const finish = async (withSample, thenSignIn = false) => {
    if (!name.trim()) {
      setError(t('nameRequired'));
      return;
    }
    setBusy(true);
    try {
      const settings = await write(db, async (tx) => {
        const bookId = await createBook(tx, { name, phone });
        if (withSample) await seedSampleData(tx, bookId);
        const values = { activeBookId: bookId, onboarded: true, language: useSettings.getState().language };
        for (const [key, value] of Object.entries(values)) await writeSetting(tx, key, value);
        return values;
      });
      useSettings.setState(settings);
      // The ledger routes open once onboarding is done, so navigate on the next tick.
      if (thenSignIn) setTimeout(() => router.push('/account'), 100);
    } catch (e) {
      console.error(e);
      setBusy(false);
      showToast(t('somethingWrong'), { tone: 'error' });
    }
  };

  return (
    <Screen
      scroll
      topInset={false}
      contentStyle={{ padding: 0, gap: 0 }}
      footer={
        step === 0 ? (
          <Button label={t('continue')} onPress={() => setStep(1)} />
        ) : (
          <View style={{ gap: space.sm }}>
            <Button label={t('startEmpty')} onPress={() => finish(false)} disabled={busy} />
            <Button label={t('startAndLogin')} tone="soft" onPress={() => finish(false, true)} disabled={busy} height={48} />
            <Button label={t('startSample')} tone="ghost" onPress={() => finish(true)} disabled={busy} height={48} />
          </View>
        )
      }
    >
      <StatusBar style="light" />
      <LinearGradient colors={[c.heroStart, c.heroEnd]} style={[styles.hero, { paddingTop: insets.top + space.x3 }]}>
        <Logo size={64} onDark />
        <T variant="headline" color="onHero" style={{ marginTop: space.lg }}>
          {t('appName')}
        </T>
        <T color="onHeroMuted">{t('tagline')}</T>
      </LinearGradient>

      {step === 0 ? (
        <Animated.View key="language" entering={FadeInDown.duration(300)} style={styles.body}>
          <T variant="titleL">{t('chooseLanguage')}</T>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            {LANGUAGES.map((option) => {
              const selected = option.code === lang;
              return (
                <Tap
                  key={option.code}
                  accessibilityState={{ selected }}
                  accessibilityLabel={option.label}
                  onPress={() => save({ language: option.code })}
                  style={[
                    styles.language,
                    { backgroundColor: selected ? c.primaryContainer : c.surface, borderColor: selected ? c.primary : c.divider },
                  ]}
                >
                  <View style={[styles.glyph, { backgroundColor: selected ? c.primary : c.surface2 }]}>
                    <T variant="titleL" color={selected ? 'onPrimary' : 'text2'}>
                      {option.glyph}
                    </T>
                  </View>
                  <T variant="titleM">{option.label}</T>
                  {selected ? <Check size={20} color={c.primary} style={styles.tick} /> : null}
                </Tap>
              );
            })}
          </View>
        </Animated.View>
      ) : (
        <Animated.View key="book" entering={FadeInDown.duration(300)} style={styles.body}>
          <View>
            <T variant="titleL">{t('setupTitle')}</T>
            <T variant="bodyS" color="text2">
              {t('setupHint')}
            </T>
          </View>
          <Field
            label={t('bookName')}
            value={name}
            onChangeText={(v) => {
              setName(v);
              setError('');
            }}
            error={error}
            autoFocus
            maxLength={60}
          />
          <Field label={t('bookPhone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={16} />
          <View style={[styles.privacy, { backgroundColor: c.gotContainer }]}>
            <ShieldCheck size={22} color={c.got} />
            <T variant="bodyS" style={{ flex: 1 }}>
              {t('privacyLine')}
            </T>
          </View>
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: space.xxl, paddingBottom: space.x3, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl },
  body: { padding: space.xl, gap: space.lg },
  language: { flex: 1, alignItems: 'center', gap: space.md, paddingVertical: space.xxl, borderRadius: radius.lg, borderWidth: 2 },
  glyph: { width: 56, height: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  tick: { position: 'absolute', top: space.md, right: space.md },
  privacy: { flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.lg, borderRadius: radius.md },
});
