/**
 * Hand-placed chapter layouts. Units are tiles (32px): `col` from the left, `h` = tiles above
 * the ground surface. Reach: jump ~3 tiles up / 5 across, double jump ~5.5 up / 9 across,
 * dash +2.5 across, wall jumps climb any shaft between two walls 3-4 tiles apart.
 * The last ~20 columns are the boss arena and stay flat.
 */
export interface EnemySpot {
  col: number;
  /** stands on a one-way platform this many tiles up (0 = ground or the block under it) */
  h?: number;
  /** 4 = elite monster */
  tier: 1 | 2 | 3 | 4;
  /** only in Medium and Hard */
  challenge?: boolean;
}

export interface LevelLayout {
  environment: string;
  cols: number;
  /** one-way platforms [x0, x1, h]: jump up through them, land on top */
  platforms: Array<[x0: number, x1: number, h: number]>;
  /** solid blocks [x0, x1, h0, h1]: walls, stairs and ledges from h0 up to h1 (top surface) */
  blocks?: Array<[x0: number, x1: number, h0: number, h1: number]>;
  /** pits: no ground in cols x0..x1; falling in costs a heart and puts you back */
  gaps?: Array<[x0: number, x1: number]>;
  /** spike strips on the ground [x0, x1]; pogo off them or jump over */
  spikes?: Array<[x0: number, x1: number]>;
  enemies: EnemySpot[];
  /** design treasure spots, same order as TREASURE_SPOTS[levelId] */
  treasures: Array<{ col: number; h: number }>;
}

export const LAYOUTS: Record<string, LevelLayout> = {
  // Chapter 1 teaches each idea once: stairs, a pit, spikes, a wall-jump shaft, a platform bridge.
  home: {
    environment: 'golden-forest',
    cols: 120,
    blocks: [
      // stairs up, then a ledge across the first pit
      [14, 15, 0, 1],
      [16, 17, 0, 2],
      [18, 20, 0, 3],
      [25, 28, 0, 3],
      // first shaft: hanging wall on the left, tall wall on the right
      [55, 55, 3, 10],
      [59, 60, 0, 8],
      // steps down into the arena, with a high perch holding a treasure above
      [90, 91, 0, 2],
      [92, 93, 0, 4],
      [97, 98, 0, 2],
    ],
    gaps: [
      [21, 24],
      [46, 50],
      [70, 80],
      [94, 96],
    ],
    platforms: [
      [72, 73, 2],
      [76, 77, 3],
      [40, 42, 3],
    ],
    spikes: [
      [35, 38],
      [84, 87],
    ],
    enemies: [
      { col: 32, tier: 1 },
      { col: 43, tier: 1 },
      { col: 65, tier: 1 },
      { col: 88, tier: 1 },
      { col: 27, tier: 1, challenge: true },
      { col: 41, h: 3, tier: 1, challenge: true },
      { col: 63, tier: 2, challenge: true },
    ],
    treasures: [
      { col: 57.5, h: 10.5 },
      { col: 92.5, h: 7.5 },
    ],
  },
  // Chapter 2: a choice between a high bridge and a spiky lower road, two shafts, a stair climb.
  experience: {
    environment: 'city',
    cols: 130,
    blocks: [
      [17, 17, 3, 9],
      [20, 21, 0, 7],
      // high bridge (upper route)
      [42, 50, 9, 10],
      // stair climb and landing
      [60, 61, 0, 2],
      [62, 63, 0, 4],
      [64, 65, 0, 6],
      [71, 73, 0, 3],
      // second shaft
      [82, 82, 3, 12],
      [86, 87, 0, 10],
    ],
    gaps: [
      [12, 15],
      [54, 58],
      [66, 70],
      [92, 96],
    ],
    platforms: [
      [30, 32, 3],
      [34, 36, 6],
      [38, 40, 9],
      [94, 94, 3],
    ],
    spikes: [
      [24, 27],
      [43, 48],
      [76, 79],
      [100, 103],
    ],
    enemies: [
      { col: 18, tier: 1 },
      { col: 35, tier: 1 },
      { col: 52, tier: 2 },
      { col: 74, tier: 1 },
      { col: 90, tier: 2 },
      { col: 41, tier: 1, challenge: true },
      { col: 99, tier: 2, challenge: true },
      { col: 107, tier: 2, challenge: true },
    ],
    treasures: [
      { col: 46, h: 11.5 },
      { col: 84, h: 12.5 },
    ],
  },
  // Chapter 3: everything at once, with spikes under the shafts and long pit jumps.
  skills: {
    environment: 'night-woods',
    cols: 130,
    blocks: [
      [12, 13, 0, 2],
      [14, 15, 0, 4],
      [21, 23, 0, 4],
      [28, 29, 0, 2],
      // shaft over spikes
      [38, 38, 4, 12],
      [42, 43, 0, 11],
      // stair climb to a long pit jump
      [72, 73, 0, 3],
      [74, 75, 0, 6],
      [82, 84, 0, 4],
      // last shaft, treasure on top
      [95, 95, 3, 11],
      [99, 100, 0, 9],
    ],
    gaps: [
      [16, 20],
      [24, 27],
      [48, 53],
      [76, 81],
      [103, 106],
    ],
    platforms: [
      [50, 51, 2],
      [62, 63, 3],
      [66, 67, 4],
    ],
    spikes: [
      [32, 35],
      [39, 41],
      [62, 68],
      [88, 91],
    ],
    enemies: [
      { col: 30, tier: 2 },
      { col: 46, tier: 2 },
      { col: 58, tier: 3 },
      { col: 70, tier: 2 },
      { col: 86, tier: 3 },
      { col: 102, tier: 2 },
      { col: 45, tier: 3, challenge: true },
      { col: 60, tier: 2, challenge: true },
      { col: 92, tier: 3, challenge: true },
    ],
    treasures: [
      { col: 40, h: 13.5 },
      { col: 97, h: 12.5 },
    ],
  },
};

