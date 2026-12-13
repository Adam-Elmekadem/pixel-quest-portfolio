import {
  formatPeriod,
  projectTitle,
  type Experience,
  type Profile,
  type Skills,
} from '../content';
import { t } from '../i18n';
import { audio } from '../audio';

export type TreasureContent =
  | { type: 'about'; title: string; data: Profile }
  | { type: 'skills'; title: string; data: Skills }
  | { type: 'experience'; title: string; data: Experience };

function renderAbout(content: Profile): string {
  const statsHtml = content.stats
    .map(
      (s) =>
        `<div><span class="pq-stat-value">${s.value}</span><span class="pq-stat-label">${s.label}</span></div>`,
    )
    .join('');
  const bioHtml = content.bio.map((p) => `<p>${p}</p>`).join('');
  const linksHtml = content.contact
    .map((c) => `<a href="${c.href}" target="_blank" rel="noopener noreferrer">${c.label}</a>`)
    .join('');
  const cvHtml = `<a href="${content.cv.href}" download>${content.cv.label}</a>`;

  return `
    <div class="pq-tagline">${content.name} · ${content.title} · ${content.tagline}</div>
    <div class="pq-bio">${bioHtml}</div>
    <div class="pq-stats">${statsHtml}</div>
    <div class="pq-links">${linksHtml}${cvHtml}</div>
  `;
}

function renderSkills(content: Skills): string {
  const groupsHtml = content.groups
    .map((group) => {
      const items = group.items
        .map((item) => {
          const used = item.usedIn.map(projectTitle).join(', ');
          const title = used ? ` title="${t('sign.usedIn', { list: used })}"` : '';
          return `<span class="pq-tag"${title}>${item.name}${used ? ` <small>· ${used}</small>` : ''}</span>`;
        })
        .join('');
      return `
      <div class="pq-soft-group">
        <span class="pq-soft-label">${group.name}</span>
        <div class="pq-tag-row">${items}</div>
      </div>
    `;
    })
    .join('');
  const softHtml = (label: string, items: string[]) => `
    <div class="pq-soft-group">
      <span class="pq-soft-label">${label}</span>
      <div class="pq-tag-row">${items.map((i) => `<span class="pq-tag">${i}</span>`).join('')}</div>
    </div>
  `;

  return `
    <div class="pq-tagline">${content.tagline}</div>
    ${groupsHtml}
    ${softHtml(t('soft.interpersonal'), content.softSkills.interpersonal)}
    ${softHtml(t('soft.leadership'), content.softSkills.leadership)}
    ${softHtml(t('soft.mindset'), content.softSkills.mindset)}
  `;
}

function renderExperience(content: Experience): string {
  const itemsHtml = content.timeline
    .map(
      (e) => `
      <div class="pq-timeline-item">
        <div class="pq-timeline-header">
          <span class="pq-timeline-role">${e.role}</span>
          <span class="pq-timeline-period">${formatPeriod(e)}</span>
        </div>
        <div class="pq-timeline-org">${e.organization}</div>
        <p class="pq-timeline-desc">${e.description}</p>
        <div class="pq-tag-row">${e.achievements.map((a) => `<span class="pq-tag">${a}</span>`).join('')}</div>
      </div>
    `,
    )
    .join('');

  return `
    <div class="pq-tagline">${content.tagline}</div>
    <div class="pq-timeline">${itemsHtml}</div>
  `;
}

export class TreasurePanel {
  private readonly overlay: HTMLDivElement;
  private readonly panel: HTMLDivElement;
  private onCloseCallback?: () => void;

  constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'pq-overlay';

    this.panel = document.createElement('div');
    this.panel.className = 'pq-panel';

    this.overlay.appendChild(this.panel);
    document.body.appendChild(this.overlay);
  }

  show(content: TreasureContent, onClose: () => void): void {
    this.onCloseCallback = onClose;
    audio.sfx('chest');

    const body =
      content.type === 'about'
        ? renderAbout(content.data)
        : content.type === 'skills'
          ? renderSkills(content.data)
          : renderExperience(content.data);

    this.panel.innerHTML = `
      <div class="pq-title">${t('treasure.found', { title: content.title })}</div>
      ${body}
      <div class="pq-btn-row">
        <button class="pq-btn" data-action="close">${t('treasure.continue')}</button>
      </div>
    `;

    this.panel
      .querySelector('[data-action="close"]')!
      .addEventListener('click', () => this.hide());

    this.overlay.classList.add('pq-visible');
  }

  hide(): void {
    this.overlay.classList.remove('pq-visible');
    this.onCloseCallback?.();
  }
}

export const treasurePanel = new TreasurePanel();
