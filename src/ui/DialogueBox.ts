import { getSettings } from '../state/settings';
import { t } from '../i18n';
import { audio } from '../audio';

export interface DialogueLine {
  speaker: string;
  text: string;
  /** image URL for the portrait; falls back to the speaker's initials */
  portrait?: string;
}

const TYPE_MS_PER_CHAR = 22;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * Bottom-of-screen dialogue box with a portrait, speaker name and typewriter text.
 * HTML (not canvas) so text stays sharp, selectable and readable by screen readers.
 * E / Enter / Space / click: finish the line or go to the next one. Esc: skip all.
 */
export class DialogueBox {
  private readonly root: HTMLDivElement;
  private readonly portraitEl: HTMLDivElement;
  private readonly speakerEl: HTMLDivElement;
  private readonly lineEl: HTMLDivElement;
  private lines: DialogueLine[] = [];
  private index = 0;
  private typing = false;
  private typeTimer: number | undefined;
  private resolve?: () => void;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'pq-dialogue';
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-live', 'polite');
    this.root.innerHTML = `
      <div class="pq-portrait" aria-hidden="true"></div>
      <div class="pq-dialogue-body">
        <div class="pq-speaker"></div>
        <div class="pq-line"></div>
        <div class="pq-dialogue-hint">
          <span>${t('dialogue.hint')}</span>
          <span class="pq-next" aria-hidden="true">▼</span>
        </div>
      </div>
    `;
    this.portraitEl = this.root.querySelector('.pq-portrait')!;
    this.speakerEl = this.root.querySelector('.pq-speaker')!;
    this.lineEl = this.root.querySelector('.pq-line')!;
    document.body.appendChild(this.root);

    this.root.addEventListener('click', () => this.advance());
    window.addEventListener('keydown', this.onKey, true);
  }

  get isOpen(): boolean {
    return this.root.classList.contains('pq-visible');
  }

  /** Shows the lines one after another; resolves when the player closes the box. */
  say(lines: DialogueLine[]): Promise<void> {
    this.lines = lines;
    this.index = 0;
    audio.sfx('sign');
    this.root.classList.add('pq-visible');
    this.showLine();
    return new Promise((resolve) => {
      this.resolve = resolve;
    });
  }

  close(): void {
    audio.sfx('ui-close', { volume: 0.7 });
    window.clearInterval(this.typeTimer);
    this.typing = false;
    this.root.classList.remove('pq-visible');
    const done = this.resolve;
    this.resolve = undefined;
    done?.();
  }

  private onKey = (event: KeyboardEvent): void => {
    if (!this.isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.close();
    } else if (event.code === 'KeyE' || event.key === 'e' || event.key === 'E' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) this.advance();
    }
  };

  private advance(): void {
    if (this.typing) {
      this.finishTyping();
      return;
    }
    this.index++;
    if (this.index >= this.lines.length) {
      this.close();
    } else {
      this.showLine();
    }
  }

  private showLine(): void {
    const line = this.lines[this.index];
    this.speakerEl.textContent = `${line.speaker}:`;
    this.portraitEl.innerHTML = line.portrait
      ? `<img src="${line.portrait}" alt="">`
      : initials(line.speaker);

    window.clearInterval(this.typeTimer);
    if (getSettings().reducedMotion) {
      this.lineEl.textContent = line.text;
      this.typing = false;
      return;
    }

    let shown = 0;
    this.typing = true;
    this.lineEl.textContent = '';
    this.typeTimer = window.setInterval(() => {
      shown++;
      this.lineEl.textContent = line.text.slice(0, shown);
      if (shown >= line.text.length) this.finishTyping();
    }, TYPE_MS_PER_CHAR);
  }

  private finishTyping(): void {
    window.clearInterval(this.typeTimer);
    this.typing = false;
    this.lineEl.textContent = this.lines[this.index].text;
  }
}

export const dialogueBox = new DialogueBox();