/**
 * Hard mode inserts an extra 40-column gauntlet before each boss arena, in local columns
 * (0 = where the arena used to start). Every piece is beatable with jump, double jump,
 * dash and wall jumps; elites (tier 4) only appear here.
 */
type Extension = Omit<LevelLayout, 'environment' | 'cols' | 'treasures'> & { cols: number };

const HARD_EXTENSIONS: Record<string, Extension> = {
  home: {
    cols: 40,
    gaps: [[3, 6], [30, 33]],
    blocks: [
      [9, 10, 0, 2],
      [11, 12, 0, 4],
      [13, 14, 0, 6],
      // spike-floored shaft: duck under the hanging wall, then zig-zag up
      [22, 22, 4, 11],
      [25, 26, 0, 10],
    ],
    platforms: [[31, 32, 3]],
    spikes: [[16, 19], [23, 24]],
    enemies: [
      { col: 8, tier: 2 },
      { col: 12, tier: 3 },
      { col: 20, tier: 4 },
      { col: 28, tier: 3 },
      { col: 36, tier: 4 },
    ],
  },
  experience: {
    cols: 40,
    gaps: [[10, 14]],
    blocks: [
      [4, 5, 0, 3],
      [8, 9, 0, 6],
      [15, 16, 0, 5],
      [19, 19, 4, 12],
      [22, 23, 0, 11],
    ],
    platforms: [[12, 12, 5], [27, 29, 3]],
    spikes: [[20, 21], [26, 30]],
    enemies: [
      { col: 2, tier: 3 },
      { col: 6, tier: 3 },
      { col: 17.5, tier: 4 },
      { col: 25, tier: 4 },
      { col: 33, tier: 3 },
      { col: 37, tier: 4 },
    ],
  },
  skills: {
    cols: 40,
    gaps: [[2, 5], [9, 13], [32, 35]],
    blocks: [
      [6, 8, 0, 3],
      [25, 25, 4, 13],
      [28, 29, 0, 12],
    ],
    platforms: [[11, 11, 3], [16, 17, 3], [20, 21, 4]],
    spikes: [[15, 22], [26, 27]],
    enemies: [
      { col: 7, tier: 3 },
      { col: 14, tier: 4 },
      { col: 23.5, tier: 4 },
      { col: 31, tier: 3 },
      { col: 37, tier: 4 },
      { col: 38.5, tier: 4 },
    ],
  },
};

/** The boss arena is the last 20 columns of every layout. */
const ARENA_COLS = 20;

/** Layout for a chapter at a difficulty: Hard adds the gauntlet before the boss arena. */
export function layoutFor(levelId: string, rank: 0 | 1 | 2): LevelLayout {
  const base = LAYOUTS[levelId] ?? LAYOUTS.home;
  const ext = HARD_EXTENSIONS[levelId];
  if (rank < 2 || !ext) return base;
  const cut = base.cols - ARENA_COLS;
  const n = ext.cols;
  const shift = (x: number) => (x >= cut ? x + n : x);
  const span = <T extends number[]>(r: T): T => r.map((v, i) => (i < 2 ? shift(v) : v)) as T;
  const local = <T extends number[]>(r: T): T => r.map((v, i) => (i < 2 ? v + cut : v)) as T;
  return {
    environment: base.environment,
    cols: base.cols + n,
    platforms: [...base.platforms.map(span), ...ext.platforms.map(local)],
    blocks: [...(base.blocks ?? []).map(span), ...(ext.blocks ?? []).map(local)],
    gaps: [...(base.gaps ?? []).map(span), ...(ext.gaps ?? []).map(local)],
    spikes: [...(base.spikes ?? []).map(span), ...(ext.spikes ?? []).map(local)],
    enemies: [
      ...base.enemies.map((e) => ({ ...e, col: shift(e.col) })),
      ...ext.enemies.map((e) => ({ ...e, col: e.col + cut })),
    ],
    treasures: base.treasures.map((t) => ({ ...t, col: shift(t.col) })),
  };
}
