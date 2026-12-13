const STORAGE_KEY = 'pixelquest:settings:v1';

export interface Settings {
  /** music and sound effects */
  sound: boolean;
  /** no parallax drift, no typewriter, no screen shake */
  reducedMotion: boolean;
  /** player takes no damage, so every chapter can be explored calmly */
  assistMode: boolean;
  /** more enemies, harder hits, shorter telegraphs */
  challenge: boolean;
  /** character id from config/characters (until the custom avatar exists) */
  hero: string;
}

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const DEFAULTS: Settings = {
  sound: false,
  reducedMotion: Boolean(prefersReducedMotion),
  assistMode: false,
  hero: 'biker',
  challenge: false,
};

let current: Settings = load();
const listeners = new Set<(s: Settings) => void>();

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) } : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS };
  }
}

export function getSettings(): Settings {
  return current;
}

export function updateSettings(patch: Partial<Settings>): void {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    /* storage unavailable (private mode): settings last for this visit only */
  }
  listeners.forEach((fn) => fn(current));
}

export function onSettingsChange(fn: (s: Settings) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
