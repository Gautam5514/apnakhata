import { Delete } from 'lucide-react-native';
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { pressKey } from '../domain/calc';
import { haptics } from '../services/haptics';
import { T } from './Text';
import { radius, sizes, space, useTheme } from './theme';

const ROWS = [
  ['7', '8', '9', '÷'],
  ['4', '5', '6', '×'],
  ['1', '2', '3', '−'],
  ['00', '0', '.', '+'],
];
const KEYBOARD = { '/': '÷', '*': '×', '-': '−', '+': '+', Backspace: '⌫', '=': '=', Delete: 'C', '.': '.' };
const SPOKEN = { '÷': 'divide', '×': 'multiply', '−': 'minus', '+': 'plus', '⌫': 'backspace', C: 'clear', '=': 'equals' };

function Key({ label, onPress, tone, flex = 1 }) {
  const { c } = useTheme();
  const isOperator = tone === 'operator';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={SPOKEN[label] || label}
      onPressIn={haptics.key}
      onPress={() => onPress(label)}
      style={({ pressed }) => [
        styles.key,
        {
          flex,
          backgroundColor: pressed ? c.primaryContainer : isOperator ? c.surface2 : c.surface,
          borderColor: c.divider,
        },
      ]}
    >
      {label === '⌫' ? (
        <Delete size={24} color={c.text} />
      ) : (
        <T
          weight={isOperator ? 500 : 600}
          color={isOperator ? 'primary' : 'text'}
          style={{ fontSize: 23, lineHeight: 32 }}
          maxFontSizeMultiplier={1.3}
        >
          {label}
        </T>
      )}
    </Pressable>
  );
}

/** Calculator keypad. `onChange` receives an updater for the expression string. */
export function Keypad({ onChange }) {
  const press = (key) => onChange((expr) => pressKey(expr, key));

  // Hardware keyboard support for the web preview.
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const listener = (event) => {
      if (['INPUT', 'TEXTAREA'].includes(event.target.tagName)) return;
      const key = /^[0-9]$/.test(event.key) ? event.key : KEYBOARD[event.key];
      if (key) {
        event.preventDefault();
        onChange((expr) => pressKey(expr, key));
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [onChange]);

  return (
    <View style={styles.pad}>
      <View style={styles.numbers}>
        {ROWS.map((row) => (
          <View key={row[0]} style={styles.row}>
            {row.map((key) => (
              <Key key={key} label={key} onPress={press} tone={/[÷×−+]/.test(key) ? 'operator' : 'digit'} />
            ))}
          </View>
        ))}
      </View>
      <View style={styles.side}>
        <Key label="⌫" onPress={press} tone="operator" />
        <Key label="C" onPress={press} tone="operator" />
        <Key label="=" onPress={press} tone="operator" flex={2.1} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { flexDirection: 'row', gap: space.sm },
  numbers: { flex: 4, gap: space.sm },
  side: { flex: 1, gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm },
  key: {
    minHeight: sizes.key - 4,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
