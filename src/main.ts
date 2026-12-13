import Phaser from 'phaser';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './ui/ui.css';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { LevelScene } from './scenes/LevelScene';
import { HubScene } from './scenes/HubScene';
import { InteriorScene } from './scenes/InteriorScene';
import { levelSelectMenu } from './ui/LevelSelectMenu';
import { mountQuickLinks } from './ui/QuickLinks';
import { titleScreen } from './ui/TitleScreen';
import { creditsPanel, difficultyPanel, optionsPanel } from './ui/InfoPanels';
import { getSettings } from './state/settings';
import { applyDocumentLanguage } from './i18n';
import { audio } from './audio';

mountQuickLinks();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  pixelArt: true,
  backgroundColor: '#1a120b',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 900 },
      debug: false,
    },
  },
  scene: [BootScene, TitleScene, HubScene, LevelScene, InteriorScene],
};

let game!: Phaser.Game;

/** The first Play (or first chapter) asks Story or Hard once; Options can change it later. */
function withDifficulty(run: () => void): void {
  if (getSettings().difficulty) run();
  else difficultyPanel.show(run, showTitle);
}

function startLevel(levelId: string): void {
  if (levelId !== 'gallery' && levelId !== 'studio' && !getSettings().difficulty) {
    withDifficulty(() => startLevel(levelId));
    return;
  }
  game.scene.stop('Title');
  game.scene.stop('Hub');
  if (levelId === 'gallery' || levelId === 'studio') {
    game.scene.start('Interior', { kind: levelId });
    return;
  }
  game.scene.start('Level', { levelId });
}

function startHub(): void {
  game.scene.stop('Title');
  game.scene.start('Hub');
}

export function showTitle(): void {
  game.scene.stop('Level');
  game.scene.stop('Hub');
  game.scene.stop('Interior');
  if (!game.scene.isActive('Title')) game.scene.start('Title');
  audio.play('title');
  titleScreen.show({
    onPlay: () => withDifficulty(startHub),
    onChapters: () => levelSelectMenu.show({ onSelectLevel: startLevel, onBack: showTitle }),
    onPortfolio: () => {
      window.location.href = 'portfolio.html';
    },
    onOptions: () => optionsPanel.show(),
    onCredits: () => creditsPanel.show(),
  });
}

// fonts first, so canvas text (Pixelify / Arabixel) never renders with a fallback
void applyDocumentLanguage().then(() => {
  game = new Phaser.Game(config);
  // ?debug exposes the game for automated play tests
  if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __pq: Phaser.Game }).__pq = game;
  game.events.once('assetsReady', showTitle);
  game.events.on('pq:title', showTitle);
});
