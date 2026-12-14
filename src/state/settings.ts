const STORAGE_KEY = 'pixelquest:settings:v1';

export type Difficulty = 'story' | 'medium' | 'hard';

export interface Settings {
  /** music and sound effects */
  sound: boolean;
  /** no parallax drift, no typewriter, no screen shake */
  reducedMotion: boolean;
  /** player takes no damage, so every chapter can be explored calmly */
  assistMode: boolean;
  /** chosen on first Play: story = 8 hearts; medium = 5 hearts, contact damage, extra enemies; hard = 4 hearts, elite monsters, longer chapters */
  difficulty: Difficulty | null;
  /** 2 = three difficulties (the old 'hard' became 'medium') */
  difficultyVersion?: number;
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
  difficultyVersion: 2,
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
    // the first Hard mode is now Medium; the new Hard is tougher
    if (saved.difficulty === 'hard' && !saved.difficultyVersion) saved.difficulty = 'medium';
    saved.difficultyVersion = 2;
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

/** 0 = Story (also before a choice is made), 1 = Medium, 2 = Hard */
export function difficultyRank(): 0 | 1 | 2 {
  return current.difficulty === 'hard' ? 2 : current.difficulty === 'medium' ? 1 : 0;
}

/** Medium or Hard: contact damage, extra enemies, fewer hearts */
export function isHard(): boolean {
  return difficultyRank() >= 1;
}
