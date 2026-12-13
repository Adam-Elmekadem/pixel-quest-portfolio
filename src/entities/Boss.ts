import Phaser from 'phaser';
import { BOSS_ANIMATION_NAMES, type BossDef } from '../config/bosses';
import type { CombatTuning } from './Enemy';
import { audio } from '../audio';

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
      { frameWidth: def.frameSize, frameHeight: def.frameHeight ?? def.frameSize },
    );
  }
}

type BossMove = 'slash' | 'dash' | 'leap' | 'shoot';
type BossState = 'dormant' | 'intro' | 'guard' | 'chase' | 'windup' | 'attack' | 'hurt' | 'dead';

/**
 * Chapter guardian. Telegraphs every attack (a "!" and a flash), gets faster and angrier
 * below half health (phase 2), and only flinches on the last hit of a combo or a stomp,
 * so fights are about timing rather than button mashing.
 */
export class Boss extends Phaser.Physics.Arcade.Sprite {
  private readonly def: BossDef;
  private readonly tuning: CombatTuning;
  private health: number;
  private aiState: BossState = 'dormant';
  private readonly spawnX: number;
  private lastAttackAt = 0;
  private stateUntil = 0;
  private phase: 1 | 2 = 1;
  private warning?: Phaser.GameObjects.Text;
  private move: BossMove = 'slash';
  private airborne = false;
  /** true while charging: touching the boss hurts */
  dangerous = false;
  /** heavy landing after a leap; the level decides who is caught in the shockwave */
  onSlam?: (boss: Boss, damage: number) => void;
  /** phase 2 ranged attack */
  onShoot?: (boss: Boss, dir: 1 | -1) => void;
  onStrike?: (boss: Boss, reach: number, damage: number) => void;
  onHealthChange?: (hp: number, max: number) => void;
  onPhaseChange?: (phase: 2) => void;
  onDefeated?: () => void;

