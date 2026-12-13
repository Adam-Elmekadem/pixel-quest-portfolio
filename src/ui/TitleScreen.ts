import { PROFILE } from '../content';
import { LANG, LANGS, setLang, t, type Lang } from '../i18n';
import { audio } from '../audio';

export interface TitleActions {
  onPlay: () => void;
  onChapters: () => void;
  onPortfolio: () => void;
  onOptions: () => void;
  onCredits: () => void;
}

/**
 * Left-aligned title menu over the drifting forest.
 * Arrow keys / W-S move the marker, Enter or click selects. "View portfolio" is the
 * recruiter fast path to the plain HTML page.
 */
export class TitleScreen {
  private readonly root: HTMLDivElement;
  private buttons: HTMLButtonElement[] = [];
  private active = 0;
  private actions?: TitleActions;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'pq-title-screen';
    this.root.innerHTML = `
      <h1 class="pq-logo">PIXEL<br>QUEST</h1>
      <div class="pq-logo-ribbon">${PROFILE.name} · ${PROFILE.title}</div>
      <nav aria-label="Main menu">
        <ul class="pq-main-menu">
          <li><button data-action="play">${t('menu.play')}</button></li>
          <li><button data-action="chapters">${t('menu.chapters')}</button></li>
          <li><button data-action="portfolio">${t('menu.portfolio')}</button></li>
          <li><button data-action="options">${t('menu.options')}</button></li>
          <li><button data-action="credits">${t('menu.credits')}</button></li>
        </ul>
      </nav>
      <div class="pq-title-footer">
        <span>${t('title.hint')}</span>
        <span class="pq-lang-switch" role="group" aria-label="Language">${LANGS.map(
          (l) => `<button data-lang="${l.id}" lang="${l.id}" aria-pressed="${l.id === LANG}">${l.id === 'ar' ? 'ع' : l.id.toUpperCase()}</button>`,
        ).join('')}</span>
        <span>${PROFILE.location}</span>
      </div>
    `;
    document.body.appendChild(this.root);

    this.root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => setLang(btn.dataset.lang as Lang));
    });
    this.buttons = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.pq-main-menu button'));
    this.buttons.forEach((btn, i) => {
      btn.addEventListener('mouseenter', () => this.setActive(i));
      btn.addEventListener('focus', () => this.setActive(i));
      btn.addEventListener('click', () => this.select(btn.dataset.action!));
    });
    window.addEventListener('keydown', this.onKey);
  }

  get isVisible(): boolean {
    return this.root.classList.contains('pq-visible');
  }

  show(actions: TitleActions): void {
    this.actions = actions;
    this.root.classList.add('pq-visible');
    this.setActive(this.active);
    this.buttons[this.active].focus();
  }

  hide(): void {
    this.root.classList.remove('pq-visible');
  }

  private onKey = (e: KeyboardEvent): void => {
    if (!this.isVisible || document.querySelector('.pq-overlay.pq-visible')) return;
    if (e.key === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      this.setActive((this.active + 1) % this.buttons.length, true);
    } else if (e.key === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      this.setActive((this.active - 1 + this.buttons.length) % this.buttons.length, true);
    }
  };

  private setActive(index: number, focus = false): void {
    this.active = index;
    this.buttons.forEach((b, i) => b.classList.toggle('pq-active', i === index));
    if (focus) {
      this.buttons[index].focus();
      audio.sfx('ui-move', { volume: 0.6 });
    }
  }

  private select(action: string): void {
    if (!this.actions) return;
    audio.sfx('ui-open');
    switch (action) {
      case 'play':
        this.hide();
        this.actions.onPlay();
        break;
      case 'chapters':
        this.hide();
        this.actions.onChapters();
        break;
      case 'portfolio':
        this.actions.onPortfolio();
        break;
      case 'options':
        this.actions.onOptions();
        break;
      case 'credits':
        this.actions.onCredits();
        break;
    }
  }
}

export const titleScreen = new TitleScreen();
