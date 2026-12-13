/**
 * Single source of truth for portfolio content.
 * Edit the JSON files in ./data; the game (and later the recruiter page) read them from here.
 */
import profileJson from './data/profile.json';
import skillsJson from './data/skills.json';
import experienceJson from './data/experience.json';
import projectsJson from './data/projects.json';
import designsJson from './data/designs.json';
import { LANG, t } from '../i18n';
import type { ContentOverlay } from './i18n/types';
import { fr } from './i18n/fr';
import { ar } from './i18n/ar';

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

const OVERLAY: ContentOverlay = LANG === 'fr' ? fr : LANG === 'ar' ? ar : {};

function localizeProfile(base: Profile): Profile {
  const o = OVERLAY.profile;
  if (!o) return base;
  return {
    ...base,
    name: o.name ?? base.name,
    title: o.title ?? base.title,
    location: o.location ?? base.location,
    tagline: o.tagline ?? base.tagline,
    bio: o.bio ?? base.bio,
    stats: base.stats.map((s, i) => ({ ...s, label: o.stats?.[i] ?? s.label })),
    languages: o.languages ?? base.languages,
    cv: { ...base.cv, label: o.cvLabel ?? base.cv.label },
  };
}

function localizeExperience(base: Experience): Experience {
  const o = OVERLAY.experience;
  if (!o) return base;
  return {
    tagline: o.tagline ?? base.tagline,
    timeline: base.timeline.map((e) => ({ ...e, ...(o.timeline?.[e.id] ?? {}) })),
  };
}

function localizeSkills(base: Skills): Skills {
  const o = OVERLAY.skills;
  if (!o) return base;
  return {
    tagline: o.tagline ?? base.tagline,
    groups: base.groups.map((g, i) => ({
      name: o.groups?.[i] ?? g.name,
      items: g.items.map((item) => ({ ...item, name: o.items?.[item.name] ?? item.name })),
    })),
    softSkills: { ...base.softSkills, ...(o.soft ?? {}) },
  };
}

function localizeProjects(base: Project[]): Project[] {
  const o = OVERLAY.projects;
  if (!o) return base;
  return base.map((p) => ({ ...p, ...(o[p.id] ?? {}) }));
}

export const PROFILE: Profile = localizeProfile(profileJson);
export const SKILLS: Skills = localizeSkills(skillsJson);
export const EXPERIENCE: Experience = localizeExperience(experienceJson);
export const PROJECTS: Project[] = localizeProjects(projectsJson);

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

function localizeDesigns(base: { collections: DesignCollection[]; pieces: DesignPiece[] }) {
  const o = OVERLAY.designs;
  if (!o) return base;
  return {
    collections: base.collections.map((c) => ({ ...c, ...(o.collections?.[c.id] ?? {}) })),
    pieces: base.pieces.map((p) => {
      const flowy = /^flowy-(\d+)$/.exec(p.id);
      const title = flowy && o.flowy ? o.flowy.replace('{i}', String(Number(flowy[1]))) : o.pieces?.[p.id];
      return { ...p, title: title ?? p.title };
    }),
  };
}

export const DESIGNS: { collections: DesignCollection[]; pieces: DesignPiece[] } = localizeDesigns(designsJson);
export const DESIGN_TREASURES: DesignPiece[] = DESIGNS.pieces.filter((p) => p.treasure);

const MONTHS = t('date.months').split(',');

function formatDate(value: string): string {
  const [year, month] = value.split('-');
  return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
}

/** "Sep 2026 – Present", "2022 – 2024", "2025" */
export function formatPeriod(entry: Pick<ExperienceEntry, 'start' | 'end'>): string {
  const start = formatDate(entry.start);
  if (entry.end === null) return `${start} – ${t('date.present')}`;
  const end = formatDate(entry.end);
  return start === end ? start : `${start} – ${end}`;
}

export function projectTitle(id: string): string {
  if (id === 'pixel-quest') return 'Pixel Quest';
  return PROJECTS.find((p) => p.id === id)?.title ?? id;
}
