import Phaser from 'phaser';
import { ENEMY_ANIMATION_NAMES, type EnemyDef } from '../config/enemies';

const LOOPING_ANIMATIONS = new Set(['Idle', 'Walk']);
const PATROL_RANGE = 90;
const HURT_STUN_MS = 320;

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
      { frameWidth: def.frameSize, frameHeight: def.frameHeight ?? def.frameSize },
    );
  }
}

type EnemyState = 'patrol' | 'chase' | 'return' | 'windup' | 'attack' | 'hurt' | 'dead';

/** How fights feel: calm by default, Challenge mode in Options turns it up. */
export interface CombatTuning {
  damageScale: number;
  speedScale: number;
  /** telegraph before each attack, ms */
  windupMs: number;
  /** how far enemies notice and follow the hero (1 = their own range) */
  senseScale?: number;
}

/**
 * A patrolling enemy. Before every attack it winds up (stops and flashes) so the player
 * can step back, jump over it or stomp it. Hits knock it back.
 */
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  private readonly def: EnemyDef;
  private readonly tuning: CombatTuning;
  private health: number;
  private aiState: EnemyState = 'patrol';
  private readonly patrolMinX: number;
  private readonly patrolMaxX: number;
  private readonly bounds: [number, number];
  private patrolDir: 1 | -1 = 1;
  private lastAttackAt = 0;
  private stateUntil = 0;
  private spawnX: number;
  private spawnY: number;
  /** set by the level: below this y the enemy has fallen out of the world (into a pit) */
  fallLimitY = Infinity;
  /** asks the level to hurt the player if still in reach; returns nothing */
  onStrike?: (enemy: Enemy, reach: number, damage: number) => void;
  onDeath?: (enemy: Enemy) => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    def: EnemyDef,
    tuning: CombatTuning,
    patrolRange: number = PATROL_RANGE,
    /** world-x limits it never walks past (edges of its ledge, pits, spikes) */
    bounds?: [number, number],
  ) {
    super(scene, x, y, textureKeyForEnemy(def, 'Idle'));
    this.def = def;
    this.tuning = tuning;
    this.health = def.health;
    this.bounds = bounds ?? [-Infinity, Infinity];
    this.spawnX = x;
    this.spawnY = y;
    this.patrolMinX = Math.max(x - patrolRange, this.bounds[0]);
    this.patrolMaxX = Math.min(x + patrolRange, this.bounds[1]);

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    if (def.scale) this.setScale(def.scale);
    if (def.body) {
      this.body!.setSize(def.body.w, def.body.h);
      this.body!.setOffset(def.body.x, def.body.y);
    } else {
      this.body!.setSize(this.width * 0.5, this.height * 0.85);
      this.body!.setOffset(this.width * 0.25, this.height * 0.15);
    }

    if (def.flying) (this.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.homeY = y;

    this.createAnimations();
    this.play(this.animKey('Idle'));
  }

  /** height it hovers at (flyers only); set by the level after spawning */
  homeY: number;

  private face(dir: number): void {
    this.setFlipX(dir < 0 !== Boolean(this.def.facesLeft));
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
        frameRate: anim === 'Idle' ? 6 : anim === 'Attack' ? (this.def.attackFps ?? 12) : 12,
        repeat: LOOPING_ANIMATIONS.has(anim) ? -1 : 0,
      });
    }
  }

  /** `knock` is horizontal knockback speed, `dir` the direction of the blow. */
  takeDamage(amount: number, dir: number = 0, knock = 120): void {
    if (this.aiState === 'dead') return;

    this.health -= amount;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.health <= 0) {
      this.die(dir);
      return;
    }

    this.aiState = 'hurt';
    this.stateUntil = this.scene.time.now + HURT_STUN_MS;
    body.setVelocity(dir * knock, -60);
    this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(70, () => {
      if (this.active) this.setTintMode(Phaser.TintModes.MULTIPLY).setTint(0xff7766);
    });
    this.play(this.animKey('Hurt'), true);
    this.scene.time.delayedCall(HURT_STUN_MS, () => {
      if (this.active) this.clearTint();
    });
  }

  private die(dir: number): void {
    this.aiState = 'dead';
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setVelocity(dir * 60, 0);
    body.checkCollision.none = true;
    this.clearTint();
    this.play(this.animKey('Death'), true);
    this.onDeath?.(this);
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.scene.tweens.add({ targets: this, alpha: 0, duration: 300, onComplete: () => this.destroy() });
    });
  }

  update(playerX: number, playerY: number): void {
    if (this.aiState === 'dead') return;
    const now = this.scene.time.now;
    const body = this.body as Phaser.Physics.Arcade.Body;

    // fell into a pit anyway (knocked off a ledge): fade back in at its post
    if (body.bottom > this.fallLimitY) {
      this.goHome();
      return;
    }
    this.act(playerX, playerY, now, body);
    // ground enemies never step off their ledge, even when knocked back
    if (!this.def.flying) {
      const cx = body.center.x;
      if (cx < this.bounds[0]) {
        body.x += this.bounds[0] - cx;
        if (body.velocity.x < 0) body.setVelocityX(0);
      } else if (cx > this.bounds[1]) {
        body.x -= cx - this.bounds[1];
        if (body.velocity.x > 0) body.setVelocityX(0);
      }
    }
  }

  /** remember where it stands now as its post (called by the level once it is placed) */
  setHome(): void {
    this.spawnX = this.x;
    this.spawnY = this.y;
    this.homeY = this.y;
  }

  private goHome(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.reset(this.spawnX, this.def.flying ? this.homeY : this.spawnY);
    this.aiState = 'patrol';
    this.setAlpha(0);
    this.scene.tweens.add({ targets: this, alpha: 1, duration: 400 });
  }

  private act(playerX: number, playerY: number, now: number, body: Phaser.Physics.Arcade.Body): void {

    if (this.aiState === 'hurt' || this.aiState === 'windup' || this.aiState === 'attack') {
      if (now < this.stateUntil) {
        if (this.aiState !== 'hurt') body.setVelocityX(0);
        if (this.def.flying && this.aiState !== 'hurt') body.setVelocityY(0);
        return;
      }
      if (this.aiState === 'windup') {
        this.strike();
        return;
      }
      this.aiState = 'patrol';
    }

    const dx = playerX - this.x;
    const dist = Math.hypot(dx, playerY - this.y);
    const speed = this.def.speed * this.tuning.speedScale;
    if (this.def.flying) {
      // bob at home height; swoop down toward the player when it notices them
      const chasing = dist <= this.def.detectionRange;
      const targetY = chasing ? Phaser.Math.Clamp(playerY - 6, this.homeY - 40, this.homeY + 150) : this.homeY + Math.sin(now / 420) * 10;
      body.setVelocityY(Phaser.Math.Clamp((targetY - this.y) * 3, -140, 140));
    }

    if (dist <= this.def.attackRange && now - this.lastAttackAt > this.def.attackCooldownMs) {
      // telegraph: stop, face the player, flash
      this.aiState = 'windup';
      this.stateUntil = now + this.tuning.windupMs;
      body.setVelocityX(0);
      this.face(dx);
      this.play(this.animKey('Idle'), true);
      this.setTint(0xffd36b);
      this.scene.tweens.add({ targets: this, y: this.y - 3, duration: 80, yoyo: true, repeat: 1 });
      return;
    }

    const sense = this.def.detectionRange * (this.tuning.senseScale ?? 1);
    if (dist <= sense && Math.abs(dx) > this.def.attackRange * 0.6) {
      this.aiState = 'chase';
      const dir = Math.sign(dx) as 1 | -1;
      this.face(dir);
      // never chase off its ledge or into a pit: wait at the edge instead
      if ((dir < 0 && this.x <= this.bounds[0]) || (dir > 0 && this.x >= this.bounds[1])) {
        body.setVelocityX(0);
        this.play(this.animKey('Idle'), true);
        return;
      }
      body.setVelocityX(dir * speed);
      this.play(this.animKey('Walk'), true);
      return;
    }

    if (dist <= sense) {
      body.setVelocityX(0);
      this.play(this.animKey('Idle'), true);
      return;
    }

    // the hero got away: give up and walk back to the post
    const homeDx = this.spawnX - this.x;
    if (this.aiState === 'chase' || (this.aiState === 'return' && Math.abs(homeDx) > 6)) {
      if (Math.abs(homeDx) > 6) {
        this.aiState = 'return';
        const dir = Math.sign(homeDx) as 1 | -1;
        body.setVelocityX(dir * speed * 0.7);
        this.face(dir);
        this.play(this.animKey('Walk'), true);
        return;
      }
    }

    this.aiState = 'patrol';
    if (this.x <= this.patrolMinX) this.patrolDir = 1;
    if (this.x >= this.patrolMaxX) this.patrolDir = -1;
    body.setVelocityX(this.patrolDir * speed * 0.5);
    this.face(this.patrolDir);
    this.play(this.animKey('Walk'), true);
  }

  private strike(): void {
    this.clearTint();
    this.aiState = 'attack';
    this.lastAttackAt = this.scene.time.now;
    this.stateUntil = this.scene.time.now + Math.max(420, (this.def.hitDelayMs ?? 140) + 280);
    this.play(this.animKey('Attack'), true);
    // the blow lands a beat into the swing; the level checks if the player is still there
    this.scene.time.delayedCall(this.def.hitDelayMs ?? 140, () => {
      if (this.aiState === 'attack') {
        this.onStrike?.(this, this.def.attackRange + 10, Math.round(this.def.damage * this.tuning.damageScale));
      }
    });
  }
}
