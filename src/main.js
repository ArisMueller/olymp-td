import Phaser from 'phaser';
import { TitleScene } from './scenes/TitleScene.js';
import { HeroSelectScene } from './scenes/HeroSelectScene.js';
import { GodSelectScene } from './scenes/GodSelectScene.js';
import { GameScene } from './scenes/GameScene.js';
import { GalleryScene } from './scenes/GalleryScene.js'; // nur zum Testen (?gallery)

// Grundeinstellungen des Spiels.
// Das Spielfeld ist immer 1280 x 720 gross und wird an das Browserfenster angepasst.
// Die erste Szene in der Liste startet zuerst (Startbildschirm), dann Helden- und Götterwahl, danach die Karte.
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
  scene: [TitleScene, HeroSelectScene, GodSelectScene, GameScene, GalleryScene],
});
