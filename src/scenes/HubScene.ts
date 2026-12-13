import Phaser from 'phaser';
import { CHARACTERS, DEFAULT_CHARACTER_ID } from '../config/characters';
import {
  HUB_ASSET_DIR,
  HUB_BUILDINGS,
  HUB_IMAGES,
  HUB_SHEETS,
  HUB_WIDTH,
  WOODS_FRAMES,
  type HubBuilding,
} from '../config/hub';
import { Player } from '../entities/Player';
import { PROFILE, PROJECTS } from '../content';
import { isCompleted } from '../state/progress';
import { getSettings } from '../state/settings';
import { dialogueBox, type DialogueLine } from '../ui/DialogueBox';
import { placeDesignTreasures } from '../entities/DesignTreasures';
import { treasureCounter } from '../ui/TreasureCounter';

const PIXEL_FONT = 'Pixelify Sans, monospace';
const GROUND_DEPTH_PX = 64;
const INTERACT_RANGE = 56;
const VILLAGER_X = 250;

/** fraction of each building image's height where its walls meet the ground (transparent padding below) */
const BUILDING_FOOT: Record<string, number> = {
  'house-about': 173 / 192,
  'house-experience': 178 / 192,
  'house-skills': 172 / 192,
  'house-gallery': 245 / 256,
  'house-design': 230 / 256,
  'house-contact': 249 / 256,
};

const PARALLAX = [
  { key: 'forest-back', factor: 0.08 },
  { key: 'forest-middle', factor: 0.22 },
  { key: 'forest-front', factor: 0.4 },
];

/** decoration placement along the village path */
const TREES: Array<[x: number, sheet: 'tree-1' | 'tree-2', scale: number]> = [
  [60, 'tree-2', 0.8],
  [360, 'tree-1', 0.7],
  [710, 'tree-2', 0.75],
  [1090, 'tree-1', 0.7],
  [1480, 'tree-2', 0.8],
  [1560, 'tree-1', 0.6],
  [1930, 'tree-1', 0.75],
  [2330, 'tree-2', 0.8],
  [2860, 'tree-1', 0.75],
];
const BUSHES = [180, 640, 1010, 1400, 1860, 2260, 2800];
const SHEEP: Array<[x: number, flip: boolean]> = [
  [1590, false],
  [1640, true],
  [2420, false],
];
const FRONT_DECOR: Array<[x: number, key: string]> = [
  [120, 'grass-1'],
  [300, 'bush-front-1'],
  [610, 'mushroom'],
  [780, 'grass-2'],
  [1160, 'bush-front-2'],
  [1350, 'grass-1'],
  [1620, 'rock'],
  [1990, 'bush-front-1'],
  [2200, 'grass-2'],
  [2480, 'mushroom'],
  [2760, 'bush-front-2'],
];

interface Interactable {
  x: number;
  y: number;
  verb: string;
  run: () => void;
}

/**
 * The village hub: walk left to right past one building per chapter.
 * E at a door enters the chapter; buildings for upcoming chapters describe what is coming.
 */
export class HubScene extends Phaser.Scene {
  private player!: Player;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private interactKey!: Phaser.Input.Keyboard.Key;
  private escKey!: Phaser.Input.Keyboard.Key;
  private layers: Array<{ sprite: Phaser.GameObjects.TileSprite; factor: number; scale: number }> = [];
  private interactables: Interactable[] = [];
  private prompt!: Phaser.GameObjects.Text;
  private groundY = 0;

  constructor() {
    super('Hub');
  }

  preload(): void {
    for (const key of HUB_IMAGES) {
      if (!this.textures.exists(key)) this.load.image(key, `${HUB_ASSET_DIR}/${key}.png`);
    }
    for (const [key, frameWidth, frameHeight] of HUB_SHEETS) {
      if (!this.textures.exists(key)) {
        this.load.spritesheet(key, `${HUB_ASSET_DIR}/${key}.png`, { frameWidth, frameHeight });
      }
    }
  }

