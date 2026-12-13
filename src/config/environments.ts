/**
 * Chapter environments: parallax layers, ground tiles, props and ambient particles.
 * The story walks from the golden forest (origins) through the city at dusk (work)
 * to the night woods (the workshop where the skills are forged).
 */

export interface ParallaxLayer {
  key: string;
  path: string;
  /** 0 = fixed sky, 1 = moves with the world */
  factor: number;
  /** blend the layer softly (light rays) */
  additive?: boolean;
}

export type GroundDef =
  | { kind: 'sheet'; key: string; top: number; fill: number; platform: [left: number, mid: number, right: number] }
  | { kind: 'images'; top: string; fill: string; platform: string };

export interface PropDef {
  key: string;
  path?: string;
  /** spritesheet frame size when animated */
  frame?: [w: number, h: number];
  scale: number;
  /** transparent px under the art, so it sits on the ground */
  foot?: number;
  /** drawn in front of the player */
  front?: boolean;
}

export interface EnvironmentDef {
  id: string;
  sky: number;
  layers: ParallaxLayer[];
  ground: GroundDef;
  /** 3x3 grid of 32px wall tiles (corners, edges, centre) for walls, stairs and ledges */
  wall: string;
  /** colour wash over the backdrop to pull it into the warm palette */
  wash?: { color: number; alpha: number };
  props: PropDef[];
  particles: 'leaves' | 'embers' | 'fireflies';
}

const HUB = 'assets/hub';
const IND = 'assets/tiles/industrial';

const WOODS_GROUND: GroundDef = { kind: 'sheet', key: 'woods-tiles', top: 69, fill: 17, platform: [52, 53, 54] };

export const ENVIRONMENTS: Record<string, EnvironmentDef> = {
  'golden-forest': {
    id: 'golden-forest',
    sky: 0x2a1a12,
    layers: [
      { key: 'env-gf-back', path: 'assets/env/golden-forest/back-trees.png', factor: 0.06 },
      { key: 'env-gf-lights', path: 'assets/env/golden-forest/lights.png', factor: 0.1, additive: true },
      { key: 'env-gf-middle', path: 'assets/env/golden-forest/middle-trees.png', factor: 0.25 },
      { key: 'env-gf-front', path: 'assets/env/golden-forest/front-trees.png', factor: 0.45 },
    ],
    ground: WOODS_GROUND,
    wall: 'golden-forest',
    props: [
      { key: 'tree-1', frame: [192, 256], scale: 0.7, foot: 15 },
      { key: 'tree-2', frame: [192, 256], scale: 0.75, foot: 7 },
      { key: 'bush', frame: [128, 128], scale: 0.7, foot: 49 },
      { key: 'mushroom', scale: 1, foot: 4, front: true },
      { key: 'grass-1', scale: 1, foot: 4, front: true },
      { key: 'bush-front-1', scale: 1, foot: 4, front: true },
    ],
    particles: 'leaves',
  },
  city: {
    id: 'city',
    sky: 0x1f1a2a,
    layers: [1, 2, 3, 4, 5].map((n, i) => ({
      key: `bg-industrial-${n}`,
      path: `${IND}/2 Background/${n}.png`,
      factor: [0.04, 0.12, 0.25, 0.4, 0.6][i],
    })),
    ground: {
      kind: 'images',
      top: 'tile-industrial-ground',
      fill: 'tile-industrial-fill',
      platform: 'tile-industrial-ground',
    },
    wall: 'city',
    wash: { color: 0xff8a3c, alpha: 0.22 },
    props: ['Bench', 'Box1', 'Box3', 'Barrel1', 'Barrel2', 'Locker1', 'Board1', 'Flag', 'Fence1', 'Pointer1'].map((name) => ({
      key: `ind-${name}`,
      path: `${IND}/3 Objects/${name}.png`,
      scale: name === 'Flag' ? 1.4 : 1.6,
      foot: 0,
    })),
    particles: 'embers',
  },
  'night-woods': {
    id: 'night-woods',
    sky: 0x0b1416,
    layers: [0, 1, 2, 3, 4, 5, 6].map((n, i) => ({
      key: `env-nw-${n}`,
      path: `assets/env/night-woods/${n}.png`,
      factor: [0, 0.05, 0.12, 0.2, 0.3, 0.45, 0.6][i],
    })),
    ground: WOODS_GROUND,
    wall: 'night-woods',
    wash: { color: 0x3a1a50, alpha: 0.12 },
    props: [
      { key: 'tree-2', frame: [192, 256], scale: 0.75, foot: 7 },
      { key: 'bush', frame: [128, 128], scale: 0.7, foot: 49 },
      { key: 'rock', scale: 0.8, foot: 11, front: true },
      { key: 'mushroom', scale: 1, foot: 4, front: true },
      { key: 'bush-front-2', scale: 1, foot: 4, front: true },
    ],
    particles: 'fireflies',
  },
};

/** Images the environments need beyond what the hub already loads. */
export function environmentImages(): Array<{ key: string; path: string }> {
  const out: Array<{ key: string; path: string }> = [];
  for (const env of Object.values(ENVIRONMENTS)) {
    for (const l of env.layers) out.push({ key: l.key, path: l.path });
    out.push({ key: `wall-${env.wall}`, path: `assets/walls/${env.wall}.png` });
    for (const p of env.props) if (p.path) out.push({ key: p.key, path: p.path });
  }
  return out;
}

export { HUB };
