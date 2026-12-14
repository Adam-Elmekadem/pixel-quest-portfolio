import Phaser from 'phaser';
import { LEVELS, type LevelConfig } from '../config/levels';
import { ENVIRONMENTS, type EnvironmentDef } from '../config/environments';
import { layoutFor, type LevelLayout } from '../config/layouts';
import { selectedCharacter } from '../config/characters';
import { difficultyRank, getSettings } from '../state/settings';
import { Player, FOCUS_MAX, type AttackEvent } from '../entities/Player';
import { Enemy, type CombatTuning } from '../entities/Enemy';
import { getEnemiesByTier } from '../config/enemies';
import { Boss } from '../entities/Boss';
import { getBossDef } from '../config/bosses';
import { HEALTH_BAR_FRAMES, healthBarKey } from '../config/hud';
import { HeartsHud } from '../ui/HeartsHud';
import { TREASURE_CHEST_KEY } from '../config/treasure';
import { PROFILE, SKILLS, EXPERIENCE } from '../content';
import { markCompleted } from '../state/progress';
import { treasurePanel, type TreasureContent } from '../ui/TreasurePanel';
import { pauseMenu } from '../ui/PauseMenu';
import { dialogueBox, type DialogueLine } from '../ui/DialogueBox';
import { introFor, signsFor } from '../config/signs';
import { placeDesignTreasures } from '../entities/DesignTreasures';
import { treasureCounter } from '../ui/TreasureCounter';
import { bidi, PIXEL_FONT, t } from '../i18n';
import { audio, type TrackId } from '../audio';

const TILE = 32;
/** the world is at least this tall, so platforms fit on short screens (the camera scrolls) */
const MIN_WORLD_HEIGHT = 640;
/** ground strip thickness, in tiles */
const GROUND_TILES = 2;

const ATTACK_REACH = 52;
const BOSS_ATTACK_REACH = 66;
const STOMP_DAMAGE = 25;
const BOSS_STOMP_DAMAGE = 12;
const TREASURE_TRIGGER_DISTANCE = 40;
const BOSS_TRIGGER_DISTANCE = 220;
const RESPAWN_DELAY_MS = 1200;

const STORY: CombatTuning = { damageScale: 1, speedScale: 0.9, windupMs: 480 };
const MEDIUM: CombatTuning = { damageScale: 1, speedScale: 1.15, windupMs: 320, senseScale: 1.1 };
const HARD: CombatTuning = { damageScale: 1.3, speedScale: 1.3, windupMs: 250, senseScale: 1.5 };
const TUNING = [STORY, MEDIUM, HARD];
/** hearts for Story, Medium, Hard */
const HEARTS = [8, 5, 4];
/** Hard: enemies and bosses take this much more to bring down */
const HARD_HEALTH = 1.35;
const HARD_BOSS_HEALTH = 1.5;
/** freeze-frame on a landed blow, ms */
const HIT_STOP_MS = 45;
const SLAM_RADIUS = 150;

function contentFor(level: LevelConfig): TreasureContent {
  switch (level.lootContentKey) {
    case 'about':
      return { type: 'about', title: t('ch.home'), data: PROFILE };
    case 'skills':
      return { type: 'skills', title: t('ch.skills'), data: SKILLS };
    case 'experience':
      return { type: 'experience', title: t('ch.experience'), data: EXPERIENCE };
  }
}

interface BgLayer {
  sprite: Phaser.GameObjects.TileSprite;
  factor: number;
  key: string;
}

export class LevelScene extends Phaser.Scene {
  private levelId!: string;
  private level!: LevelConfig;
  private layout!: LevelLayout;
  private env!: EnvironmentDef;
  private tuning!: CombatTuning;
  private rnd!: Phaser.Math.RandomDataGenerator;

  private worldWidth = 0;
  private worldHeight = 0;
  private groundTop = 0;

  private player!: Player;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private pauseKey!: Phaser.Input.Keyboard.Key;
  private ground!: Phaser.Physics.Arcade.StaticGroup;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private enemies: Enemy[] = [];
  private boss: Boss | null = null;
  private bossTriggered = false;
  private bossDefeated = false;
  private bossHealthBar: Phaser.GameObjects.Image | null = null;
  private bossNameText: Phaser.GameObjects.Text | null = null;
  private hud!: HeartsHud;
  private hard = false;
  /** 0 Story, 1 Medium, 2 Hard */
  private rank: 0 | 1 | 2 = 0;
  private spikes!: Phaser.Physics.Arcade.StaticGroup;
  private spikeSpans: Array<[number, number]> = [];
  private lastSafeX = TILE * 3;
  private lastSafeY = 0;
  private solids: Phaser.Geom.Rectangle[] = [];
  private pits!: Phaser.Physics.Arcade.StaticGroup;
  /** world-x spans of pits and spike strips, where the hero is never 'safe' */
  private hazardSpans: Array<[number, number]> = [];
  private respawning = false;
  private projectiles: Phaser.Physics.Arcade.Image[] = [];
  private bgLayers: BgLayer[] = [];
  private wash: Phaser.GameObjects.Rectangle | null = null;
  private treasureSprite: Phaser.GameObjects.Sprite | null = null;
  private treasureCollected = false;
  private signs: Array<{ sprite: Phaser.GameObjects.Image; lines: DialogueLine[] }> = [];
  private signPrompt!: Phaser.GameObjects.Text;
  private interactPressed = false;
  private checkpointX = TILE * 3;

