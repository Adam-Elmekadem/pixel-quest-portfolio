import { LEVELS } from '../config/levels';
import { isCompleted } from '../state/progress';

const LOCKED_SECTIONS = ['Projects', 'Contact'];

export class LevelSelectMenu {
  private readonly overlay: HTMLDivElement;
  private readonly panel: HTMLDivElement;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'pq-overlay';

    this.panel = document.createElement('div');
    this.panel.className = 'pq-panel';
    this.panel.style.maxWidth = '640px';
    this.panel.style.width = 'min(90vw, 640px)';

    this.overlay.appendChild(this.panel);
    document.body.appendChild(this.overlay);
  }

  show(onSelectLevel: (levelId: string) => void): void {
    const levelCards = LEVELS.map((level) => {
      const done = isCompleted(level.id);
      const unlocked = !level.requires || isCompleted(level.requires);

      if (!unlocked) {
        return `
          <div class="pq-level-card pq-locked">
            <span class="pq-level-card-name">${level.navLabel}</span>
            <span class="pq-level-card-status">🔒 Beat the previous level</span>
          </div>
        `;
      }

      return `
        <div class="pq-level-card" data-level-id="${level.id}">
          <span class="pq-level-card-name">${level.navLabel}</span>
          <span class="pq-level-card-status">${done ? '✓ Completed — Replay' : '▶ Play'}</span>
        </div>
      `;
    }).join('');

    const lockedCards = LOCKED_SECTIONS.map(
      (label) => `
        <div class="pq-level-card pq-locked">
          <span class="pq-level-card-name">${label}</span>
          <span class="pq-level-card-status">🔒 Coming Soon</span>
        </div>
      `,
    ).join('');

    this.panel.innerHTML = `
      <div class="pq-menu-title">Pixel Quest</div>
      <div class="pq-menu-subtitle">Choose a level to play</div>
      <div class="pq-level-grid">${levelCards}${lockedCards}</div>
    `;

    this.panel.querySelectorAll<HTMLDivElement>('.pq-level-card[data-level-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const levelId = card.dataset.levelId!;
        this.hide();
        onSelectLevel(levelId);
      });
    });

    this.overlay.classList.add('pq-visible');
  }

  hide(): void {
    this.overlay.classList.remove('pq-visible');
  }
}

export const levelSelectMenu = new LevelSelectMenu();
