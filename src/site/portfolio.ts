import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './portfolio.css';
import { DESIGNS, EXPERIENCE, PROFILE, PROJECTS, SKILLS, formatPeriod, projectTitle } from '../content';

/**
 * The recruiter page: everything in the game, readable in one minute, no playing required.
 * Built from the same JSON content as the game.
 */
const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const links = PROFILE.contact
  .map((c) => `<a class="btn btn-ghost" href="${esc(c.href)}" target="_blank" rel="noopener noreferrer">${esc(c.label)}</a>`)
  .join('');

const experience = EXPERIENCE.timeline
  .map(
    (e) => `
    <li class="tl-item">
      <div class="tl-head"><h3>${esc(e.role)}</h3><span class="tl-date">${esc(formatPeriod(e))}</span></div>
      <div class="tl-org">${esc(e.organization)}</div>
      <p>${esc(e.description)}</p>
    </li>`,
  )
  .join('');

const projects = PROJECTS.map((p) => {
  const projectLinks = [
    p.links.demo && `<a href="${esc(p.links.demo)}" target="_blank" rel="noopener noreferrer">Live demo</a>`,
    p.links.repo && `<a href="${esc(p.links.repo)}" target="_blank" rel="noopener noreferrer">Code</a>`,
  ]
    .filter(Boolean)
    .join(' · ');
  return `
    <article class="card">
      <div class="card-head"><h3>${esc(p.title)}</h3><span class="tl-date">${esc(String(p.year))}</span></div>
      <div class="tl-org">${esc(p.role)}</div>
      <p>${esc(p.summary)}</p>
      <ul class="bullets">${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
      <div class="tags">${p.stack.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>
      ${projectLinks ? `<div class="card-links">${projectLinks}</div>` : ''}
    </article>`;
}).join('');

const skills = SKILLS.groups
  .map(
    (g) => `
    <div class="skill-group">
      <h3>${esc(g.name)}</h3>
      <div class="tags">${g.items
        .map((i) => {
          const used = i.usedIn.map(projectTitle).join(', ');
          return `<span class="tag"${used ? ` title="Used in ${esc(used)}"` : ''}>${esc(i.name)}</span>`;
        })
        .join('')}</div>
    </div>`,
  )
  .join('');

const design = DESIGNS.collections
  .map((c) => {
    const pieces = DESIGNS.pieces.filter((p) => p.collection === c.id);
    return `
    <div class="design-group">
      <h3>${esc(c.title)}</h3>
      <p>${esc(c.blurb)}</p>
      <div class="design-grid">${pieces
        .map(
          (p) => `<a href="${esc(p.full)}" target="_blank" rel="noopener"><img src="${esc(p.thumb)}" alt="${esc(p.title)}" loading="lazy" width="${p.w}" height="${p.h}"></a>`,
        )
        .join('')}</div>
    </div>`;
  })
  .join('');

document.getElementById('portfolio')!.innerHTML = `
  <header class="hero">
    <div>
      <p class="eyebrow">${esc(PROFILE.location)}</p>
      <h1>${esc(PROFILE.name)}</h1>
      <p class="role">${esc(PROFILE.title)}</p>
      <p class="lead">${esc(PROFILE.tagline)}</p>
      <div class="actions">
        <a class="btn" href="${esc(PROFILE.cv.href)}" download>${esc(PROFILE.cv.label)}</a>
        ${links}
        <a class="btn btn-play" href="./">Play the game ▶</a>
      </div>
    </div>
  </header>

  <section>
    <h2>About</h2>
    ${PROFILE.bio.map((p) => `<p>${esc(p)}</p>`).join('')}
    <p class="languages"><strong>Languages:</strong> ${PROFILE.languages.map((l) => `${esc(l.name)} (${esc(l.level)})`).join(' · ')}</p>
  </section>

  <section>
    <h2>Experience and education</h2>
    <ol class="timeline">${experience}</ol>
  </section>

  <section>
    <h2>Projects</h2>
    <div class="grid">${projects}</div>
  </section>

  <section>
    <h2>Skills</h2>
    ${skills}
  </section>

  <section class="design">
    <h2>Graphic design</h2>
    ${design}
  </section>

  <footer>
    <p>This page is the quick version of <a href="./">Pixel Quest</a>, a 2D game built with Phaser and TypeScript.</p>
  </footer>
`;
