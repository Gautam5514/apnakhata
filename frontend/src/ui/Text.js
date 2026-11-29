import { Text as RNText } from 'react-native';

import { fonts, type, useTheme } from './theme';

/** Themed text. `color` accepts a palette key such as "text2" or "gave". */
export function T({ variant = 'body', color = 'text', weight, center, style, ...props }) {
  const { c } = useTheme();
  const { weight: baseWeight, ...size } = type[variant];
  return (
    <RNText
      maxFontSizeMultiplier={2}
      {...props}
      style={[
        size,
        { color: c[color] ?? color, fontFamily: fonts[weight || baseWeight] },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}
