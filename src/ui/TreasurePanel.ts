import type { AboutContent } from '../content/about';
import type { SkillsContent } from '../content/skills';
import type { ExperienceContent } from '../content/experience';

export type TreasureContent =
  | { type: 'about'; title: string; data: AboutContent }
  | { type: 'skills'; title: string; data: SkillsContent }
  | { type: 'experience'; title: string; data: ExperienceContent };

function renderAbout(content: AboutContent): string {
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

  return `
    <div class="pq-tagline">${content.name} · ${content.tagline}</div>
    <div class="pq-bio">${bioHtml}</div>
    <div class="pq-stats">${statsHtml}</div>
    <div class="pq-links">${linksHtml}</div>
  `;
}

function renderSkills(content: SkillsContent): string {
  const barsHtml = content.hardSkills
    .map(
      (s) => `
      <div class="pq-skill-row">
        <span class="pq-skill-name">${s.name}</span>
        <div class="pq-skill-track"><div class="pq-skill-fill" style="width:${s.proficiency}%"></div></div>
      </div>
    `,
    )
    .join('');
  const stackHtml = content.techStack.map((t) => `<span class="pq-tag">${t}</span>`).join('');
  const softHtml = (label: string, items: string[]) => `
    <div class="pq-soft-group">
      <span class="pq-soft-label">${label}</span>
      <div class="pq-tag-row">${items.map((i) => `<span class="pq-tag">${i}</span>`).join('')}</div>
    </div>
  `;

  return `
    <div class="pq-tagline">${content.tagline}</div>
    <div class="pq-skill-list">${barsHtml}</div>
    <div class="pq-tag-row" style="margin: 16px 0;">${stackHtml}</div>
    ${softHtml('Interpersonal', content.softSkills.interpersonal)}
    ${softHtml('Leadership', content.softSkills.leadership)}
    ${softHtml('Mindset', content.softSkills.mindset)}
  `;
}

function renderExperience(content: ExperienceContent): string {
  const itemsHtml = content.timeline
    .map(
      (e) => `
      <div class="pq-timeline-item">
        <div class="pq-timeline-header">
          <span class="pq-timeline-role">${e.role}</span>
          <span class="pq-timeline-period">${e.period}</span>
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

    const body =
      content.type === 'about'
        ? renderAbout(content.data)
        : content.type === 'skills'
          ? renderSkills(content.data)
          : renderExperience(content.data);

    this.panel.innerHTML = `
      <div class="pq-title">Treasure found — ${content.title}</div>
      ${body}
      <div class="pq-btn-row">
        <button class="pq-btn" data-action="close">Continue</button>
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
