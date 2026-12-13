import Phaser from 'phaser';
import { DESIGNS } from '../content';
import { TREASURE_SPOTS } from '../config/designTreasures';
import { getFoundDesigns, isDesignFound, markDesignFound, TREASURE_TOTAL } from '../state/designs';
import { getSettings } from '../state/settings';
import { toast } from '../ui/ExhibitPanel';
import { t } from '../i18n';
import { audio } from '../audio';

const TEXTURE = 'pq-design-treasure';
const PICKUP_RANGE = 30;

/** A small gold picture frame with a coloured canvas: reads as "a design" at a glance. */
function ensureTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(TEXTURE)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x5a3a12).fillRect(0, 0, 18, 16);
  g.fillStyle(0xe8b04a).fillRect(1, 1, 16, 14);
  g.fillStyle(0xfff0b8).fillRect(1, 1, 16, 1).fillRect(1, 1, 1, 14);
  g.fillStyle(0x5a3a12).fillRect(4, 4, 10, 8);
  g.fillStyle(0xc0453a).fillRect(5, 5, 8, 6);
  g.fillStyle(0x2f8f8a).fillRect(5, 8, 8, 3);
  g.fillStyle(0xffe27a).fillRect(10, 6, 2, 2);
  g.generateTexture(TEXTURE, 18, 16);
  g.destroy();
}

/**
 * Places the design treasures for `location` at the given points and collects them on touch.
 * `points` are world positions (centre of the pickup), one per treasure id in TREASURE_SPOTS.
 */
export function placeDesignTreasures(
  scene: Phaser.Scene,
  location: string,
  points: Array<{ x: number; y: number }>,
  getPlayer: () => Phaser.GameObjects.Sprite | undefined,
): void {
  const ids = TREASURE_SPOTS[location] ?? [];
  ensureTexture(scene);
  const reduced = getSettings().reducedMotion;
  const live: Array<{ id: string; sprite: Phaser.GameObjects.Image }> = [];

  ids.forEach((id, i) => {
    const point = points[i];
    if (!point || isDesignFound(id)) return;
    const sprite = scene.add.image(point.x, point.y, TEXTURE).setScale(1.6).setDepth(8);
    const glow = scene.add.circle(point.x, point.y, 16, 0xffe27a, 0.25).setDepth(7);
    if (!reduced) {
      scene.tweens.add({ targets: [sprite, glow], y: point.y - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      scene.tweens.add({ targets: glow, alpha: 0.05, duration: 700, yoyo: true, repeat: -1 });
    }
    sprite.setData('glow', glow);
    live.push({ id, sprite });
  });

  const check = () => {
    const player = getPlayer();
    if (!player || live.length === 0) return;
    for (let i = live.length - 1; i >= 0; i--) {
      const { id, sprite } = live[i];
      if (Phaser.Math.Distance.Between(player.x, player.y, sprite.x, sprite.y) > PICKUP_RANGE) continue;
      live.splice(i, 1);
      (sprite.getData('glow') as Phaser.GameObjects.Arc).destroy();
      scene.tweens.killTweensOf(sprite);
      scene.tweens.add({
        targets: sprite,
        y: sprite.y - 30,
        alpha: 0,
        scale: 2.4,
        duration: 450,
        onComplete: () => sprite.destroy(),
      });
      audio.sfx('treasure');
      if (markDesignFound(id)) {
        const piece = DESIGNS.pieces.find((p) => p.id === id);
        const count = getFoundDesigns().length;
        toast(t('toast.found', { n: count, total: TREASURE_TOTAL, title: piece?.title ?? '' }));
      }
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, check);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, check));
}
