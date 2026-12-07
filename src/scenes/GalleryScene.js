import Phaser from 'phaser';
import { createUnitTextures } from '../art/units.js';
import { createBuildingTextures } from '../art/buildings.js';

// Nur zum Testen auf dem eigenen PC (?gallery): zeigt alle Pixel-Bilder gross nebeneinander.
export class GalleryScene extends Phaser.Scene {
  constructor() {
    super('GalleryScene');
  }

  create() {
    createUnitTextures(this);
    createBuildingTextures(this);
    this.add.rectangle(640, 360, 1280, 720, 0x6a9a3e);
    const groups = [
      ['enemy-soldier', 'enemy-satyr', 'enemy-skeleton', 'enemy-hoplite', 'enemy-harpy', 'enemy-centaur', 'enemy-cow', 'enemy-crab'],
      ['hero-herkules', 'hero-athene', 'hero-yannick', 'unit-hoplite', 'unit-ares', 'tower-archer-man', 'rally-flag', 'build-spot'],
      ['tower-archer-0', 'tower-archer-1', 'tower-archer-2', 'tower-temple-0', 'tower-temple-1', 'tower-temple-2'],
      ['tower-barracks-0', 'tower-barracks-1', 'tower-barracks-2', 'deco-olive-0', 'deco-cypress', 'deco-house-0', 'deco-house-1', 'deco-house-2', 'gate-tower'],
    ];
    const scales = [2, 2, 1.4, 1.2];
    const ys = [90, 250, 420, 610];
    groups.forEach((keys, row) => {
      keys.forEach((key, i) => {
        const x = 80 + i * (1200 / keys.length);
        this.add.image(x, ys[row], key).setScale(scales[row]);
      });
    });
  }
}
