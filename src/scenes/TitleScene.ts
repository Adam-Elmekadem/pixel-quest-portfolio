import Phaser from 'phaser';
import { backgroundLayersFor } from '../config/decor';
import { getSettings } from '../state/settings';

/** Living backdrop behind the HTML title menu: the forest layers drift slowly. */
const TITLE_TILESET = 'green-zone';
const DRIFT = [0.02, 0.06, 0.12, 0.2, 0.32];

export class TitleScene extends Phaser.Scene {
  private layers: Phaser.GameObjects.TileSprite[] = [];
  private offset = 0;

  constructor() {
    super('Title');
  }

  create(): void {
    const { width, height } = this.scale;
    this.layers = backgroundLayersFor(TITLE_TILESET).map((layer, i) => {
      const source = this.textures.get(layer.key).getSourceImage() as HTMLImageElement;
      const scale = height / source.height;
      return this.add
        .tileSprite(0, 0, width / scale, source.height, layer.key)
        .setOrigin(0, 0)
        .setScale(scale)
        .setDepth(i);
    });

    // warm sunset wash over the forest, like a title painting
    this.add
      .rectangle(0, 0, width, height, 0xff9a3c, 0.12)
      .setOrigin(0, 0)
      .setDepth(10);

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.handleResize, this));
  }

  update(_time: number, delta: number): void {
    if (getSettings().reducedMotion) return;
    this.offset += delta * 0.06;
    this.layers.forEach((layer, i) => {
      layer.tilePositionX = this.offset * DRIFT[i];
    });
  }

  private handleResize(): void {
    this.scene.restart();
  }
}
