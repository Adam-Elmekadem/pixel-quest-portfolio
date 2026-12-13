import Phaser from 'phaser';
import { bidi, PIXEL_FONT, RTL, t } from '../i18n';
import type { StringKey } from '../i18n/strings';

/** Loaded before everything else (scene pack), so the camp scene can show pixel Adam right away. */
export const CAMP_ADAM_KEY = 'camp-adam-idle';
export const CAMP_ADAM_PATH = 'assets/player/adam/Adam_idle.png';

const TIPS: StringKey[] = ['load.tip1', 'load.tip2', 'load.tip3', 'load.tip4', 'load.tip5', 'load.tip6'];
const FLAME_COLORS = [0xfff3b0, 0xffd34a, 0xff9a2a, 0xf0582b, 0xb8321f];

interface Flame { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number }
interface Fly { x: number; y: number; phase: number; speed: number; r: number }

/**
 * The loading screen: a night camp where pixel Adam warms up by a fire.
 * The fire grows with the download progress; fireflies drift and tips rotate.
 */
export class CampfireLoader {
  private progress = 0;
  private shown = 0;
  private flames: Flame[] = [];
  private smoke: Flame[] = [];
  private flies: Fly[] = [];
  private stars: Array<{ x: number; y: number; s: number; p: number }> = [];
  private sky!: Phaser.GameObjects.Graphics;
  private fireG!: Phaser.GameObjects.Graphics;
  private glow!: Phaser.GameObjects.Graphics;
  private flyG!: Phaser.GameObjects.Graphics;
  private status!: Phaser.GameObjects.Text;
  private tip!: Phaser.GameObjects.Text;
  private tipIndex = Math.floor(Math.random() * TIPS.length);
  private flare = 0;
  private fx = 0;
  private fy = 0;
  private px = 3;

  constructor(private readonly scene: Phaser.Scene) {
    const { width, height } = scene.cameras.main;
    // chunky pixels that scale with the screen
    this.px = Math.max(2, Math.round(Math.min(width, height) / 240));
    const groundY = Math.round(height * 0.68);
    this.fx = Math.round(width / 2 + this.px * 18);
    this.fy = groundY;

    this.sky = scene.add.graphics();
    this.drawBackdrop(width, height, groundY);

    this.glow = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);

    // pixel Adam, warming his hands by the fire
    if (scene.textures.exists(CAMP_ADAM_KEY)) {
      if (!scene.anims.exists('camp-adam')) {
        scene.anims.create({
          key: 'camp-adam',
          frames: scene.anims.generateFrameNumbers(CAMP_ADAM_KEY, {}),
          frameRate: 8,
          repeat: -1,
        });
      }
      const scale = this.px * 1.1;
      // the hero's feet sit ~38px below the frame top (body offset 18 + height 38 = 56)
      scene.add.sprite(this.fx - this.px * 34, groundY + this.px, CAMP_ADAM_KEY).setOrigin(0.5, 1).setScale(scale).play('camp-adam');
    }

    this.fireG = scene.add.graphics();
    this.drawLogs(scene.add.graphics());
    this.flyG = scene.add.graphics();

    for (let i = 0; i < 14; i++) {
      this.flies.push({
        x: Math.random() * width,
        y: groundY - Math.random() * height * 0.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.3 + Math.random() * 0.5,
        r: 6 + Math.random() * 14,
      });
    }

    const fontPx = Math.max(14, Math.round(this.px * 6));
    this.status = scene.add
      .text(width / 2, groundY + this.px * 22, '', { fontFamily: PIXEL_FONT, fontSize: `${fontPx}px`, color: '#ffd9a0', rtl: RTL })
      .setOrigin(0.5, 0);
    this.tip = scene.add
      .text(width / 2, groundY + this.px * 22 + fontPx * 2, '', {
        fontFamily: PIXEL_FONT,
        fontSize: `${Math.round(fontPx * 0.8)}px`,
        color: '#b9a7d6',
        align: 'center',
        wordWrap: { width: Math.min(width - 40, 620) },
        rtl: RTL,
      })
      .setOrigin(0.5, 0);
    this.showTip();
    scene.time.addEvent({ delay: 2800, loop: true, callback: () => this.nextTip() });

