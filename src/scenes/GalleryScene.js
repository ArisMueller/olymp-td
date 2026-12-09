import Phaser from 'phaser';
import { createUnitTextures, FRAME_NAMES } from '../art/units.js';
import { createBuildingTextures } from '../art/buildings.js';
import { createEffectTextures } from '../art/effects.js';
import { createItemTextures, gearIconKey, potionIconKey } from '../art/items.js';
import { GEAR_ORDER, POTION_ORDER } from '../data/items.js';
import { stoneKey } from '../art/stone.js';
import { createMap2Background, spotGround as spotGround2 } from '../art/map2Background.js';
import { createMap3Background, spotGround as spotGround3 } from '../art/map3Background.js';
import { MAP2 } from '../data/map2.js';
import { MAP3 } from '../data/map3.js';
import { createMap4Background, spotGround as spotGround4 } from '../art/map4Background.js';
import { MAP4 } from '../data/map4.js';
import { FOES2_KEYS } from '../art/foes2.js';
import { FOES3_KEYS } from '../art/foes3.js';
import { FOES4_KEYS } from '../art/foes4.js';
import { KERB_POSES } from '../art/kerberos.js';
import { HADES_POSES } from '../art/hades.js';
import { MINO_POSES } from '../art/minotaur.js';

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
    // ?gallery=foes2 / foes3: die neuen Gegner von Karte 2 / 3 in allen Posen (gross), rechts in Spielgrösse neben einem Hopliten
    if (mode === 'foes2' || mode === 'foes3' || mode === 'foes4') {
      this.add.rectangle(640, 360, 1280, 720, { foes2: 0x9a8a70, foes3: 0x3a3440, foes4: 0x3e4a46 }[mode]); // Boden der Karte
      ({ foes2: FOES2_KEYS, foes3: FOES3_KEYS, foes4: FOES4_KEYS })[mode].forEach((key, row) => {
        const y = 120 + row * 230;
        FRAME_NAMES.forEach((name, f) => {
          const k = name ? `${key}-${name}` : key;
          if (!this.textures.exists(k)) return;
          this.textures.get(k).setFilter(1);
          this.add.image(90 + f * 185, y, k).setScale(3.4);
        });
        this.add.image(1080, y + 60, 'unit-hoplite-1').setScale(0.88).setOrigin(0.5, 1);
        this.add.image(1140, y + 60, key).setOrigin(0.5, 1);
        this.add.image(1200, y + 60, stoneKey(this, key)).setOrigin(0.5, 1);
      });
      // Karte 3: ein eingesponnener Turm (Netz der Höhlenspinne)
      if (mode === 'foes3') {
        this.add.image(1000, 380, 'tower-archer-2');
        this.add.image(1000, 380, 'fx-web');
      }
      return;
    }
    // ?gallery=kerberos: Kerberos in allen Posen (gross), unten in Spielgrösse neben Hoplit, Höllenhund, Held und Minotaurus
    if (mode === 'kerberos') {
      this.add.rectangle(640, 360, 1280, 720, 0x3e4a46);
      KERB_POSES.forEach((name, i) => {
        const key = name ? `enemy-kerberos-${name}` : 'enemy-kerberos';
        this.textures.get(key).setFilter(1);
        const x = 130 + (i % 5) * 255;
        const y = 8 + Math.floor(i / 5) * 225;
        this.add.image(x, y, key).setScale(2.2).setOrigin(0.5, 0);
        this.add.text(x, y + 196, name || 'stehen', { fontSize: '14px', color: '#ffffff' }).setOrigin(0.5, 0);
      });
      const base = 700;
      this.add.image(330, base, 'unit-hoplite-1').setScale(0.88).setOrigin(0.5, 1);
      this.add.image(390, base, 'enemy-hound').setOrigin(0.5, 1);
      this.add.image(450, base, 'hero-herkules').setScale(1.25 * 1.12).setOrigin(0.5, 1);
      this.add.image(550, base, 'enemy-minotaur').setOrigin(0.5, 1);
      this.add.image(680, base, 'enemy-kerberos').setOrigin(0.5, 1);
      this.add.image(810, base, 'enemy-kerberos-fire').setOrigin(0.5, 1);
      this.add.image(940, base, stoneKey(this, 'enemy-kerberos')).setOrigin(0.5, 1);
      this.add.image(1070, base, 'enemy-kerberos-sleep').setOrigin(0.5, 1);
      return;
    }
    // ?gallery=hades: Hades in allen Posen (gross), sein Thron, unten in Spielgrösse neben Hoplit, Held, Minotaurus und Kerberos
    if (mode === 'hades') {
      this.add.rectangle(640, 360, 1280, 720, 0x3e4a46);
      HADES_POSES.forEach((name, i) => {
        const key = name ? `enemy-hades-${name}` : 'enemy-hades';
        this.textures.get(key).setFilter(1);
        const x = 95 + i * 160;
        this.add.image(x, 6, key).setScale(1.9).setOrigin(0.5, 0);
        this.add.text(x, 226, name || 'stehen', { fontSize: '14px', color: '#ffffff' }).setOrigin(0.5, 0);
      });
      // der Thron (gross) mit dem sitzenden Hades, daneben leer
      for (const k of ['hades-throne', 'enemy-hades-sit', 'fx-hades-helm']) this.textures.get(k).setFilter(1);
      this.add.image(160, 480, 'hades-throne').setScale(2).setOrigin(0.5, 1);
      this.add.image(168, 496, 'enemy-hades-sit').setScale(2).setOrigin(0.5, 1);
      this.add.image(360, 480, 'hades-throne').setScale(2).setOrigin(0.5, 1);
      this.add.image(470, 470, 'fx-hades-helm').setScale(3);
      const base = 700;
      this.add.image(560, base, 'unit-hoplite-1').setScale(0.88).setOrigin(0.5, 1);
      this.add.image(610, base, 'hero-herkules').setScale(1.25 * 1.12).setOrigin(0.5, 1);
      this.add.image(700, base, 'enemy-minotaur').setOrigin(0.5, 1);
      this.add.image(820, base, 'enemy-kerberos').setOrigin(0.5, 1);
      this.add.image(930, base, 'enemy-hades').setOrigin(0.5, 1);
      this.add.image(1010, base, 'enemy-hades-cast').setOrigin(0.5, 1);
      this.add.image(1090, base, 'enemy-hades').setOrigin(0.5, 1).setTint(0xb4a4cc);
      this.add.image(1180, base - 6, 'hades-throne').setOrigin(0.5, 1);
      this.add.image(1184, base + 2, 'enemy-hades-sit').setOrigin(0.5, 1);
      return;
    }

    // ?gallery=minotaurus: der Minotaurus in allen Posen (gross), unten in Spielgrösse neben Hoplit, Stierkrieger und Held
    if (mode === 'minotaurus') {
      this.add.rectangle(640, 360, 1280, 720, 0x3a3440);
      MINO_POSES.forEach((name, i) => {
        const key = name ? `enemy-minotaur-${name}` : 'enemy-minotaur';
        this.textures.get(key).setFilter(1);
        const x = 110 + (i % 6) * 212;
        const y = 20 + Math.floor(i / 6) * 230;
        this.add.image(x, y, key).setScale(2.3).setOrigin(0.5, 0);
        this.add.text(x, y + 205, name || 'stehen', { fontSize: '14px', color: '#ffffff' }).setOrigin(0.5, 0);
      });
      const base = 690;
      this.add.image(380, base, 'unit-hoplite-1').setScale(0.88).setOrigin(0.5, 1);
      this.add.image(430, base, 'enemy-bullman').setOrigin(0.5, 1);
      this.add.image(490, base, 'hero-herkules').setScale(1.25 * 1.12).setOrigin(0.5, 1);
      this.add.image(590, base, 'enemy-minotaur').setOrigin(0.5, 1);
      this.add.image(700, base, 'enemy-minotaur').setOrigin(0.5, 1).setTint(0xffa090);
      this.add.image(810, base, stoneKey(this, 'enemy-minotaur')).setOrigin(0.5, 1);
      this.add.image(920, base, 'enemy-minotaur-w1').setOrigin(0.5, 1).setTint(0x000000).setTintMode(Phaser.TintModes.FILL).setAlpha(0.55);
      return;
    }
    // ?gallery=map2 / map3: nur die Landschaft der Karte, ohne Leisten und ohne Bauplätze (Bild für das Bauplatz-Werkzeug)
    if (mode === 'map2' || mode === 'map3' || mode === 'map4') {
      createEffectTextures(this);
      if (mode === 'map2') createMap2Background(this, { ...MAP2, buildSpots: [] });
      else if (mode === 'map3') createMap3Background(this, { ...MAP3, buildSpots: [] });
      else createMap4Background(this, { ...MAP4, buildSpots: [] });
      const spotGround = { map2: spotGround2, map3: spotGround3, map4: spotGround4 }[mode];
      // erlaubte Stellen für Bauplätze (alle 5 Pixel), als Lauflängen pro Zeile, für das Werkzeug
      const rows = [];
      for (let y = 45; y <= 640; y += 5) {
        const runs = [];
        let cur = 0;
        let n = 0;
        for (let x = 0; x < 1280; x += 5) {
          const v = spotGround(this, x, y) ? 1 : 0;
          if (v === cur) n++;
          else {
            runs.push(n);
            cur = v;
            n = 1;
          }
        }
        runs.push(n);
        rows.push(runs.join('.'));
      }
      console.log('MASK ' + rows.join('|'));
      return;
    }
    // ?gallery=items: alle Items in allen Seltenheiten und die Effekt-Bilder
    if (mode === 'items') {
      createEffectTextures(this);
      createItemTextures(this);
      // Ausrüstung in zwei Spalten (je 9), daneben die Tränke; die Effekt-Bilder zeigt ?gallery=fx
      GEAR_ORDER.forEach((id, i) => {
        const col = Math.floor(i / 9);
        const row = i % 9;
        for (let t = 0; t < 4; t++) {
          const key = gearIconKey(id, t);
          this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
          this.add.image(60 + col * 330 + t * 70, 40 + row * 80, key).setScale(2);
        }
      });
      POTION_ORDER.forEach((id, i) => this.add.image(740 + Math.floor(i / 9) * 90, 40 + (i % 9) * 80, potionIconKey(id)).setScale(2));
      // Trojanisches Pferd auf dem Weg: zu und offen
      ['fx-trojan', 'fx-trojan-open'].forEach((key, i) => {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.add.image(1010, 150 + i * 220, key).setScale(3);
      });
      return;
    }
    if (mode === 'fx') {
      createEffectTextures(this);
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
    // ?gallery=medusa: Medusa in allen Posen (gross), als Statue, ihre Schlangen und in Spielgrösse neben Held und Hopliten
    if (mode === 'medusa') {
      this.add.rectangle(640, 360, 1280, 720, 0x9a8a70); // Felsboden vom Bergpass
      const keys = [...FRAME_NAMES.map((n) => (n ? `enemy-medusa-${n}` : 'enemy-medusa')), stoneKey(this, 'enemy-medusa')];
      keys.forEach((k, i) => {
        this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.add.image(110 + i * 210, 220, k).setScale(3.4);
      });
      FRAME_NAMES.forEach((n, i) => {
        const k = n ? `enemy-snake-${n}` : 'enemy-snake';
        this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.add.image(110 + i * 210, 470, k).setScale(4);
      });
      this.add.ellipse(640, 668, 50, 12, 0x000000, 0.25);
      this.add.image(640, 668, 'enemy-medusa').setOrigin(0.5, 65 / 67);
      this.add.image(710, 668, 'hero-athene').setOrigin(0.5, 1).setScale(1.25 * 0.9).setFlipX(true);
      this.add.image(570, 668, 'unit-hoplite-1').setOrigin(0.5, 1).setScale(0.88);
      this.add.image(800, 660, 'enemy-snake');
      return;
    }    // ?gallery=crab: der Riesenkrebs in allen Posen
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
