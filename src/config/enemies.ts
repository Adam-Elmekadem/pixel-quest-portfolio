export interface EnemyDef {
  id: string;
  /** public/assets/enemies/<path> */
  path: string;
  frameSize: number;
  /** some Craftpix packs name the move-cycle sheet "Run.png" instead of "Walk.png" */
  walkFile: 'Walk' | 'Run';
  health: number;
  damage: number;
  speed: number;
  detectionRange: number;
  attackRange: number;
  attackCooldownMs: number;
  /** 4 = elite monsters, only in Hard */
  tier: 1 | 2 | 3 | 4;
  /** frame height when frames aren't square */
  frameHeight?: number;
  /** hitbox inside the frame, in source pixels (defaults to a centred box) */
  body?: { w: number; h: number; x: number; y: number };
  scale?: number;
  /** ms from the start of the swing to the blow landing (default 140) */
  hitDelayMs?: number;
  /** frames per second for the attack animation (default 12) */
  attackFps?: number;
}

export const ENEMY_ANIMATION_NAMES = ['Idle', 'Walk', 'Attack', 'Hurt', 'Death'] as const;

export const ENEMIES: EnemyDef[] = [
  {
    id: 'seaport/1',
    path: 'seaport/1',
    frameSize: 48,
    walkFile: 'Walk',
    health: 40,
    damage: 8,
    speed: 60,
    detectionRange: 220,
    attackRange: 34,
    attackCooldownMs: 900,
    tier: 1,
  },
  {
    id: 'seaport/3',
    path: 'seaport/3',
    frameSize: 48,
    walkFile: 'Walk',
    health: 40,
    damage: 8,
    speed: 70,
    detectionRange: 220,
    attackRange: 34,
    attackCooldownMs: 900,
    tier: 1,
  },
  {
    id: 'seaport/2',
    path: 'seaport/2',
    frameSize: 48,
    walkFile: 'Run',
    health: 56,
    damage: 11,
    speed: 69,
    detectionRange: 240,
    attackRange: 34,
    attackCooldownMs: 800,
    tier: 2,
  },
  {
    id: 'seaport/4',
    path: 'seaport/4',
    frameSize: 48,
    walkFile: 'Walk',
    health: 56,
    damage: 11,
    speed: 80,
    detectionRange: 240,
    attackRange: 34,
    attackCooldownMs: 800,
    tier: 2,
  },
  {
    id: 'seaport/5',
    path: 'seaport/5',
    frameSize: 48,
    walkFile: 'Walk',
    health: 80,
    damage: 16,
    speed: 75,
    detectionRange: 260,
    attackRange: 36,
    attackCooldownMs: 650,
    tier: 3,
  },
  {
    id: 'seaport/6',
    path: 'seaport/6',
    frameSize: 48,
    walkFile: 'Run',
    health: 80,
    damage: 16,
    speed: 88,
    detectionRange: 260,
    attackRange: 36,
    attackCooldownMs: 650,
    tier: 3,
  },
  // elite monsters (Hard only) — CreativeKind, free for commercial use, pack not redistributed
  {
    id: 'nightborne',
    path: 'nightborne',
    frameSize: 80,
    walkFile: 'Walk',
    health: 130,
    damage: 20,
    speed: 120,
    detectionRange: 320,
    attackRange: 58,
    attackCooldownMs: 700,
    tier: 4,
    body: { w: 20, h: 28, x: 26, y: 36 },
    scale: 1.6,
    hitDelayMs: 380,
    attackFps: 18,
  },
  {
    id: 'necromancer',
    path: 'necromancer',
    frameSize: 160,
    frameHeight: 128,
    walkFile: 'Walk',
    health: 150,
    damage: 22,
    speed: 70,
    detectionRange: 360,
    attackRange: 90,
    attackCooldownMs: 1100,
    tier: 4,
    body: { w: 24, h: 48, x: 70, y: 66 },
    scale: 1.15,
    hitDelayMs: 520,
    attackFps: 16,
  },
];

export function getEnemyDef(id: string): EnemyDef {
  const def = ENEMIES.find((e) => e.id === id);
  if (!def) throw new Error(`Unknown enemy id "${id}"`);
  return def;
}

export function getEnemiesByTier(tier: 1 | 2 | 3 | 4): EnemyDef[] {
  return ENEMIES.filter((e) => e.tier === tier);
}