    scene.events.on(Phaser.Scenes.Events.UPDATE, this.update, this);
  }

  setProgress(value: number): void {
    this.progress = Phaser.Math.Clamp(value, 0, 1);
  }

  /** Big flare when loading is done, then fade out. */
  finish(onDone: () => void): void {
    this.progress = 1;
    this.flare = 1;
    this.scene.time.delayedCall(450, () => {
      this.scene.cameras.main.fadeOut(350, 26, 18, 11);
      this.scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, onDone);
    });
  }

  private nextTip(): void {
    this.scene.tweens.add({
      targets: this.tip,
      alpha: 0,
      duration: 250,
      onComplete: () => {
        this.tipIndex = (this.tipIndex + 1) % TIPS.length;
        this.showTip();
        this.scene.tweens.add({ targets: this.tip, alpha: 1, duration: 250 });
      },
    });
  }

  private showTip(): void {
    this.tip.setText(bidi(t(TIPS[this.tipIndex])));
  }

  private drawBackdrop(width: number, height: number, groundY: number): void {
    const g = this.sky;
    // night sky in bands (pixel-art dithering feel)
    const bands = [0x0b0a18, 0x100e22, 0x16122b, 0x1d1633, 0x261b38];
    const bandH = Math.ceil(groundY / bands.length);
    bands.forEach((c, i) => g.fillStyle(c, 1).fillRect(0, i * bandH, width, bandH + 1));
    for (let i = 0; i < 70; i++) {
      this.stars.push({ x: Math.random() * width, y: Math.random() * groundY * 0.8, s: Math.random() < 0.15 ? 2 : 1, p: Math.random() * 6 });
    }
    // moon
    const p = this.px;
    const mx = width * 0.8, my = height * 0.16;
    g.fillStyle(0xf3e7c4, 1).fillCircle(mx, my, p * 9);
    g.fillStyle(0x0b0a18, 1).fillCircle(mx + p * 4, my - p * 2, p * 8);
    // far pines
    const pine = (x: number, base: number, h: number, c: number) => {
      g.fillStyle(c, 1);
      for (let y = 0; y < h; y += p) {
        const half = Math.round(((y / h) * h * 0.32) / p) * p;
        g.fillRect(x - half, base - h + y, half * 2 + p, p);
      }
    };
    for (let x = -20; x < width + 40; x += p * 22) pine(x + ((x * 7) % 23), groundY + p * 2, p * (26 + ((x * 13) % 17)), 0x1a1430);
    for (let x = 10; x < width + 40; x += p * 30) pine(x + ((x * 11) % 31), groundY + p * 2, p * (34 + ((x * 3) % 13)), 0x140f24);
    // ground
    g.fillStyle(0x1b1220, 1).fillRect(0, groundY, width, height - groundY);
    g.fillStyle(0x2a1b26, 1).fillRect(0, groundY, width, p * 2);
  }

  private drawLogs(g: Phaser.GameObjects.Graphics): void {
    const p = this.px, x = this.fx, y = this.fy;
    // stone ring
    g.fillStyle(0x4a4458, 1);
    for (const dx of [-14, -10, -5, 0, 5, 10, 14]) g.fillRect(x + dx * p - p * 2, y - p * 2, p * 4, p * 3);
    g.fillStyle(0x6b6478, 1);
    for (const dx of [-14, -5, 5, 14]) g.fillRect(x + dx * p - p, y - p * 2, p * 2, p);
    // crossed logs
    for (let i = 0; i < 10; i++) {
      g.fillStyle(i % 3 === 0 ? 0x7a4a2a : 0x5c3520, 1);
      g.fillRect(x - p * 10 + i * p * 2, y - p * 3 - Math.round(i * 0.4) * p, p * 2, p * 2);
      g.fillRect(x + p * 8 - i * p * 2, y - p * 3 - Math.round(i * 0.4) * p, p * 2, p * 2);
    }
  }

  private update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    // ease the visible progress so the fire grows smoothly
    this.shown += (this.progress - this.shown) * Math.min(1, dt * 4);
    this.flare = Math.max(0, this.flare - dt * 1.2);
    const power = 0.2 + this.shown * 0.8 + this.flare * 0.6;
    const p = this.px;
    const now = this.scene.time.now;

    // spawn flames
    const count = Math.round(3 + power * 7);
    for (let i = 0; i < count; i++) {
      const max = 0.5 + Math.random() * 0.5 * power;
      this.flames.push({
        x: this.fx + (Math.random() - 0.5) * p * 14 * (0.5 + power * 0.5),
        y: this.fy - p * 4,
        vx: (Math.random() - 0.5) * p * 6,
        vy: -(p * 18 + Math.random() * p * 26) * (0.6 + power * 0.6),
        life: max,
        max,
        size: Math.ceil(1.5 + Math.random() * 3 * power) * p,
      });
    }
    if (Math.random() < 0.15 + power * 0.2) {
      this.smoke.push({ x: this.fx + (Math.random() - 0.5) * p * 6, y: this.fy - p * 24 * power, vx: p * 4, vy: -p * 10, life: 2.2, max: 2.2, size: p * 2 });
    }

    const g = this.fireG.clear();
    for (const s of this.smoke) {
      s.life -= dt; s.x += (s.vx + Math.sin(now / 400 + s.y) * p * 4) * dt; s.y += s.vy * dt;
      g.fillStyle(0x4d4560, (s.life / s.max) * 0.35).fillRect(Math.round(s.x / p) * p, Math.round(s.y / p) * p, s.size, s.size);
    }
    this.smoke = this.smoke.filter((s) => s.life > 0);
    for (const f of this.flames) {
      f.life -= dt;
      // pull flames toward the centre line so the fire keeps a teardrop shape
      f.vx += (this.fx - f.x) * dt * 3;
      f.x += f.vx * dt; f.y += f.vy * dt;
      const k = 1 - f.life / f.max;
      const color = FLAME_COLORS[Math.min(FLAME_COLORS.length - 1, Math.floor(k * FLAME_COLORS.length))];
      const size = Math.max(p, Math.round((f.size * (1 - k * 0.7)) / p) * p);
      g.fillStyle(color, 1).fillRect(Math.round(f.x / p) * p - size / 2, Math.round(f.y / p) * p, size, size);
    }
    this.flames = this.flames.filter((f) => f.life > 0);
    // sparks
    if (Math.random() < 0.1 + power * 0.25) {
      this.flames.push({ x: this.fx + (Math.random() - 0.5) * p * 8, y: this.fy - p * 10, vx: (Math.random() - 0.5) * p * 20, vy: -p * 60, life: 0.9, max: 0.9, size: p });
    }

    const flicker = 1 + Math.sin(now / 70) * 0.04 + Math.sin(now / 133) * 0.05;
    // soft light: stacked faint rings, brighter in the middle
    const gl = this.glow.clear();
    const reach = p * (30 + power * 55) * flicker;
    for (let i = 8; i >= 1; i--) {
      gl.fillStyle(i > 4 ? 0xff7a2a : 0xffb347, 0.016 + power * 0.01);
      gl.fillCircle(this.fx, this.fy - p * 8, (reach * i) / 8);
    }

    // stars twinkle, fireflies drift
    const fg = this.flyG.clear();
    for (const s of this.stars) {
      fg.fillStyle(0xe8e0ff, 0.35 + 0.35 * Math.sin(now / 600 + s.p)).fillRect(s.x, s.y, s.s * Math.ceil(p / 2), s.s * Math.ceil(p / 2));
    }
    for (const f of this.flies) {
      f.phase += dt * f.speed;
      const x = f.x + Math.cos(f.phase) * f.r * p * 0.5 + Math.sin(f.phase * 0.7) * p * 20;
      const y = f.y + Math.sin(f.phase * 1.3) * f.r * p * 0.3;
      const a = 0.4 + 0.6 * Math.max(0, Math.sin(f.phase * 3));
      fg.fillStyle(0xd8ff7a, a * 0.25).fillRect(x - p, y - p, p * 3, p * 3);
      fg.fillStyle(0xf4ffc0, a).fillRect(x, y, p, p);
    }

    const pct = Math.round(this.shown * 100);
    const key: StringKey = pct < 35 ? 'load.status1' : pct < 75 ? 'load.status2' : 'load.status3';
    this.status.setText(bidi(`${t(key)} ${pct}%`));
  }
}
