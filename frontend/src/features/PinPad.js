import { Delete, Fingerprint } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { haptics } from '../services/haptics';
import { Tap } from '../ui/controls';
import { T } from '../ui/Text';
import { radius, space, useTheme } from '../ui/theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'];
export const PIN_LENGTH = 4;

/** `onComplete(pin)` fires after four digits; the pad then clears itself. */
export function PinPad({ title, message, onComplete, onBiometric, disabled }) {
  const { c } = useTheme();
  const [pin, setPin] = useState('');

  useEffect(() => {
    if (pin.length !== PIN_LENGTH) return undefined;
    const timer = setTimeout(() => {
      setPin('');
      onComplete(pin);
    }, 120);
    return () => clearTimeout(timer);
    // Fire once per completed PIN, not when the parent re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  return (
    <View style={styles.wrap}>
      <T variant="titleL" center>
        {title}
      </T>
      <T variant="bodyS" color="error" center style={{ minHeight: 22 }} accessibilityLiveRegion="polite">
        {message || ' '}
      </T>
      <View style={styles.dots} accessibilityLabel={`${pin.length} of ${PIN_LENGTH}`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View key={i} style={[styles.dot, { borderColor: c.primary, backgroundColor: i < pin.length ? c.primary : 'transparent' }]} />
        ))}
      </View>
      <View style={styles.grid}>
        {KEYS.map((key) => {
          if (key === 'bio' && !onBiometric) return <View key={key} style={styles.cell} />;
          return (
            <View key={key} style={styles.cell}>
              <Tap
                disabled={disabled && key !== 'bio'}
                accessibilityLabel={key === 'del' ? 'backspace' : key === 'bio' ? 'biometric unlock' : key}
                onPress={() => {
                  haptics.key();
                  if (key === 'del') setPin((v) => v.slice(0, -1));
                  else if (key === 'bio') onBiometric();
                  else setPin((v) => (v.length < PIN_LENGTH ? v + key : v));
                }}
                style={[styles.key, /\d/.test(key) && { backgroundColor: c.surface, borderColor: c.divider, borderWidth: 1 }]}
              >
                {key === 'del' ? (
                  <Delete size={26} color={c.text} />
                ) : key === 'bio' ? (
                  <Fingerprint size={28} color={c.primary} />
                ) : (
                  <T variant="headline">{key}</T>
                )}
              </Tap>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', width: '100%', maxWidth: 340, alignSelf: 'center', gap: space.sm },
  dots: { flexDirection: 'row', gap: space.lg, marginBottom: space.xxl },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: '100%' },
  cell: { width: '33.33%', alignItems: 'center', paddingVertical: space.sm },
  key: { width: 72, height: 72, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});
