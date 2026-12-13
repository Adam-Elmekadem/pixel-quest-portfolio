import { STRINGS, type StringKey } from './strings';

export type Lang = 'en' | 'fr' | 'ar';
export const LANGS: Array<{ id: Lang; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'Français' },
  { id: 'ar', label: 'العربية' },
];

const KEY = 'pixelquest:lang';

function detect(): Lang {
  const saved = localStorage.getItem(KEY);
  if (saved === 'en' || saved === 'fr' || saved === 'ar') return saved;
  const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return nav === 'fr' || nav === 'ar' ? nav : 'en';
}

/** The language is fixed for the page's lifetime; switching saves it and reloads. */
export const LANG: Lang = detect();
export const RTL = LANG === 'ar';

export function setLang(lang: Lang): void {
  if (lang === LANG) return;
  localStorage.setItem(KEY, lang);
  window.location.reload();
}

/** Translate a UI string; `{name}` placeholders are filled from `vars`. */
export function t(key: StringKey, vars: Record<string, string | number> = {}): string {
  const text = STRINGS[LANG][key] ?? STRINGS.en[key];
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}

/** Sets <html lang/dir> and waits for the pixel fonts so canvas text renders with them. */
export async function applyDocumentLanguage(): Promise<void> {
  document.documentElement.lang = LANG;
  document.documentElement.dir = RTL ? 'rtl' : 'ltr';
  try {
    await Promise.all([
      document.fonts.load('16px "Pixelify Sans"'),
      RTL ? document.fonts.load('16px "Arabixel Adventure"', 'عربي') : Promise.resolve([]),
    ]);
  } catch {
    // fonts are a nicety; text still renders with fallbacks
  }
}

/** Font stack for Phaser canvas text: Pixelify for Latin, Arabixel for Arabic. */
export const PIXEL_FONT = "'Pixelify Sans', 'Arabixel Adventure', monospace";

/** Canvas text has no page direction; wrap Arabic in a right-to-left embedding so mixed text reads in order. */
export function bidi(text: string): string {
  return RTL ? `\u202B${text}\u202C` : text;
}
