import Phaser from 'phaser';
import { getSettings } from '../state/settings';
import { ANIMATION_NAMES, type CharacterDef } from '../config/characters';
import { audio } from '../audio';

const LOOPING_ANIMATIONS = new Set(['idle', 'run', 'climb']);
const MAX_HEALTH = 100;

const RUN_SPEED = 180;
const JUMP_SPEED = 420;
const DOUBLE_JUMP_SPEED = 380;
const STOMP_BOUNCE = 330;

/** after being hit: no control for a moment, then a blinking grace period */
const HURT_LOCK_MS = 260;
const INVULNERABLE_MS = 1000;
const KNOCKBACK_X = 230;
const KNOCKBACK_Y = 200;

/** 3-hit combo: animation, damage, knockback, and when the blow lands (ms after start) */
export const COMBO = [
  { anim: 'attack1', damage: 12, knock: 90, hitAt: 90 },
  { anim: 'attack2', damage: 14, knock: 110, hitAt: 90 },
  { anim: 'attack3', damage: 22, knock: 260, hitAt: 130 },
] as const;
/** a press within this window after a hit lands queues the next one */
const COMBO_WINDOW_MS = 380;

export function textureKeyFor(character: CharacterDef, anim: string): string {
  return `player-${character.id}-${anim}`;
}

export function preloadCharacter(scene: Phaser.Scene, character: CharacterDef): void {
  for (const anim of ANIMATION_NAMES) {
    const path = `assets/player/${character.folder}/${character.filePrefix}_${anim}.png`;
    scene.load.spritesheet(textureKeyFor(character, anim), path, {
      frameWidth: character.frameSize,
      frameHeight: character.frameHeight ?? character.frameSize,
    });
  }
}

export interface AttackEvent {
  step: 0 | 1 | 2;
  damage: number;
  knock: number;
  facing: 1 | -1;
}

