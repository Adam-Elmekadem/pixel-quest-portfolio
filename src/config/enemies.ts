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
  tier: 1 | 2 | 3;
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
];

export function getEnemyDef(id: string): EnemyDef {
  const def = ENEMIES.find((e) => e.id === id);
  if (!def) throw new Error(`Unknown enemy id "${id}"`);
  return def;
}

export function getEnemiesByTier(tier: 1 | 2 | 3): EnemyDef[] {
  return ENEMIES.filter((e) => e.tier === tier);
}
