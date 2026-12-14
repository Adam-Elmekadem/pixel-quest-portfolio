import { getSettings, updateSettings, type Difficulty } from '../state/settings';
import { LANG, LANGS, setLang, t, type Lang } from '../i18n';
import { CHARACTERS } from '../config/characters';
import { audio } from '../audio';

/** A simple parchment panel used for Options and Credits. */
class InfoPanel {
  protected readonly overlay: HTMLDivElement;
  protected readonly panel: HTMLDivElement;
  private onClose?: () => void;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'pq-overlay';
    this.panel = document.createElement('div');
    this.panel.className = 'pq-panel';
    this.panel.setAttribute('role', 'dialog');
    this.overlay.appendChild(this.panel);
    document.body.appendChild(this.overlay);
    this.overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        this.hide();
      }
    });
  }

  protected open(html: string, onClose?: () => void): void {
    this.onClose = onClose;
    this.panel.innerHTML = `${html}
      <div class="pq-btn-row"><button class="pq-btn" data-action="close">${t('common.back')}</button></div>`;
    this.panel.querySelector('[data-action="close"]')!.addEventListener('click', () => this.hide());
    this.overlay.classList.add('pq-visible');
    this.panel.querySelector<HTMLElement>('button')?.focus();
  }

  hide(): void {
    if (!this.overlay.classList.contains('pq-visible')) return;
    this.overlay.classList.remove('pq-visible');
    const done = this.onClose;
    this.onClose = undefined;
    done?.();
  }
}

type ToggleKey = 'sound' | 'assistMode' | 'reducedMotion';
const OPTIONS: Array<{ key: ToggleKey; label: string; hint: string }> = [
  { key: 'sound', label: t('opt.sound'), hint: t('opt.sound.hint') },
  { key: 'assistMode', label: t('opt.assist'), hint: t('opt.assist.hint') },
  { key: 'reducedMotion', label: t('opt.motion'), hint: t('opt.motion.hint') },
];

function languageRow(): string {
  const buttons = LANGS.map(
    (l) => `<button class="pq-choice" data-lang="${l.id}" aria-pressed="${l.id === LANG}" lang="${l.id}">${l.label}</button>`,
  ).join('');
  return `
    <div class="pq-option">
      <div><span class="pq-option-label">${t('opt.language')}</span><span class="pq-option-hint">${t('opt.language.hint')}</span></div>
      <div class="pq-choices">${buttons}</div>
    </div>`;
}

const DIFFICULTIES: Array<{ id: Difficulty; label: string; hint: string }> = [
  { id: 'story', label: t('diff.story'), hint: t('diff.story.hint') },
  { id: 'medium', label: t('diff.medium'), hint: t('diff.medium.hint') },
  { id: 'hard', label: t('diff.hard'), hint: t('diff.hard.hint') },
];

function difficultyRow(): string {
  const current = getSettings().difficulty;
  const buttons = DIFFICULTIES.map(
    (d) => `<button class="pq-choice" data-difficulty="${d.id}" aria-pressed="${d.id === current}" title="${d.hint}">${d.label}</button>`,
  ).join('');
  return `
    <div class="pq-option">
      <div><span class="pq-option-label">${t('opt.difficulty')}</span><span class="pq-option-hint">${t('opt.difficulty.hint')}</span></div>
      <div class="pq-choices">${buttons}</div>
    </div>`;
}

function heroRow(): string {
  const current = getSettings().hero;
  const buttons = CHARACTERS.map(
    (c) => `<button class="pq-choice pq-hero" data-hero="${c.id}" aria-pressed="${c.id === current}" title="${c.name}">
        <span class="pq-hero-sprite${c.preview ? ' pq-hero-portrait' : ''}" style="background-image:url('${c.preview ?? `assets/player/${c.folder}/${c.filePrefix}_idle.png`}')"></span>${c.name}
      </button>`,
  ).join('');
  return `
    <div class="pq-option">
      <div><span class="pq-option-label">${t('opt.hero')}</span><span class="pq-option-hint">${t('opt.hero.hint')}</span></div>
      <div class="pq-choices">${buttons}</div>
    </div>`;
}

class OptionsPanel extends InfoPanel {
  protected bindChoices(): void {
    this.panel.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => setLang(btn.dataset.lang as Lang));
    });
    this.panel.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateSettings({ difficulty: btn.dataset.difficulty as Difficulty });
        audio.sfx('ui-toggle');
        this.panel
          .querySelectorAll<HTMLButtonElement>('[data-difficulty]')
          .forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });
    this.panel.querySelectorAll<HTMLButtonElement>('[data-hero]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateSettings({ hero: btn.dataset.hero!, heroPicked: true });
        this.panel
          .querySelectorAll<HTMLButtonElement>('[data-hero]')
          .forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });
  }

  show(onClose?: () => void): void {
    const settings = getSettings();
    const rows = OPTIONS.map(
      (o) => `
      <div class="pq-option">
        <div><span class="pq-option-label">${o.label}</span><span class="pq-option-hint">${o.hint}</span></div>
        <button class="pq-toggle" data-key="${o.key}" aria-pressed="${settings[o.key]}">${settings[o.key] ? t('common.on') : t('common.off')}</button>
      </div>`,
    ).join('');
    this.open(`<div class="pq-title">${t('options.title')}</div>${languageRow()}${difficultyRow()}${heroRow()}${rows}`, onClose);
    this.bindChoices();

    this.panel.querySelectorAll<HTMLButtonElement>('.pq-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.key as ToggleKey;
        const next = !getSettings()[key];
        updateSettings({ [key]: next });
        audio.sfx('ui-toggle');
        btn.setAttribute('aria-pressed', String(next));
        btn.textContent = next ? t('common.on') : t('common.off');
      });
    });
  }
}

