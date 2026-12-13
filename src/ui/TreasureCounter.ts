import { getFoundDesigns, onDesignsChange, TREASURE_TOTAL } from '../state/designs';
import { t } from '../i18n';

/** "Designs 3/10" badge under the quick links while a game scene is running. */
class TreasureCounter {
  private readonly el: HTMLDivElement;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'pq-counter';
    this.el.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.el);
    this.render();
    onDesignsChange(() => this.render());
  }

  private render(): void {
    this.el.textContent = t('counter.designs', { n: getFoundDesigns().length, total: TREASURE_TOTAL });
  }

  show(): void {
    this.render();
    this.el.classList.add('pq-visible');
  }

  hide(): void {
    this.el.classList.remove('pq-visible');
  }
}

export const treasureCounter = new TreasureCounter();
