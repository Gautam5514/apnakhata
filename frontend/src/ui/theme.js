/**
 * "Ink and Paper" design tokens.
 * One rule everywhere: rust = you gave / to collect, teal = you got / to pay.
 * The two money colours have similar luminance, so they are always paired with
 * a word and an arrow. Never signal money state by colour alone.
 */
import { useColorScheme } from 'react-native';

import { useSettings } from '../store/settings';

export const palettes = {
  light: {
    bg: '#F7F5F0',
    surface: '#FFFFFF',
    surface2: '#EFECE4',
    text: '#1B1A22',
    text2: '#514E5C',
    text3: '#686473',
    outline: '#8A8594',
    divider: '#E4E0D8',
    primary: '#3B2F6B',
    onPrimary: '#FFFFFF',
    primaryContainer: '#E7E2F6',
    onPrimaryContainer: '#251C4A',
    accent: '#8A5A00',
    accentFill: '#F2B544',
    onAccentFill: '#241700',
    gave: '#A93C0C',
    gaveContainer: '#FCE9DF',
    got: '#00695C',
    gotContainer: '#DDF1EC',
    onSemantic: '#FFFFFF',
    error: '#A8123E',
    scrim: 'rgba(17,16,22,0.48)',
    heroStart: '#2A1F55',
    heroEnd: '#4A3A83',
    onHero: '#FFFFFF',
    onHeroMuted: '#CFC7EC',
    shadow: '#1B1A22',
  },
  dark: {
    bg: '#111016',
    surface: '#1A1921',
    surface2: '#24222D',
    text: '#EEEBF5',
    text2: '#C3BFCE',
    text3: '#A09CAD',
    outline: '#787387',
    divider: '#302E3A',
    primary: '#BFB2F5',
    onPrimary: '#1F1646',
    primaryContainer: '#352B60',
    onPrimaryContainer: '#E7E2F6',
    accent: '#F2C46B',
    accentFill: '#F2B544',
    onAccentFill: '#241700',
    gave: '#FF9D70',
    gaveContainer: '#3A2016',
    got: '#6FD3C0',
    gotContainer: '#10302B',
    onSemantic: '#1A0F0A',
    error: '#FF8FAB',
    scrim: 'rgba(0,0,0,0.6)',
    heroStart: '#1D1638',
    heroEnd: '#31265C',
    onHero: '#F4F1FF',
    onHeroMuted: '#BDB4E0',
    shadow: '#000000',
  },
};

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40, x5: 48 };
export const radius = { xs: 6, sm: 10, md: 14, lg: 20, xl: 28, full: 999 };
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
