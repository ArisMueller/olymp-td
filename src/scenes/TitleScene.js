import Phaser from 'phaser';
import { createUnitTextures, sharpen } from '../art/units.js';
import { createScreenTextures } from '../art/screens.js';
import { createTitleTextures, RIFT, HOUSES, hillTop } from '../art/titleArt.js';
import { Animator } from '../objects/Animator.js';

const FONT = 'Georgia, serif';
const TITLE = "Yanndalf's Revenge";
const S = 2; // ein Kunst-Pixel des Hintergrunds = 2 Bildschirm-Pixel

// Startbildschirm: Die Unterwelt hat sich geöffnet. Aus dem glühenden Erdspalt strömen ihre Scharen,
// das Küstendorf brennt. Klein und schwarz vor dem Feuerschein stehen die drei Helden auf dem Hügel.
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
    this.figures = [];

    this.createFire();
    this.createHorde();
    this.createHeroes();
    this.createTitle();
  }

  // Pulsierender Schein über dem Spalt, Funken und brennende Häuser
  createFire() {
    const glow = this.add
      .image(RIFT.x * S, RIFT.y * S, 'fx-glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.3)
      .setAlpha(0.5)
      .setDepth(0.5);
    this.tweens.add({ targets: glow, alpha: 0.85, scaleX: 1.4, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Funken steigen aus dem Spalt
    this.add
      .particles(RIFT.x * S, RIFT.y * S, 'fx-ember', {
        x: { min: -RIFT.rx * S * 0.9, max: RIFT.rx * S * 0.9 },
        speedY: { min: -70, max: -25 },
        speedX: { min: -25, max: 8 },
        lifespan: { min: 2500, max: 5000 },
        alpha: { start: 1, end: 0 },
        scale: { start: 1.5, end: 0.5 },
        tint: [0xffe08a, 0xffa040, 0xf06020],
        frequency: 45,
        blendMode: 'ADD',
      })
      .setDepth(4);

    // Flammen über den brennenden Häusern
    for (const [x, y, w, burning] of HOUSES) {
      if (!burning) continue;
      const h = 7 + (w % 3);
      this.add
        .particles((x + w / 2) * S, (y - h - 3) * S, 'fx-ember', {
          x: { min: -w * 0.8, max: w * 0.8 },
          speedY: { min: -40, max: -15 },
          speedX: { min: -6, max: 6 },
          lifespan: { min: 400, max: 900 },
          alpha: { start: 1, end: 0 },
          scale: { start: 2.5, end: 0.5 },
          tint: [0xffe080, 0xff9a2a, 0xd8401a],
          frequency: 70,
          blendMode: 'ADD',
        })
        .setDepth(2);
    }
  }

  // Punkt auf dem Marschweg der Scharen: t = 0 im Spalt, t = 1 vorne vor dem Hügel der Helden
  marchPoint(t, lane) {
    const x = RIFT.x - t * 110 + lane * (14 + t * 40);
    const y = RIFT.y + 2 + t * 40 + lane * t * 6;
    return { x: x * S, y: y * S };
  }

  createHorde() {
    const kinds = ['skeleton', 'soldier', 'satyr', 'skeleton', 'hoplite', 'soldier', 'centaur', 'skeleton'];
    for (let i = 0; i < 46; i++) {
      const kind = kinds[i % kinds.length];
      const img = this.add.image(0, 0, `enemy-${kind}`).setFlipX(true).setTint(0x7a3c3c).setOrigin(0.5, 1);
      this.figures.push({
        img,
        anim: new Animator(img, `enemy-${kind}`),
        t: (i / 46) % 1,
        lane: (hash01(i) - 0.5) * 2.2,
        walk: Math.random(),
      });
    }
    // Der Riesenkrebs kriecht gerade aus dem Spalt
    this.crab = this.add.image((RIFT.x + 50) * S, (RIFT.y + 4) * S, 'enemy-crab').setTint(0x6a2c2c).setOrigin(0.5, 1).setScale(0.6);
    this.crabAnim = new Animator(this.crab, 'enemy-crab');
    // Harpyien kreisen über dem Spalt
    this.harpies = [0, 1, 2, 3].map((i) => {
      const img = this.add.image(0, 0, 'enemy-harpy').setTint(0x4a1c20).setScale(0.6).setDepth(3);
      return { img, anim: new Animator(img, 'enemy-harpy'), phase: i * 1.6 };
    });
  }

  // Die drei Helden klein und schwarz auf dem Hügelkamm, Blick zu den Scharen
  createHeroes() {
    // glühender Saum: rechts (zum Spalt) hell, oben und links schwächer
    const RIMS = [
      [2, 0, 0xff9a40],
      [0, -2, 0xd8582a],
      [-2, 0, 0x7a2412],
    ];
    this.heroes = [
      ['herkules', 236],
      ['yannick', 258],
      ['athene', 280],
    ].map(([id, ax], i) => {
      const key = `title-sil-${id}`;
      sharpen(this, key);
      const x = ax * S;
      const y = (hillTop(ax) + 1) * S + 3; // unten sind 2 leere Zeilen im Bild
      const parts = RIMS.map(([dx, dy, color]) => this.add.image(x + dx, y + dy, key).setTint(color).setDepth(5));
      parts.push(this.add.image(x, y, key).setTint(0x050102).setDepth(6));
      for (const img of parts) img.setOrigin(0.5, 1).setScale(1.5);
      return { parts, baseY: y, phase: i * 1.7 };
    });
  }
  createTitle() {
    this.add
      .text(424, 96, TITLE, { fontFamily: FONT, fontSize: '78px', fontStyle: 'bold', color: '#1a0406' })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0.7);
    const title = this.add
      .text(420, 90, TITLE, {
        fontFamily: FONT,
        fontSize: '78px',
        fontStyle: 'bold',
        color: '#f4d27a',
        stroke: '#4a0e0a',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(11);
    this.tweens.add({ targets: title, scale: 1.03, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add
      .text(420, 152, 'Die Unterwelt hat sich geöffnet. Nur die Helden können sie noch aufhalten.', {
        fontFamily: FONT,
        fontSize: '20px',
        fontStyle: 'italic',
        color: '#f8e0c8',
        stroke: '#1a0406',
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
    // Die Scharen steigen aus dem Spalt und marschieren auf die Helden zu
    for (const f of this.figures) {
      f.t += delta * 0.000025;
      if (f.t > 1) f.t -= 1;
      f.walk += delta * 0.0025;
      const p = this.marchPoint(f.t, f.lane);
      const s = 0.4 + f.t * 0.45; // weiter vorne grösser
      // beim Herausklettern aus dem Spalt erst halb sichtbar, vorne verschwinden sie im Dunkel
      f.img.setPosition(p.x, p.y).setScale(s).setDepth(1 + p.y / 1000);
      f.img.setAlpha(Math.min(1, f.t * 10, (1 - f.t) * 6));
      f.anim.show({ moving: true, phase: f.walk });
    }
    this.crab.y = (RIFT.y + 4) * S + Math.sin(time * 0.002) * 2;
    this.crabAnim.show({ moving: true, phase: time * 0.001 });

    this.harpies.forEach((h) => {
      const a = time * 0.0005 + h.phase;
      h.img.setPosition(RIFT.x * S + Math.cos(a) * 200, 300 + Math.sin(a * 2) * 40 - h.phase * 12);
      h.img.setFlipX(Math.sin(a) > 0);
      h.anim.show({ moving: true, phase: time / 380 + h.phase });
    });

    // Die Helden stehen bereit und atmen ruhig
    for (const h of this.heroes) {
      const dy = Math.round(Math.sin(time * 0.002 + h.phase) * 1);
      h.parts.forEach((img, k) => (img.y = h.baseY + dy + (k === 1 ? -2 : 0)));
    }
  }
}

// feste Zufallszahl 0 … 1 für Figur i (damit die Reihen immer gleich aussehen)
function hash01(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
