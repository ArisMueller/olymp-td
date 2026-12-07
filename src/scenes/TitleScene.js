import Phaser from 'phaser';
import { createUnitTextures, sharpen } from '../art/units.js';
import { createScreenTextures } from '../art/screens.js';
import { createTitleTextures } from '../art/titleArt.js';
import { Animator } from '../objects/Animator.js';

const FONT = 'Georgia, serif';
const TITLE = "Yanndalf's Revenge";

// Startbildschirm: Abendhimmel über dem Küstendorf, der Olymp in den Wolken.
// Variante 'army' (Standard): die drei Helden auf dem Hügel, unten marschiert die Armee der Unterwelt.
// Variante 'solo' (?title=solo): Yanndalf allein, gross im Vordergrund.
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    // Testmodi (nur auf dem eigenen PC): direkt ins Spiel oder in die Bildergalerie
    const params = new URLSearchParams(window.location.search);
    if (import.meta.env.DEV && (params.has('autotest') || params.has('fxdemo'))) {
      this.scene.start('GameScene', { heroId: params.get('hero') || 'herkules', godId: params.get('god') || 'zeus' });
      return;
    }
    if (import.meta.env.DEV && params.has('gallery')) {
      this.scene.start('GalleryScene');
      return;
    }

    createUnitTextures(this);
    createScreenTextures(this);
    createTitleTextures(this);
    this.add.image(0, 0, 'bg-title').setOrigin(0, 0);
    this.figures = []; // alles, was läuft oder sich bewegt

    this.createArmy();
    if (params.get('title') === 'solo') this.createSolo();
    else this.createHeroes();
    this.createTitle();
  }

  // Punkt auf dem Weg im Tal (t = 0 ganz hinten rechts, t = 1 vorne beim Hügel)
  pathPoint(t) {
    return { x: 1280 - t * 600, y: (268 + t * 40 + Math.sin(t * 6) * 4) * 2 };
  }

  createArmy() {
    const kinds = ['soldier', 'skeleton', 'soldier', 'hoplite', 'satyr', 'skeleton', 'soldier', 'centaur'];
    for (let i = 0; i < 22; i++) {
      const kind = kinds[i % kinds.length];
      const img = this.add.image(0, 0, `enemy-${kind}`).setFlipX(true).setTint(0xb8a8c8).setOrigin(0.5, 1);
      this.figures.push({
        img,
        anim: new Animator(img, `enemy-${kind}`),
        t: (i / 22) * 0.9,
        lane: (i % 3) - 1, // drei Reihen nebeneinander
        walk: Math.random(),
      });
    }
    // Der Riesenkrebs ganz hinten
    this.crab = this.add.image(0, 0, 'enemy-crab').setTint(0xb8a8c8).setOrigin(0.5, 1).setScale(0.75);
    this.crabAnim = new Animator(this.crab, 'enemy-crab');
    // Harpyien kreisen um den Berg
    this.harpies = [0, 1, 2].map((i) => {
      const img = this.add.image(0, 0, 'enemy-harpy').setTint(0xc8b0d0).setScale(0.8);
      return { img, anim: new Animator(img, 'enemy-harpy'), phase: i * 2.1 };
    });
  }

  // Die drei Helden auf dem Hügel, Blick zur Armee
  createHeroes() {
    const spots = [
      ['hero-herkules', 330, 614, 3],
      ['hero-athene', 690, 614, 3],
      ['hero-yannick', 510, 606, 4],
    ];
    this.heroes = spots.map(([key, x, y, s], i) => {
      sharpen(this, key);
      const img = this.add.image(x, y, key).setOrigin(0.5, 1).setScale(s).setDepth(5);
      return { img, anim: new Animator(img, key), baseY: y, next: 1500 + i * 900 };
    });
  }

  // Yanndalf allein, gross im Vordergrund
  createSolo() {
    sharpen(this, 'title-yanndalf');
    const img = this.add.image(470, 712, 'title-yanndalf').setOrigin(0.5, 1).setScale(5).setDepth(5);
    this.heroes = [{ img, anim: null, baseY: 712, next: 0 }];
  }

  createTitle() {
    // Titel mit Schatten, oben links über dem Meer
    this.add
      .text(424, 96, TITLE, { fontFamily: FONT, fontSize: '78px', fontStyle: 'bold', color: '#2a1020' })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0.6);
    const title = this.add
      .text(420, 90, TITLE, {
        fontFamily: FONT,
        fontSize: '78px',
        fontStyle: 'bold',
        color: '#f4d27a',
        stroke: '#5a1e10',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(11);
    this.tweens.add({ targets: title, scale: 1.03, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add
      .text(420, 152, 'Die Unterwelt greift an. Nur einer kann das Küstendorf retten.', {
        fontFamily: FONT,
        fontSize: '20px',
        fontStyle: 'italic',
        color: '#f8e4cc',
        stroke: '#2a1020',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(11);

    // Knopf «Spielen» (auch mit Enter oder Leertaste)
    const btn = this.add
      .text(1100, 650, 'Spielen', {
        fontFamily: FONT,
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#2a1406',
        backgroundColor: '#e9c25a',
        padding: { x: 34, y: 12 },
      })
      .setOrigin(0.5)
      .setDepth(11)
      .setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: btn, scale: 1.06, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    btn.on('pointerover', () => btn.setBackgroundColor('#fff0a0'));
    btn.on('pointerout', () => btn.setBackgroundColor('#e9c25a'));
    const start = () => this.scene.start('HeroSelectScene');
    btn.on('pointerdown', start);
    this.input.keyboard.once('keydown-ENTER', start);
    this.input.keyboard.once('keydown-SPACE', start);
  }

  update(time, delta) {
    // Die Armee marschiert langsam den Weg entlang; wer vorne ankommt, taucht hinten wieder auf
    for (const f of this.figures) {
      f.t += delta * 0.000012;
      if (f.t > 0.92) f.t -= 0.92;
      f.walk += delta * 0.0025;
      const p = this.pathPoint(f.t);
      const s = 0.55 + f.t * 0.6; // weiter vorne grösser
      f.img.setPosition(p.x + f.lane * 6 * s, p.y + f.lane * 7 * s).setScale(s).setDepth(1 + p.y / 1000);
      f.img.setAlpha(Math.min(1, f.t * 12, (0.92 - f.t) * 12));
      f.anim.show({ moving: true, phase: f.walk });
    }
    const cp = this.pathPoint(0.02);
    this.crab.setPosition(cp.x + 20, cp.y + 4);
    this.crabAnim.show({ moving: true, phase: time * 0.0012 });

    this.harpies.forEach((h) => {
      const a = time * 0.0004 + h.phase;
      h.img.setPosition(860 + Math.cos(a) * 150, 190 + Math.sin(a * 2) * 25);
      h.img.setFlipX(Math.sin(a) > 0);
      h.anim.show({ moving: true, phase: time / 420 + h.phase });
    });

    // Helden atmen leicht und holen ab und zu zum Schlag aus
    for (const h of this.heroes) {
      h.img.y = h.baseY + Math.sin(time * 0.003 + h.baseY) * 1.5;
      if (!h.anim) continue; // die grosse Yanndalf-Figur atmet nur
      h.anim.tick(delta);
      h.next -= delta;
      if (h.next <= 0) {
        h.anim.strike(260);
        h.next = 2500 + Math.random() * 2500;
      }
      h.anim.show({ windup: h.next < 220 });
    }
  }
}
