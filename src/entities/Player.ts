import Phaser from 'phaser';
import { getSettings } from '../state/settings';
import { ANIMATION_NAMES, type CharacterDef } from '../config/characters';

const LOOPING_ANIMATIONS = new Set(['idle', 'run', 'climb']);
const INVULNERABLE_MS = 700;
const HURT_TINT_MS = 300;
const MAX_HEALTH = 100;

export function textureKeyFor(character: CharacterDef, anim: string): string {
  return `player-${character.id}-${anim}`;
}

export function preloadCharacter(scene: Phaser.Scene, character: CharacterDef): void {
  for (const anim of ANIMATION_NAMES) {
    const path = `assets/player/${character.folder}/${character.filePrefix}_${anim}.png`;
    scene.load.spritesheet(textureKeyFor(character, anim), path, {
      frameWidth: character.frameSize,
      frameHeight: character.frameSize,
    });
  }
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  private readonly character: CharacterDef;
  private readonly attackKey: Phaser.Input.Keyboard.Key;
  private health = MAX_HEALTH;
  private isAttacking = false;
  private isDead = false;
  private invulnerableUntil = 0;
  onHealthChange?: (health: number, maxHealth: number) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, character: CharacterDef) {
    super(scene, x, y, textureKeyFor(character, 'idle'));
    this.character = character;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.body!.setSize(this.width * 0.4, this.height * 0.85);
    this.body!.setOffset(this.width * 0.3, this.height * 0.15);

    this.createAnimations();
    this.play(this.animKey('idle'));

    this.attackKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  get dead(): boolean {
    return this.isDead;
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
        frameRate: anim === 'idle' ? 6 : 12,
        repeat: LOOPING_ANIMATIONS.has(anim) ? -1 : 0,
      });
    }
  }

  takeDamage(amount: number): void {
    if (this.isDead || this.scene.time.now < this.invulnerableUntil) return;
    if (getSettings().assistMode) return;

    this.health = Math.max(0, this.health - amount);
    this.onHealthChange?.(this.health, MAX_HEALTH);

    if (this.health <= 0) {
      this.die();
      return;
    }

    this.invulnerableUntil = this.scene.time.now + INVULNERABLE_MS;
    this.setTint(0xff6666);
    this.play(this.animKey('hurt'), true);
    this.scene.time.delayedCall(HURT_TINT_MS, () => this.clearTint());
  }

  private die(): void {
    this.isDead = true;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.enable = false;
    this.clearTint();
    this.play(this.animKey('death'), true);
    this.emit('death');
  }

  update(cursors: Phaser.Types.Input.Keyboard.CursorKeys): void {
    if (this.isDead) return;

    const body = this.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down;

    if (Phaser.Input.Keyboard.JustDown(this.attackKey) && !this.isAttacking) {
      this.isAttacking = true;
      body.setVelocityX(0);
      this.play(this.animKey('punch'), true);
      this.emit('attack');
      this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        this.isAttacking = false;
      });
    }

    if (this.isAttacking) return;

    const speed = 180;
    const jumpSpeed = 420;

    if (cursors.left.isDown) {
      body.setVelocityX(-speed);
      this.setFlipX(true);
    } else if (cursors.right.isDown) {
      body.setVelocityX(speed);
      this.setFlipX(false);
    } else {
      body.setVelocityX(0);
    }

    if (cursors.up.isDown && onGround) {
      body.setVelocityY(-jumpSpeed);
    }

    if (!onGround) {
      this.play(this.animKey('jump'), true);
    } else if (body.velocity.x !== 0) {
      this.play(this.animKey('run'), true);
    } else {
      this.play(this.animKey('idle'), true);
    }
  }
}
