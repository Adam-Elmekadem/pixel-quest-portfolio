import { t } from '../i18n';

const SEAPORT = ['seaport/1', 'seaport/2', 'seaport/3', 'seaport/4', 'seaport/5', 'seaport/6'];
/** each chapter mixes the original crew with its own monsters */
const pool = (...ids: string[]): string[] => [...SEAPORT, ...ids];

export interface LevelConfig {
  id: string;
  navLabel: string;
  /** environment id from config/environments */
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
    navLabel: t('ch.home'),
    tileset: 'golden-forest',
    enemyIds: pool('friend/slime', 'monsters/mushroom', 'friend/bat', 'monsters/goblin', 'friend/reaper', 'nightborne', 'friend/sandworm'),
    bossId: 'bosses/1',
    lootContentKey: 'about',
    chapter: 1,
    blurb: t('ch.home.blurb'),
  },
  {
    id: 'experience',
    navLabel: t('ch.experience'),
    tileset: 'city',
    enemyIds: pool('monsters/goblin', 'monsters/eye', 'friend/biter', 'monsters/skeleton', 'friend/reaper', 'nightborne', 'necromancer'),
    bossId: 'bosses/bringer',
    lootContentKey: 'experience',
    chapter: 2,
    blurb: t('ch.experience.blurb'),
  },
  {
    id: 'skills',
    navLabel: t('ch.skills'),
    tileset: 'night-woods',
    enemyIds: pool('friend/slime', 'friend/bat', 'monsters/eye', 'friend/biter', 'monsters/skeleton', 'friend/sandworm', 'necromancer'),
    bossId: 'bosses/shadow',
    lootContentKey: 'skills',
    chapter: 3,
    blurb: t('ch.skills.blurb'),
  },
];
