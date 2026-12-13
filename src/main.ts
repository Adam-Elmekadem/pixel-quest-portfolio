import Phaser from 'phaser';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './ui/ui.css';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { LevelScene } from './scenes/LevelScene';
import { levelSelectMenu } from './ui/LevelSelectMenu';
import { mountQuickLinks } from './ui/QuickLinks';
import { titleScreen } from './ui/TitleScreen';
import { creditsPanel, optionsPanel } from './ui/InfoPanels';

mountQuickLinks();

const game = new Phaser.Game({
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
  scene: [BootScene, TitleScene, LevelScene],
});

function startLevel(levelId: string): void {
  game.scene.stop('Title');
  game.scene.start('Level', { levelId });
}

export function showTitle(): void {
  game.scene.stop('Level');
  if (!game.scene.isActive('Title')) game.scene.start('Title');
  titleScreen.show({
    onPlay: () => levelSelectMenu.show({ onSelectLevel: startLevel, onBack: showTitle }),
    onPortfolio: () => {
      window.location.href = 'portfolio.html';
    },
    onOptions: () => optionsPanel.show(),
    onCredits: () => creditsPanel.show(),
  });
}

game.events.once('assetsReady', showTitle);
