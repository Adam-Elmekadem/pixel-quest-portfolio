import Phaser from 'phaser';

const LIFE_STATES = ['fulllife', 'almosthalflife', 'halflife', 'onelife'] as const;
type LifeState = (typeof LIFE_STATES)[number];
const LIFE_FRAME_COUNT = 13;

function lifeTextureKey(state: LifeState, frame: number): string {
  return `heart-${state}-${frame}`;
}

function deathTextureKey(frame: 1 | 2): string {
  return `heart-death-${frame}`;
}

export function preloadHeartHealth(scene: Phaser.Scene): void {
  for (const state of LIFE_STATES) {
    for (let f = 1; f <= LIFE_FRAME_COUNT; f++) {
      scene.load.image(lifeTextureKey(state, f), `assets/ui/hearts/${state}/h${f}.png`);
    }
  }
  scene.load.image(deathTextureKey(1), 'assets/ui/hearts/death/death.png');
  scene.load.image(deathTextureKey(2), 'assets/ui/hearts/death/death2.png');
}

/** Animated 4-heart health widget: idle-pulses per health tier, plays a death animation once. */
export class HeartHealth extends Phaser.GameObjects.Sprite {
  private currentState: LifeState = 'fulllife';

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, lifeTextureKey('fulllife', 1));
    scene.add.existing(this);
    this.setOrigin(0, 0).setScrollFactor(0).setDepth(1000).setScale(4);

    this.createAnimations();
    this.play(`heart-${this.currentState}`);
  }

  private createAnimations(): void {
    const anims = this.scene.anims;
    for (const state of LIFE_STATES) {
      const key = `heart-${state}`;
      if (anims.exists(key)) continue;
      anims.create({
        key,
        frames: Array.from({ length: LIFE_FRAME_COUNT }, (_, i) => ({
          key: lifeTextureKey(state, i + 1),
        })),
        frameRate: 6,
        repeat: -1,
      });
    }
    if (!anims.exists('heart-death')) {
      anims.create({
        key: 'heart-death',
        frames: [{ key: deathTextureKey(1) }, { key: deathTextureKey(2) }],
        frameRate: 3,
        repeat: 0,
      });
    }
  }

  setHealthRatio(ratio: number): void {
    const state: LifeState =
      ratio > 0.75 ? 'fulllife' : ratio > 0.5 ? 'almosthalflife' : ratio > 0.25 ? 'halflife' : 'onelife';
    if (state !== this.currentState) {
      this.currentState = state;
      this.play(`heart-${state}`, true);
    }
  }

  playDeath(): void {
    this.play('heart-death', true);
  }
}
