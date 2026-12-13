/** Translated strings layered over the English JSON content; anything missing stays English. */
export interface ContentOverlay {
  profile?: {
    /** the name as written in this language */
    name?: string;
    title?: string;
    location?: string;
    tagline?: string;
    bio?: string[];
    /** stat labels, same order as profile.json */
    stats?: string[];
    /** language names and levels, same order as profile.json */
    languages?: Array<{ name: string; level: string }>;
    cvLabel?: string;
  };
  experience?: {
    tagline?: string;
    timeline?: Record<string, { role?: string; organization?: string; description?: string; achievements?: string[] }>;
  };
  projects?: Record<string, { year?: string; role?: string; summary?: string; highlights?: string[] }>;
  skills?: {
    tagline?: string;
    /** group names, same order as skills.json */
    groups?: string[];
    /** skill item names that need translating, by English name */
    items?: Record<string, string>;
    soft?: { interpersonal?: string[]; leadership?: string[]; mindset?: string[] };
  };
  designs?: {
    collections?: Record<string, { title: string; blurb: string }>;
    pieces?: Record<string, string>;
    /** e.g. "Flowy brand identity, {i} of 10" */
    flowy?: string;
  };
}
