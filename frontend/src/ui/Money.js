import { formatINR } from '../domain/money';
import { T } from './Text';

export const MASK = '₹ ••••';

/** Amount with a slightly smaller rupee sign, in Indian digit grouping. */
export function Money({ paise, variant = 'titleM', color = 'text', hidden = false, style, ...props }) {
  const text = formatINR(Math.abs(paise));
  return (
    <T
      variant={variant}
      color={color}
      weight={600}
      style={[{ fontVariant: ['tabular-nums'] }, style]}
      numberOfLines={1}
      adjustsFontSizeToFit
      accessibilityLabel={hidden ? 'hidden amount' : text}
      {...props}
    >
      {hidden ? MASK : text}
    </T>
  );
}

/** Colour key and label for a balance. Always show the label next to the colour. */
export function balanceTone(paise) {
  if (paise > 0) return { color: 'gave', soft: 'gaveContainer', labelKey: 'toCollect' };
  if (paise < 0) return { color: 'got', soft: 'gotContainer', labelKey: 'toPay' };
  return { color: 'text3', soft: 'surface2', labelKey: 'settled' };
}
