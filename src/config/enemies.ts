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
  /** the art faces left (most packs face right) */
  facesLeft?: boolean;
  /** hovers in the air, swoops at the player, ignores ledges */
  flying?: boolean;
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
  // Monsters Creatures Fantasy by LuizMelo (CC0)
  { id: 'monsters/mushroom', path: 'monsters/mushroom', frameSize: 150, walkFile: 'Walk', health: 44, damage: 8, speed: 62, detectionRange: 220, attackRange: 40, attackCooldownMs: 950, tier: 1, body: { w: 22, h: 34, x: 64, y: 67 }, scale: 1.1, hitDelayMs: 380, attackFps: 14 },
  { id: 'monsters/goblin', path: 'monsters/goblin', frameSize: 150, walkFile: 'Walk', health: 50, damage: 10, speed: 92, detectionRange: 260, attackRange: 42, attackCooldownMs: 800, tier: 2, body: { w: 22, h: 34, x: 62, y: 67 }, scale: 1.1, hitDelayMs: 340, attackFps: 16 },
  { id: 'monsters/eye', path: 'monsters/eye', frameSize: 150, walkFile: 'Walk', health: 42, damage: 10, speed: 85, detectionRange: 280, attackRange: 44, attackCooldownMs: 900, tier: 2, body: { w: 28, h: 26, x: 62, y: 64 }, scale: 1.0, hitDelayMs: 380, attackFps: 16, flying: true },
  { id: 'monsters/skeleton', path: 'monsters/skeleton', frameSize: 150, walkFile: 'Walk', health: 84, damage: 15, speed: 70, detectionRange: 260, attackRange: 50, attackCooldownMs: 750, tier: 3, body: { w: 24, h: 46, x: 62, y: 55 }, scale: 1.1, hitDelayMs: 420, attackFps: 16 },
  // monsters drawn by a friend of Adam's (used with permission)
  { id: 'friend/slime', path: 'friend/slime', frameSize: 32, walkFile: 'Walk', health: 36, damage: 8, speed: 55, detectionRange: 200, attackRange: 36, attackCooldownMs: 1000, tier: 1, body: { w: 18, h: 16, x: 2, y: 16 }, scale: 1.7, hitDelayMs: 300 },
  { id: 'friend/bat', path: 'friend/bat', frameSize: 32, walkFile: 'Walk', health: 34, damage: 9, speed: 95, detectionRange: 300, attackRange: 40, attackCooldownMs: 900, tier: 2, body: { w: 20, h: 18, x: 6, y: 7 }, scale: 1.6, hitDelayMs: 360, attackFps: 14, flying: true },
  { id: 'friend/biter', path: 'friend/biter', frameSize: 64, walkFile: 'Walk', health: 70, damage: 14, speed: 0, detectionRange: 200, attackRange: 58, attackCooldownMs: 1100, tier: 2, body: { w: 18, h: 36, x: 22, y: 28 }, scale: 1.3, hitDelayMs: 380 },
  { id: 'friend/reaper', path: 'friend/reaper', frameSize: 64, walkFile: 'Walk', health: 90, damage: 16, speed: 78, detectionRange: 280, attackRange: 62, attackCooldownMs: 800, tier: 3, body: { w: 20, h: 38, x: 14, y: 26 }, scale: 1.4, hitDelayMs: 360 },
  { id: 'friend/sandworm', path: 'friend/sandworm', frameSize: 64, walkFile: 'Walk', health: 140, damage: 20, speed: 72, detectionRange: 320, attackRange: 66, attackCooldownMs: 850, tier: 4, body: { w: 18, h: 44, x: 10, y: 20 }, scale: 1.45, hitDelayMs: 300, facesLeft: true },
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