  constructor() {
    super('Level');
  }

  create(data: { levelId: string }): void {
    this.levelId = data.levelId;
    this.level = LEVELS.find((l) => l.id === this.levelId) ?? LEVELS[0];
    this.rank = difficultyRank();
    this.layout = layoutFor(this.level.id, this.rank);
    this.env = ENVIRONMENTS[this.layout.environment];
    this.hard = this.rank >= 1;
    this.tuning = TUNING[this.rank];
    audio.play(this.level.id as TrackId);
    this.rnd = new Phaser.Math.RandomDataGenerator([this.level.id]);

    this.enemies = [];
    this.bgLayers = [];
    this.wash = null;
    this.boss = null;
    this.bossTriggered = false;
    this.bossDefeated = false;
    this.treasureSprite = null;
    this.treasureCollected = false;
    this.signs = [];
    this.interactPressed = false;
    this.checkpointX = TILE * 3;
    this.hazardSpans = [];
    this.solids = [];
    this.lastSafeX = TILE * 3;

    this.worldWidth = this.layout.cols * TILE;
    this.worldHeight = Math.max(this.scale.height, MIN_WORLD_HEIGHT);
    this.groundTop = this.worldHeight - GROUND_TILES * TILE;

    this.cameras.main.setBackgroundColor(this.env.sky);
    this.createBackdrop();
    this.buildGround();
    this.buildPlatforms();
    this.placeProps();
    this.createTreasure();
    this.createSigns();

    const character = selectedCharacter(getSettings().hero);
    this.player = new Player(this, TILE * 3, this.groundTop - 60, character);
    this.player.setDepth(2);
    this.player.on('attack', (e: AttackEvent) => this.handlePlayerAttack(e));
    this.player.on('death', () => this.handlePlayerDeath());
    this.player.onHealthChange = (hp, max) => this.hud?.setHealth(hp, max);
    this.player.onFocusChange = (f, max) => this.hud?.setFocus(f, max);
    this.physics.add.collider(this.player, this.ground);
    this.physics.add.collider(this.player, this.platforms);
    this.player.wallCheck = (side) => this.touchingWall(side);
    this.lastSafeY = this.groundTop - 60;

    placeDesignTreasures(
      this,
      this.level.id,
      this.layout.treasures.map((p) => ({ x: p.col * TILE, y: this.groundTop - p.h * TILE })),
      () => this.player,
    );
    treasureCounter.show();

    this.createSpikes();
    this.spawnEnemies();
    this.createBoss();
    this.createParticles();

    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setFollowOffset(0, 40);

    this.createHud();

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.pauseKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    // physical key (code), so E works on Arabic and other non-Latin layouts too
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.code === 'KeyE' || ev.code === 'Enter') && !dialogueBox.isOpen && this.scene.isActive()) {
        this.interactPressed = true;
      }
    };
    window.addEventListener('keydown', onKey);

    const introKey = `pixelquest:intro:${this.level.id}`;
    if (!localStorage.getItem(introKey)) {
      localStorage.setItem(introKey, '1');
      this.time.delayedCall(500, () => this.openDialogue(introFor(this.level)));
    }

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', onKey);
      this.scale.off('resize', this.handleResize, this);
      treasureCounter.hide();
    });
  }

  update(): void {
    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.openPauseMenu();
      return;
    }

    this.player.update(this.cursors);
    this.checkSignProximity();
    this.interactPressed = false;

    this.enemies = this.enemies.filter((enemy) => enemy.active);
    for (const enemy of this.enemies) enemy.update(this.player.x, this.player.y);

    if (this.boss?.active) {
      this.boss.update(this.player.x, this.player.y, this.player.attacking);
      if (this.boss.dangerous && this.physics.overlap(this.player, this.boss)) {
        this.player.takeDamage(1, this.boss.x);
      }
    }
    this.checkBossProximity();
    this.updateProjectiles();
    this.trackSafeGround();

    const scrollX = this.cameras.main.scrollX;
    for (const { sprite, factor } of this.bgLayers) {
      sprite.tilePositionX = (scrollX * factor) / sprite.tileScaleX;
    }

    this.checkTreasureProximity();
  }

  // ---------------------------------------------------------------- world

  private createBackdrop(): void {
    const { width, height } = this.scale;
    this.env.layers.forEach((layer, i) => {
      const sprite = this.add
        .tileSprite(0, 0, width, height, layer.key)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(-100 + i);
      if (layer.additive) sprite.setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
      this.bgLayers.push({ sprite, factor: layer.factor, key: layer.key });
      this.fitLayer(sprite, layer.key);
    });

    if (this.env.wash) {
      this.wash = this.add
        .rectangle(0, 0, width, height, this.env.wash.color, this.env.wash.alpha)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(-60);
    }
  }

  private fitLayer(sprite: Phaser.GameObjects.TileSprite, key: string): void {
    const source = this.textures.get(key).getSourceImage();
    const scale = this.scale.height / source.height;
    sprite.setTileScale(scale, scale);
  }

  private addSolid(group: Phaser.Physics.Arcade.StaticGroup, x: number, y: number, w: number, h: number) {
    const zone = this.add.zone(x + w / 2, y + h / 2, w, h);
    group.add(zone);
    return zone;
  }

  /** Ground in segments (pits between them), plus solid blocks: walls, stairs and ledges. */
  private buildGround(): void {
    const g = this.env.ground;
    const fillHeight = this.worldHeight - this.groundTop - TILE;
    this.ground = this.physics.add.staticGroup();
    this.solids = [];

    const strip = (x: number, y: number, w: number, h: number, top: boolean) => {
      if (w <= 0 || h <= 0) return;
      if (g.kind === 'sheet') this.add.tileSprite(x, y, w, h, g.key, top ? g.top : g.fill).setOrigin(0, 0).setDepth(1);
      else this.add.tileSprite(x, y, w, h, top ? g.top : g.fill).setOrigin(0, 0).setDepth(1);
    };
    const solid = (x: number, y: number, w: number, h: number) => {
      this.addSolid(this.ground, x, y, w, h);
      this.solids.push(new Phaser.Geom.Rectangle(x, y, w, h));
    };

    // ground segments between the pits
    const gaps = [...(this.layout.gaps ?? [])].sort((p, q) => p[0] - q[0]);
    let start = 0;
    const segments: Array<[number, number]> = [];
    for (const [x0, x1] of gaps) {
      if (x0 > start) segments.push([start, x0 - 1]);
      start = x1 + 1;
    }
    if (start < this.layout.cols) segments.push([start, this.layout.cols - 1]);
    for (const [c0, c1] of segments) {
      const x = c0 * TILE;
      const w = (c1 - c0 + 1) * TILE;
      strip(x, this.groundTop, w, TILE, true);
      strip(x, this.groundTop + TILE, w, fillHeight, false);
      solid(x, this.groundTop, w, this.worldHeight - this.groundTop);
    }

    // pits: a dark drop with spikes at the bottom, and a sensor that sends the hero back
    if (!this.textures.exists('pq-spikes')) this.makeSpikeTexture();
    this.pits = this.physics.add.staticGroup();
    for (const [x0, x1] of gaps) {
      const x = x0 * TILE;
      const w = (x1 - x0 + 1) * TILE;
      this.add.rectangle(x, this.groundTop, w, this.worldHeight - this.groundTop, 0x0a0608, 0.92).setOrigin(0, 0).setDepth(1);
      this.add.tileSprite(x, this.worldHeight - 16, w, 16, 'pq-spikes').setOrigin(0, 0).setDepth(1.1).setAlpha(0.8);
      this.addSolid(this.pits, x, this.groundTop + 24, w, this.worldHeight - this.groundTop - 24);
      this.hazardSpans.push([x, x + w]);
    }

    // solid blocks: walls, stairs and ledges, drawn from the chapter's 3x3 wall tiles
    (this.layout.blocks ?? []).forEach(([x0, x1, h0, h1], i) => {
      const x = x0 * TILE;
      const w = (x1 - x0 + 1) * TILE;
      const top = this.groundTop - h1 * TILE;
      const bottom = this.groundTop - h0 * TILE;
      this.drawWall(`pq-wall-${i}`, x, top, x1 - x0 + 1, h1 - h0, h0 === 0);
      solid(x, top, w, bottom - top);
    });
  }

  /**
   * Paints a block from the 3x3 wall sheet. Each 32px tile is drawn as four 16px quarters,
   * so a block of any size (even one tile wide or tall) gets clean edges and corners.
   */
  private drawWall(key: string, x: number, y: number, cols: number, rows: number, grounded: boolean): void {
    const src = this.textures.get(`wall-${this.env.wall}`).getSourceImage() as HTMLImageElement;
    if (this.textures.exists(key)) this.textures.remove(key);
    const canvas = this.textures.createCanvas(key, cols * TILE, rows * TILE);
    if (!canvas) return;
    const ctx = canvas.getContext();
    ctx.imageSmoothingEnabled = false;
    const Q = TILE / 2;
    for (let qy = 0; qy < rows * 2; qy++) {
      // a block standing on the ground has no bottom rim: it grows out of the floor
      const v = qy === 0 ? 0 : qy === rows * 2 - 1 && !grounded ? 2 : 1;
      for (let qx = 0; qx < cols * 2; qx++) {
        const h = qx === 0 ? 0 : qx === cols * 2 - 1 ? 2 : 1;
        // pick the matching quarter inside the source tile, so edges line up
        const sx = h * TILE + (h === 0 ? 0 : h === 2 ? Q : (qx % 2) * Q);
        const sy = v * TILE + (v === 0 ? 0 : v === 2 ? Q : (qy % 2) * Q);
        ctx.drawImage(src, sx, sy, Q, Q, qx * Q, qy * Q, Q, Q);
      }
    }
    canvas.refresh();
    this.add.image(x, y, key).setOrigin(0, 0).setDepth(1);
  }

  /** Surface height (tiles) under a column: the top of a block standing on the ground there, else 0. */
  private surfaceAt(col: number): number {
    let h = 0;
    for (const [x0, x1, h0, h1] of this.layout.blocks ?? []) {
      if (h0 === 0 && col >= x0 && col <= x1 + 0.99) h = Math.max(h, h1);
    }
    return h;
  }

  /** World-x span an enemy standing on this column can walk without dropping into a pit, onto spikes or off a block. */
  private walkSpan(col: number, h: number): [number, number] {
    const inSpan = (c: number, spans?: Array<[number, number]>) => (spans ?? []).some(([x0, x1]) => c >= x0 && c <= x1);
    const ok = (c: number) => c >= 0 && c < this.layout.cols && this.surfaceAt(c) === h
      && !inSpan(c, this.layout.gaps) && !inSpan(c, this.layout.spikes);
    let l = col, r = col;
    while (ok(l - 1)) l--;
    while (ok(r + 1)) r++;
    return [l * TILE + 14, (r + 1) * TILE - 14];
  }

  /** True when a column has open ground: no pit, spikes or low block nearby. */
  private clearColumn(col: number): boolean {
    const inside = (spans: Array<[number, number]> | undefined) =>
      (spans ?? []).some(([x0, x1]) => col >= x0 - 1 && col <= x1 + 1);
    if (inside(this.layout.gaps) || inside(this.layout.spikes)) return false;
    return !(this.layout.blocks ?? []).some(([x0, x1, h0]) => h0 < 3 && col >= x0 - 1 && col <= x1 + 1);
  }

  /** Is a solid wall touching the hero's body on this side? */
  private touchingWall(side: -1 | 1): boolean {
    const b = this.player.body as Phaser.Physics.Arcade.Body;
    const probe = new Phaser.Geom.Rectangle(side < 0 ? b.left - 6 : b.right, b.top + 6, 6, b.height - 12);
    return this.solids.some((r) => Phaser.Geom.Intersects.RectangleToRectangle(probe, r));
  }

  /** Floating platforms are one-way: jump up through them, land on top. */
  private buildPlatforms(): void {
    this.platforms = this.physics.add.staticGroup();
    const g = this.env.ground;

    for (const [x0, x1, h] of this.layout.platforms) {
      const left = x0 * TILE;
      const width = (x1 - x0 + 1) * TILE;
      const top = this.groundTop - h * TILE;

      if (g.kind === 'sheet') {
        const [l, m, r] = g.platform;
        this.add.image(left, top, g.key, l).setOrigin(0, 0).setDepth(1);
        if (width > TILE * 2) {
          this.add.tileSprite(left + TILE, top, width - TILE * 2, TILE, g.key, m).setOrigin(0, 0).setDepth(1);
        }
        this.add.image(left + width - TILE, top, g.key, r).setOrigin(0, 0).setDepth(1);
      } else {
        this.add.tileSprite(left, top, width, TILE, g.platform).setOrigin(0, 0).setDepth(1);
      }

      const zone = this.addSolid(this.platforms, left, top, width, 12);
      const body = zone.body as Phaser.Physics.Arcade.StaticBody;
      body.checkCollision.down = false;
      body.checkCollision.left = false;
      body.checkCollision.right = false;
    }
  }

  /** Seeded scenery, so a chapter always looks the same. */
  private placeProps(): void {
    const props = this.env.props;
    if (props.length === 0) return;
    const back = props.filter((p) => !p.front);
    const front = props.filter((p) => p.front);
    const end = this.worldWidth - TILE * 14;

    const put = (def: (typeof props)[number], x: number, depth: number) => {
      const obj = def.frame ? this.add.sprite(x, 0, def.key, 0) : this.add.image(x, 0, def.key);
      obj.setOrigin(0.5, 1).setScale(def.scale).setDepth(depth);
      obj.y = this.groundTop + (def.foot ?? 0) * def.scale;
      if (this.rnd.frac() < 0.5) obj.setFlipX(true);
    };

    if (back.length) {
      for (let x = TILE * 6; x < end; x += this.rnd.between(TILE * 4, TILE * 8)) {
        put(this.rnd.pick(back), x, 0.5);
      }
    }
    if (front.length) {
      for (let x = TILE * 9; x < end; x += this.rnd.between(TILE * 7, TILE * 13)) {
        put(this.rnd.pick(front), x, 3);
      }
    }
  }

  private createParticles(): void {
    if (getSettings().reducedMotion) return;
    const { width, height } = this.scale;
    const kind = this.env.particles;

    const key = `pq-particle-${kind}`;
    if (!this.textures.exists(key)) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      if (kind === 'leaves') g.fillStyle(0xffffff).fillRect(0, 1, 5, 2).fillRect(1, 0, 3, 4);
      else g.fillStyle(0xffffff).fillRect(0, 0, 3, 3);
      g.generateTexture(key, 5, 4);
      g.destroy();
    }

    const config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig =
      kind === 'leaves'
        ? {
            x: { min: 0, max: width },
            y: -10,
            speedX: { min: -40, max: 10 },
            speedY: { min: 25, max: 55 },
            rotate: { min: 0, max: 360 },
            scale: { min: 1, max: 1.6 },
            tint: [0xe8a23c, 0xc8642a, 0xf2c45a],
            lifespan: 14000,
            frequency: 420,
          }
        : kind === 'embers'
          ? {
              x: { min: 0, max: width },
              y: height + 6,
              speedX: { min: -12, max: 12 },
              speedY: { min: -60, max: -25 },
              scale: { start: 1.3, end: 0.3 },
              alpha: { start: 0.9, end: 0 },
              tint: [0xff9a3c, 0xffc860],
              blendMode: Phaser.BlendModes.ADD,
              lifespan: 7000,
              frequency: 260,
            }
          : {
              x: { min: 0, max: width },
              y: { min: height * 0.25, max: height * 0.9 },
              speedX: { min: -14, max: 14 },
              speedY: { min: -14, max: 8 },
              scale: { min: 0.8, max: 1.4 },
              alpha: { start: 0, end: 1, ease: 'Sine.easeInOut', yoyo: true } as never,
              tint: [0xd8ff8a, 0xfff2a0],
              blendMode: Phaser.BlendModes.ADD,
              lifespan: 4200,
              frequency: 240,
            };

    this.add.particles(0, 0, key, config).setScrollFactor(0).setDepth(kind === 'leaves' ? 4 : -40);
  }

  // ---------------------------------------------------------------- signs & checkpoints

  private createSigns(): void {
    if (!this.textures.exists('pq-sign')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x2e1c12).fillRect(12, 14, 6, 22);
      g.fillStyle(0x6b4226).fillRect(13, 14, 4, 22);
      g.fillStyle(0x2e1c12).fillRect(0, 0, 30, 18);
      g.fillStyle(0x9a6a3c).fillRect(1, 1, 28, 16);
      g.fillStyle(0xc08a52).fillRect(3, 3, 24, 2).fillRect(3, 8, 18, 2).fillRect(3, 13, 22, 2);
      g.generateTexture('pq-sign', 30, 36);
      g.destroy();
    }

    const allLines = signsFor(this.level);
    const startX = TILE * 7;
    const endX = this.worldWidth - TILE * 18;
    const step = allLines.length > 1 ? (endX - startX) / (allLines.length - 1) : 0;

    allLines.forEach((lines, i) => {
      let col = Math.round((startX + step * i) / TILE);
      while (!this.clearColumn(col) && col < this.layout.cols - 20) col++;
      const x = col * TILE + TILE / 2;
      const sprite = this.add
        .image(x, this.groundTop, 'pq-sign')
        .setOrigin(0.5, 1)
        .setScale(1.5)
        .setDepth(1.5);
      this.signs.push({ sprite, lines });
    });

    this.signPrompt = this.add
      .text(0, 0, bidi(`E  ${t('verb.read')}`), {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#3a2717',
        backgroundColor: '#f2e2c0',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(5)
      .setVisible(false);
  }

  private checkSignProximity(): void {
    for (const s of this.signs) {
      if (s.sprite.x > this.checkpointX && this.player.x > s.sprite.x && !this.player.dead) {
        this.checkpointX = s.sprite.x;
        audio.sfx('checkpoint', { vary: 0 });
        this.floatText(s.sprite.x, s.sprite.y - 70, t('combat.checkpoint'), '#ffe27a');
      }
    }

    const near = this.signs.find(
      (s) => Math.abs(s.sprite.x - this.player.x) < 40 && Math.abs(s.sprite.y - this.player.y) < 90,
    );
    if (!near) {
      this.signPrompt.setVisible(false);
      return;
    }
    this.signPrompt.setPosition(near.sprite.x, near.sprite.y - near.sprite.displayHeight - 6).setVisible(true);
    if (this.interactPressed) this.openDialogue(near.lines);
  }

  private openDialogue(lines: DialogueLine[]): void {
    if (dialogueBox.isOpen) return;
    this.scene.pause();
    void dialogueBox.say(lines).then(() => {
      this.input.keyboard?.resetKeys();
      this.scene.resume();
    });
  }

  private openPauseMenu(): void {
    this.scene.pause();
    pauseMenu.show({
      onResume: () => this.scene.resume(),
      onRestart: () => {
        this.scene.resume();
        this.scene.restart({ levelId: this.levelId });
      },
      onLevelSelect: () => {
        this.scene.resume();
        this.scene.start('Hub', { from: this.levelId });
      },
    });
  }

  // ---------------------------------------------------------------- combat

  private spawnEnemies(): void {
    const challenge = this.hard;
    for (const spot of this.layout.enemies) {
      if (spot.challenge && !challenge) continue;
      if (spot.tier === 4 && this.rank < 2) continue;
      // Hard: every regular enemy is one tier tougher
      const tier = this.rank >= 2 && spot.tier < 3 ? ((spot.tier + 1) as 2 | 3) : spot.tier;
      const candidates = getEnemiesByTier(tier).filter((e) => this.level.enemyIds.includes(e.id));
      if (candidates.length === 0) continue;
      // favour each chapter's own monsters over the original seaport crew
      const local = candidates.filter((e) => !e.id.startsWith('seaport/'));
      const picked = this.rnd.pick(local.length && this.rnd.frac() < 0.75 ? local : candidates);
      const def = this.rank >= 2 ? { ...picked, health: Math.round(picked.health * HARD_HEALTH) } : picked;
      const h = spot.h ?? this.surfaceAt(spot.col);
      const x = spot.col * TILE;
      const y = this.groundTop - h * TILE - 40;

      let patrol = TILE * 3;
      let bounds: [number, number] | undefined;
      if (spot.h) {
        const p = this.layout.platforms.find(([x0, x1, ph]) => ph === h && spot.col >= x0 && spot.col <= x1 + 1);
        if (p) {
          patrol = Math.max(TILE * 0.5, ((p[1] - p[0] + 1) / 2 - 0.75) * TILE);
          bounds = [p[0] * TILE + 12, (p[1] + 1) * TILE - 12];
        }
      } else if (!def.flying) {
        bounds = this.walkSpan(Math.floor(spot.col), h);
      }

      const enemy = new Enemy(this, x, y, def, this.tuning, patrol, bounds);
      enemy.setDepth(2);
      this.standOn(enemy, this.groundTop - h * TILE);
      if (def.flying) {
        // flyers hover about three tiles above their spot
        (enemy.body as Phaser.Physics.Arcade.Body).reset(enemy.x, enemy.y - TILE * 3);
      }
      enemy.setHome();
      enemy.fallLimitY = this.groundTop + 10;
      enemy.onStrike = (e, reach, damage) => this.resolveStrike(e, reach, damage, 48);
      this.physics.add.collider(enemy, this.ground);
      this.physics.add.collider(enemy, this.platforms);
      this.physics.add.overlap(this.player, enemy, () => this.tryStomp(enemy));
      this.enemies.push(enemy);
    }
  }

  /** Moves a sprite so its physics body starts just above `surfaceY` (big sprites would spawn inside the ground). */
  private standOn(sprite: Phaser.Physics.Arcade.Sprite, surfaceY: number): void {
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    // sync the body to the sprite first: on the spawn frame it still has its pre-scale bounds
    body.updateFromGameObject();
    const bodyBottomOffset = body.bottom - sprite.y;
    body.reset(sprite.x, surfaceY - bodyBottomOffset - 2);
  }

  /** The attacker swung; the player is hit only if still in reach (stepping back works). */
  /** Every blow costs one heart; the attacker's damage only matters for heavy boss moves. */
  private resolveStrike(attacker: Phaser.GameObjects.Sprite, reach: number, _damage: number, height: number): void {
    if (this.player.dead) return;
    const dx = Math.abs(this.player.x - attacker.x);
    const dy = Math.abs(this.player.y - attacker.y);
    if (dx <= reach && dy <= height) this.player.takeDamage(1, attacker.x);
  }

  private hitStop(): void {
    if (getSettings().reducedMotion) return;
    this.physics.world.pause();
    this.anims.pauseAll();
    window.setTimeout(() => {
      this.physics.world.resume();
      this.anims.resumeAll();
    }, HIT_STOP_MS);
  }

  private tryStomp(enemy: Enemy): void {
    if (enemy.isDead) return;
    const pb = this.player.body as Phaser.Physics.Arcade.Body;
    const eb = enemy.body as Phaser.Physics.Arcade.Body;
    if (!this.player.falling || pb.bottom > eb.top + 14) {
      // Hard mode: bumping into an enemy hurts
      if (this.hard && !this.player.dashActive) this.player.takeDamage(1, enemy.x);
      return;
    }
    enemy.takeDamage(STOMP_DAMAGE, Math.sign(enemy.x - this.player.x) || 1, 60);
    this.player.bounce();
    audio.sfx('stomp');
    this.floatText(enemy.x, eb.top - 6, String(STOMP_DAMAGE), '#ffe27a');
    this.impact(60, 0.002);
  }

  private handlePlayerAttack(e: AttackEvent): void {
    let landed = false;
    let pogo = false;
    const px = this.player.x;
    const pb = this.player.body as Phaser.Physics.Arcade.Body;
    const inFront = (x: number, reach: number) => {
      const dx = (x - px) * e.facing;
      return dx >= -10 && dx <= reach;
    };
    // downward slash: a box under the hero's feet
    const below = (x: number, top: number) => Math.abs(x - px) <= 40 && top >= pb.bottom - 24 && top <= pb.bottom + 56;

    for (const enemy of this.enemies) {
      if (!enemy.active || enemy.isDead) continue;
      const eb = enemy.body as Phaser.Physics.Arcade.Body;
      const hit = e.down ? below(enemy.x, eb.top) : inFront(enemy.x, ATTACK_REACH) && Math.abs(enemy.y - this.player.y) <= 44;
      if (!hit) continue;
      enemy.takeDamage(e.damage, e.down ? 0 : e.facing, e.knock);
      audio.sfx(e.step === 2 ? 'hit3' : e.step === 1 ? 'hit2' : 'hit1');
      if (enemy.isDead) audio.sfx('defeat', { volume: 0.7 });
      this.floatText(enemy.x, enemy.y - 30, String(e.damage), e.step === 2 ? '#ffb347' : '#fff6e6');
      landed = true;
      if (e.down) pogo = true;
    }

    if (this.boss?.active && this.boss.isActive) {
      const bb = this.boss.body as Phaser.Physics.Arcade.Body;
      const hit = e.down
        ? Math.abs(this.boss.x - px) <= 50 && bb.top >= pb.bottom - 30 && bb.top <= pb.bottom + 60
        : inFront(this.boss.x, BOSS_ATTACK_REACH) && Math.abs(this.boss.y - this.player.y) <= 60;
      if (hit) {
        this.boss.takeDamage(e.damage, e.facing, e.step === 2);
        audio.sfx('boss-hit', { volume: e.step === 2 ? 1 : 0.7 });
        this.floatText(this.boss.x, this.boss.y - 50, String(e.damage), e.step === 2 ? '#ffb347' : '#fff6e6');
        landed = true;
        if (e.down) pogo = true;
      }
    }

    // spikes can be pogoed too
    if (e.down && !pogo && this.spikeSpans.some(([x0, x1]) => px >= x0 - 12 && px <= x1 + 12) && pb.bottom >= this.groundTop - 70) {
      pogo = true;
      audio.sfx('stomp', { volume: 0.6 });
    }

    if (pogo) this.player.pogo();
    if (landed) {
      this.player.gainFocus(1);
      this.hitStop();
      if (e.step === 2) this.impact(90, 0.004);
    }
  }

  private impact(duration: number, intensity: number): void {
    if (!getSettings().reducedMotion) this.cameras.main.shake(duration, intensity);
  }

  private floatText(x: number, y: number, text: string, color: string): void {
    const label = this.add
      .text(x, y, bidi(text), {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color,
        stroke: '#2e1c12',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)
      .setDepth(20);
    this.tweens.add({
      targets: label,
      y: y - 28,
      alpha: 0,
      duration: 700,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private makeSpikeTexture(): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    for (let i = 0; i < 4; i++) {
      const x = i * 8;
      g.fillStyle(0x1a0f0c).fillTriangle(x, 16, x + 4, 0, x + 8, 16);
      g.fillStyle(0xb8b0c8).fillTriangle(x + 1, 16, x + 4, 3, x + 7, 16);
      g.fillStyle(0xeee8f4).fillRect(x + 3, 5, 1, 7);
    }
    g.generateTexture('pq-spikes', 32, 16);
    g.destroy();
  }

  private createSpikes(): void {
    this.spikes = this.physics.add.staticGroup();
    this.spikeSpans = [];
    if (!this.textures.exists('pq-spikes')) this.makeSpikeTexture();
    for (const [c0, c1] of this.layout.spikes ?? []) {
      const x0 = c0 * TILE;
      const width = (c1 - c0 + 1) * TILE;
      this.add.tileSprite(x0, this.groundTop - 16, width, 16, 'pq-spikes').setOrigin(0, 0).setDepth(1.6);
      const zone = this.addSolid(this.spikes, x0 + 4, this.groundTop - 10, width - 8, 10);
      void zone;
      this.spikeSpans.push([x0, x0 + width]);
      this.hazardSpans.push([x0, x0 + width]);
    }
    this.physics.add.overlap(this.player, this.spikes, () => this.hitSpikes());
    this.physics.add.overlap(this.player, this.pits, () => this.hitSpikes());
  }

  /** Remember where the hero last stood safely, to put them back after spikes. */
  private trackSafeGround(): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!body.blocked.down || this.respawning) return;
    const x = this.player.x;
    if (this.hazardSpans.some(([x0, x1]) => x > x0 - 40 && x < x1 + 40)) return;
    this.lastSafeX = x;
    this.lastSafeY = this.player.y;
  }

  private hitSpikes(): void {
    if (this.respawning || this.player.dead) return;
    this.respawning = true;
    // a hero still blinking from a hit loses no extra heart, but is sent back all the same
    this.player.takeDamage(1, this.player.x);
    this.impact(120, 0.004);
    this.time.delayedCall(260, () => {
      this.respawning = false;
      if (this.player.dead) return;
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      body.reset(this.lastSafeX, (this.lastSafeY || this.groundTop - 60) - 6);
      this.cameras.main.flash(160, 20, 10, 10);
    });
  }

  private shoot(boss: Boss, dir: 1 | -1): void {
    if (!this.textures.exists('pq-orb')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x2a0f30).fillCircle(8, 8, 8);
      g.fillStyle(0xc070ff).fillCircle(8, 8, 6);
      g.fillStyle(0xffe0ff).fillCircle(6, 6, 2);
      g.generateTexture('pq-orb', 16, 16);
      g.destroy();
    }
    const orb = this.physics.add.image(boss.x + dir * 30, boss.y - 6, 'pq-orb').setDepth(3);
    const body = orb.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setCircle(6, 2, 2);
    orb.setVelocityX(dir * (this.hard ? 300 : 230));
    orb.setData('until', this.time.now + 3000);
    this.projectiles.push(orb);
  }

  private updateProjectiles(): void {
    this.projectiles = this.projectiles.filter((orb) => {
      if (!orb.active) return false;
      orb.rotation += 0.2;
      if (this.time.now > (orb.getData('until') as number)) {
        orb.destroy();
        return false;
      }
      if (this.physics.overlap(this.player, orb)) {
        this.player.takeDamage(1, orb.x);
        orb.destroy();
        return false;
      }
      return true;
    });
  }

  private slam(boss: Boss): void {
    this.impact(200, 0.008);
    audio.sfx('stomp', { vary: 0 });
    // dust ring along the floor
    for (const dir of [-1, 1]) {
      const dust = this.add.rectangle(boss.x, this.groundTop - 4, 10, 8, 0xd8c8a8, 0.8).setDepth(3);
      this.tweens.add({ targets: dust, x: boss.x + dir * SLAM_RADIUS, alpha: 0, scaleX: 3, duration: 380, onComplete: () => dust.destroy() });
    }
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (body.blocked.down && Math.abs(this.player.x - boss.x) <= SLAM_RADIUS) {
      this.player.takeDamage(this.hard ? 2 : 1, boss.x);
    }
  }

  private handlePlayerDeath(): void {
    this.time.delayedCall(RESPAWN_DELAY_MS, () => {
      this.player.revive(this.checkpointX + 20, this.groundTop - 60);
      audio.sfx('respawn', { vary: 0 });
      this.cameras.main.flash(250, 255, 246, 230);
    });
  }

  private createBoss(): void {
    const baseDef = getBossDef(this.level.bossId);
    const def = this.rank >= 2 ? { ...baseDef, health: Math.round(baseDef.health * HARD_BOSS_HEALTH) } : baseDef;
    const x = (this.layout.cols - 11) * TILE;
    const boss = new Boss(this, x, this.groundTop - 80, def, this.tuning);
    boss.setDepth(2);
    this.standOn(boss, this.groundTop);
    boss.onStrike = (b, reach, damage) => this.resolveStrike(b, reach, damage, 80);
    boss.onHealthChange = (hp, max) => this.updateBossHealthBar(hp, max);
    boss.onSlam = (b) => this.slam(b);
    boss.onShoot = (b, dir) => this.shoot(b, dir);
    boss.onPhaseChange = () => {
      audio.sfx('phase', { vary: 0 });
      this.impact(260, 0.006);
      this.bossNameText?.setColor('#ff5a4a');
    };
    boss.onDefeated = () => {
      this.bossDefeated = true;
      audio.sfx('defeat');
      audio.play(this.level.id as TrackId);
      this.bossHealthBar?.setVisible(false);
      this.bossNameText?.setVisible(false);
      this.impact(300, 0.006);
    };

    this.physics.add.collider(boss, this.ground);
    this.physics.add.collider(boss, this.player, () => {
      const pb = this.player.body as Phaser.Physics.Arcade.Body;
      if (boss.isActive && pb.touching.down) {
        boss.takeDamage(BOSS_STOMP_DAMAGE, Math.sign(boss.x - this.player.x) || 1, true);
        audio.sfx('stomp');
        this.floatText(boss.x, boss.y - 50, String(BOSS_STOMP_DAMAGE), '#ffe27a');
        this.player.bounce();
      }
    });
    this.boss = boss;
  }

  private checkBossProximity(): void {
    if (!this.boss || this.bossTriggered) return;
    if (Math.abs(this.player.x - this.boss.x) <= BOSS_TRIGGER_DISTANCE) {
      this.bossTriggered = true;
      this.boss.activate();
      audio.play('boss');
      this.bossHealthBar?.setVisible(true);
      this.bossNameText?.setVisible(true);
    }
  }

  private updateBossHealthBar(hp: number, max: number): void {
    const ratio = Phaser.Math.Clamp(hp / max, 0, 1);
    const frame = Phaser.Math.Clamp(
      Math.round((1 - ratio) * (HEALTH_BAR_FRAMES - 1)) + 1,
      1,
      HEALTH_BAR_FRAMES,
    );
    this.bossHealthBar?.setTexture(healthBarKey(frame));
  }

  // ---------------------------------------------------------------- treasure & HUD

  private createTreasure(): void {
    const x = (this.layout.cols - 4) * TILE;
    const y = this.groundTop;

    if (!this.anims.exists('treasure-open')) {
      this.anims.create({
        key: 'treasure-open',
        frames: this.anims.generateFrameNumbers(TREASURE_CHEST_KEY, {}),
        frameRate: 12,
        repeat: 0,
      });
    }

    const chest = this.add.sprite(x, y, TREASURE_CHEST_KEY, 0).setOrigin(0.5, 1).setDepth(1.5).setScale(1.8);
    this.tweens.add({ targets: chest, y: y - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.treasureSprite = chest;
  }

  private checkTreasureProximity(): void {
    if (this.treasureCollected || !this.treasureSprite || !this.bossDefeated) return;
    const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.treasureSprite.x, this.treasureSprite.y);
    if (dist <= TREASURE_TRIGGER_DISTANCE + 30) this.handleTreasureReached();
  }

  private handleTreasureReached(): void {
    if (this.treasureCollected || !this.treasureSprite) return;
    this.treasureCollected = true;

    this.tweens.killTweensOf(this.treasureSprite);
    this.treasureSprite.play('treasure-open');
    this.treasureSprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.scene.pause();
      treasurePanel.show(contentFor(this.level), () => {
        markCompleted(this.levelId);
        this.scene.resume();
        this.scene.start('Hub', { from: this.levelId });
      });
    });
  }

  private createHud(): void {
    this.add
      .text(16, 16, bidi(t('ch.header', { n: this.level.chapter, name: this.level.navLabel })), {
        fontFamily: PIXEL_FONT,
        fontSize: '18px',
        color: '#fff6e6',
        stroke: '#2e1c12',
        strokeThickness: 4,
      })
      .setScrollFactor(0)
      .setDepth(1000);

    this.hud = new HeartsHud(this, 16, 44);
    this.player.setMaxHearts(HEARTS[this.rank]);
    this.hud.setFocus(0, FOCUS_MAX);

    this.bossHealthBar = this.add
      .image(this.scale.width / 2, 30, healthBarKey(1))
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(1000)
      .setScale(4)
      .setVisible(false);
    this.bossNameText = this.add
      .text(this.scale.width / 2, 8, bidi(t('boss.guardian', { name: this.level.navLabel })), {
        fontFamily: PIXEL_FONT,
        fontSize: '16px',
        color: '#ffd9a0',
        stroke: '#2e1c12',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(1000)
      .setVisible(false);
  }

  private handleResize(): void {
    const { width, height } = this.scale;
    this.cameras.main.setSize(width, height);
    for (const layer of this.bgLayers) {
      layer.sprite.setSize(width, height);
      this.fitLayer(layer.sprite, layer.key);
    }
    this.wash?.setSize(width, height);
    this.bossHealthBar?.setX(width / 2);
    this.bossNameText?.setX(width / 2);
  }
}
