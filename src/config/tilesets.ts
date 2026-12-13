interface TilemapTilesetDef {
  mode: 'tilemap';
  key: string;
  path: string;
  tileSize: number;
  /** index into the tileset spritesheet used as a solid, walkable surface tile */
  groundTileIndex: number;
  /** index used to fill solid mass below the ground surface */
  fillTileIndex: number;
}

interface TileImagesTilesetDef {
  mode: 'tile-images';
  tileSize: number;
  groundTile: { key: string; path: string };
  fillTile: { key: string; path: string };
}

export type TilesetDef = TilemapTilesetDef | TileImagesTilesetDef;

// 'seaport' ships a combined Tileset.png, so it renders via a real Phaser Tilemap.
// 'green-zone'/'industrial' only ship individual per-tile PNGs (no atlas), so their
// ground/platforms are built from individual tile images + a static physics group instead.
export const TILESETS: Record<string, TilesetDef> = {
  seaport: {
    mode: 'tilemap',
    key: 'tiles-seaport',
    path: 'assets/tiles/seaport/1 Tiles/Tileset.png',
    tileSize: 32,
    groundTileIndex: 15,
    fillTileIndex: 1,
  },
  'green-zone': {
    mode: 'tile-images',
    tileSize: 32,
    groundTile: { key: 'tile-green-ground', path: 'assets/tiles/green-zone/1 Tiles/Tile_02.png' },
    fillTile: { key: 'tile-green-fill', path: 'assets/tiles/green-zone/1 Tiles/Tile_30.png' },
  },
  industrial: {
    mode: 'tile-images',
    tileSize: 32,
    groundTile: {
      key: 'tile-industrial-ground',
      path: 'assets/tiles/industrial/1 Tiles/IndustrialTile_05.png',
    },
    fillTile: {
      key: 'tile-industrial-fill',
      path: 'assets/tiles/industrial/1 Tiles/IndustrialTile_01.png',
    },
  },
};
