import { DESIGNS, type DesignPiece, type Project } from '../content';
import { isDesignFound } from '../state/designs';
import { RTL, t } from '../i18n';
import { audio } from '../audio';

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function collectionTitle(id: string): string {
  return DESIGNS.collections.find((c) => c.id === id)?.title ?? id;
}

/**
 * Parchment panel for gallery exhibits: a project card or a design piece.
 * Esc or the button closes it; arrow keys step through a set of design pieces.
 */
export class ExhibitPanel {
  private readonly overlay: HTMLDivElement;
  private readonly panel: HTMLDivElement;
  private onClose?: () => void;
  private pieces: DesignPiece[] = [];
  private index = 0;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'pq-overlay';
    this.panel = document.createElement('div');
    this.panel.className = 'pq-panel pq-exhibit';
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-modal', 'true');
    this.overlay.appendChild(this.panel);
    document.body.appendChild(this.overlay);
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.hide();
    });
    window.addEventListener('keydown', this.onKey, true);
  }

  get isOpen(): boolean {
    return this.overlay.classList.contains('pq-visible');
  }

  showProject(project: Project, onClose?: () => void): void {
    audio.sfx('ui-open');
    this.onClose = onClose;
    this.pieces = [];
    const links = [
      project.links.demo && `<a href="${project.links.demo}" target="_blank" rel="noopener noreferrer">${t('exhibit.demo')}</a>`,
      project.links.repo && `<a href="${project.links.repo}" target="_blank" rel="noopener noreferrer">${t('exhibit.code')}</a>`,
    ]
      .filter(Boolean)
      .join('');
    this.panel.innerHTML = `
      <div class="pq-title">${escapeHtml(project.title)}</div>
      <div class="pq-tagline">${project.year} · ${escapeHtml(project.role)}</div>
      <p class="pq-exhibit-summary">${escapeHtml(project.summary)}</p>
      <ul class="pq-exhibit-list">${project.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>
      <div class="pq-tag-row">${project.stack.map((s) => `<span class="pq-tag">${escapeHtml(s)}</span>`).join('')}</div>
      ${links ? `<div class="pq-links">${links}</div>` : `<p class="pq-exhibit-note">${t('exhibit.private')}</p>`}
      <div class="pq-btn-row"><button class="pq-btn" data-action="close">${t('exhibit.back')}</button></div>
    `;
    this.open();
  }

  /** Shows one piece; arrows move through `set` (only pieces the visitor may see). */
  showDesign(piece: DesignPiece, set: DesignPiece[], onClose?: () => void): void {
    audio.sfx('ui-open');
    this.onClose = onClose;
    this.pieces = set;
    this.index = Math.max(0, set.findIndex((p) => p.id === piece.id));
    this.renderDesign();
    this.open();
  }

  private renderDesign(): void {
    const piece = this.pieces[this.index];
    const many = this.pieces.length > 1;
    this.panel.innerHTML = `
      <div class="pq-title">${escapeHtml(collectionTitle(piece.collection))}</div>
      <figure class="pq-design-figure">
        <img src="${piece.full}" alt="${escapeHtml(piece.title)}" />
        <figcaption>${escapeHtml(piece.title)}${piece.treasure ? ` <span class="pq-tag pq-tag-gold">${t('exhibit.treasure')}</span>` : ''}</figcaption>
      </figure>
      <div class="pq-btn-row">
        ${many ? `<button class="pq-btn pq-btn-secondary" data-action="prev">${t('exhibit.prev')}</button>` : ''}
        <button class="pq-btn" data-action="close">${t('exhibit.back')}</button>
        ${many ? `<button class="pq-btn pq-btn-secondary" data-action="next">${t('exhibit.next')}</button>` : ''}
      </div>
    `;
    this.panel.querySelector('[data-action="prev"]')?.addEventListener('click', () => this.step(-1));
    this.panel.querySelector('[data-action="next"]')?.addEventListener('click', () => this.step(1));
    this.panel.querySelector('[data-action="close"]')!.addEventListener('click', () => this.hide());
  }

  private step(delta: number): void {
    if (this.pieces.length < 2) return;
    this.index = (this.index + delta + this.pieces.length) % this.pieces.length;
    this.renderDesign();
    (this.panel.querySelector('[data-action="close"]') as HTMLButtonElement).focus();
  }

  private open(): void {
    this.panel.querySelector('[data-action="close"]')?.addEventListener('click', () => this.hide());
    this.overlay.classList.add('pq-visible');
    (this.panel.querySelector('[data-action="close"]') as HTMLButtonElement | null)?.focus();
  }

  hide(): void {
    audio.sfx('ui-close', { volume: 0.7 });
    if (!this.isOpen) return;
    this.overlay.classList.remove('pq-visible');
    const cb = this.onClose;
    this.onClose = undefined;
    cb?.();
  }

  private onKey = (e: KeyboardEvent): void => {
    if (!this.isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.hide();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      this.step(RTL ? -1 : 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.step(RTL ? 1 : -1);
    }
  };
}

export const exhibitPanel = new ExhibitPanel();

/** Short message at the top of the screen, e.g. when a design treasure is found. */
export function toast(html: string, ms = 3200): void {
  const el = document.createElement('div');
  el.className = 'pq-toast';
  el.setAttribute('role', 'status');
  el.innerHTML = html;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('pq-visible'));
  setTimeout(() => {
    el.classList.remove('pq-visible');
    setTimeout(() => el.remove(), 400);
  }, ms);
}

export { isDesignFound };
