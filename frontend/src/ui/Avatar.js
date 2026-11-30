import { View } from 'react-native';

import { T } from './Text';
import { useTheme } from './theme';

export function initials(name) {
  const words = String(name || '').trim().split(/\s+/);
  const first = Array.from(words[0] || '?')[0];
  const second = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';
  return (first + second).toUpperCase();
}

/** Round initials badge. `inverted` is for the blue app bar. */
export function Avatar({ name, size = 44, inverted }) {
  const { c } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: inverted ? '#FFFFFF' : c.primaryContainer,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T weight={600} color={inverted ? '#0F57AE' : c.onPrimaryContainer} style={{ fontSize: size * 0.34, lineHeight: size * 0.56 }}>
        {initials(name)}
      </T>
    </View>
  );
}
