import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';

// Grundeinstellungen des Spiels.
// Das Spielfeld ist immer 1280 x 720 gross und wird an das Browserfenster angepasst.
new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#14100d',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [GameScene],
});
