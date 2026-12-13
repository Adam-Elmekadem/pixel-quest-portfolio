export interface DecorDef {
  key: string;
  path: string;
}

/** every Craftpix pack in this project ships the same 5-layer 576x324 parallax convention */
const BACKGROUND_FOLDER: Record<string, string> = {
  seaport: 'assets/tiles/seaport/3 Background/Day',
  'green-zone': 'assets/tiles/green-zone/2 Background/Day',
  industrial: 'assets/tiles/industrial/2 Background',
};

export function backgroundLayersFor(tilesetId: string): DecorDef[] {
  const folder = BACKGROUND_FOLDER[tilesetId];
  return [1, 2, 3, 4, 5].map((n) => ({
    key: `bg-${tilesetId}-${n}`,
    path: `${folder}/${n}.png`,
  }));
}

// curated subset of the seaport pack's object variants, enough visual variety
// without preloading all ~30 cargo crate skins
export const SEAPORT_BACKGROUND_LAYERS: DecorDef[] = backgroundLayersFor('seaport');

export const SEAPORT_CARGO: DecorDef[] = [1, 5, 10, 15, 25].map((n) => ({
  key: `decor-cargo-${n}`,
  path: `assets/tiles/seaport/3 Objects/1 Cargos/${n}.png`,
}));

export const SEAPORT_FENCE: DecorDef[] = Array.from({ length: 8 }, (_, i) => ({
  key: `decor-fence-${i + 1}`,
  path: `assets/tiles/seaport/3 Objects/2 Fencing/${i + 1}.png`,
}));

export const SEAPORT_BOX: DecorDef[] = Array.from({ length: 6 }, (_, i) => ({
  key: `decor-box-${i + 1}`,
  path: `assets/tiles/seaport/3 Objects/3 Box/${i + 1}.png`,
}));

export const SEAPORT_DECOR: DecorDef[] = [...SEAPORT_CARGO, ...SEAPORT_FENCE, ...SEAPORT_BOX];

// world-clutter subset of the 72-icon RPG item pack (potions/food/scrolls/cups/jewelry rows);
// weapon/armor/shield/boot rows (indices 0-47) are skipped as they don't read as ambient decor
export const RPG_ITEMS: DecorDef[] = Array.from({ length: 24 }, (_, i) => {
  const n = i + 48;
  return { key: `decor-item-${n}`, path: `assets/decor/rpg-items/Item__${n}.png` };
});

export const ROTATING_COIN_KEY = 'decor-coin';
export const ROTATING_COIN_PATH = 'assets/decor/coin/rotating_coin.png';
export const ROTATING_COIN_FRAME_SIZE = 8;
export const ROTATING_COIN_FRAME_COUNT = 10;

// extra painterly tree-line silhouette layers (not a grid tileset) layered behind the
// Skills level's green-zone ground for atmosphere — not used for collision
export const STRINGSTAR_LAYERS: DecorDef[] = [0, 1, 2].map((n) => ({
  key: `bg-stringstar-${n}`,
  path: `assets/tiles/stringstar-fields/background_${n}.png`,
}));
