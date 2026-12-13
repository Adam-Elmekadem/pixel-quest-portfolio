import Phaser from 'phaser';
import { ENVIRONMENTS } from '../config/environments';
import { getSettings } from '../state/settings';

/** Living backdrop behind the HTML title menu: the forest layers drift slowly. */
const TITLE_ENV = ENVIRONMENTS['golden-forest'];
const DRIFT = [0.02, 0.04, 0.1, 0.2, 0.32];

export class TitleScene extends Phaser.Scene {
  private layers: Phaser.GameObjects.TileSprite[] = [];
  private offset = 0;

  constructor() {
    super('Title');
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(TITLE_ENV.sky);
    this.layers = TITLE_ENV.layers.map((layer, i) => {
      const source = this.textures.get(layer.key).getSourceImage() as HTMLImageElement;
      const scale = height / source.height;
      const sprite = this.add
        .tileSprite(0, 0, width / scale, source.height, layer.key)
        .setOrigin(0, 0)
        .setScale(scale)
        .setDepth(i);
      if (layer.additive) sprite.setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
      return sprite;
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
