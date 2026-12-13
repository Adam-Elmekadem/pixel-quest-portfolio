import Phaser from 'phaser';
import { CHARACTERS, DEFAULT_CHARACTER_ID } from '../config/characters';
import { DESIGNS, PROFILE, PROJECTS, type DesignPiece, type Project } from '../content';
import { Player } from '../entities/Player';
import { placeDesignTreasures } from '../entities/DesignTreasures';
import { getFoundDesigns, isDesignFound, TREASURE_TOTAL } from '../state/designs';
import { dialogueBox, type DialogueLine } from '../ui/DialogueBox';
import { exhibitPanel } from '../ui/ExhibitPanel';
import { treasureCounter } from '../ui/TreasureCounter';

export type InteriorKind = 'gallery' | 'studio';

const PIXEL_FONT = 'Pixelify Sans, monospace';
const FLOOR_PX = 64;
const DOOR_X = 70;
const INTERACT_RANGE = 40;
const NARRATOR = PROFILE.name.split(' ')[0];

const META: Record<InteriorKind, { chapter: number; name: string; intro: string[] }> = {
  gallery: {
    chapter: 4,
    name: 'The Gallery',
    intro: [
      'Welcome to the Gallery. Each frame on the wall is a project I built.',
      'Stand in front of a frame and press E to see what it does, the stack and the code. The door on the left leads back to the village.',
    ],
  },
  studio: {
    chapter: 5,
    name: 'Design Studio',
    intro: [
      'This is my Design Studio: brand identities, football kits, match-day posters and art.',
      `Ten pieces are design treasures hidden around the village and the chapters. Frames with a "?" are still out there. Press E at a frame to look closer.`,
    ],
  },
};

interface Spot {
  x: number;
  y: number;
  verb: string;
  run: () => void;
}

function say(...texts: string[]): DialogueLine[] {
  return texts.map((text) => ({ speaker: NARRATOR, text }));
}

/**
 * Calm indoor chapters: a long hall with framed exhibits on the wall.
 * Gallery = projects, Design Studio = design pieces (treasures unlock as they are found).
 */
export class InteriorScene extends Phaser.Scene {
  private kind: InteriorKind = 'gallery';
  private player!: Player;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private nearSpot?: Spot;
  private spots: Spot[] = [];
  private prompt!: Phaser.GameObjects.Text;
  private floorY = 0;
  private hallWidth = 0;

  constructor() {
    super('Interior');
  }

  preload(): void {
    for (const piece of DESIGNS.pieces) {
      const key = `design-${piece.id}`;
      if (!this.textures.exists(key)) this.load.image(key, piece.thumb);
    }
  }

