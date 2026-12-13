import { EXPERIENCE, PROFILE, SKILLS, formatPeriod, projectTitle } from '../content';
import type { DialogueLine } from '../ui/DialogueBox';
import type { LevelConfig } from './levels';

/** Adam narrates his own story; the portrait shows his initials until the pixel avatar exists. */
const NARRATOR = PROFILE.name.split(' ')[0];

function say(...texts: string[]): DialogueLine[] {
  return texts.map((text) => ({ speaker: NARRATOR, text }));
}

/** Lines shown the first time a chapter starts. */
export function introFor(level: LevelConfig): DialogueLine[] {
  return say(
    `Welcome to chapter ${level.chapter}: ${level.navLabel}. ${level.blurb}`,
    'Walk up to a wooden sign and press E to read it. Arrows to move, Up to jump, Space to attack.',
    'The treasure at the end holds the full summary. In a hurry? The CV button is always at the top right.',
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
          `I speak ${PROFILE.languages.map((l) => `${l.name} (${l.level})`).join(', ')}.`,
        ),
        say(
          `Find me on GitHub and LinkedIn, or email me. ${PROFILE.stats
            .map((s) => `${s.value} ${s.label.toLowerCase()}`)
            .join(' · ')}.`,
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
          ...(projects.length ? [`Where I used them: ${projects.join(', ')}.`] : []),
        );
      });
  }
}
