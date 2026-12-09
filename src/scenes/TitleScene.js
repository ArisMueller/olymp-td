import Phaser from 'phaser';
import { createUnitTextures, sharpen } from '../art/units.js';
import { createScreenTextures } from '../art/screens.js';
import { createTitleTextures, RIFT, HOUSES, hillTop } from '../art/titleArt.js';
import { Animator } from '../objects/Animator.js';
import { goldTitle, goldButton, BUTTON_FONT } from '../ui/gameStyle.js';
import { DIFFICULTIES, DIFFICULTY_ORDER, loadDifficulty, saveDifficulty } from '../data/difficulty.js';
import { loadGame, loadFinished, tutorialDone, resetTutorial, greeted } from '../data/save.js';
import { Greeting } from '../ui/Greeting.js';
import { HEROES } from '../data/heroes.js';
import { WAVES_MAP1, WAVES_MAP2, WAVES_MAP3, WAVES_MAP4 } from '../data/waves.js';
import { campaignEntry } from '../data/campaign.js';
import { GEAR_SLOTS, CHEST_SLOTS, POTION_SLOTS } from '../data/items.js';
import { createPeaceTextures, SUN } from '../art/titlePeaceArt.js';
import { clickSounds, playAmbient, stopAmbient } from '../audio/sound.js';
import { Settings } from '../ui/Settings.js';

// Nur zum Testen (?landkarte): ein Held nach Karte 1 (oder nach Karte 2) mit ein paar Items
function testCampaign(heroId, end) {
  const gear = new Array(GEAR_SLOTS).fill(null);
  gear[0] = { id: 'sword', rarity: 2, spent: 300 };
  gear[1] = { id: 'belt', rarity: 1, spent: 150 };
  const potions = new Array(POTION_SLOTS).fill(null);
  potions[0] = { id: 'nectar', count: 2 };
  return {
    heroId,
    lastMap: end ? 'map2' : 'map1',
    nextMap: end ? 'map3' : 'map2',
    stars: end ? { map1: 2, map2: 3 } : { map1: 2 },
    seenTypes: ['soldier', 'satyr'],
    hero: { level: end ? 9 : 5, xp: 0, skillPoints: 1, ranks: [2, 1, 1], gear, chest: new Array(CHEST_SLOTS).fill(null), potions, trophies: end ? ['medusaHead'] : [] },
  };
}

const TITLE = "Yanndalf's Revenge";
const S = 2; // ein Kunst-Pixel des Hintergrunds = 2 Bildschirm-Pixel