/**
 * The hero. Arrows move, Up jumps (again in the air for a double jump), Space attacks
 * in a 3-hit combo. Landing on an enemy's head is a stomp (handled by the level).
 * Emits 'attack' (AttackEvent) when a blow lands, and 'death'.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly character: CharacterDef;
  private readonly attackKey: Phaser.Input.Keyboard.Key;
  private health = MAX_HEALTH;
  private isDead = false;
  private invulnerableUntil = 0;
  private lockedUntil = 0;
  private canDoubleJump = false;
  private comboStep = -1;
  private comboQueued = false;
  private lastHitAt = 0;
  private blinkTween?: Phaser.Tweens.Tween;
  onHealthChange?: (health: number, maxHealth: number) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, character: CharacterDef) {
    super(scene, x, y, textureKeyFor(character, 'idle'));
    this.character = character;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    if (character.scale) this.setScale(character.scale);
    const box = character.body;
    if (box) {
      this.body!.setSize(box.w, box.h);
      this.body!.setOffset(box.x, box.y);
    } else {
      this.body!.setSize(this.width * 0.4, this.height * 0.85);
      this.body!.setOffset(this.width * 0.3, this.height * 0.15);
    }

    this.createAnimations();
    this.play(this.animKey('idle'));

    this.attackKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  get dead(): boolean {
    return this.isDead;
  }

  get attacking(): boolean {
    return this.comboStep >= 0;
  }

  get facing(): 1 | -1 {
    return this.flipX ? -1 : 1;
  }

  /** true while moving down fast enough to stomp */
  get falling(): boolean {
    return (this.body as Phaser.Physics.Arcade.Body).velocity.y > 60;
  }

  get invulnerable(): boolean {
    return this.scene.time.now < this.invulnerableUntil;
  }

  private animKey(anim: string): string {
    return `${this.character.id}-${anim}`;
  }

  private createAnimations(): void {
    const anims = this.scene.anims;
    for (const anim of ANIMATION_NAMES) {
      const key = this.animKey(anim);
      if (anims.exists(key)) continue;
      anims.create({
        key,
        frames: anims.generateFrameNumbers(textureKeyFor(this.character, anim), {}),
        frameRate: anim === 'idle' ? 6 : anim.startsWith('attack') ? 16 : 12,
        repeat: LOOPING_ANIMATIONS.has(anim) ? -1 : 0,
      });
    }
  }

  /** `fromX` is where the blow came from, so the hero is knocked away from it. */
  takeDamage(amount: number, fromX?: number): void {
    if (this.isDead || this.invulnerable) return;
    if (getSettings().assistMode) return;

    this.health = Math.max(0, this.health - amount);
    this.onHealthChange?.(this.health, MAX_HEALTH);
    if (this.health <= 0) {
      this.die();
      return;
    }

    audio.sfx('hurt');
    const now = this.scene.time.now;
    this.invulnerableUntil = now + INVULNERABLE_MS;
    this.lockedUntil = now + HURT_LOCK_MS;
    this.endCombo();

    const body = this.body as Phaser.Physics.Arcade.Body;
    const dir = fromX === undefined ? -this.facing : Math.sign(this.x - fromX) || -this.facing;
    body.setVelocity(dir * KNOCKBACK_X, -KNOCKBACK_Y);
    this.play(this.animKey('hurt'), true);
    this.setTint(0xff6666);
    this.scene.time.delayedCall(180, () => this.clearTint());
    this.blink();
  }

  /** Bounce off an enemy's head after a stomp; refreshes the double jump. */
  bounce(): void {
    (this.body as Phaser.Physics.Arcade.Body).setVelocityY(-STOMP_BOUNCE);
    this.canDoubleJump = true;
    this.play(this.animKey('jump'), true);
  }

  /** Back on its feet at a checkpoint with full health. */
  revive(x: number, y: number): void {
    this.isDead = false;
    this.health = MAX_HEALTH;
    this.onHealthChange?.(this.health, MAX_HEALTH);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(x, y);
    this.invulnerableUntil = this.scene.time.now + INVULNERABLE_MS * 1.5;
    this.blink();
    this.play(this.animKey('idle'), true);
  }

  private blink(): void {
    this.blinkTween?.stop();
    this.setAlpha(1);
    this.blinkTween = this.scene.tweens.add({
      targets: this,
      alpha: 0.35,
      duration: 90,
      yoyo: true,
      repeat: Math.floor(INVULNERABLE_MS / 180) - 1,
      onComplete: () => this.setAlpha(1),
    });
  }

  private die(): void {
    this.isDead = true;
    this.endCombo();
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;
    this.clearTint();
    this.blinkTween?.stop();
    this.setAlpha(1);
    this.play(this.animKey('death'), true);
    this.emit('death');
  }

  private startAttack(step: 0 | 1 | 2): void {
    const move = COMBO[step];
    this.comboStep = step;
    this.comboQueued = false;
    this.play(this.animKey(move.anim), true);
    this.scene.time.delayedCall(move.hitAt, () => {
      if (this.comboStep !== step || this.isDead) return;
      this.lastHitAt = this.scene.time.now;
      const event: AttackEvent = { step, damage: move.damage, knock: move.knock, facing: this.facing };
      this.emit('attack', event);
    });
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      if (this.comboStep !== step) return;
      if (this.comboQueued && step < 2) this.startAttack((step + 1) as 1 | 2);
      else this.endCombo();
    });
  }

  private endCombo(): void {
    this.comboStep = -1;
    this.comboQueued = false;
  }

  update(cursors: Phaser.Types.Input.Keyboard.CursorKeys): void {
    if (this.isDead) return;

    const body = this.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;
    const now = this.scene.time.now;
    if (onGround) this.canDoubleJump = true;

    if (now < this.lockedUntil) return; // knocked back

    if (Phaser.Input.Keyboard.JustDown(this.attackKey)) {
      if (!this.attacking) this.startAttack(0);
      else if (now - this.lastHitAt < COMBO_WINDOW_MS) this.comboQueued = true;
    }

    // jump / double jump work even mid-attack, which cancels the swing
    if (Phaser.Input.Keyboard.JustDown(cursors.up)) {
      if (onGround) {
        body.setVelocityY(-JUMP_SPEED);
        audio.sfx('jump', { volume: 0.5 });
        this.endCombo();
      } else if (this.canDoubleJump) {
        this.canDoubleJump = false;
        body.setVelocityY(-DOUBLE_JUMP_SPEED);
        audio.sfx('doublejump', { volume: 0.5 });
        this.endCombo();
        this.play(this.animKey('doublejump'), true);
      }
    }

    const dir = cursors.left.isDown ? -1 : cursors.right.isDown ? 1 : 0;
    if (this.attacking) {
      // a little drift while swinging keeps it responsive without sliding through enemies
      body.setVelocityX(dir * RUN_SPEED * 0.25);
      return;
    }

    body.setVelocityX(dir * RUN_SPEED);
    if (dir !== 0) this.setFlipX(dir < 0);

    const current = this.anims.currentAnim?.key;
    const doubleJumping = current === this.animKey('doublejump') && this.anims.isPlaying;
    if (!onGround) {
      if (!doubleJumping) this.play(this.animKey('jump'), true);
    } else if (dir !== 0) {
      this.play(this.animKey('run'), true);
    } else {
      this.play(this.animKey('idle'), true);
    }
  }
}
