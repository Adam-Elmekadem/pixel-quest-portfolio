import Phaser from 'phaser';
import { TILESETS, type TilesetDef } from '../config/tilesets';
import { LEVELS, type LevelConfig } from '../config/levels';
import { selectedCharacter } from '../config/characters';
import { getSettings } from '../state/settings';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { getEnemiesByTier } from '../config/enemies';
import { Boss } from '../entities/Boss';
import { getBossDef } from '../config/bosses';
import { HEALTH_BAR_FRAMES, healthBarKey } from '../config/hud';
import { HeartHealth } from '../ui/HeartHealth';
import {
  backgroundLayersFor,
  SEAPORT_CARGO,
  SEAPORT_FENCE,
  SEAPORT_BOX,
  RPG_ITEMS,
  STRINGSTAR_LAYERS,
  ROTATING_COIN_KEY,
} from '../config/decor';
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

const MAP_COLS = 150;
const MAP_ROWS = 28;
const GROUND_ROW = MAP_ROWS - 3;

/** relative parallax scroll speed per background layer, back to front */
const PARALLAX_FACTORS = [0.05, 0.15, 0.3, 0.5, 0.7];
const STRINGSTAR_FACTORS = [0.6, 0.75, 0.85];

const PLAYER_ATTACK_DAMAGE = 15;
const PLAYER_ATTACK_RANGE = 46;
const TREASURE_TRIGGER_DISTANCE = 40;
const BOSS_TRIGGER_DISTANCE = 170;
/** keep the last stretch of the map clear of enemies/platforms so the boss + treasure approach feels calm */
const TREASURE_ZONE_COLS = 8;

type GroundCollider = Phaser.Tilemaps.TilemapLayer | Phaser.Physics.Arcade.StaticGroup;
type Platform = [x0: number, x1: number, row: number];

function generatePlatforms(mapCols: number, groundRow: number): Platform[] {
  const heights = [groundRow - 3, groundRow - 5, groundRow - 4, groundRow - 6];
  const usableEnd = mapCols - TREASURE_ZONE_COLS - 6;
  const platforms: Platform[] = [];
  let i = 0;
  for (let start = 6; start < usableEnd; start += 12) {
    const len = 4 + (i % 3);
    platforms.push([start, Math.min(start + len, usableEnd), heights[i % heights.length]]);
    i++;
  }
  return platforms;
}

/** Builds a floor spanning the whole map plus a run of floating platforms (Tilemap-mode tilesets only). */
function buildLevelData(groundTile: number, fillTile: number, platforms: Platform[]): number[][] {
  const data: number[][] = Array.from({ length: MAP_ROWS }, () =>
    new Array<number>(MAP_COLS).fill(-1),
  );

  for (let x = 0; x < MAP_COLS; x++) {
    data[GROUND_ROW][x] = groundTile;
    for (let y = GROUND_ROW + 1; y < MAP_ROWS; y++) {
      data[y][x] = fillTile;
    }
  }

  for (const [x0, x1, y] of platforms) {
    for (let x = x0; x <= x1; x++) {
      data[y][x] = groundTile;
    }
  }

  return data;
}

interface EnemySpawnPoint {
  col: number;
  row: number;
  tier: 1 | 2 | 3;
  patrolRangeCols: number;
}

function tierForProgress(progress: number): 1 | 2 | 3 {
  if (progress < 0.4) return 1;
  if (progress < 0.75) return 2;
  return 3;
}

function generateEnemySpawns(
  mapCols: number,
  groundRow: number,
  platforms: Platform[],
): EnemySpawnPoint[] {
  const spawns: EnemySpawnPoint[] = [];
  const usableEnd = mapCols - TREASURE_ZONE_COLS - 3; // leave the boss's post clear too

  for (let col = 16; col < usableEnd; col += 13) {
    spawns.push({ col, row: groundRow, tier: tierForProgress(col / mapCols), patrolRangeCols: 3 });
  }

  platforms.forEach((platform, i) => {
    if (i % 3 === 2) return; // skip every 3rd platform so it isn't overcrowded
    const [x0, x1, row] = platform;
    const midCol = Math.floor((x0 + x1) / 2);
    if (midCol >= usableEnd) return;
    const halfWidthCols = (x1 - x0) / 2;
    spawns.push({
      col: midCol,
      row,
      tier: tierForProgress(midCol / mapCols),
      patrolRangeCols: Math.max(1, halfWidthCols - 0.75),
    });
  });

  return spawns;
}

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