// Startbildschirm: Die Unterwelt hat sich geöffnet. Aus dem glühenden Erdspalt strömen ihre Scharen,
// das Küstendorf brennt. Klein und schwarz vor dem Feuerschein stehen die drei Helden auf dem Hügel.
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    clickSounds(this);
    this.refreshContinue = null;
    // Testmodi (nur auf dem eigenen PC): direkt ins Spiel oder in die Bildergalerie
    const params = new URLSearchParams(window.location.search);
    if (import.meta.env.DEV && (params.has('autotest') || params.has('fxdemo') || params.has('tutorial'))) {
      this.scene.start('GameScene', { heroId: params.get('hero') || 'herkules', godId: params.get('god') || 'zeus' });
      return;
    }
    if (import.meta.env.DEV && params.has('gallery')) {
      this.scene.start('GalleryScene');
      return;
    }
    // ?abspann: direkt der Schluss (Geschichte, Fest, Abspann, Botschaft), &hero=… wählt den Helden
    if (import.meta.env.DEV && params.has('abspann')) {
      this.scene.start('EndingScene', { heroId: params.get('hero') || 'yannick' });
      return;
    }
    // ?landkarte: Landkarte nach Karte 1 (Held wandert zum Bergpass); ?landkarte=ende: nach Karte 2 (Fortsetzung folgt)
    if (import.meta.env.DEV && params.has('landkarte')) {
      const end = params.get('landkarte') === 'ende';
      this.scene.start('MapScene', { campaign: testCampaign(params.get('hero') || 'yannick', end), arrived: true });
      return;
    }

    createUnitTextures(this);
    createScreenTextures(this);
    createTitleTextures(this);
    this.figures = [];
    this.harpies = [];
    this.gulls = [];
    // Nach dem Sieg über Hades (Wahl «Extras: T1 W1»): für immer der Morgen danach.
    // Zum Testen: ?frieden zeigt ihn auch ohne Durchspielen, ?feuer das alte Bild.
    this.peace = !!loadFinished();
    if (import.meta.env.DEV && params.has('frieden')) this.peace = true;
    if (import.meta.env.DEV && params.has('feuer')) this.peace = false;

    if (this.peace) {
      createPeaceTextures(this);
      this.add.image(0, 0, 'bg-title-peace').setOrigin(0, 0);
      this.createMorning();
      this.createPeaceHeroes();
    } else {
      this.add.image(0, 0, 'bg-title').setOrigin(0, 0);
      this.createFire();
      this.createHorde();
      this.createHeroes();
    }
    // ?kartenbild (nur Testserver): Titelbild ohne Knöpfe, Titel in der Mitte, als Bild für die Druckkarte
    this.cardShot = import.meta.env.DEV && params.has('kartenbild');
    this.createTitle();
    // Zahnrad oben rechts: Einstellungen (Wahl «Extras: S1»)
    if (!this.cardShot) this.settings = new Settings(this, { x: 1244, y: 34, r: 20, depth: 20 });
    // Beim allerersten Öffnen: Geburtstagsgruss auf einer Schriftrolle (Wahl «Übergabe: E1»), Test: ?gruss
    if (!this.cardShot && (!greeted() || (import.meta.env.DEV && params.has('gruss')))) this.greeting = new Greeting(this);
    // Geräusche (Wahl «Extras: D4»): vorher Grollen und Knistern, danach Meer und Möwen
    playAmbient(this.peace ? 'titlePeace' : 'title');
    this.events.once('shutdown', () => stopAmbient());
  }

  // Der Morgen danach: Möwen ziehen über Meer und Himmel, die Sonne leuchtet, das Meer glitzert
  createMorning() {
    const glow = this.add
      .image(SUN.x * S, SUN.y * S, 'fx-glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xffe0a0)
      .setScale(1.6, 3.2)
      .setAlpha(0.35)
      .setDepth(0.5);
    this.tweens.add({ targets: glow, alpha: 0.5, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // Glitzern auf dem Meer
    this.add
      .particles(215, 454, 'fx-ember', {
        x: { min: -205, max: 205 },
        y: { min: -16, max: 16 },
        lifespan: { min: 300, max: 700 },
        alpha: { start: 0.9, end: 0 },
        scale: { start: 2, end: 0.5 },
        tint: [0xffffff, 0xfff0c8],
        frequency: 90,
        blendMode: 'ADD',
      })
      .setDepth(0.7);
    // Möwen: fliegen in sanften Wellen quer über das Bild, manche weiter weg (kleiner)
    for (let i = 0; i < 6; i++) {
      const far = i >= 3;
      const img = this.add.image(0, 0, 'title-gull-0').setDepth(far ? 0.8 : 3).setScale(far ? 1 : 2);
      this.gulls.push({
        img,
        x: hash01(i + 10) * 1280,
        y: far ? 120 + hash01(i + 20) * 200 : 200 + hash01(i + 20) * 230,
        speed: (far ? 0.018 : 0.035) * (0.8 + hash01(i + 30) * 0.4) * (i % 2 ? -1 : 1),
        phase: hash01(i + 40) * 10,
      });
    }
  }

  // Die drei Helden in Farbe auf dem Hügelkamm
  createPeaceHeroes() {
    this.heroes = [
      ['herkules', 236],
      ['yannick', 258],
      ['athene', 280],
    ].map(([id, ax]) => {
      const def = HEROES[id];
      const size = def.size || 1;
      const x = ax * S;
      const y = hillTop(ax) * S + 4;
      this.add.ellipse(x, y - 2, 34 * size, 8, 0x000000, 0.25).setDepth(4.9);
      const img = this.add
        .image(x, y, `hero-${id}`)
        .setOrigin(0.5, 1)
        .setScale(2.1 * size * (def.wide || 1), 2.1 * size)
        .setDepth(5);
      return { parts: [img] };
    });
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

  // Die drei Helden klein und schwarz auf dem Hügelkamm, Blick zu den Scharen (stehen still, wie Statuen)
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
    ].map(([id, ax]) => {
      const key = `title-sil-${id}`;
      sharpen(this, key);
      const x = ax * S;
      const y = (hillTop(ax) + 1) * S + 3; // unten sind 2 leere Zeilen im Bild
      const parts = RIMS.map(([dx, dy, color]) => this.add.image(x + dx, y + dy, key).setTint(color).setDepth(5));
      parts.push(this.add.image(x, y, key).setTint(0x050102).setDepth(6));
      for (const img of parts) img.setOrigin(0.5, 1).setScale(1.5);
      return { parts };
    });
  }
  // Titel im Spiel-Stil und der goldene Knopf «Spielen» (auch mit Enter oder Leertaste)
  createTitle() {
    // Mit Lorbeerkranz etwas kleiner und weiter rechts, damit links Platz für den Zweig ist
    const tx = this.cardShot ? 640 : this.peace ? 452 : 430;
    const logo = goldTitle(this, tx, 88, TITLE, this.peace ? { size: 60 } : {});
    if (this.peace) this.addLaurel(logo);
    this.tweens.add({ targets: logo, scale: 1.025, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: logo.glow, alpha: 0.85, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const subtitle = this.peace
      ? 'Die Unterwelt ist besiegt. Das Dorf feiert seine Helden.' // Wahl «Extras: D1»
      : 'Die Unterwelt hat sich geöffnet. Nur die Helden können sie noch aufhalten.';
    this.add
      .text(tx, 156, subtitle, {
        fontFamily: BUTTON_FONT,
        fontSize: '17px',
        fontStyle: '700',
        color: '#f8e0c8',
        stroke: '#1a0406',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(11);

    if (this.cardShot) return; // Bild für die Druckkarte: ohne Knöpfe
    const start = () => this.scene.start('HeroSelectScene');
    const save = loadGame();
    // Gibt es einen Spielstand, kommt «Weiterspielen» dazu (Enter/Leertaste spielen dann weiter).
    // Zwischen zwei Karten geht es auf der Landkarte weiter, sonst mitten in der Karte.
    const resume = () =>
      save.between ? this.scene.start('MapScene', { campaign: save }) : this.scene.start('GameScene', { resume: save });
    const go = save ? resume : start;
    if (save) this.createContinue(save, go);
    goldButton(this, 1100, 650, save ? 'Neues Spiel' : 'Spielen', { pulse: !save, onClick: start }).setDepth(11);
    // Durchgespielt (Wahl «N2»): Schluss und Botschaft nochmals ansehen
    const finished = loadFinished();
    if (finished) {
      goldButton(this, 1100, 330, 'Abspann ansehen', {
        width: 250,
        height: 56,
        fontSize: 20,
        onClick: () => this.scene.start('EndingScene', { heroId: finished.lastHero }),
      }).setDepth(11);
    }
    this.createDifficultyChoice();
    // Einführung schon gesehen (Wahl «W1»): Hier lässt sie sich für das nächste neue Spiel wieder einschalten
    if (tutorialDone()) {
      const link = this.add
        .text(24, 696, 'Einführung nochmals', {
          fontFamily: BUTTON_FONT, fontSize: '16px', fontStyle: '700', color: '#e9c25a', stroke: '#1a0406', strokeThickness: 4,
        })
        .setOrigin(0, 0.5)
        .setDepth(11)
        .setInteractive({ useHandCursor: true });
      link.on('pointerover', () => link.setColor('#fff0b0'));
      link.on('pointerout', () => link.setColor('#e9c25a'));
      link.on('pointerdown', () => {
        resetTutorial();
        link.disableInteractive().setColor('#bfe6a0').setText('Hermes erklärt beim nächsten neuen Spiel alles nochmals ✓');
      });
    }
    // Enter/Leertaste: los (nicht, solange die Einstellungen offen sind)
    let gone = false;
    const key = () => {
      if (gone || (this.settings && this.settings.isOpen) || (this.greeting && this.greeting.isOpen)) return;
      gone = true;
      go();
    };
    this.input.keyboard.on('keydown-ENTER', key);
    this.input.keyboard.on('keydown-SPACE', key);
  }

  // Goldener Lorbeerkranz um den Spieltitel (Wahl «Extras: D2»): links und rechts je ein Zweig
  addLaurel(logo) {
    const face = logo.list[logo.list.length - 1];
    const half = face.width / 2;
    const left = this.add.image(-half + 8, 6, 'title-laurel').setScale(0.68);
    const right = this.add.image(half - 8, 6, 'title-laurel').setScale(0.68).setFlipX(true);
    logo.addAt([left, right], 0);
  }
  // Knopf «Weiterspielen» mit einer Zeile, wo man steht (Held, Karte, Welle, Schwierigkeit).
  // Die Schwierigkeit ist die gerade gewählte: Sie gilt auch beim Weiterspielen (Entscheid D2).
  createContinue(save, go) {
    goldButton(this, 1100, 420, 'Weiterspielen', { width: 290, pulse: true, onClick: go }).setDepth(11);
    const hero = HEROES[save.heroId] ? HEROES[save.heroId].name : '';
    const where = () => {
      if (save.between) {
        const next = campaignEntry(save.nextMap);
        return `${hero} · Stufe ${save.hero.level} · Landkarte${next && next.ready !== false ? ` → ${next.name}` : ''}`;
      }
      const waves = { map2: WAVES_MAP2, map3: WAVES_MAP3, map4: WAVES_MAP4 }[save.map] || WAVES_MAP1;
      const entry = save.map && save.map !== 'map1' ? campaignEntry(save.map) : null;
      const mapName = entry ? `${entry.name.replace(/^(Der|Die|Das) /, '')} · ` : '';
      return `${mapName}${hero} · Welle ${save.waveIndex + 1}/${waves.length} · ${DIFFICULTIES[loadDifficulty()].name}`;
    };
    const info = this.add
      .text(1100, 478, where(), { fontFamily: BUTTON_FONT, fontSize: '16px', fontStyle: '700', color: '#f8e0c8', stroke: '#1a0406', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(11);
    this.refreshContinue = () => info.setText(where());
  }

  // Schwierigkeit wählen: drei kleine Knöpfe über «Spielen», die gewählte Stufe leuchtet
  createDifficultyChoice() {
    let chosen = loadDifficulty();
    this.add
      .text(1100, 548, 'Schwierigkeit', { fontFamily: BUTTON_FONT, fontSize: '16px', fontStyle: '700', color: '#f8e0c8', stroke: '#1a0406', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(11);
    const buttons = {};
    const refresh = () => {
      for (const id of DIFFICULTY_ORDER) buttons[id].setAlpha(id === chosen ? 1 : 0.45);
    };
    DIFFICULTY_ORDER.forEach((id, i) => {
      buttons[id] = goldButton(this, 990 + i * 110, 584, DIFFICULTIES[id].name, {
        width: 104,
        height: 48,
        fontSize: 17,
        onClick: () => {
          chosen = id;
          saveDifficulty(id);
          refresh();
          if (this.refreshContinue) this.refreshContinue();
        },
      }).setDepth(11);
    });
    refresh();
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

    // Möwen: gleiten, schlagen ab und zu mit den Flügeln, kommen am anderen Rand wieder herein
    for (const g of this.gulls) {
      g.x += g.speed * delta;
      if (g.x > 1320) g.x = -40;
      if (g.x < -40) g.x = 1320;
      const t = time / 1000 + g.phase;
      const flapping = Math.sin(t * 0.7) > 0.2;
      g.img.setTexture(flapping && Math.sin(t * 14) > 0 ? 'title-gull-1' : 'title-gull-0');
      g.img.setPosition(g.x, g.y + Math.sin(t * 0.9) * 14).setFlipX(g.speed < 0);
    }
  }
}

// feste Zufallszahl 0 … 1 für Figur i (damit die Reihen immer gleich aussehen)
function hash01(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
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