const CREDITS = [
  { what: t('credits.design'), who: 'Adam Elmekadem', href: 'https://github.com/Adam-Elmekadem' },
  { what: t('credits.engine'), who: 'Phaser 4 (MIT)', href: 'https://phaser.io' },
  { what: t('credits.font'), who: 'Pixelify Sans by Stefie Justprince (SIL OFL 1.1)', href: 'https://fontsource.org/fonts/pixelify-sans' },
  { what: t('credits.font'), who: 'Arabixel Adventure by ArabianDev (CC BY 4.0)', href: 'https://arabiandev.itch.io/arabixel-adventure-font' },
  { what: t('credits.chars'), who: 'CraftPix.net free packs', href: 'https://craftpix.net/freebies/' },
  { what: t('credits.village'), who: 'Tiny Swords by Pixel Frog', href: 'https://pixelfrog-assets.itch.io/tiny-swords' },
  { what: t('credits.forest'), who: 'Parallax Forest by ansimuz (CC0)', href: 'https://ansimuz.itch.io/parallax-forest' },
  { what: t('credits.tiles'), who: 'Woods Tileset by Karsiori (CC0)', href: 'https://karsiori.itch.io/woods-tileset-and-background' },
  { what: t('credits.tiles'), who: 'Cave Tileset by GrafxKid (CC0)', href: 'https://grafxkid.itch.io' },
  { what: t('credits.tiles'), who: 'Free Industrial Zone Tileset by CraftPix.net', href: 'https://free-game-assets.itch.io/free-industrial-zone-tileset-pixel-art' },
  { what: t('credits.chars'), who: 'Monsters Creatures Fantasy by LuizMelo (CC0)', href: 'https://luizmelo.itch.io/monsters-creatures-fantasy' },
  { what: t('credits.chars'), who: 'Bat, slime, biter, reaper and sand worm: pixel art by a friend of Adam', href: 'https://github.com/Adam-Elmekadem' },
  { what: t('credits.chars'), who: 'NightBorne Warrior and Necromancer by CreativeKind', href: 'https://creativekind.itch.io' },
  { what: t('credits.avatar'), who: 'Ozzbit Games (free hero template)', href: 'https://ozzbit-games.itch.io' },
  { what: t('credits.shadow'), who: 'Martial Hero by LuizMelo (CC0)', href: 'https://luizmelo.itch.io/martial-hero' },
  { what: t('credits.chars'), who: 'Martial Hero 2 (CC0) and Wizard Pack by LuizMelo', href: 'https://luizmelo.itch.io' },
  { what: t('credits.chars'), who: 'Bringer of Death by Clembod', href: 'https://clembod.itch.io' },
  { what: t('credits.music'), who: 'Music Loop Bundle by Abstraction (CC0)', href: 'https://tallbeard.itch.io/music-loop-bundle' },
  { what: t('credits.sfx'), who: 'Impact and Interface Sounds by Kenney (CC0)', href: 'https://kenney.nl/assets/category:Audio' },
];

class CreditsPanel extends InfoPanel {
  show(onClose?: () => void): void {
    const rows = CREDITS.map(
      (c) => `<div class="pq-option"><div><span class="pq-option-label">${c.what}</span>
        <span class="pq-option-hint"><a href="${c.href}" target="_blank" rel="noopener noreferrer">${c.who}</a></span></div></div>`,
    ).join('');
    this.open(`<div class="pq-title">${t('credits.title')}</div>${rows}`, onClose);
  }
}

/** Asked once, the first time Play or a chapter is started. */
class DifficultyPanel extends InfoPanel {
  show(onChosen: () => void, onCancel?: () => void): void {
    let chosen = false;
    const cards = DIFFICULTIES.map(
      (d) => `<button class="pq-diff-card" data-pick="${d.id}">
        <span class="pq-diff-name">${d.label}</span><span class="pq-diff-hint">${d.hint}</span></button>`,
    ).join('');
    this.open(
      `<div class="pq-title">${t('diff.title')}</div><div class="pq-diff-cards">${cards}</div>
       <p class="pq-option-hint">${t('diff.later')}</p>`,
      () => {
        if (!chosen) onCancel?.();
      },
    );
    this.panel.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateSettings({ difficulty: btn.dataset.pick as Difficulty });
        audio.sfx('ui-open');
        chosen = true;
        this.hide();
        onChosen();
      });
    });
    this.panel.querySelector<HTMLButtonElement>('[data-pick="medium"]')?.focus();
  }
}

export const optionsPanel = new OptionsPanel();
export const difficultyPanel = new DifficultyPanel();
export const creditsPanel = new CreditsPanel();
