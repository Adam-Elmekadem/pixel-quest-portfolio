import { LEVELS } from '../config/levels';
import { isCompleted } from '../state/progress';
import { t } from '../i18n';

/** Indoor chapters (no enemies), opened by id in main.ts. */
const INDOOR = [
  { id: 'gallery', chapter: 4, name: t('ch.gallery'), blurb: t('ch.gallery.blurb') },
  { id: 'studio', chapter: 5, name: t('ch.studio'), blurb: t('ch.studio.blurb') },
];
const CONTACT = { chapter: 6, name: t('ch.contact'), blurb: t('ch.contact.blurb') };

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
          <span class="pq-level-card-num">${t('ch.label', { n: level.chapter })}${done ? ` · ${t('board.done')}` : ''}</span>
          <span class="pq-level-card-name">${level.navLabel}</span>
          <span class="pq-level-card-status">${level.blurb}</span>
        </button>
      `;
    }).join('');

    const indoor = INDOOR.map(
      (c) => `
        <button class="pq-level-card" data-level-id="${c.id}">
          <span class="pq-level-card-num">${t('ch.label', { n: c.chapter })}</span>
          <span class="pq-level-card-name">${c.name}</span>
          <span class="pq-level-card-status">${c.blurb}</span>
        </button>
      `,
    ).join('');
    const upcoming = `
        <div class="pq-level-card pq-locked" aria-disabled="true">
          <span class="pq-level-card-num">${t('ch.label', { n: CONTACT.chapter })} · ${t('board.inVillage')}</span>
          <span class="pq-level-card-name">${CONTACT.name}</span>
          <span class="pq-level-card-status">${CONTACT.blurb}</span>
        </div>
      `;

    this.panel.innerHTML = `
      <div class="pq-title">${t('board.title')}</div>
      <p class="pq-menu-subtitle">${t('board.subtitle')}</p>
      <div class="pq-level-grid">${cards}${indoor}${upcoming}</div>
      ${this.actions.onBack ? `<div class="pq-btn-row"><button class="pq-btn pq-btn-secondary" data-action="back">${t('common.back')}</button></div>` : ''}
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
