export interface LevelConfig {
  id: string;
  navLabel: string;
  tileset: string;
  /** enemy folder ids, e.g. 'seaport/1' -> public/assets/enemies/seaport/1 */
  enemyIds: string[];
  /** boss folder id, e.g. 'bosses/1' -> public/assets/bosses/1 */
  bossId: string;
  /** which content module unlocks when this level's boss is beaten */
  lootContentKey: 'about' | 'skills' | 'experience';
  /** chapter number shown on the chapter board */
  chapter: number;
  /** one line shown on the chapter board */
  blurb: string;
}

export const LEVELS: LevelConfig[] = [
  {
    id: 'home',
    navLabel: 'About Me',
    tileset: 'seaport',
    enemyIds: ['seaport/1', 'seaport/2', 'seaport/3', 'seaport/4', 'seaport/5', 'seaport/6'],
    bossId: 'bosses/1',
    lootContentKey: 'about',
    chapter: 1,
    blurb: 'Who I am, where I come from and what drives me.',
  },
  {
    id: 'experience',
    navLabel: 'Experience',
    tileset: 'industrial',
    enemyIds: ['seaport/1', 'seaport/2', 'seaport/3', 'seaport/4', 'seaport/5', 'seaport/6'],
    bossId: 'bosses/2',
    lootContentKey: 'experience',
    chapter: 2,
    blurb: 'Teaching, internships at SNRT and freelance design.',
  },
  {
    id: 'skills',
    navLabel: 'Skills',
    tileset: 'green-zone',
    enemyIds: ['seaport/1', 'seaport/2', 'seaport/3', 'seaport/4', 'seaport/5', 'seaport/6'],
    bossId: 'bosses/3',
    lootContentKey: 'skills',
    chapter: 3,
    blurb: 'The tools I use, and the projects that prove it.',
  },
];
