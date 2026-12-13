import { t } from '../i18n';
import { audio } from '../audio';

export interface PauseMenuActions {
  onResume: () => void;
  onRestart: () => void;
  onLevelSelect: () => void;
}

export class PauseMenu {
  private readonly overlay: HTMLDivElement;
  private readonly panel: HTMLDivElement;
  private actions?: PauseMenuActions;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'pq-overlay';

    this.panel = document.createElement('div');
    this.panel.className = 'pq-panel';
    this.panel.innerHTML = `
      <div class="pq-title">${t('pause.title')}</div>
      <div class="pq-btn-row" style="flex-direction: column;">
        <button class="pq-btn" data-action="resume">${t('pause.resume')}</button>
        <button class="pq-btn pq-btn-secondary" data-action="restart">${t('pause.restart')}</button>
        <button class="pq-btn pq-btn-secondary" data-action="levels">${t('pause.village')}</button>
      </div>
    `;

    this.overlay.appendChild(this.panel);
    document.body.appendChild(this.overlay);

    this.panel.querySelector('[data-action="resume"]')!.addEventListener('click', () => {
      this.hide();
      this.actions?.onResume();
    });
    this.panel.querySelector('[data-action="restart"]')!.addEventListener('click', () => {
      this.hide();
      this.actions?.onRestart();
    });
    this.panel.querySelector('[data-action="levels"]')!.addEventListener('click', () => {
      this.hide();
      this.actions?.onLevelSelect();
    });
  }

  show(actions: PauseMenuActions): void {
    this.actions = actions;
    audio.sfx('ui-open');
    this.overlay.classList.add('pq-visible');
  }

  hide(): void {
    this.overlay.classList.remove('pq-visible');
  }
}

export const pauseMenu = new PauseMenu();
