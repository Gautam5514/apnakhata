import { useMemo } from 'react';

import { useSettings } from '../store/settings';
import en from './en';
import hi from './hi';

export const LANGUAGES = [
  { code: 'en', label: 'English', glyph: 'A' },
  { code: 'hi', label: 'हिन्दी', glyph: 'अ' },
];

export const dictionaries = { en, hi };

export function translate(lang, key, vars) {
  const text = dictionaries[lang]?.[key] ?? en[key] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match)) : text;
}

/** `const { t, lang } = useT()` */
export function useT() {
  const lang = useSettings((s) => s.language);
  return useMemo(() => ({ lang, t: (key, vars) => translate(lang, key, vars) }), [lang]);
}
