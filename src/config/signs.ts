import { EXPERIENCE, PROFILE, SKILLS, formatPeriod, projectTitle } from '../content';
import type { DialogueLine } from '../ui/DialogueBox';
import type { LevelConfig } from './levels';
import { RTL, t } from '../i18n';

/** Adam narrates his own story; the portrait shows his initials until the pixel avatar exists. */
const NARRATOR = PROFILE.name.split(' ')[0];
const NARRATOR_PORTRAIT = 'assets/player/adam/portrait.png';

/** list separator: Arabic uses its own comma */
const sep = RTL ? '، ' : ', ';

function say(...texts: string[]): DialogueLine[] {
  return texts.map((text) => ({ speaker: NARRATOR, text, portrait: NARRATOR_PORTRAIT }));
}

/** Lines shown the first time a chapter starts. */
export function introFor(level: LevelConfig): DialogueLine[] {
  return say(
    t('intro.1', { n: level.chapter, name: level.navLabel, blurb: level.blurb }),
    t('intro.2'),
    t('intro.3'),
  );
}

/** Each sign is one stop along the path; its lines come straight from the JSON content. */
export function signsFor(level: LevelConfig): DialogueLine[][] {
  switch (level.lootContentKey) {
    case 'about':
      return [
        say(PROFILE.bio[0]),
        say(PROFILE.bio[1]),
        say(
          t('sign.languages', { list: PROFILE.languages.map((l) => `${l.name} (${l.level})`).join(sep) }),
        ),
        say(
          t('sign.find', {
            stats: PROFILE.stats.map((s) => `${s.value} ${s.label.toLowerCase()}`).join(' · '),
          }),
        ),
      ];
    case 'experience':
      return EXPERIENCE.timeline.map((e) =>
        say(`${e.role} · ${e.organization} · ${formatPeriod(e)}`, e.description),
      );
    case 'skills':
      return SKILLS.groups.map((g) => {
        const names = g.items.map((i) => i.name).join(', ');
        const projects = [...new Set(g.items.flatMap((i) => i.usedIn))].map(projectTitle);
        return say(
          `${g.name}: ${names}.`,
          ...(projects.length ? [t('sign.usedIn', { list: projects.join(sep) })] : []),
        );
      });
  }
}
