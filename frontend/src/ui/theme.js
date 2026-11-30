/**
 * "Blue ledger" design tokens: the familiar shop-ledger look (blue app bar, red and green money).
 * One rule everywhere: red = you gave / you will get, green = you got / you will give.
 * Never signal money state by colour alone: pair it with a word or a labelled column.
 */
import { useColorScheme } from 'react-native';

import { useSettings } from '../store/settings';

export const palettes = {
  light: {
    bg: '#F1F3F7',
    surface: '#FFFFFF',
    surface2: '#EEF1F6',
    text: '#1C2128',
    text2: '#4A515C',
    text3: '#666D79',
    outline: '#8A929E',
    divider: '#E3E7ED',
    primary: '#0F57AE',
    onPrimary: '#FFFFFF',
    primaryContainer: '#E4EFFC',
    onPrimaryContainer: '#0A3F80',
    accent: '#8A5A00',
    accentFill: '#F5B335',
    onAccentFill: '#241700',
    gave: '#C8192F',
    gaveContainer: '#FDEEF0',
    got: '#13753D',
    gotContainer: '#E9F6EE',
    onSemantic: '#FFFFFF',
    gaveFill: '#C8192F',
    gotFill: '#13753D',
    error: '#B3261E',
    scrim: 'rgba(10,18,32,0.5)',
    header: '#0F57AE',
    heroStart: '#0F57AE',
    heroEnd: '#0F57AE',
    onHero: '#FFFFFF',
    onHeroMuted: '#D3E3F8',
    fab: '#9E1F55',
    onFab: '#FFFFFF',
    shadow: '#14233B',
  },
  dark: {
    bg: '#0F1217',
    surface: '#181C23',
    surface2: '#222831',
    text: '#E9ECF1',
    text2: '#BCC3CE',
    text3: '#969EAB',
    outline: '#737C8A',
    divider: '#2B323D',
    primary: '#8DBBF5',
    onPrimary: '#06264D',
    primaryContainer: '#16365F',
    onPrimaryContainer: '#D6E7FC',
    accent: '#F2C46B',
    accentFill: '#F5B335',
    onAccentFill: '#241700',
    gave: '#FF8A93',
    gaveContainer: '#35191F',
    got: '#6FD49A',
    gotContainer: '#122D1E',
    onSemantic: '#FFFFFF',
    gaveFill: '#C52B40',
    gotFill: '#1A7A47',
    error: '#FFB4AB',
    scrim: 'rgba(0,0,0,0.6)',
    header: '#123C70',
    heroStart: '#123C70',
    heroEnd: '#123C70',
    onHero: '#F2F6FD',
    onHeroMuted: '#B9CBE6',
    fab: '#B03468',
    onFab: '#FFFFFF',
    shadow: '#000000',
  },
};

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40, x5: 48 };
export const radius = { xs: 4, sm: 6, md: 8, lg: 10, xl: 18, full: 999 };
export const duration = { press: 100, select: 150, fade: 200, exit: 200, enter: 350 };
export const sizes = { target: 48, moneyButton: 58, key: 58, row: 72, avatar: 44, icon: 22, maxWidth: 560 };

export const fonts = {
  400: 'IBMPlexSansDevanagari_400Regular',
  500: 'IBMPlexSansDevanagari_500Medium',
  600: 'IBMPlexSansDevanagari_600SemiBold',
  700: 'IBMPlexSansDevanagari_700Bold',
};

export const type = {
  amountXL: { fontSize: 40, lineHeight: 54, weight: 600 },
  headline: { fontSize: 28, lineHeight: 40, weight: 600 },
  titleL: { fontSize: 21, lineHeight: 31, weight: 600 },
  titleM: { fontSize: 17, lineHeight: 26, weight: 600 },
  body: { fontSize: 16, lineHeight: 25, weight: 400 },
  bodyS: { fontSize: 14, lineHeight: 22, weight: 400 },
  label: { fontSize: 15, lineHeight: 23, weight: 600 },
  caption: { fontSize: 13, lineHeight: 19, weight: 500 },
};

export function useTheme() {
  const system = useColorScheme();
  const preference = useSettings((s) => s.theme);
  const mode = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  return { mode, c: palettes[mode], isDark: mode === 'dark' };
}

export function elevation(c, level = 1) {
  const map = {
    1: { y: 2, blur: 8, opacity: 0.07, android: 1 },
    2: { y: 6, blur: 18, opacity: 0.12, android: 4 },
    3: { y: 12, blur: 32, opacity: 0.2, android: 10 },
  };
  const e = map[level];
  const alpha = Math.round(e.opacity * 255).toString(16).padStart(2, '0');
  return { boxShadow: `0px ${e.y}px ${e.blur}px ${c.shadow}${alpha}` };
}
