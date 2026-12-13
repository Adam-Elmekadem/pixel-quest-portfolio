/**
 * Hand-placed chapter layouts. Units are tiles (32px): `col` from the left,
 * `h` = tiles above the ground surface. Jump reaches ~3 tiles, double jump ~5.5.
 */
export interface EnemySpot {
  col: number;
  /** stands on a platform this many tiles up (0 = ground) */
  h?: number;
  tier: 1 | 2 | 3;
  /** only in Hard mode */
  challenge?: boolean;
}

export interface LevelLayout {
  environment: string;
  cols: number;
  platforms: Array<[x0: number, x1: number, h: number]>;
  enemies: EnemySpot[];
  /** spike strips on the ground [x0, x1] (inclusive cols); pogo off them or jump over */
  spikes?: Array<[x0: number, x1: number]>;
  /** design treasure spots, same order as TREASURE_SPOTS[levelId] */
  treasures: Array<{ col: number; h: number }>;
}

export const LAYOUTS: Record<string, LevelLayout> = {
  home: {
    environment: 'golden-forest',
    cols: 120,
    spikes: [
      [36, 39],
      [56, 59],
      [86, 89],
    ],
    platforms: [
      [14, 18, 3],
      [22, 25, 5],
      [40, 44, 3],
      [60, 63, 3],
      [66, 69, 5],
      [72, 74, 3],
      [88, 92, 3],
    ],
    enemies: [
      { col: 32, tier: 1 },
      { col: 52, tier: 1 },
      { col: 82, tier: 1 },
      { col: 42, h: 3, tier: 1, challenge: true },
      { col: 96, tier: 2, challenge: true },
    ],
    treasures: [
      { col: 23.5, h: 6.5 },
      { col: 67.5, h: 6.5 },
    ],
  },
  experience: {
    environment: 'city',
    cols: 130,
    spikes: [
      [33, 36],
      [57, 60],
      [89, 92],
      [103, 106],
    ],
    platforms: [
      [12, 15, 3],
      [18, 21, 5],
      [30, 34, 3],
      [44, 46, 3],
      [49, 51, 5],
      [54, 56, 3],
      [70, 75, 3],
      [85, 88, 5],
      [92, 95, 3],
      [104, 107, 4],
    ],
    enemies: [
      { col: 26, tier: 1 },
      { col: 62, tier: 2 },
      { col: 80, tier: 1 },
      { col: 99, tier: 2 },
      { col: 38, tier: 1, challenge: true },
      { col: 72, h: 3, tier: 2, challenge: true },
      { col: 112, tier: 2, challenge: true },
    ],
    treasures: [
      { col: 19.5, h: 6.5 },
      { col: 50, h: 6.5 },
    ],
  },
  skills: {
    environment: 'night-woods',
    cols: 130,
    spikes: [
      [24, 27],
      [47, 50],
      [62, 68],
      [99, 103],
    ],
    platforms: [
      [15, 17, 3],
      [21, 23, 5],
      [27, 29, 3],
      [40, 46, 3],
      [58, 60, 3],
      [64, 66, 5],
      [70, 72, 3],
      [84, 90, 3],
      [100, 102, 3],
      [105, 107, 5],
    ],
    enemies: [
      { col: 34, tier: 2 },
      { col: 52, tier: 2 },
      { col: 78, tier: 3 },
      { col: 95, tier: 2 },
      { col: 43, h: 3, tier: 2, challenge: true },
      { col: 87, h: 3, tier: 3, challenge: true },
      { col: 112, tier: 3, challenge: true },
    ],
    treasures: [
      { col: 65, h: 6.5 },
      { col: 106, h: 6.5 },
    ],
  },
};
