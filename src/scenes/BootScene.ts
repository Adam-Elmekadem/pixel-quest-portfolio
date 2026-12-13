import Phaser from 'phaser';
import { TILESETS } from '../config/tilesets';
import { LEVELS } from '../config/levels';
import { CHARACTERS } from '../config/characters';
import { preloadCharacter } from '../entities/Player';
import { environmentImages } from '../config/environments';
import { HUB_ASSET_DIR, HUB_IMAGES, HUB_SHEETS } from '../config/hub';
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

    // every hero is loaded so the Options hero picker switches instantly
    for (const character of CHARACTERS) preloadCharacter(this, character);

    // chapter environments (parallax, props) and the shared woods/hub art
    for (const { key, path } of environmentImages()) this.load.image(key, path);
    for (const key of HUB_IMAGES) this.load.image(key, `${HUB_ASSET_DIR}/${key}.png`);
    for (const [key, frameWidth, frameHeight] of HUB_SHEETS) {
      this.load.spritesheet(key, `${HUB_ASSET_DIR}/${key}.png`, { frameWidth, frameHeight });
    }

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
