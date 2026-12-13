export interface AboutContent {
  name: string;
  tagline: string;
  bio: string[];
  stats: Array<{ label: string; value: string }>;
  contact: Array<{ label: string; href: string }>;
}

export const ABOUT_CONTENT: AboutContent = {
  name: 'Adam Elmekadem',
  tagline: 'I create projects that blend creativity and functionality.',
  bio: [
    'I am Adam Elmekadem, 23 years old, a digital developer and graphic designer. I build web projects that combine creativity and functionality, with a strong drive to innovate.',
    'I am especially interested in performance, accessibility, and the details that make an interface clearer. When I am not coding, I explore new tools and refine visual ideas.',
  ],
  stats: [
    { label: 'Years', value: '23' },
    { label: 'Freelance Years', value: '2+' },
    { label: 'Projects', value: '10+' },
  ],
  contact: [
    { label: 'Email', href: 'mailto:adamelmekadem61@gmail.com' },
    { label: 'GitHub', href: 'https://github.com/Adam-Elmekadem' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/adam-elmekadem' },
  ],
};