  create(data: { from?: string; x?: number } = {}): void {
    const { width, height } = this.scale;
    this.groundY = height - GROUND_DEPTH_PX;
    this.layers = [];
    this.interactables = [];

    this.createAnimations();
    this.createBackground(width, height);
    const ground = this.createGround(height);
    this.createDecor();
    this.createBuildings();
    this.createVillager();
    this.createFrontDecor();

    const character = CHARACTERS.find((c) => c.id === DEFAULT_CHARACTER_ID)!;
    const from = data.from
      ? HUB_BUILDINGS.find((b) => b.levelId === data.from || b.interior === data.from)
      : undefined;
    const startX = data.x ?? (from ? from.x + 50 : 110);
    this.player = new Player(this, startX, this.groundY - 40, character);
    this.player.setDepth(5);
    this.physics.add.collider(this.player, ground);

    // design treasures: one above a bush (jump), one between houses, one at the far end
    placeDesignTreasures(
      this,
      'hub',
      [
        { x: 1010, y: this.groundY - 80 },
        { x: 1500, y: this.groundY - 30 },
        { x: HUB_WIDTH - 60, y: this.groundY - 70 },
      ],
      () => this.player,
    );
    treasureCounter.show();

    this.physics.world.setBounds(0, 0, HUB_WIDTH, height);
    this.cameras.main.setBounds(0, 0, HUB_WIDTH, height);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

    this.prompt = this.add
      .text(0, 0, '', {
        fontFamily: PIXEL_FONT,
        fontSize: '14px',
        color: '#3a2717',
        backgroundColor: '#f2e2c0',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(20)
      .setVisible(false);

    this.add
      .text(16, 16, 'The Village · walk right and press E at a door', {
        fontFamily: PIXEL_FONT,
        fontSize: '18px',
        color: '#fff3dc',
        stroke: '#2a1a10',
        strokeThickness: 4,
      })
      .setScrollFactor(0)
      .setDepth(30);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.interactKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.escKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    if (!localStorage.getItem('pixelquest:intro:hub')) {
      localStorage.setItem('pixelquest:intro:hub', '1');
      this.time.delayedCall(500, () => this.openDialogue(this.villagerLines()));
    }

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      treasureCounter.hide();
    });
  }

  update(): void {
    if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
      this.game.events.emit('pq:title');
      return;
    }

    this.player.update(this.cursors);

    const scrollX = this.cameras.main.scrollX;
    for (const { sprite, factor, scale } of this.layers) {
      sprite.tilePositionX = (scrollX * factor) / scale;
    }

