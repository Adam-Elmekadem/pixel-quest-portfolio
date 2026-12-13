const STORAGE_KEY = 'pixelquest:settings:v1';

export type Difficulty = 'story' | 'hard';

export interface Settings {
  /** music and sound effects */
  sound: boolean;
  /** no parallax drift, no typewriter, no screen shake */
  reducedMotion: boolean;
  /** player takes no damage, so every chapter can be explored calmly */
  assistMode: boolean;
  /** chosen on first Play: story = more hearts and slower enemies; hard = 5 hearts, contact damage, extra enemies */
  difficulty: Difficulty | null;
  /** character id from config/characters (pixel Adam by default) */
  hero: string;
  /** the visitor chose a hero themselves (keeps an explicit 'biker' choice) */
  heroPicked?: boolean;
}

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const DEFAULTS: Settings = {
  sound: false,
  reducedMotion: Boolean(prefersReducedMotion),
  assistMode: false,
  hero: 'adam',
  difficulty: null,
};

let current: Settings = load();
const listeners = new Set<(s: Settings) => void>();

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const saved = JSON.parse(raw) as Partial<Settings> & { heroPicked?: boolean };
    // before pixel Adam existed, 'biker' was saved as the default; switch those visitors to Adam
    if (saved.hero === 'biker' && !saved.heroPicked) delete saved.hero;
    // the old Challenge toggle becomes Hard
    const legacy = saved as { challenge?: boolean };
    if (legacy.challenge && !saved.difficulty) saved.difficulty = 'hard';
    delete legacy.challenge;
    return { ...DEFAULTS, ...saved };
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

/** true in Hard mode (also used before a choice is made, e.g. by direct chapter links) */
export function isHard(): boolean {
  return current.difficulty === 'hard';
}
