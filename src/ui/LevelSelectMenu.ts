import { LEVELS } from '../config/levels';
import { isCompleted } from '../state/progress';

/** Indoor chapters (no enemies), opened by id in main.ts. */
const INDOOR = [
  { id: 'gallery', chapter: 4, name: 'The Gallery', blurb: 'EasyMouse, Vibera, OFFCHAT, Showcase and more.' },
  { id: 'studio', chapter: 5, name: 'Design Studio', blurb: 'Brand identities, kits, posters and art.' },
];
const CONTACT = { chapter: 6, name: 'Contact', blurb: 'The castle at the end of the village.' };

export interface ChapterBoardActions {
  onSelectLevel: (levelId: string) => void;
  onBack?: () => void;
}

/** The chapter board: every chapter is open from the start, nothing is locked behind a boss. */
export class LevelSelectMenu {
  private readonly overlay: HTMLDivElement;
  private readonly panel: HTMLDivElement;
  private actions?: ChapterBoardActions;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'pq-overlay';

    this.panel = document.createElement('div');
    this.panel.className = 'pq-panel';
    this.panel.style.maxWidth = '720px';
    this.panel.style.width = 'min(92vw, 720px)';

    this.overlay.appendChild(this.panel);
    document.body.appendChild(this.overlay);

    this.overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.actions?.onBack) {
        e.stopPropagation();
        this.hide();
        this.actions.onBack();
      }
    });
  }

  /** Accepts either a callback (older call sites) or the full actions object. */
  show(actions: ChapterBoardActions | ((levelId: string) => void)): void {
    this.actions = typeof actions === 'function' ? { onSelectLevel: actions } : actions;

    const cards = LEVELS.map((level) => {
      const done = isCompleted(level.id);
      return `
        <button class="pq-level-card" data-level-id="${level.id}">
          <span class="pq-level-card-num">Chapter ${level.chapter}${done ? ' · ✓ treasure found' : ''}</span>
          <span class="pq-level-card-name">${level.navLabel}</span>
          <span class="pq-level-card-status">${level.blurb}</span>
        </button>
      `;
    }).join('');

    const indoor = INDOOR.map(
      (c) => `
        <button class="pq-level-card" data-level-id="${c.id}">
          <span class="pq-level-card-num">Chapter ${c.chapter}</span>
          <span class="pq-level-card-name">${c.name}</span>
          <span class="pq-level-card-status">${c.blurb}</span>
        </button>
      `,
    ).join('');
    const upcoming = `
        <div class="pq-level-card pq-locked" aria-disabled="true">
          <span class="pq-level-card-num">Chapter ${CONTACT.chapter} · in the village</span>
          <span class="pq-level-card-name">${CONTACT.name}</span>
          <span class="pq-level-card-status">${CONTACT.blurb}</span>
        </div>
      `;

    this.panel.innerHTML = `
      <div class="pq-title">Choose a chapter</div>
      <p class="pq-menu-subtitle">Every chapter is open. Read the signs, find the treasure, or just explore.</p>
      <div class="pq-level-grid">${cards}${indoor}${upcoming}</div>
      ${this.actions.onBack ? '<div class="pq-btn-row"><button class="pq-btn pq-btn-secondary" data-action="back">Back</button></div>' : ''}
    `;

    this.panel.querySelectorAll<HTMLButtonElement>('.pq-level-card[data-level-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const levelId = card.dataset.levelId!;
        this.hide();
        this.actions?.onSelectLevel(levelId);
      });
    });
    this.panel.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      this.hide();
      this.actions?.onBack?.();
    });

    this.overlay.classList.add('pq-visible');
    this.panel.querySelector<HTMLButtonElement>('.pq-level-card[data-level-id]')?.focus();
  }

  hide(): void {
    this.overlay.classList.remove('pq-visible');
  }
}

export const levelSelectMenu = new LevelSelectMenu();