  constructor(scene: Phaser.Scene, x: number, y: number, def: BossDef, tuning: CombatTuning) {
    super(scene, x, y, textureKeyForBoss(def, 'Idle'));
    this.def = def;
    this.tuning = tuning;
    this.health = def.health;
    this.spawnX = x;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    if (def.scale) this.setScale(def.scale);
    if (def.body) {
      this.body!.setSize(def.body.w, def.body.h);
      this.body!.setOffset(def.body.x, def.body.y);
    } else {
      this.body!.setSize(this.width * 0.55, this.height * 0.8);
      this.body!.setOffset(this.width * 0.22, this.height * 0.2);
    }
    // can't be shoved by the player, but still lands on the (static) ground
    (this.body as Phaser.Physics.Arcade.Body).pushable = false;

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

  /** `stagger` = the blow interrupts it (combo finisher, stomp). */
  takeDamage(amount: number, dir = 0, stagger = false): void {
    if (!this.isActive) return;

    this.health = Math.max(0, this.health - amount);
    this.onHealthChange?.(this.health, this.def.health);
    if (this.health <= 0) {
      this.die();
      return;
    }
    if (this.phase === 1 && this.health <= this.def.health / 2) {
      this.phase = 2;
      this.onPhaseChange?.(2);
    }

    this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(60, () => {
      if (this.active) {
        this.setTintMode(Phaser.TintModes.MULTIPLY);
        this.applyPhaseTint();
      }
    });
    if (stagger && this.aiState !== 'attack') {
      this.hideWarning();
      this.aiState = 'hurt';
      this.stateUntil = this.scene.time.now + HURT_STUN_MS;
      (this.body as Phaser.Physics.Arcade.Body).setVelocityX(dir * 90);
      this.play(this.animKey('Hurt'), true);
    }
  }

  private applyPhaseTint(): void {
    if (this.phase === 2) this.setTint(0xff9a8a);
    else this.clearTint();
  }

  private die(): void {
    this.aiState = 'dead';
    this.dangerous = false;
    this.hideWarning();
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;
    this.clearTint();
    this.play(this.animKey('Death'), true);
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.onDefeated?.();
      this.scene.tweens.add({ targets: this, alpha: 0, duration: 500, onComplete: () => this.destroy() });
    });
  }

  private get speed(): number {
    return this.def.speed * this.tuning.speedScale * (this.phase === 2 ? 1.35 : 1);
  }

  private get cooldown(): number {
    return this.def.attackCooldownMs * (this.phase === 2 ? 0.7 : 1);
  }

  private get windup(): number {
    return Math.round(this.tuning.windupMs * 1.4 * (this.phase === 2 ? 0.75 : 1));
  }

  private showWarning(): void {
    this.hideWarning();
    this.warning = this.scene.add
      .text(this.x, this.y - this.displayHeight / 2 - 6, '!', {
        fontFamily: 'Pixelify Sans, monospace',
        fontSize: '28px',
        color: '#ffe27a',
        stroke: '#8e2f27',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 1)
      .setDepth(20);
  }

  private hideWarning(): void {
    this.warning?.destroy();
    this.warning = undefined;
  }

  update(playerX: number, playerY: number): void {
    if (!this.isActive) return;
    const now = this.scene.time.now;
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.warning?.setPosition(this.x, this.y - this.displayHeight / 2 - 6);

    if (this.aiState === 'hurt' || this.aiState === 'windup' || this.aiState === 'attack') {
      if (this.move === 'dash' && this.aiState === 'attack') {
        if (now < this.stateUntil) return; // charging: velocity set by startMove
        this.dangerous = false;
        body.setVelocityX(0);
        this.recover(520);
        return;
      }
      if (this.move === 'leap' && this.aiState === 'attack') {
        if (!this.airborne && !body.blocked.down) this.airborne = true;
        if (this.airborne && body.blocked.down) {
          this.airborne = false;
          body.setVelocityX(0);
          this.onSlam?.(this, Math.round(this.def.damage * this.tuning.damageScale));
          this.recover(620);
        }
        return;
      }
      if (now < this.stateUntil) {
        if (this.aiState !== 'hurt') body.setVelocityX(0);
        return;
      }
      if (this.aiState === 'windup') {
        this.startMove(playerX);
        return;
      }
      this.applyPhaseTint();
      this.aiState = 'guard';
    }

    const dx = playerX - this.x;
    const dist = Math.hypot(dx, playerY - this.y);
    const strayingFurther = Math.abs(this.x - this.spawnX) > GUARD_LEASH && dx * (this.x - this.spawnX) > 0;
    const ready = now - this.lastAttackAt > this.cooldown;

    if (ready) {
      let move: BossMove | null = null;
      if (dist <= this.def.attackRange) move = 'slash';
      else if (Math.abs(dx) < 380) {
        const options: BossMove[] = ['dash', 'leap'];
        if (this.phase === 2) options.push('shoot', 'dash');
        move = options[Math.floor(Math.random() * options.length)];
      }
      if (move) {
        this.move = move;
        this.aiState = 'windup';
        this.stateUntil = now + this.windup * (move === 'slash' ? 1 : 1.25);
        body.setVelocityX(0);
        this.setFlipX(dx < 0);
        this.play(this.animKey('Idle'), true);
        this.setTint(move === 'slash' ? 0xffd36b : move === 'dash' ? 0xff9a6b : 0xb8a0ff);
        this.showWarning();
        audio.sfx('warn', { vary: 0 });
        return;
      }
    }

    if (!strayingFurther && Math.abs(dx) > this.def.attackRange * 0.6) {
      this.aiState = 'chase';
      const dir = Math.sign(dx) as 1 | -1;
      body.setVelocityX(dir * this.speed);
      this.setFlipX(dir < 0);
      this.play(this.animKey('Walk'), true);
      return;
    }

    this.aiState = 'guard';
    body.setVelocityX(0);
    this.play(this.animKey('Idle'), true);
  }

  private recover(ms: number): void {
    this.applyPhaseTint();
    this.aiState = 'attack';
    this.move = 'slash';
    this.stateUntil = this.scene.time.now + ms;
    this.play(this.animKey('Idle'), true);
  }

  private startMove(playerX: number): void {
    this.hideWarning();
    this.applyPhaseTint();
    this.aiState = 'attack';
    this.lastAttackAt = this.scene.time.now;
    const body = this.body as Phaser.Physics.Arcade.Body;
    const dir: 1 | -1 = this.flipX ? -1 : 1;

    switch (this.move) {
      case 'slash':
        this.stateUntil = this.scene.time.now + 600;
        this.play(this.animKey('Attack'), true);
        this.scene.time.delayedCall(this.def.hitDelayMs ?? 200, () => {
          if (this.aiState === 'attack' && this.move === 'slash') {
            this.onStrike?.(this, this.def.attackRange + 14, Math.round(this.def.damage * this.tuning.damageScale));
          }
        });
        break;
      case 'dash':
        // a fast charge across the arena; touching it hurts, jumping over it is the answer
        this.dangerous = true;
        this.stateUntil = this.scene.time.now + 480;
        body.setVelocityX(dir * Math.max(380, this.speed * 5.5));
        this.play(this.animKey('Walk'), true);
        this.anims.timeScale = 2;
        this.scene.time.delayedCall(480, () => {
          if (this.active) this.anims.timeScale = 1;
        });
        break;
      case 'leap': {
        this.airborne = false;
        const vx = Phaser.Math.Clamp((playerX - this.x) * 1.4, -320, 320);
        body.setVelocity(vx, -470);
        this.play(this.animKey('Walk'), true);
        break;
      }
      case 'shoot':
        this.stateUntil = this.scene.time.now + 700;
        this.play(this.animKey('Attack'), true);
        this.scene.time.delayedCall(this.def.hitDelayMs ?? 200, () => {
          if (this.aiState === 'attack') this.onShoot?.(this, dir);
        });
        break;
    }
  }
}
