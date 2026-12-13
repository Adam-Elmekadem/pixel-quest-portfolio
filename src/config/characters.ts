export interface CharacterDef {
  id: string;
  name: string;
  /** public/assets/player/<folder> */
  folder: string;
  /** file prefix, e.g. 'Biker' -> Biker_idle.png */
  filePrefix: string;
  /** all sprite sheets in this pack use square frames of this size */
  frameSize: number;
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
  { id: 'biker', name: 'Biker', folder: 'biker', filePrefix: 'Biker', frameSize: 48 },
  { id: 'punk', name: 'Punk', folder: 'punk', filePrefix: 'Punk', frameSize: 48 },
  { id: 'cyborg', name: 'Cyborg', folder: 'cyborg', filePrefix: 'Cyborg', frameSize: 48 },
];

export const DEFAULT_CHARACTER_ID = 'biker';

/** The hero chosen in Options (falls back to the default). */
export function selectedCharacter(heroId: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === heroId) ?? CHARACTERS.find((c) => c.id === DEFAULT_CHARACTER_ID)!;
}
