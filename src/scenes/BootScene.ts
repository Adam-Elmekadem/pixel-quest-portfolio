import Phaser from 'phaser';
import { TILESETS } from '../config/tilesets';
import { LEVELS } from '../config/levels';
import { CHARACTERS, DEFAULT_CHARACTER_ID } from '../config/characters';
import { preloadCharacter } from '../entities/Player';
import {
  backgroundLayersFor,
  SEAPORT_DECOR,
  RPG_ITEMS,
  STRINGSTAR_LAYERS,
  ROTATING_COIN_KEY,
  ROTATING_COIN_PATH,
  ROTATING_COIN_FRAME_SIZE,
} from '../config/decor';
import { getEnemyDef } from '../config/enemies';
import { preloadEnemy } from '../entities/Enemy';
import { getBossDef } from '../config/bosses';
import { preloadBoss } from '../entities/Boss';
import { HEALTH_BAR_FRAMES, healthBarKey, healthBarPath } from '../config/hud';
import { preloadHeartHealth } from '../ui/HeartHealth';
import {
  TREASURE_CHEST_KEY,
  TREASURE_CHEST_PATH,
  TREASURE_CHEST_FRAME_WIDTH,
  TREASURE_CHEST_FRAME_HEIGHT,
} from '../config/treasure';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.drawLoadingBar();

    for (const tileset of Object.values(TILESETS)) {
      if (tileset.mode === 'tilemap') {
        this.load.spritesheet(tileset.key, tileset.path, {
          frameWidth: tileset.tileSize,
          frameHeight: tileset.tileSize,
        });
      } else {
        this.load.image(tileset.groundTile.key, tileset.groundTile.path);
        this.load.image(tileset.fillTile.key, tileset.fillTile.path);
      }
    }

    const defaultCharacter = CHARACTERS.find((c) => c.id === DEFAULT_CHARACTER_ID)!;
    preloadCharacter(this, defaultCharacter);

    const tilesetIds = new Set(LEVELS.map((l) => l.tileset));
    for (const id of tilesetIds) {
      for (const layer of backgroundLayersFor(id)) {
        this.load.image(layer.key, layer.path);
      }
    }
    for (const layer of STRINGSTAR_LAYERS) {
      this.load.image(layer.key, layer.path);
    }

    for (const decor of SEAPORT_DECOR) {
      this.load.image(decor.key, decor.path);
    }
    for (const item of RPG_ITEMS) {
      this.load.image(item.key, item.path);
    }
    this.load.spritesheet(ROTATING_COIN_KEY, ROTATING_COIN_PATH, {
      frameWidth: ROTATING_COIN_FRAME_SIZE,
      frameHeight: ROTATING_COIN_FRAME_SIZE,
    });

    const enemyIds = new Set(LEVELS.flatMap((l) => l.enemyIds));
    for (const id of enemyIds) {
      preloadEnemy(this, getEnemyDef(id));
    }

    const bossIds = new Set(LEVELS.map((l) => l.bossId));
    for (const id of bossIds) {
      preloadBoss(this, getBossDef(id));
    }

    for (let frame = 1; frame <= HEALTH_BAR_FRAMES; frame++) {
      this.load.image(healthBarKey(frame), healthBarPath(frame));
    }
    preloadHeartHealth(this);

    this.load.spritesheet(TREASURE_CHEST_KEY, TREASURE_CHEST_PATH, {
      frameWidth: TREASURE_CHEST_FRAME_WIDTH,
      frameHeight: TREASURE_CHEST_FRAME_HEIGHT,
    });
  }

  create(): void {
    this.game.events.emit('assetsReady');
  }

  private drawLoadingBar(): void {
    const { width, height } = this.cameras.main;
    const box = this.add.graphics();
    const bar = this.add.graphics();

    box.fillStyle(0x1a1a2e, 1);
    box.fillRect(width / 2 - 160, height / 2 - 20, 320, 40);

    this.load.on('progress', (value: number) => {
      bar.clear();
      bar.fillStyle(0x39ff88, 1);
      bar.fillRect(width / 2 - 150, height / 2 - 10, 300 * value, 20);
    });

    this.load.on('complete', () => {
      bar.destroy();
      box.destroy();
    });
  }
}
