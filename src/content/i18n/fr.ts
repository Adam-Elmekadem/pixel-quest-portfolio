import type { ContentOverlay } from './types';

export const fr: ContentOverlay = {
  profile: {
    title: 'Développeur Full-Stack',
    location: 'Salé, Maroc',
    tagline: 'Je crée des produits complets pour le web, le mobile et le desktop, avec un œil de designer.',
    bio: [
      "Je suis Adam Elmekadem, développeur full-stack et graphiste à Salé, au Maroc. Je suis titulaire d'un Diplôme de Technicien Spécialisé (DTS) en Développement Digital de la CMC Tamesna, et j'enseigne actuellement l'informatique aux élèves du primaire et du collège à l'Institut Jenin.",
      "Je développe avec React, Next.js, TypeScript, Laravel et Supabase, et je soigne la performance, l'accessibilité et les petits détails qui rendent une interface claire. Avant le code, j'ai passé plus de 2 ans à concevoir des identités visuelles pour des clients internationaux.",
    ],
    stats: ['Projets livrés', 'Années de design en freelance', 'Langues parlées'],
    languages: [
      { name: 'Arabe', level: 'langue maternelle' },
      { name: 'Français', level: 'B2' },
      { name: 'Anglais', level: 'B1' },
      { name: 'Japonais', level: 'A1' },
    ],
    cvLabel: 'Télécharger le CV (PDF)',
  },
  experience: {
    tagline: "Les étapes où j'ai construit, enseigné et appris.",
    timeline: {
      'jenin-teacher': {
        role: "Professeur d'informatique",
        organization: 'Institut Jenin',
        description: "Enseignement de l'informatique aux élèves du primaire et du collège : cours, exercices et évaluations.",
        achievements: ['Enseignement', 'Préparation des cours', 'Accompagnement des élèves'],
      },
      'snrt-2026': {
        role: 'Stagiaire en développement logiciel',
        organization: 'SNRT · 1 mois · Salé, Maroc',
        description: "Développement d'une application web full-stack avec Spring Boot et React, encadré par le chef du département informatique (DISI).",
        achievements: ['API Spring Boot', 'Front-end React', "Travail d'équipe"],
      },
      'snrt-2025': {
        role: 'Stagiaire en développement logiciel',
        organization: 'SNRT · 1 mois · Salé, Maroc',
        description: "Développement d'une application Laravel pour gérer les archives vidéo de la télévision.",
        achievements: ["Gestion d'archives vidéo", "Interface d'administration", "Travail d'équipe"],
      },
      'cmc-dts': {
        role: 'DTS en Développement Digital',
        organization: "CMC Tamesna, Groupe d'Excellence",
        description: 'Diplôme de Technicien Spécialisé en Développement Digital.',
        achievements: ['Développement full-stack', "Projets d'équipe", 'Opportunia, Showcase'],
      },
      'freelance-design': {
        role: 'Graphiste freelance',
        organization: 'Upwork et Fiverr · à distance',
        description: 'Identités visuelles et projets créatifs pour des clients internationaux.',
        achievements: ['Identités visuelles', 'Projets créatifs', 'Collaboration internationale'],
      },
    },
  },
  projects: {
    easymouse: {
      role: 'Développeur et designer, seul sur le projet',
      summary: 'Application Android et compagnon Windows qui transforment un téléphone en pavé tactile, télécommande de présentation et mini clavier, appairés par QR code.',
      highlights: ['Modes pavé tactile, présentation et mini clavier', 'Connexion rapide par QR code', 'Versions et notes servies depuis Supabase', 'v1.0.1 publiée en décembre 2026'],
    },
    vibera: {
      role: 'Développeur full-stack',
      summary: 'Cinéma, musique, anime et jeux vidéo dans un seul univers, alimenté par un pipeline de données automatisé.',
      highlights: ['Un connecteur par source, instantanés bruts hachés, normalisation en SQL', 'Top 2 000 des titres AniList importés, mis à jour chaque jour', 'Anglais, français et arabe (RTL)'],
    },
    offchat: {
      role: 'Développeur, seul sur le projet',
      summary: 'Messagerie pair-à-pair hors ligne et chiffrée de bout en bout, en terminal sur réseau local.',
      highlights: ['Découverte UDP, sessions TCP', 'X25519 + ChaCha20-Poly1305', 'Monorepo hexagonal, .exe Windows autonome'],
    },
    showcase: {
      year: '2025-aujourd’hui',
      role: 'Développeur full-stack (web, API et mobile)',
      summary: 'Plateforme sociale de suivi de films : noter, critiquer, suivre des utilisateurs, listes à voir, listes et vitrines partageables.',
      highlights: ['API REST sécurisée avec Laravel Sanctum', 'Synchronisation TMDB', 'Notifications et @mentions', 'Vitrines exportables en image', 'Application mobile Expo'],
    },
    opportunia: {
      role: 'Développeur full-stack',
      summary: 'Plateforme qui met en relation étudiants et entreprises.',
      highlights: ['API sécurisées avec Sanctum', 'Retours avec interface optimiste', "Tests et scripts d'exploitation"],
    },
  },
  skills: {
    tagline: "Les outils et disciplines que j'apporte à chaque projet, avec les projets où je les ai utilisés.",
    groups: ['Langages', 'Front-end et mobile', 'Back-end et données', 'Outils', 'Design'],
    items: { 'Visual identity and branding': 'Identité visuelle et branding' },
    soft: {
      interpersonal: ['Communication', "Travail d'équipe", 'Pédagogie'],
      leadership: ['Initiative', 'Responsabilité', 'Mentorat'],
      mindset: ['Adaptabilité', 'Créativité', 'Autonomie'],
    },
  },
  designs: {
    collections: {
      flowy: { title: 'Identité visuelle Flowy', blurb: 'Logo, logotype, sceau et déclinaisons de couleurs pour la marque Flowy.' },
      kits: { title: 'Maillots de foot (concepts)', blurb: 'Maillots concept pour le Real Madrid, le Barça, Manchester United et Arsenal, présentés en mock-up.' },
      posters: { title: 'Affiches de match', blurb: 'Affiches « prochain match », compositions et onze de départ pour la page de fans Bayern B’darija.' },
      art: { title: 'Art cinématique et anime', blurb: 'Créations personnelles autour de la lumière, de la couleur et de l’ambiance.' },
    },
    flowy: 'Identité visuelle Flowy, {i} sur 10',
    pieces: {
      'kit-rma-brown': 'Maillot concept Real Madrid, noir et or',
      'kit-barca-green-yellow': 'Maillot concept Barça, vert et jaune',
      'kit-manu-red': 'Maillot concept Manchester United, noir et rouge',
      'kit-arsenal-pink': 'Maillot concept Arsenal, noir et rose',
      'kit-rma-light-blue': 'Maillot concept Real Madrid, bleu nuit',
      'kit-rma-light-simple': 'Maillot concept Real Madrid, bleu canard',
      'poster-bayern-next-match': 'Prochain match : Bayern contre Eintracht Francfort',
      'poster-clasico-next-match': 'Prochain match : El Clásico',
      'poster-clasico-matchday': 'Jour de match : El Clásico',
      'poster-rma-lineup': 'Composition du Clásico',
      'poster-clasico-europe': 'Prochain match : Bayern contre Real Madrid',
      'poster-bayern-lineup': 'Composition : Bayern contre Real Madrid',
      'poster-rma-bayern-semi-1': 'Prochain match : Real Madrid contre Bayern',
      'poster-rma-bayern-semi-2': 'Demi-finale : Real Madrid contre Bayern',
      'poster-bayern-starting-xi': 'Onze de départ : Bayern',
      'art-cinematic-ikon': 'IKON, œuvre cinématique',
      'art-anime-stop-sign': 'Panneau stop en été, style anime',
      'art-anime-rooftop-sunset': 'Coucher de soleil sur les toits, style anime',
    },
  },
};
