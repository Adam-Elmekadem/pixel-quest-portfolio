export interface BossDef {
  id: string;
  /** public/assets/bosses/<path> */
  path: string;
  frameSize: number;
  frameHeight?: number;
  /** physics body in frame pixels; defaults to a box from the frame size */
  body?: { w: number; h: number; x: number; y: number };
  scale?: number;
  /** ms from the start of the attack animation to the blow (default 200) */
  hitDelayMs?: number;
  /** source filename for the one-shot intro animation (packs don't share a common name here) */
  introFile: string;
  /** source filename for the primary attack animation */
  attackFile: string;
  health: number;
  damage: number;
  speed: number;
  attackRange: number;
  attackCooldownMs: number;
}

export const BOSS_ANIMATION_NAMES = ['Idle', 'Walk', 'Attack', 'Hurt', 'Death', 'Intro'] as const;

export const BOSSES: BossDef[] = [
  {
    id: 'bosses/1',
    path: '1',
    frameSize: 72,
    introFile: 'Out',
    attackFile: 'Attack',
    health: 260,
    damage: 20,
    speed: 45,
    attackRange: 46,
    attackCooldownMs: 1100,
  },
  {
    id: 'bosses/2',
    path: '2',
    frameSize: 72,
    introFile: 'Sneer',
    attackFile: 'Attack1',
    health: 300,
    damage: 24,
    speed: 50,
    attackRange: 48,
    attackCooldownMs: 1000,
  },
  {
    id: 'bosses/3',
    path: '3',
    frameSize: 72,
    introFile: 'Sneer',
    attackFile: 'Attack1',
    health: 340,
    damage: 26,
    speed: 55,
    attackRange: 48,
    attackCooldownMs: 950,
  },
  // Bringer of Death by Clembod (free for commercial use, no redistribution of the pack); flipped to face right
  {
    id: 'bosses/bringer',
    path: 'bringer',
    frameSize: 210,
    frameHeight: 93,
    body: { w: 26, h: 54, x: 92, y: 38 },
    scale: 1.6,
    introFile: 'Intro',
    attackFile: 'Attack',
    hitDelayMs: 420,
    health: 300,
    damage: 24,
    speed: 55,
    attackRange: 110,
    attackCooldownMs: 1300,
  },
  // Shadow Samurai: Martial Hero by LuizMelo (CC0), recoloured into a shadow with an ember blade
  {
    id: 'bosses/shadow',
    path: 'shadow',
    frameSize: 190,
    frameHeight: 72,
    body: { w: 34, h: 50, x: 78, y: 22 },
    scale: 1.35,
    introFile: 'Intro',
    attackFile: 'Attack',
    hitDelayMs: 380,
    health: 340,
    damage: 26,
    speed: 70,
    attackRange: 80,
    attackCooldownMs: 1050,
  },
];

export function getBossDef(id: string): BossDef {
  const def = BOSSES.find((b) => b.id === id);
  if (!def) throw new Error(`Unknown boss id "${id}"`);
  return def;
}
