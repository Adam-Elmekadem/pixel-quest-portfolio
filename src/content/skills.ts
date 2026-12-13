export interface SkillsContent {
  tagline: string;
  hardSkills: Array<{ name: string; proficiency: number; category: string }>;
  techStack: string[];
  softSkills: { interpersonal: string[]; leadership: string[]; mindset: string[] };
}

export const SKILLS_CONTENT: SkillsContent = {
  tagline: 'Tools and disciplines I bring to every project.',
  hardSkills: [
    { name: 'HTML5 / CSS3', proficiency: 95, category: 'Frontend' },
    { name: 'JavaScript', proficiency: 92, category: 'Language' },
    { name: 'React', proficiency: 88, category: 'Frontend' },
    { name: 'PHP / Laravel', proficiency: 84, category: 'Backend' },
    { name: 'TailwindCSS', proficiency: 86, category: 'UI' },
    { name: 'Bootstrap', proficiency: 80, category: 'UI' },
    { name: 'Figma', proficiency: 90, category: 'Design' },
    { name: 'Python', proficiency: 70, category: 'Tools' },
  ],
  techStack: [
    'HTML5',
    'CSS3',
    'JavaScript',
    'React',
    'PHP',
    'Laravel',
    'TailwindCSS',
    'Bootstrap',
    'Python',
    'Figma',
    'Git',
    'MySQL',
    'Next.js',
    'Node.js',
    'GSAP',
    'Framer Motion',
    'Vercel',
    'SEO',
  ],
  softSkills: {
    interpersonal: ['Communication', 'Active Listening', 'Empathy', 'Teamwork', 'Conflict Resolution'],
    leadership: ['Decision Making', 'Mentoring', 'Accountability', 'Initiative', 'Delegation'],
    mindset: ['Adaptability', 'Critical Thinking', 'Creativity', 'Time Management', 'Resilience'],
  },
};
