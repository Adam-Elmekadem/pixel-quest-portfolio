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
  /** id of the level that must be completed before this one unlocks (undefined = always unlocked) */
  requires?: string;
}

export const LEVELS: LevelConfig[] = [
  {
    id: 'home',
    navLabel: 'About Me',
    tileset: 'seaport',
    enemyIds: ['seaport/1', 'seaport/2', 'seaport/3', 'seaport/4', 'seaport/5', 'seaport/6'],
    bossId: 'bosses/1',
    lootContentKey: 'about',
  },
  {
    id: 'experience',
    navLabel: 'Experience',
    tileset: 'industrial',
    enemyIds: ['seaport/1', 'seaport/2', 'seaport/3', 'seaport/4', 'seaport/5', 'seaport/6'],
    bossId: 'bosses/2',
    lootContentKey: 'experience',
    requires: 'home',
  },
  {
    id: 'skills',
    navLabel: 'Skills',
    tileset: 'green-zone',
    enemyIds: ['seaport/1', 'seaport/2', 'seaport/3', 'seaport/4', 'seaport/5', 'seaport/6'],
    bossId: 'bosses/3',
    lootContentKey: 'skills',
    requires: 'experience',
  },
];
