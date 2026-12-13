import { PROFILE } from '../content';

/**
 * Always-visible links (top right) so a recruiter can grab the CV or get in touch
 * without playing. Plain HTML, so it is keyboard and screen-reader friendly.
 */
export function mountQuickLinks(): void {
  const nav = document.createElement('nav');
  nav.className = 'pq-quicklinks';
  nav.setAttribute('aria-label', 'Quick links');

  const email = PROFILE.contact.find((c) => c.href.startsWith('mailto:'));
  const links: Array<{ label: string; href: string; download?: boolean }> = [
    { label: 'CV', href: PROFILE.cv.href, download: true },
    ...(email ? [{ label: 'Contact', href: email.href }] : []),
  ];

  nav.innerHTML = links
    .map(
      (l) =>
        `<a class="pq-quicklink" href="${l.href}"${l.download ? ' download' : ''}>${l.label}</a>`,
    )
    .join('');

  document.body.appendChild(nav);
}
