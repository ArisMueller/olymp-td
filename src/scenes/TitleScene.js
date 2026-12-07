import Phaser from 'phaser';
import { createUnitTextures, sharpen } from '../art/units.js';
import { createScreenTextures } from '../art/screens.js';
import { createTitleTextures, RIFT, HOUSES, hillTop } from '../art/titleArt.js';
import { Animator } from '../objects/Animator.js';

const TITLE_FONT = '"Cinzel Decorative", Georgia, serif';
const BUTTON_FONT = 'Cinzel, Georgia, serif';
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

    // Rauch aus dem Spalt: steigt langsam auf, weht nach links und verblasst oben
    makeSmokePuff(this);
    this.add
      .particles(RIFT.x * S, RIFT.y * S - 24, 'fx-smoke', {
        x: { min: -RIFT.rx * S * 0.6, max: RIFT.rx * S * 0.6 },
        speedY: { min: -32, max: -18 },
        speedX: { min: -22, max: -8 },
        lifespan: { min: 9000, max: 12000 },
        scale: { start: 1.2, end: 5 },
        alpha: { start: 0.3, end: 0, ease: 'Quad.easeIn' },
        rotate: { min: 0, max: 360 },
        tint: [0x3e1412, 0x5a1e14, 0x2a0e0f],
        frequency: 260,
        advance: 12000,
      })
      .setDepth(0.6);

    // Rauch über den brennenden Häusern
    for (const [x, y, w, burning] of HOUSES) {
      if (!burning) continue;
      const h = 7 + (w % 3);
      this.add
        .particles((x + w / 2) * S, (y - h - 6) * S, 'fx-smoke', {
          x: { min: -w * 0.6, max: w * 0.6 },
          speedY: { min: -26, max: -14 },
          speedX: { min: -16, max: -6 },
          lifespan: { min: 7000, max: 9000 },
          scale: { start: 0.35, end: 2.6 },
          alpha: { start: 0.7, end: 0, ease: 'Quad.easeIn' },
          rotate: { min: 0, max: 360 },
          tint: [0x1a090b, 0x2a0e0f, 0x3e1412],
          frequency: 300,
          advance: 9000,
        })
        .setDepth(1.2);
    }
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
  // Titel im Spiel-Stil: Goldverlauf, dicker dunkler Rand, 3D-Kante und Feuerglühen
  createTitle() {
    const x = 430;
    const y = 88;
    const style = { fontFamily: TITLE_FONT, fontSize: '66px', fontStyle: '900' };
    const logo = this.add.container(x, y).setDepth(10);
    // Glühen dahinter
    const glow = this.add
      .text(0, 0, TITLE, { ...style, color: '#ff7a20', stroke: '#ff5a10', strokeThickness: 10 })
      .setOrigin(0.5)
      .setPadding(48, 48, 48, 48) // Platz, damit das Glühen nicht abgeschnitten wird
      .setShadow(0, 0, '#ff6a1a', 28, true, true)
      .setAlpha(0.55);
    // 3D-Kante: mehrere dunkle Kopien nach unten versetzt
    const edge = [];
    for (let i = 7; i >= 1; i--) {
      const c = i > 4 ? '#1e0604' : '#5a1a0a';
      edge.push(this.add.text(0, i, TITLE, { ...style, color: c, stroke: c, strokeThickness: 8 }).setOrigin(0.5));
    }
    // Vorderseite mit Goldverlauf
    const face = this.add.text(0, 0, TITLE, { ...style, color: '#ffd860', stroke: '#3a0a06', strokeThickness: 8 }).setOrigin(0.5);
    const g = face.context.createLinearGradient(0, 0, 0, face.height);
    g.addColorStop(0.2, '#fff6c8');
    g.addColorStop(0.45, '#ffd860');
    g.addColorStop(0.62, '#e89a1e');
    g.addColorStop(0.85, '#b85a10');
    face.setFill(g);
    logo.add([glow, ...edge, face]);
    this.tweens.add({ targets: logo, scale: 1.025, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: glow, alpha: 0.85, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.add
      .text(x, 156, 'Die Unterwelt hat sich geöffnet. Nur die Helden können sie noch aufhalten.', {
        fontFamily: BUTTON_FONT,
        fontSize: '17px',
        fontStyle: '700',
        color: '#f8e0c8',
        stroke: '#1a0406',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(11);

    this.createPlayButton();
  }

  // Goldener Spielknopf «Spielen» (auch mit Enter oder Leertaste)
  createPlayButton() {
    makeGoldButton(this);
    const btn = this.add.container(1100, 650).setDepth(11);
    const glow = this.add.image(0, 4, 'fx-glow').setBlendMode(Phaser.BlendModes.ADD).setScale(1.3, 1.6).setAlpha(0.35);
    const plate = this.add.image(0, 0, 'ui-btn-gold');
    const label = this.add
      .text(0, -4, 'Spielen', { fontFamily: BUTTON_FONT, fontSize: '32px', fontStyle: '700', color: '#2a1406' })
      .setOrigin(0.5)
      .setShadow(0, 1, '#fff0b0', 0, false, true);
    btn.add([glow, plate, label]);
    btn.setSize(plate.width, plate.height).setInteractive({ useHandCursor: true });
    const pulse = this.tweens.add({ targets: btn, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    btn.on('pointerover', () => {
      pulse.pause();
      btn.setScale(1.1);
      glow.setAlpha(0.8);
    });
    btn.on('pointerout', () => {
      btn.setScale(1);
      glow.setAlpha(0.35);
      pulse.resume();
    });
    const start = () => this.scene.start('HeroSelectScene');
    btn.on('pointerdown', () => {
      plate.y = 3; // kurz eingedrückt
      label.y = -1;
      this.time.delayedCall(90, start);
    });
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

// Goldener Knopf als Bild: Verlauf, dunkler Rand, helle Oberkante, dunkle Unterkante und Schatten
function makeGoldButton(scene) {
  if (scene.textures.exists('ui-btn-gold')) return;
  const W = 260;
  const H = 84;
  const tex = scene.textures.createCanvas('ui-btn-gold', W, H);
  const c = tex.getContext();
  const round = (x, y, w, h, r) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  };
  c.fillStyle = '#2a0806'; // Schatten unten
  round(4, 12, W - 8, H - 16, 14);
  c.fill();
  const g = c.createLinearGradient(0, 4, 0, H - 12);
  g.addColorStop(0, '#ffe9a0');
  g.addColorStop(0.55, '#e9b440');
  g.addColorStop(1, '#b8761c');
  c.fillStyle = g;
  round(4, 4, W - 8, H - 16, 14);
  c.fill();
  c.fillStyle = 'rgba(138, 74, 16, 0.85)'; // dunkle Unterkante innen
  round(12, H - 24, W - 24, 6, 3);
  c.fill();
  c.strokeStyle = '#fff6d0'; // helle Oberkante
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(22, 9);
  c.lineTo(W - 22, 9);
  c.stroke();
  c.strokeStyle = '#4a1e08';
  c.lineWidth = 3;
  round(5.5, 5.5, W - 11, H - 19, 13);
  c.stroke();
  tex.refresh();
}

// Weiche Rauchwolke (weiss, wird beim Aufsteigen dunkel eingefärbt)
function makeSmokePuff(scene) {
  if (scene.textures.exists('fx-smoke')) return;
  const R = 24;
  const tex = scene.textures.createCanvas('fx-smoke', R * 2, R * 2);
  const c = tex.getContext();
  // mehrere Kreise übereinander, damit die Wolke nicht ganz rund ist
  for (const [dx, dy, r] of [[0, 2, 1], [-8, 4, 0.6], [8, 3, 0.65], [-3, -6, 0.6], [5, -4, 0.55]]) {
    const g = c.createRadialGradient(R + dx, R + dy, 0, R + dx, R + dy, R * r);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, R * 2, R * 2);
  }
  tex.refresh();
}