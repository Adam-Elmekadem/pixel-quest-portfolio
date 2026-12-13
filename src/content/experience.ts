export interface ExperienceEntry {
  role: string;
  organization: string;
  period: string;
  description: string;
  achievements: string[];
}

export interface ExperienceContent {
  tagline: string;
  timeline: ExperienceEntry[];
}

export const EXPERIENCE_CONTENT: ExperienceContent = {
  tagline: "A timeline of where I've built and learned.",
  timeline: [
    {
      role: 'SNRT Internship',
      organization: 'SNRT · 1 month · Salé, Morocco',
      period: '2024',
      description:
        'Developed a Laravel application under the supervision of the head of the building and television archive service.',
      achievements: ['Video archive management', 'Admin interface', 'Team collaboration'],
    },
    {
      role: 'Graphic Designer Freelance',
      organization: 'Upwork & Fiverr · Salé',
      period: '2022 – 2024',
      description:
        'Graphic design experience for international clients, including visual identity development, creative project management, and team collaboration.',
      achievements: ['Visual identities', 'Creative projects', 'International collaboration'],
    },
    {
      role: 'Digital Project',
      organization: 'Studies and personal practice',
      period: '2020 – 2022',
      description:
        'Designed personal web projects focused on front-end development, interface design, and content structure.',
      achievements: ['Clean front-end', 'UI experimentation', 'Continuous learning'],
    },
    {
      role: 'Continuous Learning',
      organization: 'Web and digital design',
      period: '2018 – 2020',
      description:
        'Learned web development fundamentals, graphic design, and the tools needed to build clean, effective interfaces.',
      achievements: ['Web fundamentals', 'Design software', 'Self-reliance'],
    },
  ],
};
