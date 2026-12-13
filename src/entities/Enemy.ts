import Phaser from 'phaser';
import { ENEMY_ANIMATION_NAMES, type EnemyDef } from '../config/enemies';

const LOOPING_ANIMATIONS = new Set(['Idle', 'Walk']);
const PATROL_RANGE = 90;
const HURT_STUN_MS = 300;

export function textureKeyForEnemy(def: EnemyDef, anim: string): string {
  return `enemy-${def.id}-${anim}`;
}

/** logical anim name -> actual sprite sheet filename (packs aren't 100% consistent, e.g. Walk vs Run) */
function sourceFileFor(def: EnemyDef, anim: string): string {
  return anim === 'Walk' ? def.walkFile : anim;
}

export function preloadEnemy(scene: Phaser.Scene, def: EnemyDef): void {
  for (const anim of ENEMY_ANIMATION_NAMES) {
    scene.load.spritesheet(
      textureKeyForEnemy(def, anim),
      `assets/enemies/${def.path}/${sourceFileFor(def, anim)}.png`,
      { frameWidth: def.frameSize, frameHeight: def.frameSize },
    );
  }
}

type EnemyState = 'patrol' | 'chase' | 'attack' | 'hurt' | 'dead';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  private readonly def: EnemyDef;
  private health: number;
  private aiState: EnemyState = 'patrol';
  private readonly patrolMinX: number;
  private readonly patrolMaxX: number;
  private patrolDir: 1 | -1 = 1;
  private lastAttackAt = 0;
  private hurtUntil = 0;
  onDealDamage?: (amount: number) => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    def: EnemyDef,
    patrolRange: number = PATROL_RANGE,
  ) {
    super(scene, x, y, textureKeyForEnemy(def, 'Idle'));
    this.def = def;
    this.health = def.health;
    this.patrolMinX = x - patrolRange;
    this.patrolMaxX = x + patrolRange;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    this.body!.setSize(this.width * 0.5, this.height * 0.85);
    this.body!.setOffset(this.width * 0.25, this.height * 0.15);

    this.createAnimations();
    this.play(this.animKey('Idle'));
  }

  get isDead(): boolean {
    return this.aiState === 'dead';
  }

  private animKey(anim: string): string {
    return `${this.def.id}-${anim}`;
  }

  private createAnimations(): void {
    const anims = this.scene.anims;
    for (const anim of ENEMY_ANIMATION_NAMES) {
      const key = this.animKey(anim);
      if (anims.exists(key)) continue;
      anims.create({
        key,
        frames: anims.generateFrameNumbers(textureKeyForEnemy(this.def, anim), {}),
        frameRate: anim === 'Idle' ? 6 : 12,
        repeat: LOOPING_ANIMATIONS.has(anim) ? -1 : 0,
      });
    }
  }

  takeDamage(amount: number): void {
    if (this.aiState === 'dead') return;

    this.health -= amount;
    if (this.health <= 0) {
      this.die();
      return;
    }

    this.aiState = 'hurt';
    this.hurtUntil = this.scene.time.now + HURT_STUN_MS;
    (this.body as Phaser.Physics.Arcade.Body).setVelocityX(0);
    this.setTint(0xff6666);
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
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.destroy());
  }

  update(playerX: number, playerY: number): void {
    if (this.aiState === 'dead') return;

    if (this.aiState === 'hurt') {
      if (this.scene.time.now < this.hurtUntil) return;
      this.aiState = 'patrol';
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    const dx = playerX - this.x;
    const dist = Math.hypot(dx, playerY - this.y);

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

    if (dist <= this.def.detectionRange) {
      this.aiState = 'chase';
      const dir = Math.sign(dx) as 1 | -1;
      body.setVelocityX(dir * this.def.speed);
      this.setFlipX(dir < 0);
      this.play(this.animKey('Walk'), true);
      return;
    }

    this.aiState = 'patrol';
    if (this.x <= this.patrolMinX) this.patrolDir = 1;
    if (this.x >= this.patrolMaxX) this.patrolDir = -1;
    body.setVelocityX(this.patrolDir * this.def.speed * 0.5);
    this.setFlipX(this.patrolDir < 0);
    this.play(this.animKey('Walk'), true);
  }
}