  create(data: { kind?: InteriorKind; x?: number }): void {
    this.kind = data.kind ?? 'gallery';
    this.spots = [];
    const { width, height } = this.scale;
    this.floorY = height - FLOOR_PX;

    const exhibitsWidth =
      this.kind === 'gallery' ? 200 + PROJECTS.length * 300 : 200 + DESIGNS.pieces.length * 78 + DESIGNS.collections.length * 120;
    this.hallWidth = Math.max(width, exhibitsWidth + 260);

    this.drawHall(height);
    this.createDoor();
    if (this.kind === 'gallery') this.createProjectFrames();
    else this.createDesignFrames();

    const character = CHARACTERS.find((c) => c.id === DEFAULT_CHARACTER_ID)!;
    this.player = new Player(this, data.x ?? DOOR_X + 60, this.floorY - 40, character);
    this.player.setDepth(10);
    const floor = this.add.rectangle(0, this.floorY + 4, this.hallWidth, FLOOR_PX, 0, 0).setOrigin(0);
    this.physics.add.existing(floor, true);
    this.physics.add.collider(this.player, floor);

    this.physics.world.setBounds(0, 0, this.hallWidth, height);
    this.cameras.main.setBounds(0, 0, this.hallWidth, height);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

    if (this.kind === 'gallery') {
      placeDesignTreasures(this, 'gallery', [{ x: this.hallWidth - 140, y: this.floorY - 80 }], () => this.player);
    }

    const meta = META[this.kind];
    this.add
      .text(16, 16, `Chapter ${meta.chapter} · ${meta.name}`, {
        fontFamily: PIXEL_FONT,
        fontSize: '18px',
        color: '#fff3dc',
        stroke: '#2a1a10',
        strokeThickness: 4,
      })
      .setScrollFactor(0)
      .setDepth(30);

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

    this.cursors = this.input.keyboard!.createCursorKeys();
    // plain DOM keys; open panels and dialogues swallow their own Esc/E (stopImmediatePropagation)
    window.addEventListener('keydown', this.onKeyDown);

    treasureCounter.show();
    const introKey = `pixelquest:intro:${this.kind}`;
    if (!localStorage.getItem(introKey)) {
      localStorage.setItem(introKey, '1');
      this.time.delayedCall(400, () => this.openDialogue(say(...meta.intro)));
    }

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      window.removeEventListener('keydown', this.onKeyDown);
      treasureCounter.hide();
    });
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat || !this.scene.isActive()) return;
    if (dialogueBox.isOpen || exhibitPanel.isOpen) return;
    if (e.key === 'Escape') this.leave();
    else if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E' || e.key === 'Enter') this.nearSpot?.run();
  };

  update(): void {
    this.player.update(this.cursors);

    let near: Spot | undefined;
    let best = INTERACT_RANGE;
    for (const spot of this.spots) {
      const d = Math.abs(spot.x - this.player.x);
      if (d < best) {
        best = d;
        near = spot;
      }
    }
    this.nearSpot = near;
    if (!near) {
      this.prompt.setVisible(false);
      return;
    }
    this.prompt.setText(`E  ${near.verb}`).setPosition(near.x, near.y).setVisible(true);
  }

  private leave(): void {
    this.scene.start('Hub', { from: this.kind });
  }

  // ---------- room ----------

  private drawHall(height: number): void {
    const w = this.hallWidth;
    const wallTop = 0;
    // plaster wall with a warm gradient feel: three bands
    this.add.rectangle(0, wallTop, w, this.floorY, 0x4a2f22).setOrigin(0).setDepth(-10);
    this.add.rectangle(0, this.floorY - 150, w, 150, 0x3b2419).setOrigin(0).setDepth(-9);
    this.add.rectangle(0, this.floorY - 154, w, 6, 0x8a5a34).setOrigin(0).setDepth(-8); // chair rail
    // beams and pillars
    this.add.rectangle(0, 0, w, 26, 0x2e1c12).setOrigin(0).setDepth(-7);
    for (let x = 0; x < w; x += 420) {
      this.add.rectangle(x, 0, 22, this.floorY, 0x2e1c12).setOrigin(0).setDepth(-7);
      this.add.rectangle(x + 4, 0, 4, this.floorY, 0x5a3720).setOrigin(0).setDepth(-7);
      // hanging lamp between pillars
      const lx = x + 210;
      this.add.rectangle(lx, 26, 2, 46, 0x1a120b).setOrigin(0.5, 0).setDepth(-6);
      this.add.circle(lx, 78, 70, 0xffc46b, 0.08).setDepth(-6);
      this.add.rectangle(lx, 72, 18, 12, 0xffd88a).setDepth(-6);
    }
    // wooden floor planks
    if (!this.textures.exists('pq-planks')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x6b4226).fillRect(0, 0, 64, 32);
      g.fillStyle(0x7d4f2c).fillRect(0, 0, 64, 3);
      g.fillStyle(0x4a2c18).fillRect(0, 15, 64, 2).fillRect(31, 0, 2, 15).fillRect(10, 17, 2, 15).fillRect(52, 17, 2, 15);
      g.generateTexture('pq-planks', 64, 32);
      g.destroy();
    }
    this.add.tileSprite(0, this.floorY, w, height - this.floorY, 'pq-planks').setOrigin(0).setDepth(-5);
    this.add.rectangle(0, this.floorY, w, 4, 0x2e1c12).setOrigin(0).setDepth(-5);
  }

  private createDoor(): void {
    const g = this.add.graphics().setDepth(-4);
    g.fillStyle(0x1a120b).fillRect(DOOR_X - 30, this.floorY - 96, 60, 96);
    g.fillStyle(0x6b4226).fillRect(DOOR_X - 26, this.floorY - 92, 52, 92);
    g.fillStyle(0x4a2c18).fillRect(DOOR_X - 1, this.floorY - 92, 2, 92);
    g.fillStyle(0xe8b04a).fillRect(DOOR_X + 14, this.floorY - 48, 5, 5);
    this.add
      .text(DOOR_X, this.floorY - 104, 'Village', { fontFamily: PIXEL_FONT, fontSize: '13px', color: '#f2e2c0' })
      .setOrigin(0.5, 1)
      .setDepth(-4);
    this.spots.push({ x: DOOR_X, y: this.floorY - 120, verb: 'leave', run: () => this.leave() });
  }

  /** A wooden frame with a parchment canvas behind an exhibit. */
  private frame(x: number, y: number, w: number, h: number, depth = 1): void {
    this.add.rectangle(x, y + 6, w + 16, h + 16, 0x000000, 0.3).setDepth(depth);
    this.add.rectangle(x, y, w + 16, h + 16, 0x2e1c12).setDepth(depth);
    this.add.rectangle(x, y, w + 10, h + 10, 0x8a5a34).setDepth(depth);
    this.add.rectangle(x, y, w + 4, h + 4, 0x2e1c12).setDepth(depth);
  }

  /** Clicking or tapping an exhibit works like pressing E in front of it. */
  private clickable(x: number, y: number, w: number, h: number, run: () => void): void {
    this.add
      .zone(x, y, w + 16, h + 16)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (!dialogueBox.isOpen && !exhibitPanel.isOpen) run();
      });
  }

  private plaque(x: number, y: number, text: string, muted = false): void {
    this.add
      .text(x, y, text, {
        fontFamily: PIXEL_FONT,
        fontSize: '13px',
        color: muted ? '#7a6a58' : '#3a2717',
        backgroundColor: muted ? '#d9c7a4' : '#f2e2c0',
        padding: { x: 6, y: 3 },
        align: 'center',
      })
      .setOrigin(0.5, 0)
      .setDepth(3);
  }

  // ---------- gallery ----------

  private createProjectFrames(): void {
    PROJECTS.forEach((project, i) => {
      const x = 260 + i * 300;
      const y = this.floorY - 220;
      const w = 210;
      const h = 150;
      this.frame(x, y, w, h);
      this.add.rectangle(x, y, w, h, 0xf2e2c0).setDepth(2);
      this.add
        .text(x, y - 50, project.title, {
          fontFamily: PIXEL_FONT,
          fontSize: '24px',
          color: '#8e2f27',
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(3);
      this.add
        .text(x, y - 22, `${project.year} · ${project.role}`, {
          fontFamily: PIXEL_FONT,
          fontSize: '11px',
          color: '#6e5236',
          align: 'center',
          wordWrap: { width: w - 16 },
        })
        .setOrigin(0.5, 0)
        .setDepth(3);
      this.add
        .text(x, y + 14, project.stack.slice(0, 4).join(' · '), {
          fontFamily: PIXEL_FONT,
          fontSize: '12px',
          color: '#2f6f6a',
          align: 'center',
          wordWrap: { width: w - 20 },
        })
        .setOrigin(0.5, 0)
        .setDepth(3);
      this.plaque(x, y + h / 2 + 18, project.featured ? 'Featured project' : 'Project');
      this.spots.push({ x, y: this.floorY - 70, verb: 'view', run: () => this.showProject(project) });
      this.clickable(x, y, w, h, () => this.showProject(project));
    });
  }

  private showProject(project: Project): void {
    this.scene.pause();
    exhibitPanel.showProject(project, () => this.resumeFromPanel());
  }

  // ---------- design studio ----------

  private createDesignFrames(): void {
    let x = 220;
    for (const collection of DESIGNS.collections) {
      const pieces = DESIGNS.pieces.filter((p) => p.collection === collection.id);
      // section sign
      this.add
        .text(x, Math.max(44, this.floorY - 410), collection.title, {
          fontFamily: PIXEL_FONT,
          fontSize: '16px',
          color: '#fff3dc',
          backgroundColor: '#c0453a',
          padding: { x: 10, y: 5 },
        })
        .setOrigin(0, 0)
        .setDepth(3);
      x += 40;
      pieces.forEach((piece, i) => {
        const top = i % 2 === 0;
        const y = top ? this.floorY - 290 : this.floorY - 140;
        this.designFrame(piece, x, y);
        x += 78;
      });
      x += 120;
    }
  }

  private designFrame(piece: DesignPiece, x: number, y: number): void {
    const max = 104;
    const ratio = piece.w / piece.h;
    const w = ratio >= 1 ? max : Math.round(max * ratio);
    const h = ratio >= 1 ? Math.round(max / ratio) : max;
    this.frame(x, y, w, h);
    const locked = piece.treasure && !isDesignFound(piece.id);
    if (locked) {
      this.add.rectangle(x, y, w, h, 0x2a1a10).setDepth(2);
      this.add
        .text(x, y, '?', { fontFamily: PIXEL_FONT, fontSize: '40px', color: '#e8b04a' })
        .setOrigin(0.5)
        .setDepth(3);
    } else {
      this.add.image(x, y, `design-${piece.id}`).setDisplaySize(w, h).setDepth(2);
      if (piece.treasure) {
        this.add.circle(x + w / 2 + 2, y - h / 2 - 2, 7, 0xe8b04a).setStrokeStyle(2, 0x5a3a12).setDepth(4);
      }
    }
    const run = () => (locked ? this.lockedMessage() : this.showDesign(piece));
    this.spots.push({ x, y: y - h / 2 - 14, verb: locked ? 'inspect' : 'view', run });
    this.clickable(x, y, w, h, run);
  }

  private showDesign(piece: DesignPiece): void {
    const visible = DESIGNS.pieces.filter((p) => !p.treasure || isDesignFound(p.id));
    this.scene.pause();
    exhibitPanel.showDesign(piece, visible, () => this.resumeFromPanel());
  }

  private lockedMessage(): void {
    this.openDialogue(
      say(
        `This frame is waiting for a design treasure. You have found ${getFoundDesigns().length} of ${TREASURE_TOTAL}.`,
        'Look for small golden frames floating in the village, in each chapter and in the Gallery. Some need a jump.',
      ),
    );
  }

  // ---------- shared ----------

  private resumeFromPanel(): void {
    this.input.keyboard?.resetKeys();
    this.scene.resume();
  }

  private openDialogue(lines: DialogueLine[]): void {
    if (dialogueBox.isOpen) return;
    this.scene.pause();
    void dialogueBox.say(lines).then(() => this.resumeFromPanel());
  }

  private handleResize(): void {
    this.scene.restart({ kind: this.kind, x: this.player?.x });
  }
}
