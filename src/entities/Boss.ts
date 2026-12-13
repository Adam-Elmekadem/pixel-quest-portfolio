import Phaser from 'phaser';
import { BOSS_ANIMATION_NAMES, type BossDef } from '../config/bosses';

const HURT_STUN_MS = 350;
/** won't chase the player further than this from its guard post */
const GUARD_LEASH = 220;

export function textureKeyForBoss(def: BossDef, anim: string): string {
  return `boss-${def.id}-${anim}`;
}

function sourceFileFor(def: BossDef, anim: string): string {
  if (anim === 'Attack') return def.attackFile;
  if (anim === 'Intro') return def.introFile;
  return anim;
}

export function preloadBoss(scene: Phaser.Scene, def: BossDef): void {
  for (const anim of BOSS_ANIMATION_NAMES) {
    scene.load.spritesheet(
      textureKeyForBoss(def, anim),
      `assets/bosses/${def.path}/${sourceFileFor(def, anim)}.png`,
      { frameWidth: def.frameSize, frameHeight: def.frameSize },
    );
  }
}

type BossState = 'dormant' | 'intro' | 'guard' | 'chase' | 'attack' | 'hurt' | 'dead';

export class Boss extends Phaser.Physics.Arcade.Sprite {
  private readonly def: BossDef;
  private health: number;
  private aiState: BossState = 'dormant';
  private readonly spawnX: number;
  private lastAttackAt = 0;
  private hurtUntil = 0;
  onDealDamage?: (amount: number) => void;
  onHealthChange?: (hp: number, max: number) => void;
  onDefeated?: () => void;

  constructor(scene: Phaser.Scene, x: number, y: number, def: BossDef) {
    super(scene, x, y, textureKeyForBoss(def, 'Idle'));
    this.def = def;
    this.health = def.health;
    this.spawnX = x;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    this.body!.setSize(this.width * 0.55, this.height * 0.8);
    this.body!.setOffset(this.width * 0.22, this.height * 0.2);
    (this.body as Phaser.Physics.Arcade.Body).setImmovable(true);

    this.createAnimations();
    this.play(this.animKey('Idle'));
  }

  get isDead(): boolean {
    return this.aiState === 'dead';
  }

  get isActive(): boolean {
    return this.aiState !== 'dormant' && this.aiState !== 'intro' && this.aiState !== 'dead';
  }

  get maxHealth(): number {
    return this.def.health;
  }

  private animKey(anim: string): string {
    return `${this.def.id}-${anim}`;
  }

  private createAnimations(): void {
    const anims = this.scene.anims;
    for (const anim of BOSS_ANIMATION_NAMES) {
      const key = this.animKey(anim);
      if (anims.exists(key)) continue;
      anims.create({
        key,
        frames: anims.generateFrameNumbers(textureKeyForBoss(this.def, anim), {}),
        frameRate: anim === 'Idle' ? 6 : 10,
        repeat: anim === 'Idle' || anim === 'Walk' ? -1 : 0,
      });
    }
  }

  activate(): void {
    if (this.aiState !== 'dormant') return;
    this.aiState = 'intro';
    this.play(this.animKey('Intro'), true);
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.aiState = 'guard';
      this.play(this.animKey('Idle'), true);
    });
  }

  takeDamage(amount: number): void {
    if (!this.isActive) return;

    this.health = Math.max(0, this.health - amount);
    this.onHealthChange?.(this.health, this.def.health);
    if (this.health <= 0) {
      this.die();
      return;
    }

    this.aiState = 'hurt';
    this.hurtUntil = this.scene.time.now + HURT_STUN_MS;
    (this.body as Phaser.Physics.Arcade.Body).setVelocityX(0);
    this.setTint(0xff8888);
    this.play(this.animKey('Hurt'), true);
    this.scene.time.delayedCall(HURT_STUN_MS, () => this.clearTint());
  }

  private die(): void {
    this.aiState = 'dead';
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;
    this.clearTint();
    this.play(this.animKey('Death'), true);
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.onDefeated?.();
      this.destroy();
    });
  }

  update(playerX: number, playerY: number): void {
    if (!this.isActive) return;

    if (this.aiState === 'hurt') {
      if (this.scene.time.now < this.hurtUntil) return;
      this.aiState = 'guard';
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    const dx = playerX - this.x;
    const dist = Math.hypot(dx, playerY - this.y);
    const strayingFurther = Math.abs(this.x - this.spawnX) > GUARD_LEASH && dx * (this.x - this.spawnX) > 0;

    if (dist <= this.def.attackRange) {
      this.aiState = 'attack';
      body.setVelocityX(0);
      this.setFlipX(dx < 0);
      if (this.scene.time.now - this.lastAttackAt > this.def.attackCooldownMs) {
        this.lastAttackAt = this.scene.time.now;
        this.play(this.animKey('Attack'), true);
        this.onDealDamage?.(this.def.damage);
      }
      return;
    }

    if (!strayingFurther) {
      this.aiState = 'chase';
      const dir = Math.sign(dx) as 1 | -1;
      body.setVelocityX(dir * this.def.speed);
      this.setFlipX(dir < 0);
      this.play(this.animKey('Walk'), true);
      return;
    }

    this.aiState = 'guard';
    body.setVelocityX(0);
    this.play(this.animKey('Idle'), true);
  }
}