export class LevelScene extends Phaser.Scene {
  private levelId!: string;
  private level!: LevelConfig;
  private player!: Player;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private pauseKey!: Phaser.Input.Keyboard.Key;
  private enemies: Enemy[] = [];
  private boss: Boss | null = null;
  private bossTriggered = false;
  private bossDefeated = false;
  private bossHealthBar: Phaser.GameObjects.Image | null = null;
  private bossNameText: Phaser.GameObjects.Text | null = null;
  private heartHealth!: HeartHealth;
  private bgLayers: Array<{
    sprite: Phaser.GameObjects.TileSprite;
    factor: number;
    textureKey: string;
  }> = [];
  private treasureSprite: Phaser.GameObjects.Sprite | null = null;
  private treasureCollected = false;
  private signs: Array<{ sprite: Phaser.GameObjects.Image; lines: DialogueLine[] }> = [];
  private signPrompt!: Phaser.GameObjects.Text;
  private interactKey!: Phaser.Input.Keyboard.Key;

  constructor() {
    super('Level');
  }

  create(data: { levelId: string }): void {
    this.levelId = data.levelId;
    this.level = LEVELS.find((l) => l.id === this.levelId) ?? LEVELS[0];
    this.enemies = [];
    this.bgLayers = [];
    this.boss = null;
    this.bossTriggered = false;
    this.bossDefeated = false;
    this.treasureSprite = null;
    this.treasureCollected = false;
    this.signs = [];

    const tilesetDef = TILESETS[this.level.tileset];
    const tileSize = tilesetDef.tileSize;

    this.createParallaxBackground(this.level.tileset);

    const platforms = generatePlatforms(MAP_COLS, GROUND_ROW);
    const groundCollider = this.buildGround(tilesetDef, platforms);

    const mapWidthPx = MAP_COLS * tileSize;
    const mapHeightPx = MAP_ROWS * tileSize;

    this.scatterDecor(tileSize, mapWidthPx, platforms);
    this.createTreasure(tileSize);
    this.createSigns(tileSize, mapWidthPx);

    const character = selectedCharacter(getSettings().hero);
    this.player = new Player(this, tileSize * 2, tileSize * (GROUND_ROW - 4), character);
    this.player.setDepth(2);
    this.player.on('attack', () => this.handlePlayerAttack());
    this.player.on('death', () => this.heartHealth.playDeath());
    this.player.onHealthChange = (hp, max) => this.heartHealth.setHealthRatio(hp / max);

    this.physics.add.collider(this.player, groundCollider);

    // two design treasures per chapter, floating a jump above the ground
    placeDesignTreasures(
      this,
      this.level.id,
      [
        { x: tileSize * 34, y: tileSize * GROUND_ROW - 78 },
        { x: tileSize * 98, y: tileSize * GROUND_ROW - 78 },
      ],
      () => this.player,
    );
    treasureCounter.show();

    this.spawnEnemies(
      generateEnemySpawns(MAP_COLS, GROUND_ROW, platforms),
      this.level.enemyIds,
      tileSize,
      groundCollider,
    );
    this.createBoss(tileSize, groundCollider);

    this.physics.world.setBounds(0, 0, mapWidthPx, mapHeightPx);
    this.cameras.main.setBounds(0, 0, mapWidthPx, mapHeightPx);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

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

    this.heartHealth = new HeartHealth(this, 16, 44);

    this.bossHealthBar = this.add
      .image(this.scale.width / 2, 20, healthBarKey(1))
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(1000)
      .setScale(4)
      .setVisible(false);
    this.bossNameText = this.add
      .text(this.scale.width / 2, 4, 'BOSS', { fontSize: '12px', color: '#ff8888' })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(1000)
      .setVisible(false);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.pauseKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.interactKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);

