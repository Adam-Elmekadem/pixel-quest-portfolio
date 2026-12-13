/**
 * Single source of truth for portfolio content.
 * Edit the JSON files in ./data; the game (and later the recruiter page) read them from here.
 */
import profileJson from './data/profile.json';
import skillsJson from './data/skills.json';
import experienceJson from './data/experience.json';
import projectsJson from './data/projects.json';
import designsJson from './data/designs.json';

export interface Link {
  label: string;
  href: string;
}

export interface Profile {
  name: string;
  title: string;
  location: string;
  tagline: string;
  bio: string[];
  stats: Array<{ label: string; value: string }>;
  contact: Link[];
  cv: Link;
  languages: Array<{ name: string; level: string }>;
}

export interface SkillItem {
  name: string;
  /** ids from projects.json (or 'pixel-quest') where this skill was used */
  usedIn: string[];
}

export interface Skills {
  tagline: string;
  groups: Array<{ name: string; items: SkillItem[] }>;
  softSkills: { interpersonal: string[]; leadership: string[]; mindset: string[] };
}

export interface ExperienceEntry {
  id: string;
  role: string;
  organization: string;
  /** ISO date (YYYY-MM-DD) or year (YYYY) */
  start: string;
  /** ISO date, year, or null when ongoing */
  end: string | null;
  description: string;
  achievements: string[];
}

export interface Experience {
  tagline: string;
  timeline: ExperienceEntry[];
}

export interface Project {
  id: string;
  title: string;
  year: number | string;
  role: string;
  summary: string;
  stack: string[];
  highlights: string[];
  links: { repo: string; demo: string };
  level: string;
  featured: boolean;
}

export const PROFILE: Profile = profileJson;
export const SKILLS: Skills = skillsJson;
export const EXPERIENCE: Experience = experienceJson;
export const PROJECTS: Project[] = projectsJson;

export interface DesignCollection {
  id: string;
  title: string;
  blurb: string;
}

export interface DesignPiece {
  id: string;
  collection: string;
  title: string;
  /** paths relative to the site root */
  thumb: string;
  full: string;
  /** thumbnail size in px */
  w: number;
  h: number;
  /** one of the 10 design treasures hidden around the game */
  treasure: boolean;
}

export const DESIGNS: { collections: DesignCollection[]; pieces: DesignPiece[] } = designsJson;
export const DESIGN_TREASURES: DesignPiece[] = DESIGNS.pieces.filter((p) => p.treasure);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(value: string): string {
  const [year, month] = value.split('-');
  return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
}

/** "Sep 2026 – Present", "2022 – 2024", "2025" */
export function formatPeriod(entry: Pick<ExperienceEntry, 'start' | 'end'>): string {
  const start = formatDate(entry.start);
  if (entry.end === null) return `${start} – Present`;
  const end = formatDate(entry.end);
  return start === end ? start : `${start} – ${end}`;
}

export function projectTitle(id: string): string {
  if (id === 'pixel-quest') return 'Pixel Quest';
  return PROJECTS.find((p) => p.id === id)?.title ?? id;
}
