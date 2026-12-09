import Phaser from 'phaser';
import '@fontsource/cinzel-decorative/latin-900.css'; // Titelschrift
import '@fontsource/cinzel/latin-700.css'; // Schrift für Knöpfe
import { TitleScene } from './scenes/TitleScene.js';
import { HeroSelectScene } from './scenes/HeroSelectScene.js';
import { GodSelectScene } from './scenes/GodSelectScene.js';
import { GameScene } from './scenes/GameScene.js';
import { MapScene } from './scenes/MapScene.js';
import { EndingScene } from './scenes/EndingScene.js';
import { GalleryScene } from './scenes/GalleryScene.js'; // nur zum Testen (?gallery)
import { getSetting } from './data/settings.js';
import { showMobileNotice } from './ui/mobileNotice.js';

// Einstellung «Bildschirm wackelt» (Wahl «Extras: I3»): ausgeschaltet macht jedes Wackeln nichts
const originalShake = Phaser.Cameras.Scene2D.Camera.prototype.shake;
Phaser.Cameras.Scene2D.Camera.prototype.shake = function (...args) {
  if (!getSetting('shake')) return this;
  return originalShake.apply(this, args);
};

// Erst die Schriften laden, dann das Spiel starten (sonst erscheint kurz eine Ersatzschrift).
// Auf dem Handy (ohne Maus) kommt stattdessen ein Hinweis mit dem Link (Wahl «Übergabe: H1»).
const fonts = ['900 40px "Cinzel Decorative"', '700 40px "Cinzel"'].map((f) => document.fonts.load(f));
if (!showMobileNotice()) {
  Promise.all(fonts)
    .catch(() => {})
    .finally(startGame);
}

// Grundeinstellungen des Spiels.
// Das Spielfeld ist immer 1280 x 720 gross und wird an das Browserfenster angepasst.
// Die erste Szene in der Liste startet zuerst (Startbildschirm), dann Helden- und Götterwahl, danach die Karte.
function startGame() {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: 1280,
    height: 720,
    backgroundColor: '#14100d',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [TitleScene, HeroSelectScene, GodSelectScene, GameScene, MapScene, EndingScene, GalleryScene],
  });
  // Nur auf dem Testserver: Testwerkzeuge erreichen das Spiel von aussen (online gibt es das nicht)
  if (import.meta.env.DEV) window.__game = game;
}
