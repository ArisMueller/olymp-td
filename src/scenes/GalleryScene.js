import Phaser from 'phaser';
import { createUnitTextures, FRAME_NAMES } from '../art/units.js';
import { createBuildingTextures } from '../art/buildings.js';
import { createEffectTextures } from '../art/effects.js';
import { createItemTextures, gearIconKey, potionIconKey } from '../art/items.js';
import { GEAR_ORDER, POTION_ORDER } from '../data/items.js';
import { createMedusaSketches } from '../art/medusaSketches.js';

// Nur zum Testen auf dem eigenen PC (?gallery): zeigt alle Pixel-Bilder gross nebeneinander.
export class GalleryScene extends Phaser.Scene {
  constructor() {
    super('GalleryScene');
  }

  create() {
    createUnitTextures(this);
    createBuildingTextures(this);
    this.add.rectangle(640, 360, 1280, 720, 0x6a9a3e);
    const mode = new URLSearchParams(window.location.search).get('gallery');
    // ?gallery=items: alle Items in allen Seltenheiten und die Effekt-Bilder
    if (mode === 'items') {
      createEffectTextures(this);
      createItemTextures(this);
      GEAR_ORDER.forEach((id, row) => {
        for (let t = 0; t < 4; t++) {
          const key = gearIconKey(id, t);
          this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
          this.add.image(60 + t * 70, 40 + row * 80, key).setScale(2);
        }
      });
      POTION_ORDER.forEach((id, i) => this.add.image(380, 40 + i * 80, potionIconKey(id)).setScale(2));
      const fx = ['fx-arrow', 'fx-javelin', 'fx-hero-spear', 'fx-wisdom-spear', 'fx-orb', 'fx-boulder', 'fx-pot',
        'fx-eagle-0', 'fx-eagle-1', 'fx-flame-0', 'fx-flame-1', 'fx-bubble', 'fx-swoosh', 'fx-crack', 'fx-scorch',
        'fx-zone-wrath', 'fx-bolt-0', 'fx-target'];
      fx.forEach((key, i) => {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
        const big = ['fx-zone-wrath', 'fx-bolt-0', 'fx-scorch', 'fx-crack', 'fx-target', 'fx-bubble', 'fx-swoosh'].includes(key);
        this.add.image(520 + (i % 6) * 125, 90 + Math.floor(i / 6) * 220, key).setScale(big ? 1 : 2.5);
      });
      return;
    }
    // ?gallery=frames: jede Figur in allen Posen (stehen, Schritt 1, Schritt 2, ausholen, zuschlagen)
    if (mode === 'frames') {
      const keys = ['hero-herkules', 'hero-athene', 'hero-yannick', 'unit-hoplite-1', 'unit-ares', 'enemy-soldier',
        'enemy-satyr', 'enemy-skeleton', 'enemy-hoplite', 'enemy-centaur', 'enemy-harpy', 'enemy-cow'];
      keys.forEach((key, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        FRAME_NAMES.forEach((name, f) => {
          const k = name ? `${key}-${name}` : key;
          if (!this.textures.exists(k)) return;
          this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);
          this.add.image(70 + col * 640 + f * 120, 62 + row * 118, k).setScale(2.5);
        });
      });
      this.add.image(70 + 5 * 120, 62 + 4 * 118, 'enemy-skeleton-bones').setScale(2.5);
      return;
    }
    // ?gallery=kaserne: die Kaserne in drei Stufen mit ihren Hopliten (gross und in Spielgrösse)
    if (mode === 'kaserne') {
      const style = { fontFamily: 'Georgia, serif', fontSize: '22px', color: '#ffffff', stroke: '#000000', strokeThickness: 4 };
      ['Stufe I: Rekruten', 'Stufe II: Bronze-Hopliten', 'Stufe III: Elite'].forEach((label, i) => {
        const x = 220 + i * 420;
        const key = `tower-barracks-${i}`;
        const unit = `unit-hoplite-${i}`;
        this.add.text(x, 24, label, style).setOrigin(0.5, 0);
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.textures.get(unit).setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.add.image(x - 60, 230, key).setScale(2.5);
        this.add.image(x + 120, 240, unit).setScale(3.5);
        // in Spielgrösse: Bauplatz, Kaserne, drei Hopliten am Sammelplatz dahinter
        this.add.image(x, 590, 'build-spot');
        for (const [dx, dy] of [[-20, -12], [20, -12], [0, 16]]) {
          this.add.image(x + dx, 530 + dy - 4, unit).setDepth(1); // wie im Spiel: vor dem Gebäude
        }
        this.add.image(x, 598, key).setOrigin(0.5, 41 / 48);
      });
      return;
    }
    // ?gallery=medusa: drei Skizzen für Medusa, gross und in Spielgrösse neben Held und Hopliten
    if (mode === 'medusa') {
      createMedusaSketches(this);
      this.add.rectangle(640, 360, 1280, 720, 0x9a8a70); // Felsboden vom Bergpass
      const style = { fontFamily: 'Georgia, serif', fontSize: '24px', color: '#ffffff', stroke: '#000000', strokeThickness: 5 };
      ['M1 Schlangenleib', 'M2 Grünes Gewand', 'M3 Goldene Flügel'].forEach((label, i) => {
        const x = 220 + i * 420;
        const key = `sketch-medusa-${'abc'[i]}`;
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.add.text(x, 16, label, style).setOrigin(0.5, 0);
        this.add.image(x, 300, key).setScale(7.5);
        // in Spielgrösse: Medusa, davor ein Held und ein Hoplit
        this.add.ellipse(x, 668, 50, 12, 0x000000, 0.25);
        this.add.image(x, 668, key).setOrigin(0.5, 65 / 67);
        this.textures.get('hero-athene').setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.add.image(x + 70, 668, 'hero-athene').setOrigin(0.5, 1).setScale(1.25 * 0.9).setFlipX(true);
        this.add.image(x - 70, 668, 'unit-hoplite-1').setOrigin(0.5, 1).setScale(0.88);
      });
      return;
    }
    // ?gallery=crab: der Riesenkrebs in allen Posen
    if (mode === 'crab') {
      FRAME_NAMES.forEach((name, f) => {
        const k = name ? `enemy-crab-${name}` : 'enemy-crab';
        this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.add.image(130 + f * 250, 360, k).setScale(2.8);
      });
      return;
    }
    // ?gallery=zoom: Figuren 4-fach vergrössert, scharf gezeichnet
    if (mode === 'zoom') {
      const keys = ['enemy-soldier', 'enemy-satyr', 'enemy-skeleton', 'enemy-hoplite', 'enemy-harpy', 'enemy-centaur', 'enemy-cow',
        'hero-herkules', 'hero-athene', 'hero-yannick', 'unit-hoplite-1', 'unit-ares', 'tower-archer-man', 'enemy-crab'];
      keys.forEach((key, i) => {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
        const col = i % 7;
        const row = Math.floor(i / 7);
        this.add.image(95 + col * 180, 190 + row * 330, key).setScale(key === 'enemy-crab' ? 2 : 4);
      });
      return;
    }
    const groups = [
      ['enemy-soldier', 'enemy-satyr', 'enemy-skeleton', 'enemy-hoplite', 'enemy-harpy', 'enemy-centaur', 'enemy-cow', 'enemy-crab'],
      ['hero-herkules', 'hero-athene', 'hero-yannick', 'unit-hoplite-1', 'unit-ares', 'tower-archer-man', 'rally-flag', 'build-spot'],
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
