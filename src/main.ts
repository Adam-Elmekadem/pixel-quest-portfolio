import Phaser from 'phaser';
import './ui/ui.css';
import { BootScene } from './scenes/BootScene';
import { LevelScene } from './scenes/LevelScene';
import { levelSelectMenu } from './ui/LevelSelectMenu';
import { mountQuickLinks } from './ui/QuickLinks';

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
  backgroundColor: '#0a0a12',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 900 },
      debug: false,
    },
  },
  scene: [BootScene, LevelScene],
});

game.events.once('assetsReady', () => {
  levelSelectMenu.show((levelId) => {
    game.scene.start('Level', { levelId });
  });
});