    const introKey = `pixelquest:intro:${this.level.id}`;
    if (!localStorage.getItem(introKey)) {
      localStorage.setItem(introKey, '1');
      this.time.delayedCall(500, () => this.openDialogue(introFor(this.level)));
    }

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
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

    this.enemies = this.enemies.filter((enemy) => enemy.active);
    for (const enemy of this.enemies) {
      enemy.update(this.player.x, this.player.y);
    }

    if (this.boss?.active) {
      this.boss.update(this.player.x, this.player.y);
    }
    this.checkBossProximity();

    for (const { sprite, factor } of this.bgLayers) {
      sprite.tilePositionX = this.cameras.main.scrollX * factor;
    }

    this.checkTreasureProximity();
  }

  private createSigns(tileSize: number, mapWidthPx: number): void {
    if (!this.textures.exists('pq-sign')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x2e1c12).fillRect(12, 14, 6, 22); // post outline
      g.fillStyle(0x6b4226).fillRect(13, 14, 4, 22); // post
      g.fillStyle(0x2e1c12).fillRect(0, 0, 30, 18); // board outline
      g.fillStyle(0x9a6a3c).fillRect(1, 1, 28, 16); // board
      g.fillStyle(0xc08a52).fillRect(3, 3, 24, 2).fillRect(3, 8, 18, 2).fillRect(3, 13, 22, 2); // writing
      g.generateTexture('pq-sign', 30, 36);
      g.destroy();
    }

    const allLines = signsFor(this.level);
    const startX = tileSize * 8;
    const endX = mapWidthPx - tileSize * (TREASURE_ZONE_COLS + 8);
    const step = allLines.length > 1 ? (endX - startX) / (allLines.length - 1) : 0;
    const groundY = GROUND_ROW * tileSize;

    allLines.forEach((lines, i) => {
      const sprite = this.add
        .image(startX + step * i, groundY, 'pq-sign')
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
    const near = this.signs.find(
      (s) => Math.abs(s.sprite.x - this.player.x) < 40 && Math.abs(s.sprite.y - this.player.y) < 90,
    );
    if (!near) {
      this.signPrompt.setVisible(false);
      return;
    }
    this.signPrompt.setPosition(near.sprite.x, near.sprite.y - near.sprite.displayHeight - 6).setVisible(true);
    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      this.openDialogue(near.lines);
    }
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

  private buildGround(tilesetDef: TilesetDef, platforms: Platform[]): GroundCollider {
    const tileSize = tilesetDef.tileSize;

    if (tilesetDef.mode === 'tilemap') {
      const layout = buildLevelData(tilesetDef.groundTileIndex, tilesetDef.fillTileIndex, platforms);
      const map = this.make.tilemap({ data: layout, tileWidth: tileSize, tileHeight: tileSize });
      const tileset = map.addTilesetImage(tilesetDef.key, tilesetDef.key, tileSize, tileSize, 0, 0);
      if (!tileset) throw new Error(`Failed to load tileset image for "${tilesetDef.key}"`);
      // Phaser 4: createLayer can return a GPU layer; we use the default CPU layer for arcade collisions.
      const layer = map.createLayer(0, tileset, 0, 0) as Phaser.Tilemaps.TilemapLayer | null;
      if (!layer) throw new Error('Failed to create ground layer');
      layer.setCollisionByExclusion([-1]);
      layer.setDepth(0);
      return layer;
    }

    const group = this.physics.add.staticGroup();
    const half = tileSize / 2;
    for (let x = 0; x < MAP_COLS; x++) {
      group.create(x * tileSize + half, GROUND_ROW * tileSize + half, tilesetDef.groundTile.key);
      for (let y = GROUND_ROW + 1; y < MAP_ROWS; y++) {
        group.create(x * tileSize + half, y * tileSize + half, tilesetDef.fillTile.key);
      }
    }
    for (const [x0, x1, row] of platforms) {
      for (let x = x0; x <= x1; x++) {
        group.create(x * tileSize + half, row * tileSize + half, tilesetDef.groundTile.key);
      }
    }
    return group;
  }

  private spawnEnemies(
    spawnPoints: EnemySpawnPoint[],
    enemyIds: string[],
    tileSize: number,
    groundCollider: GroundCollider,
  ): void {
    for (const point of spawnPoints) {
      const candidates = getEnemiesByTier(point.tier).filter((e) => enemyIds.includes(e.id));
      if (candidates.length === 0) continue;
      const def = Phaser.Math.RND.pick(candidates);
      const x = point.col * tileSize;
      const y = tileSize * (point.row - 4);
      const patrolRangePx = point.patrolRangeCols * tileSize;

      const enemy = new Enemy(this, x, y, def, patrolRangePx);
      enemy.setDepth(2);
      enemy.onDealDamage = (amount) => this.player.takeDamage(amount);
      this.physics.add.collider(enemy, groundCollider);
      this.physics.add.collider(enemy, this.player);
      this.enemies.push(enemy);
    }
  }

  private createBoss(tileSize: number, groundCollider: GroundCollider): void {
    const def = getBossDef(this.level.bossId);
    const col = MAP_COLS - TREASURE_ZONE_COLS - 3;
    const boss = new Boss(this, col * tileSize, tileSize * (GROUND_ROW - 4), def);
    boss.setDepth(2);
    boss.onDealDamage = (amount) => this.player.takeDamage(amount);
    boss.onHealthChange = (hp, max) => this.updateBossHealthBar(hp, max);
    boss.onDefeated = () => {
      this.bossDefeated = true;
      this.bossHealthBar?.setVisible(false);
      this.bossNameText?.setVisible(false);
    };

    this.physics.add.collider(boss, groundCollider);
    this.physics.add.collider(boss, this.player);
    this.boss = boss;
  }

  private checkBossProximity(): void {
    if (!this.boss || this.bossTriggered) return;
    const dist = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      this.boss.x,
      this.boss.y,
    );
    if (dist <= BOSS_TRIGGER_DISTANCE) {
      this.bossTriggered = true;
      this.boss.activate();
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

  private handlePlayerAttack(): void {
    const facingRight = !this.player.flipX;

    for (const enemy of this.enemies) {
      if (!enemy.active) continue;
      const dx = enemy.x - this.player.x;
      if (Math.abs(dx) > PLAYER_ATTACK_RANGE) continue;
      if (Math.abs(enemy.y - this.player.y) > 40) continue;
      if ((facingRight && dx < 0) || (!facingRight && dx > 0)) continue;
      enemy.takeDamage(PLAYER_ATTACK_DAMAGE);
    }

    if (this.boss?.active && this.boss.isActive) {
      const dx = this.boss.x - this.player.x;
      const inRange = Math.abs(dx) <= PLAYER_ATTACK_RANGE && Math.abs(this.boss.y - this.player.y) <= 50;
      const facingBoss = !((facingRight && dx < 0) || (!facingRight && dx > 0));
      if (inRange && facingBoss) {
        this.boss.takeDamage(PLAYER_ATTACK_DAMAGE);
      }
    }
  }

  private createTreasure(tileSize: number): void {
    const treasureCol = MAP_COLS - TREASURE_ZONE_COLS / 2;
    const x = treasureCol * tileSize;
    const y = GROUND_ROW * tileSize;

    if (!this.anims.exists('treasure-open')) {
      this.anims.create({
        key: 'treasure-open',
        frames: this.anims.generateFrameNumbers(TREASURE_CHEST_KEY, {}),
        frameRate: 12,
        repeat: 0,
      });
    }

    const chest = this.add
      .sprite(x, y, TREASURE_CHEST_KEY, 0)
      .setOrigin(0.5, 1)
      .setDepth(1)
      .setScale(1.8);

    this.tweens.add({
      targets: chest,
      y: y - 6,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.treasureSprite = chest;
  }

  private checkTreasureProximity(): void {
    if (this.treasureCollected || !this.treasureSprite || !this.bossDefeated) return;
    const dist = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      this.treasureSprite.x,
      this.treasureSprite.y,
    );
    if (dist <= TREASURE_TRIGGER_DISTANCE) {
      this.handleTreasureReached();
    }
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

  private createParallaxBackground(tilesetId: string): void {
    const { width, height } = this.cameras.main;

    backgroundLayersFor(tilesetId).forEach((layerDef, i) => {
      const sprite = this.add
        .tileSprite(0, 0, width, height, layerDef.key)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(-100 + i);
      this.bgLayers.push({ sprite, factor: PARALLAX_FACTORS[i], textureKey: layerDef.key });
      this.fitBackgroundLayer(sprite, layerDef.key);
    });

    if (this.levelId === 'skills') {
      STRINGSTAR_LAYERS.forEach((layerDef, i) => {
        const sprite = this.add
          .tileSprite(0, 0, width, height, layerDef.key)
          .setOrigin(0, 0)
          .setScrollFactor(0)
          .setDepth(-95 + i);
        this.bgLayers.push({ sprite, factor: STRINGSTAR_FACTORS[i], textureKey: layerDef.key });
        this.fitBackgroundLayer(sprite, layerDef.key);
      });
    }
  }

  private fitBackgroundLayer(sprite: Phaser.GameObjects.TileSprite, textureKey: string): void {
    const source = this.textures.get(textureKey).getSourceImage();
    const scale = this.cameras.main.height / source.height;
    sprite.setTileScale(scale, scale);
  }

  private handleResize(): void {
    const width = this.scale.width;
    const height = this.scale.height;
    this.cameras.main.setSize(width, height);
    for (const layer of this.bgLayers) {
      layer.sprite.setSize(width, height);
      this.fitBackgroundLayer(layer.sprite, layer.textureKey);
    }
    this.bossHealthBar?.setX(width / 2);
    this.bossNameText?.setX(width / 2);
  }

  private scatterDecor(tileSize: number, mapWidthPx: number, platforms: Platform[]): void {
    const groundTopY = GROUND_ROW * tileSize;
    const playerSpawnClearance = tileSize * 4;
    const decorEnd = mapWidthPx - tileSize * TREASURE_ZONE_COLS;

    const groundPools =
      this.level.tileset === 'seaport'
        ? [SEAPORT_CARGO, SEAPORT_BOX, SEAPORT_FENCE, RPG_ITEMS]
        : [RPG_ITEMS];

    if (!this.anims.exists('coin-spin')) {
      this.anims.create({
        key: 'coin-spin',
        frames: this.anims.generateFrameNumbers(ROTATING_COIN_KEY, {}),
        frameRate: 8,
        repeat: -1,
      });
    }

    for (let x = playerSpawnClearance; x < decorEnd; ) {
      const pool = Phaser.Math.RND.pick(groundPools);
      const def = Phaser.Math.RND.pick(pool);
      this.add.image(x, groundTopY, def.key).setOrigin(0.5, 1).setDepth(1);
      x += Phaser.Math.Between(tileSize * 3, tileSize * 6);
    }

    const platformPool =
      this.level.tileset === 'seaport'
        ? [...SEAPORT_BOX, ...SEAPORT_FENCE, ...RPG_ITEMS]
        : RPG_ITEMS;

    for (const [x0, x1, row] of platforms) {
      if (Phaser.Math.Between(0, 2) === 0) continue;
      const midX = ((x0 + x1) / 2) * tileSize;
      const topY = row * tileSize;
      const def = Phaser.Math.RND.pick(platformPool);
      this.add.image(midX, topY, def.key).setOrigin(0.5, 1).setDepth(1);
    }

    for (let x = playerSpawnClearance; x < decorEnd; x += Phaser.Math.Between(tileSize * 9, tileSize * 14)) {
      this.add
        .sprite(x, groundTopY - tileSize * 0.6, ROTATING_COIN_KEY, 0)
        .setDepth(1)
        .setScale(2.5)
        .play('coin-spin');
    }
  }
}
