import { PROFILE } from '../content';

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
          <li><button data-action="play">Play</button></li>
          <li><button data-action="chapters">Chapters</button></li>
          <li><button data-action="portfolio">View portfolio (1 min)</button></li>
          <li><button data-action="options">Options</button></li>
          <li><button data-action="credits">Credits</button></li>
        </ul>
      </nav>
      <div class="pq-title-footer">
        <span>↑ ↓ choose · Enter select</span>
        <span>${PROFILE.location}</span>
      </div>
    `;
    document.body.appendChild(this.root);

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
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      this.setActive((this.active + 1) % this.buttons.length, true);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      this.setActive((this.active - 1 + this.buttons.length) % this.buttons.length, true);
    }
  };

  private setActive(index: number, focus = false): void {
    this.active = index;
    this.buttons.forEach((b, i) => b.classList.toggle('pq-active', i === index));
    if (focus) this.buttons[index].focus();
  }

  private select(action: string): void {
    if (!this.actions) return;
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
