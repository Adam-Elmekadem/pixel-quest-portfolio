export interface CharacterDef {
  id: string;
  name: string;
  /** public/assets/player/<folder> */
  folder: string;
  /** file prefix, e.g. 'Biker' -> Biker_idle.png */
  filePrefix: string;
  /** all sprite sheets in this pack use frames of this width (and height, unless frameHeight is set) */
  frameSize: number;
  frameHeight?: number;
  /** physics body in frame pixels; defaults to a box from the frame size */
  body?: { w: number; h: number; x: number; y: number };
  /** small image for the Options hero picker; defaults to the first idle frame */
  preview?: string;
  /** drawn bigger than 1:1 when the art is small */
  scale?: number;
}

export const ANIMATION_NAMES = [
  'idle',
  'run',
  'jump',
  'doublejump',
  'climb',
  'attack1',
  'attack2',
  'attack3',
  'punch',
  'run_attack',
  'hurt',
  'death',
] as const;

export const CHARACTERS: CharacterDef[] = [
  // pixel Adam, built from Ozzbit Games' free hero template (recoloured, extra frames)
  {
    id: 'adam',
    name: 'Adam',
    folder: 'adam',
    filePrefix: 'Adam',
    frameSize: 114,
    frameHeight: 56,
    body: { w: 18, h: 38, x: 48, y: 18 },
    preview: 'assets/player/adam/portrait.png',
    scale: 1.3,
  },
  // Martial Hero 2 by LuizMelo (CC0)
  { id: 'ronin', name: 'Ronin', folder: 'ronin', filePrefix: 'Ronin', frameSize: 180, frameHeight: 90, body: { w: 18, h: 46, x: 81, y: 42 }, preview: 'assets/player/ronin/preview.png' },
  // Wizard Pack by LuizMelo
  {
    id: 'wizard',
    name: 'Wizard',
    folder: 'wizard',
    filePrefix: 'Wizard',
    frameSize: 240,
    frameHeight: 141,
    body: { w: 28, h: 70, x: 106, y: 71 },
    scale: 0.62,
    preview: 'assets/player/wizard/preview.png',
  },
  { id: 'biker', name: 'Biker', folder: 'biker', filePrefix: 'Biker', frameSize: 48 },
  { id: 'punk', name: 'Punk', folder: 'punk', filePrefix: 'Punk', frameSize: 48 },
  { id: 'cyborg', name: 'Cyborg', folder: 'cyborg', filePrefix: 'Cyborg', frameSize: 48 },
];

export const DEFAULT_CHARACTER_ID = 'adam';

/** The hero chosen in Options (falls back to the default). */
export function selectedCharacter(heroId: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === heroId) ?? CHARACTERS.find((c) => c.id === DEFAULT_CHARACTER_ID)!;
}
