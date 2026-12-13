import { PROFILE } from '../content';
import { t } from '../i18n';
import { getSettings, onSettingsChange, updateSettings } from '../state/settings';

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
    { label: t('quick.cv'), href: PROFILE.cv.href, download: true },
    ...(email ? [{ label: t('quick.contact'), href: email.href }] : []),
  ];

  nav.innerHTML = links
    .map(
      (l) =>
        `<a class="pq-quicklink" href="${l.href}"${l.download ? ' download' : ''}>${l.label}</a>`,
    )
    .join('');

  // one-click music/sound switch, mirrors the Options toggle
  const sound = document.createElement('button');
  sound.type = 'button';
  sound.className = 'pq-quicklink pq-sound-toggle';
  sound.textContent = '♪';
  sound.title = t('opt.sound');
  const sync = () => {
    const on = getSettings().sound;
    sound.setAttribute('aria-pressed', String(on));
    sound.setAttribute('aria-label', `${t('opt.sound')}: ${on ? t('common.on') : t('common.off')}`);
    sound.classList.toggle('pq-muted', !on);
  };
  sound.addEventListener('click', () => {
    updateSettings({ sound: !getSettings().sound });
    sound.blur();
  });
  onSettingsChange(sync);
  sync();
  nav.prepend(sound);

  document.body.appendChild(nav);
}
