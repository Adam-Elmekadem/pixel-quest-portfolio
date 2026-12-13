import Phaser from 'phaser';
import { CampfireLoader, CAMP_ADAM_KEY, CAMP_ADAM_PATH } from './CampfireLoader';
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
  private camp?: CampfireLoader;

  constructor() {
    super({
      key: 'Boot',
      // tiny pack loaded before preload(): pixel Adam for the campfire loading scene
      pack: { files: [{ type: 'spritesheet', key: CAMP_ADAM_KEY, url: CAMP_ADAM_PATH, frameConfig: { frameWidth: 114, frameHeight: 56 } }] } as unknown as Phaser.Types.Scenes.SettingsConfig['pack'],
    });
  }

  preload(): void {
    this.camp = new CampfireLoader(this);
    this.load.on('progress', (value: number) => this.camp?.setProgress(value));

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
    const done = () => {
      this.game.events.emit('assetsReady');
      this.scene.stop();
    };
    if (this.camp) this.camp.finish(done);
    else done();
  }
}
