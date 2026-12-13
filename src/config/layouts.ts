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
  tier: 1 | 2 | 3;
  /** only in Hard mode */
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
      { col: 9, tier: 1 },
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
