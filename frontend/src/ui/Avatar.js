import { View } from 'react-native';

import { T } from './Text';
import { useTheme } from './theme';

// Violet-to-slate set that never uses the rust or teal money colours.
const TINTS = [
  ['#E7E2F6', '#2F2460'],
  ['#E3E8F7', '#223368'],
  ['#F3E3F3', '#5A2159'],
  ['#FBEBCB', '#5C3D00'],
  ['#E6E4EC', '#35323F'],
  ['#DDEAF6', '#12456B'],
];

export function initials(name) {
  const words = String(name || '').trim().split(/\s+/);
  const first = Array.from(words[0] || '?')[0];
  const second = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';
  return (first + second).toUpperCase();
}

export function Avatar({ name, size = 44 }) {
  const { isDark } = useTheme();
  const index = Array.from(String(name || '')).reduce((sum, ch) => sum + ch.codePointAt(0), 0) % TINTS.length;
  const [light, dark] = TINTS[index];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.36,
        backgroundColor: isDark ? dark : light,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T weight={600} color={isDark ? light : dark} style={{ fontSize: size * 0.36, lineHeight: size * 0.56 }}>
        {initials(name)}
      </T>
    </View>
  );
}
