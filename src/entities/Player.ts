import Phaser from 'phaser';
import { getSettings } from '../state/settings';
import { ANIMATION_NAMES, type CharacterDef } from '../config/characters';
import { audio } from '../audio';

const LOOPING_ANIMATIONS = new Set(['idle', 'run', 'climb']);
/** hearts: every hit costs one (two for heavy boss blows) */
const DEFAULT_HEARTS = 5;
/** focus is earned by landing hits and spent to heal one heart */
export const FOCUS_MAX = 6;
const FOCUS_HEAL_COST = 3;
const HEAL_HOLD_MS = 750;

const DASH_SPEED = 560;
const DASH_MS = 150;
const DASH_COOLDOWN_MS = 420;
const POGO_BOUNCE = 360;
const WALL_SLIDE_SPEED = 110;
const WALL_JUMP_X = 250;
const WALL_JUMP_Y = 430;
/** after a wall jump, input can't steer back into the wall for this long */
const WALL_JUMP_LOCK_MS = 170;

const DASH_CODES = new Set(['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyC']);
const HEAL_CODES = new Set(['KeyF', 'KeyA']);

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
  /** a downward air slash (pogo): hits below the hero */
  down: boolean;
}

/**
 * The hero. Arrows move, Up jumps (again in the air for a double jump), Space attacks
 * in a 3-hit combo. Landing on an enemy's head is a stomp (handled by the level).
 * Emits 'attack' (AttackEvent) when a blow lands, and 'death'.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly character: CharacterDef;
  private readonly attackKey: Phaser.Input.Keyboard.Key;
  private maxHealth = DEFAULT_HEARTS;
  private health = DEFAULT_HEARTS;
  private focus = 0;
  private dashing = false;
  private dashUntil = 0;
  private dashReadyAt = 0;
  private canAirDash = true;
  private dashQueued = false;
  private healHeld = false;
  private healStartedAt = 0;
  private downSlash = false;
  private ghostAt = 0;
  private wallJumpLockUntil = 0;
  /** set by the level: is there a solid wall touching the hero on this side? */
  wallCheck?: (side: -1 | 1) => boolean;
  private isDead = false;
  private invulnerableUntil = 0;
  private lockedUntil = 0;
  private canDoubleJump = false;
  private comboStep = -1;
  private comboQueued = false;
  private lastHitAt = 0;
  private blinkTween?: Phaser.Tweens.Tween;
  onHealthChange?: (health: number, maxHealth: number) => void;
  onFocusChange?: (focus: number, max: number) => void;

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

    // dash and heal by physical key (event.code) so they work on any keyboard layout
    const down = (e: KeyboardEvent) => {
      if (DASH_CODES.has(e.code) && !e.repeat) this.dashQueued = true;
      if (HEAL_CODES.has(e.code)) this.healHeld = true;
    };
    const up = (e: KeyboardEvent) => {
      if (HEAL_CODES.has(e.code)) this.healHeld = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    const detach = () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, detach);
    this.once(Phaser.GameObjects.Events.DESTROY, detach);
  }

  get hearts(): number {
    return this.health;
  }

  get dashActive(): boolean {
    return this.dashing;
  }

  /** Story mode gives more hearts; call before the fight starts. */
  setMaxHearts(n: number): void {
    this.maxHealth = n;
    this.health = n;
    this.onHealthChange?.(this.health, this.maxHealth);
  }

  gainFocus(n = 1): void {
    const next = Math.min(FOCUS_MAX, this.focus + n);
    if (next !== this.focus) {
      this.focus = next;
      this.onFocusChange?.(this.focus, FOCUS_MAX);
    }
  }

  /** Pogo off an enemy or spikes after a downward slash. */
  pogo(): void {
    (this.body as Phaser.Physics.Arcade.Body).setVelocityY(-POGO_BOUNCE);
    this.canDoubleJump = true;
    this.canAirDash = true;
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
  takeDamage(amount = 1, fromX?: number): void {
    if (this.isDead || this.invulnerable || this.dashing) return;
    if (getSettings().assistMode) return;

    this.healStartedAt = 0;
    this.health = Math.max(0, this.health - Math.max(1, Math.round(amount)));
    this.onHealthChange?.(this.health, this.maxHealth);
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
    this.health = this.maxHealth;
    this.onHealthChange?.(this.health, this.maxHealth);
    this.focus = 0;
    this.onFocusChange?.(0, FOCUS_MAX);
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
      const event: AttackEvent = { step, damage: move.damage, knock: move.knock, facing: this.facing, down: this.downSlash };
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

  /** Returns true while the dash owns the hero's movement. */
  private updateDash(body: Phaser.Physics.Arcade.Body, now: number): boolean {
    if (this.dashing) {
      if (now >= this.dashUntil) {
        this.dashing = false;
        body.setAllowGravity(true);
        body.setVelocityX(body.velocity.x * 0.35);
        return false;
      }
      if (now >= this.ghostAt) {
        this.ghostAt = now + 35;
        this.spawnGhost();
      }
      return true;
    }
    if (!this.dashQueued) return false;
    this.dashQueued = false;
    const onGround = body.blocked.down || body.touching.down;
    if (now < this.dashReadyAt || (!onGround && !this.canAirDash)) return false;

    if (!onGround) this.canAirDash = false;
    this.endCombo();
    this.dashing = true;
    this.dashUntil = now + DASH_MS;
    this.dashReadyAt = now + DASH_MS + DASH_COOLDOWN_MS;
    this.healStartedAt = 0;
    body.setAllowGravity(false);
    body.setVelocity(this.facing * DASH_SPEED, 0);
    this.play(this.animKey('run'), true);
    audio.sfx('doublejump', { volume: 0.35, vary: 0.15 });
    return true;
  }

  private spawnGhost(): void {
    if (getSettings().reducedMotion) return;
    const ghost = this.scene.add
      .image(this.x, this.y, this.texture.key, this.frame.name)
      .setFlipX(this.flipX)
      .setScale(this.scaleX, this.scaleY)
      .setDepth(this.depth - 0.1)
      .setTint(0xffd9a0)
      .setAlpha(0.45);
    this.scene.tweens.add({ targets: ghost, alpha: 0, duration: 220, onComplete: () => ghost.destroy() });
  }

  /** Hold the heal key while standing still to turn 3 focus into a heart. */
  private updateHeal(body: Phaser.Physics.Arcade.Body, onGround: boolean, now: number): boolean {
    const canHeal = this.healHeld && onGround && !this.attacking && this.focus >= FOCUS_HEAL_COST && this.health < this.maxHealth;
    if (!canHeal) {
      if (this.healStartedAt) {
        this.healStartedAt = 0;
        this.clearTint();
      }
      return false;
    }
    if (!this.healStartedAt) this.healStartedAt = now;
    body.setVelocityX(0);
    this.play(this.animKey('idle'), true);
    const k = (now - this.healStartedAt) / HEAL_HOLD_MS;
    this.setTint(Phaser.Display.Color.GetColor(255, 255 - Math.round(60 * k), 255 - Math.round(140 * k)));
    if (k >= 1) {
      this.healStartedAt = 0;
      this.clearTint();
      this.focus -= FOCUS_HEAL_COST;
      this.health = Math.min(this.maxHealth, this.health + 1);
      this.onFocusChange?.(this.focus, FOCUS_MAX);
      this.onHealthChange?.(this.health, this.maxHealth);
      audio.sfx('checkpoint', { vary: 0 });
      this.emit('heal');
    }
    return true;
  }

  update(cursors: Phaser.Types.Input.Keyboard.CursorKeys): void {
    if (this.isDead || !this.body) return;

    const body = this.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;
    const now = this.scene.time.now;
    if (onGround) this.canDoubleJump = true;

    if (onGround) this.canAirDash = true;
    if (now < this.lockedUntil) {
      this.dashQueued = false;
      return; // knocked back
    }

    if (this.updateDash(body, now)) return;
    if (this.updateHeal(body, onGround, now)) return;

    if (Phaser.Input.Keyboard.JustDown(this.attackKey)) {
      if (!this.attacking) {
        // Down + attack in the air slashes downward (pogo)
        this.downSlash = !onGround && cursors.down.isDown;
        this.startAttack(0);
      } else if (now - this.lastHitAt < COMBO_WINDOW_MS && !this.downSlash) this.comboQueued = true;
    }

    // wall slide: falling against a wall while pushing into it slows the fall and refreshes air moves
    const wall: -1 | 0 | 1 = onGround ? 0 : this.wallCheck?.(-1) ? -1 : this.wallCheck?.(1) ? 1 : 0;
    const pushing = (wall === -1 && cursors.left.isDown) || (wall === 1 && cursors.right.isDown);
    if (wall && pushing && body.velocity.y > WALL_SLIDE_SPEED) {
      body.setVelocityY(WALL_SLIDE_SPEED);
      this.canDoubleJump = true;
      this.canAirDash = true;
    }

    // jump / double jump work even mid-attack, which cancels the swing
    if (Phaser.Input.Keyboard.JustDown(cursors.up)) {
      if (!onGround && wall) {
        // wall jump: kick off away from the wall
        body.setVelocity(-wall * WALL_JUMP_X, -WALL_JUMP_Y);
        this.setFlipX(wall > 0);
        this.wallJumpLockUntil = now + WALL_JUMP_LOCK_MS;
        this.canDoubleJump = true;
        this.canAirDash = true;
        this.endCombo();
        audio.sfx('jump', { volume: 0.5, vary: 0.12 });
        this.play(this.animKey('jump'), true);
      } else if (onGround) {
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

    if (now >= this.wallJumpLockUntil) {
      body.setVelocityX(dir * RUN_SPEED);
      if (dir !== 0) this.setFlipX(dir < 0);
    }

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
