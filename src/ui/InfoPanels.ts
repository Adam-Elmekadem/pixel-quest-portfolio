import { getSettings, updateSettings, type Settings } from '../state/settings';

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
      <div class="pq-btn-row"><button class="pq-btn" data-action="close">Back</button></div>`;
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

const OPTIONS: Array<{ key: keyof Settings; label: string; hint: string }> = [
  { key: 'sound', label: 'Music and sound', hint: 'Off by default.' },
  { key: 'assistMode', label: 'Assist mode', hint: 'You take no damage. Explore every chapter calmly.' },
  { key: 'reducedMotion', label: 'Reduced motion', hint: 'No background drift, no typewriter text.' },
];

class OptionsPanel extends InfoPanel {
  show(onClose?: () => void): void {
    const settings = getSettings();
    const rows = OPTIONS.map(
      (o) => `
      <div class="pq-option">
        <div><span class="pq-option-label">${o.label}</span><span class="pq-option-hint">${o.hint}</span></div>
        <button class="pq-toggle" data-key="${o.key}" aria-pressed="${settings[o.key]}">${settings[o.key] ? 'On' : 'Off'}</button>
      </div>`,
    ).join('');
    this.open(`<div class="pq-title">Options</div>${rows}`, onClose);

    this.panel.querySelectorAll<HTMLButtonElement>('.pq-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.key as keyof Settings;
        const next = !getSettings()[key];
        updateSettings({ [key]: next });
        btn.setAttribute('aria-pressed', String(next));
        btn.textContent = next ? 'On' : 'Off';
      });
    });
  }
}

const CREDITS = [
  { what: 'Design, code and content', who: 'Adam Elmekadem', href: 'https://github.com/Adam-Elmekadem' },
  { what: 'Game engine', who: 'Phaser 4 (MIT)', href: 'https://phaser.io' },
  { what: 'Pixel font', who: 'Pixelify Sans by Stefie Justprince (SIL OFL 1.1)', href: 'https://fontsource.org/fonts/pixelify-sans' },
  { what: 'Characters, enemies, bosses and tilesets', who: 'CraftPix.net free packs', href: 'https://craftpix.net/freebies/' },
  { what: 'Village buildings, trees, sheep and villager', who: 'Tiny Swords by Pixel Frog', href: 'https://pixelfrog-assets.itch.io/tiny-swords' },
  { what: 'Sunset forest background', who: 'Parallax Forest by ansimuz (CC0)', href: 'https://ansimuz.itch.io/parallax-forest' },
  { what: 'Forest ground tiles and bushes', who: 'Woods Tileset by Karsiori (CC0)', href: 'https://karsiori.itch.io/woods-tileset-and-background' },
];

class CreditsPanel extends InfoPanel {
  show(onClose?: () => void): void {
    const rows = CREDITS.map(
      (c) => `<div class="pq-option"><div><span class="pq-option-label">${c.what}</span>
        <span class="pq-option-hint"><a href="${c.href}" target="_blank" rel="noopener noreferrer">${c.who}</a></span></div></div>`,
    ).join('');
    this.open(`<div class="pq-title">Credits</div>${rows}`, onClose);
  }
}

export const optionsPanel = new OptionsPanel();
export const creditsPanel = new CreditsPanel();
