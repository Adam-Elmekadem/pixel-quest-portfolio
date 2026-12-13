import { LEVELS } from './levels';

/**
 * The village hub: one building per chapter, walked through from left to right.
 * Art: Tiny Swords (Pixel Frog), Woods tileset (Karsiori), Parallax Forest (ansimuz).
 */
export const HUB_ASSET_DIR = 'assets/hub';

export interface HubBuilding {
  /** texture key and file name in public/assets/hub */
  key: string;
  chapter: number;
  name: string;
  blurb: string;
  /** LevelScene id when the chapter is playable */
  levelId?: string;
  /** indoor chapter opened by this building */
  interior?: 'gallery' | 'studio';
  /** 'contact' opens the contact dialogue instead of a level */
  special?: 'contact';
  /** world x of the building's centre */
  x: number;
  scale: number;
}

const playable = (id: string) => LEVELS.find((l) => l.id === id)!;

export const HUB_BUILDINGS: HubBuilding[] = [
  { key: 'house-about', levelId: 'home', x: 520, scale: 0.85 },
  { key: 'house-experience', levelId: 'experience', x: 900, scale: 0.85 },
  { key: 'house-skills', levelId: 'skills', x: 1280, scale: 0.85 },
].map((b) => {
  const level = playable(b.levelId);
  return { ...b, chapter: level.chapter, name: level.navLabel, blurb: level.blurb };
});

HUB_BUILDINGS.push(
  {
    key: 'house-gallery',
    chapter: 4,
    name: 'The Gallery',
    blurb: 'EasyMouse, Vibera, OFFCHAT, Showcase and more.',
    interior: 'gallery',
    x: 1720,
    scale: 0.8,
  },
  {
    key: 'house-design',
    chapter: 5,
    name: 'Design Studio',
    blurb: 'Brand identities, football kits and match-day posters.',
    interior: 'studio',
    x: 2120,
    scale: 0.85,
  },
  {
    key: 'house-contact',
    chapter: 6,
    name: 'Contact',
    blurb: "Let's work together.",
    special: 'contact',
    x: 2600,
    scale: 0.75,
  },
);

export const HUB_WIDTH = 2950;

/** spritesheets: [key, frameWidth, frameHeight] */
export const HUB_SHEETS: Array<[string, number, number]> = [
  ['tree-1', 192, 256],
  ['tree-2', 192, 256],
  ['bush', 128, 128],
  ['sheep-idle', 128, 128],
  ['villager-idle', 192, 192],
  ['woods-tiles', 32, 32],
];

export const HUB_IMAGES = [
  'forest-back',
  'forest-middle',
  'forest-front',
  'grass-1',
  'grass-2',
  'bush-front-1',
  'bush-front-2',
  'mushroom',
  'rock',
  ...HUB_BUILDINGS.map((b) => b.key),
];

/** Woods tilesheet frames: grass top (left, middle, right) and dirt fill */
export const WOODS_FRAMES = { grassMid: 69, dirt: 17 };
