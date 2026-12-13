import Phaser from 'phaser';

const HEART = [
  '.XX...XX.',
  'XXXX.XXXX',
  'XXXXXXXXX',
  'XXXXXXXXX',
  '.XXXXXXX.',
  '..XXXXX..',
  '...XXX...',
  '....X....',
];
const SCALE = 3;
const GAP = 4;

function makeHeartTexture(scene: Phaser.Scene, key: string, fill: number, shade: number, shine: number | null): void {
  if (scene.textures.exists(key)) return;
  const w = HEART[0].length + 2;
  const h = HEART.length + 2;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  // outline: draw the shape offset in 4 directions in dark ink, then the fill on top
  g.fillStyle(0x1a0f0c);
  for (const [ox, oy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) {
    HEART.forEach((row, y) => [...row].forEach((c, x) => c === 'X' && g.fillRect(x + ox, y + oy, 1, 1)));
  }
  HEART.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== 'X') return;
      g.fillStyle(y >= 4 ? shade : fill).fillRect(x + 1, y + 1, 1, 1);
    }),
  );
  if (shine !== null) g.fillStyle(shine).fillRect(2, 2, 2, 1).fillRect(2, 3, 1, 1);
  g.generateTexture(key, w, h);
  g.destroy();
}

/** Heart row plus a focus orb (top left). Hearts are whole hits, the orb fills as you land blows. */
export class HeartsHud {
  private readonly scene: Phaser.Scene;
  private readonly x: number;
  private readonly y: number;
  private hearts: Phaser.GameObjects.Image[] = [];
  private readonly orb: Phaser.GameObjects.Graphics;
  private current = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    makeHeartTexture(scene, 'pq-heart-full', 0xe04a3c, 0xa8302a, 0xffd2c2);
    makeHeartTexture(scene, 'pq-heart-empty', 0x3d2a28, 0x2e1f1d, null);
    this.orb = scene.add.graphics().setScrollFactor(0).setDepth(1000);
    this.setFocus(0, 6);
  }

  setHealth(hp: number, max: number): void {
    if (this.hearts.length !== max) {
      this.hearts.forEach((h) => h.destroy());
      this.hearts = Array.from({ length: max }, (_, i) =>
        this.scene.add
          .image(this.x + 52 + i * (11 * SCALE + GAP), this.y + 6, 'pq-heart-full')
          .setOrigin(0, 0)
          .setScale(SCALE)
          .setScrollFactor(0)
          .setDepth(1000),
      );
      this.current = max;
    }
    this.hearts.forEach((h, i) => h.setTexture(i < hp ? 'pq-heart-full' : 'pq-heart-empty'));
    if (hp < this.current) {
      // the heart that was just lost pops
      const lost = this.hearts[hp];
      if (lost) {
        this.scene.tweens.add({ targets: lost, scale: SCALE * 1.35, duration: 90, yoyo: true });
      }
    } else if (hp > this.current) {
      const gained = this.hearts[hp - 1];
      if (gained) this.scene.tweens.add({ targets: gained, scale: SCALE * 1.25, duration: 120, yoyo: true });
    }
    this.current = hp;
  }

  setFocus(focus: number, max: number): void {
    const cx = this.x + 20;
    const cy = this.y + 20;
    const r = 18;
    const k = max ? focus / max : 0;
    const g = this.orb;
    g.clear();
    g.fillStyle(0x1a0f0c, 0.85).fillCircle(cx, cy, r + 3);
    g.fillStyle(0x3a2a40).fillCircle(cx, cy, r);
    if (k > 0) {
      // liquid level rising from the bottom of the orb
      const top = cy + r - 2 * r * k;
      g.fillStyle(k >= 0.5 ? 0xfff2c8 : 0xd8c8a8);
      for (let y = Math.ceil(top); y <= cy + r; y++) {
        const half = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy)));
        g.fillRect(cx - half, y, half * 2, 1);
      }
    }
    g.lineStyle(2, 0xc8a46a).strokeCircle(cx, cy, r);
  }

  destroy(): void {
    this.hearts.forEach((h) => h.destroy());
    this.orb.destroy();
  }
}