    const near = this.interactables.find(
      (it) => Math.abs(it.x - this.player.x) < INTERACT_RANGE,
    );
    if (!near) {
      this.prompt.setVisible(false);
      return;
    }
    this.prompt.setText(`E  ${near.verb}`).setPosition(near.x, near.y).setVisible(true);
    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) near.run();
  }

  private createAnimations(): void {
    const loops: Array<[key: string, rate: number]> = [
      ['tree-1', 6],
      ['tree-2', 6],
      ['bush', 6],
      ['sheep-idle', 6],
      ['villager-idle', 8],
    ];
    for (const [key, frameRate] of loops) {
      if (this.anims.exists(key)) continue;
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(key, {}), frameRate, repeat: -1 });
    }
  }

  private animated(sprite: Phaser.GameObjects.Sprite, key: string): Phaser.GameObjects.Sprite {
    if (getSettings().reducedMotion) return sprite;
    sprite.play({ key, startFrame: Phaser.Math.Between(0, 3) });
    return sprite;
  }

  private createBackground(width: number, height: number): void {
    // sky colour behind the layers, sampled from the forest art
    this.add.rectangle(0, 0, width, height, 0x3a1e1a).setOrigin(0).setScrollFactor(0).setDepth(-10);
    PARALLAX.forEach(({ key, factor }, i) => {
      const source = this.textures.get(key).getSourceImage() as HTMLImageElement;
      const scale = (height - GROUND_DEPTH_PX + 40) / source.height;
      const sprite = this.add
        .tileSprite(0, 0, width / scale + 2, source.height, key)
        .setOrigin(0)
        .setScale(scale)
        .setScrollFactor(0)
        .setDepth(-9 + i);
      this.layers.push({ sprite, factor, scale });
    });
  }

  private createGround(height: number): Phaser.GameObjects.Rectangle {
    this.add
      .tileSprite(0, this.groundY, HUB_WIDTH, 32, 'woods-tiles', WOODS_FRAMES.grassMid)
      .setOrigin(0)
      .setDepth(3);
    this.add
      .tileSprite(0, this.groundY + 32, HUB_WIDTH, height - this.groundY, 'woods-tiles', WOODS_FRAMES.dirt)
      .setOrigin(0)
      .setDepth(3);
    const collider = this.add
      .rectangle(0, this.groundY + 6, HUB_WIDTH, height, 0, 0)
      .setOrigin(0);
    this.physics.add.existing(collider, true);
    return collider;
  }

  private createDecor(): void {
    const ground = this.groundY + 8;
    for (const [x, sheet, scale] of TREES) {
      // tree frames have ~15px of transparent padding under the trunk
      this.animated(this.add.sprite(x, ground + 12 * scale, sheet).setOrigin(0.5, 1).setScale(scale).setDepth(1), sheet);
    }
    for (const x of BUSHES) {
      this.animated(this.add.sprite(x, ground + 40 * 0.7, 'bush').setOrigin(0.5, 1).setScale(0.7).setDepth(2), 'bush');
    }
    for (const [x, flip] of SHEEP) {
      this.animated(
        this.add.sprite(x, ground + 40 * 0.6, 'sheep-idle').setOrigin(0.5, 1).setScale(0.6).setFlipX(flip).setDepth(4),
        'sheep-idle',
      );
    }
  }

  private createFrontDecor(): void {
    for (const [x, key] of FRONT_DECOR) {
      const scale = key === 'rock' ? 0.7 : 1;
      this.add
        .image(x, this.groundY + (key === 'rock' ? 10 : 6), key)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setDepth(6);
    }
  }

  private createBuildings(): void {
    for (const b of HUB_BUILDINGS) {
      const img = this.add
        .image(b.x, this.groundY + 8, b.key)
        .setOrigin(0.5, BUILDING_FOOT[b.key])
        .setScale(b.scale)
        .setDepth(2);
      const top = img.y - img.displayHeight * BUILDING_FOOT[b.key];

      const done = b.levelId && isCompleted(b.levelId) ? '  ✓' : '';
      const soon = !b.levelId && !b.special && !b.interior;
      this.add
        .text(b.x, top + 8, `${b.chapter} · ${b.name}${done}`, {
          fontFamily: PIXEL_FONT,
          fontSize: '15px',
          color: soon ? '#7a6a58' : '#3a2717',
          backgroundColor: soon ? '#e6d6b8' : '#f2e2c0',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5, 1)
        .setDepth(7);
      if (soon) {
        this.add
          .text(b.x, top + 10, 'coming soon', {
            fontFamily: PIXEL_FONT,
            fontSize: '11px',
            color: '#fff3dc',
            backgroundColor: '#b8442f',
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5, 0)
          .setDepth(7);
      }

      this.interactables.push({
        x: b.x,
        y: top - 20,
        verb: b.levelId || b.interior ? 'enter' : b.special ? 'knock' : 'look',
        run: () => this.useBuilding(b),
      });
    }
  }

  private createVillager(): void {
    const ground = this.groundY + 8;
    this.animated(
      this.add.sprite(VILLAGER_X, ground + 57 * 0.55, 'villager-idle').setOrigin(0.5, 1).setScale(0.55).setFlipX(true).setDepth(4),
      'villager-idle',
    );
    this.interactables.push({
      x: VILLAGER_X,
      y: ground - 50,
      verb: 'talk',
      run: () => this.openDialogue(this.villagerLines()),
    });
  }

  private villagerLines(): DialogueLine[] {
    const speaker = 'Villager';
    return [
      { speaker, text: `Welcome to ${PROFILE.name.split(' ')[0]}'s village! Every house here is a chapter of his story.` },
      { speaker, text: 'Walk right with the arrow keys and press E at a door to step inside. Up jumps, Esc goes back to the title.' },
      { speaker, text: 'No time to explore? The CV button at the top right has everything on one page.' },
    ];
  }

  private useBuilding(b: HubBuilding): void {
    if (b.levelId) {
      this.scene.start('Level', { levelId: b.levelId });
      return;
    }
    if (b.interior) {
      this.scene.start('Interior', { kind: b.interior });
      return;
    }
    if (b.special === 'contact') {
      this.openDialogue(this.contactLines());
      return;
    }
    const narrator = PROFILE.name.split(' ')[0];
    const lines: DialogueLine[] = [{ speaker: narrator, text: `Chapter ${b.chapter}, ${b.name}, is still being built. ${b.blurb}` }];
    if (b.key === 'house-gallery') {
      lines.push({
        speaker: narrator,
        text: `Inside soon: ${PROJECTS.map((p) => p.title).join(', ')}. For now they are on the "View portfolio" page.`,
      });
    }
    this.openDialogue(lines);
  }

  private contactLines(): DialogueLine[] {
    const narrator = PROFILE.name.split(' ')[0];
    const contact = PROFILE.contact
      .map((c) => `${c.label}: ${c.href.replace(/^mailto:/, '').replace(/^https?:\/\//, '')}`)
      .join('  ·  ');
    return [
      { speaker: narrator, text: "You made it to the end of the village. I'm open to full-stack roles and freelance projects." },
      { speaker: narrator, text: contact },
      { speaker: narrator, text: 'The Contact button at the top right opens your email app, and CV downloads my one-page CV. Thanks for visiting!' },
    ];
  }

  private openDialogue(lines: DialogueLine[]): void {
    if (dialogueBox.isOpen) return;
    this.scene.pause();
    void dialogueBox.say(lines).then(() => {
      this.input.keyboard?.resetKeys();
      this.scene.resume();
    });
  }

  private handleResize(): void {
    this.scene.restart({ x: this.player?.x });
  }
}
