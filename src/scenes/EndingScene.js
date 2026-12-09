import Phaser from 'phaser';
import { createUnitTextures } from '../art/units.js';
import { createEffectTextures, particles } from '../art/effects.js';
import { createEndingTextures, FEST } from '../art/ending.js';
import { Animator } from '../objects/Animator.js';
import { goldButton, makeSoftGlow, BUTTON_FONT } from '../ui/gameStyle.js';
import { ENDING, CAMPAIGN } from '../data/campaign.js';
import { HEROES, HERO_ORDER } from '../data/heroes.js';
import { GODS, GOD_ORDER } from '../data/gods.js';
import { ENEMIES } from '../data/enemies.js';
import { markFinished } from '../data/save.js';
import { sfx, playAmbient, stopAmbient, clickSounds } from '../audio/sound.js';

const FONT = 'Georgia, serif';

// Der Schluss (Wahl «A1 S1 C1 B2 N2», 09.12.), in vier Teilen nacheinander:
//   1. Schlussgeschichte auf einer Pergamentrolle (wie vor den Karten)
//   2. Das Fest im Küstendorf: Feuer, Laternen, tanzende Dorfbewohner, der Held in der Mitte,
//      die Götter schauen von den Wolken zu, goldene Funken am Himmel
//   3. Abspann: Rolltext mit allen Namen
//   4. Schriftrolle mit der Geburtstags-Botschaft, dann zurück zum Startbildschirm
// data: { heroId, fromGame } (fromGame: kommt gerade vom Sieg über Hades, dann gilt das Spiel als durchgespielt)
export class EndingScene extends Phaser.Scene {
  constructor() {
    super('EndingScene');
  }

  create(data = {}) {
    this.heroId = HEROES[data.heroId] ? data.heroId : 'yannick';
    if (data.fromGame) markFinished(this.heroId);
    createUnitTextures(this);
    createEffectTextures(this);
    createEndingTextures(this);
    makeSoftGlow(this);
    this.step = 0;
    this.overlay = [];
    clickSounds(this);
    playAmbient('fest');
    this.events.once('shutdown', () => stopAmbient());
    this.buildFest();
    this.showStory();
    this.input.keyboard.on('keydown-ENTER', () => this.next());
    if (import.meta.env.DEV) console.log('[ende] Schluss beginnt');
  }

  // Weiter zum nächsten Teil (Knopf oder Enter)
  next() {
    if (this.busy) return;
    this.step += 1;
    if (this.step === 1) this.startFest();
    else if (this.step === 2) this.showCredits();
    else if (this.step === 3) this.showScroll();
    else this.scene.start('TitleScene');
  }

  // Alles vom vorherigen Teil ausblenden
  clearOverlay(fade = 400) {
    const old = this.overlay;
    this.overlay = [];
    for (const o of old) {
      this.tweens.add({ targets: o, alpha: 0, duration: fade, onComplete: () => o.destroy() });
    }
  }

  keep(obj) {
    this.overlay.push(obj);
    return obj;
  }

  // Knopf unten rechts, erscheint nach kurzer Zeit (damit man nicht aus Versehen weiterklickt)
  nextButton(label, delay = 1200, x = 1080, y = 660) {
    this.busy = true;
    this.time.delayedCall(delay, () => {
      this.busy = false;
      const btn = goldButton(this, x, y, label, { width: 300, height: 64, fontSize: 22, pulse: true, onClick: () => this.next() });
      btn.setDepth(80).setAlpha(0);
      this.tweens.add({ targets: btn, alpha: 1, duration: 400 });
      this.keep(btn);
    });
  }

  // ---------- 1. Schlussgeschichte ----------

  showStory() {
    const D = 60;
    this.keep(this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.72).setDepth(D));
    const g = this.keep(this.add.graphics().setDepth(D + 1));
    g.fillStyle(0x000000, 0.4).fillRoundedRect(293, 113, 710, 500, 18);
    g.fillStyle(0xead9b0, 1).fillRoundedRect(285, 105, 710, 500, 18);
    g.lineStyle(4, 0x6a4a2a, 1).strokeRoundedRect(285, 105, 710, 500, 18);
    g.lineStyle(2, 0xb08a50, 1).strokeRoundedRect(297, 117, 686, 476, 12);
    this.keep(this.add.image(360, 170, 'fest-laurel').setScale(1.6).setDepth(D + 2).setFlipX(true));
    this.keep(this.add.image(920, 170, 'fest-laurel').setScale(1.6).setDepth(D + 2));
    this.keep(
      this.add.text(640, 150, 'Schluss', { fontFamily: FONT, fontSize: '16px', fontStyle: 'italic', color: '#7a5a3a' }).setOrigin(0.5).setDepth(D + 2)
    );
    this.keep(
      this.add.text(640, 186, ENDING.title, { fontFamily: BUTTON_FONT, fontSize: '36px', fontStyle: '700', color: '#6a2a10' }).setOrigin(0.5).setDepth(D + 2)
    );
    const story = ENDING.story.replace('{hero}', HEROES[this.heroId].name);
    this.keep(
      this.add
        .text(640, 230, story, { fontFamily: FONT, fontSize: '19px', color: '#3a2a1e', wordWrap: { width: 620 }, lineSpacing: 6 })
        .setOrigin(0.5, 0)
        .setDepth(D + 2)
    );
    for (const o of this.overlay) {
      const a = o.alpha;
      o.setAlpha(0);
      this.tweens.add({ targets: o, alpha: a, duration: 600 });
    }
    this.nextButton('Zum Fest', 1000, 640, 545);
  }

  // ---------- 2. Das Fest im Küstendorf ----------

  // Der Hintergrund und alle Figuren stehen von Anfang an (hinter der Geschichte), bewegen sich aber erst beim Fest
  buildFest() {
    this.add.image(0, 0, 'bg-fest').setOrigin(0, 0);
    const moonGlow = this.add.image(FEST.moon.x, FEST.moon.y, 'fx-soft-glow').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(150, 150).setAlpha(0.25).setTint(0xc8d8ff);
    this.tweens.add({ targets: moonGlow, alpha: 0.4, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Laternen an den Schnüren: schaukeln leicht und leuchten
    FEST.lanterns.forEach((l, i) => {
      const glow = this.add.image(l.x, l.y + 6, 'fx-soft-glow').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(46, 46).setAlpha(0.45).setDepth(2);
      const lamp = this.add.image(l.x, l.y, 'fest-lantern').setOrigin(0.5, 0).setScale(2).setDepth(3);
      this.tweens.add({ targets: lamp, angle: { from: -6, to: 6 }, duration: 1400 + (i % 5) * 170, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: glow, alpha: 0.75, duration: 700 + (i % 4) * 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });

    // Die Götter schauen von den Wolken zu
    GOD_ORDER.forEach((id, i) => {
      const c = FEST.clouds[i];
      const god = this.add.image(c.x, c.y + 30, `god-${id}`).setOrigin(0.5, 1).setScale(2.4).setDepth(1).setAlpha(0.95);
      this.tweens.add({ targets: god, y: god.y - 6, duration: 2200 + i * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });

    // Das Feuer: Schein, Flammen, Funken
    const f = FEST.fire;
    const fireGlow = this.add.image(f.x, f.y - 20, 'fx-soft-glow').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(380, 260).setAlpha(0.55).setDepth(4);
    this.tweens.add({ targets: fireGlow, alpha: 0.8, scaleX: fireGlow.scaleX * 1.06, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    for (let i = 0; i < 7; i++) {
      const flame = this.add
        .image(f.x + (i - 3) * 7, f.y + 4, `fx-flame-${i % 2}`)
        .setOrigin(0.5, 1)
        .setScale(2.2 + (3 - Math.abs(i - 3)) * 0.5)
        .setDepth(6);
      this.tweens.add({ targets: flame, scaleY: flame.scaleY * 1.25, scaleX: flame.scaleX * 0.85, duration: 220 + i * 37, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    this.add
      .particles(f.x, f.y - 30, 'fx-spark', {
        x: { min: -20, max: 20 },
        speedY: { min: -110, max: -50 },
        speedX: { min: -25, max: 25 },
        lifespan: { min: 900, max: 1800 },
        scale: { start: 1, end: 0 },
        tint: [0xffd060, 0xff8a1f, 0xffffff],
        frequency: 60,
      })
      .setDepth(7);

    // Der Held in der Mitte vor dem Feuer
    const def = HEROES[this.heroId];
    const size = def.size || 1;
    this.add.ellipse(f.x, f.y + 146, 70, 18, 0x000000, 0.35).setDepth(39);
    this.hero = this.add
      .image(f.x, f.y + 148, `hero-${this.heroId}`)
      .setOrigin(0.5, 1)
      .setScale(3.2 * size * (def.wide || 1), 3.2 * size)
      .setDepth(40);
    this.heroAnim = new Animator(this.hero, `hero-${this.heroId}`);

    // Die anderen beiden Helden feiern mit (links und rechts vom Feuer)
    const others = HERO_ORDER.filter((id) => id !== this.heroId);
    others.forEach((id, i) => {
      const d = HEROES[id];
      const x = f.x + (i === 0 ? -210 : 210);
      const img = this.add
        .image(x, f.y + 64, `hero-${id}`)
        .setOrigin(0.5, 1)
        .setScale(2.4 * (d.size || 1) * (d.wide || 1), 2.4 * (d.size || 1))
        .setFlipX(i === 1)
        .setDepth(15);
      this.tweens.add({ targets: img, y: img.y - 8, duration: 380 + i * 60, yoyo: true, repeat: -1, ease: 'Quad.easeOut', delay: i * 200 });
    });

    // Hopliten stehen Spalier
    for (const [x, y, flip] of [[300, 520, false], [350, 548, false], [930, 520, true], [980, 548, true]]) {
      const h = this.add.image(x, y, 'unit-hoplite-2').setOrigin(0.5, 1).setScale(2).setFlipX(flip).setDepth(10 + y / 100);
      this.tweens.add({ targets: h, y: y - 3, duration: 900 + x, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    // Dorfbewohner tanzen im Kreis um das Feuer, dazu ein Musikant mit Leier
    this.dancers = [];
    for (let i = 0; i < 10; i++) {
      const kind = i % 6;
      const img = this.add.image(0, 0, `fest-person-${kind}`).setOrigin(0.5, 1).setScale(2.2);
      this.dancers.push({ img, kind, a: (i / 10) * Math.PI * 2, hop: i * 0.7 });
    }
    const musician = this.add.image(196, 640, 'fest-musician').setOrigin(0.5, 1).setScale(2.4).setDepth(30);
    this.tweens.add({ targets: musician, angle: { from: -4, to: 4 }, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.musician = musician;
    // Zuschauer vorne, die jubeln
    this.cheer = [];
    for (const [x, kind] of [[90, 1], [1110, 3], [1190, 4], [1050, 5]]) {
      const img = this.add.image(x, 700, `fest-person-${kind}`).setOrigin(0.5, 1).setScale(2.6).setDepth(40);
      this.cheer.push({ img, kind, t: x / 100 });
    }
    this.festOn = false;
  }

  startFest() {
    this.clearOverlay(600);
    this.festOn = true;
    this.festTime = 0;
    // Titel oben
    const title = this.keep(
      this.add
        .text(640, 250, 'Das Küstendorf feiert!', {
          fontFamily: BUTTON_FONT,
          fontSize: '40px',
          fontStyle: '700',
          color: '#ffd860',
          stroke: '#2a0a06',
          strokeThickness: 7,
        })
        .setOrigin(0.5)
        .setDepth(70)
        .setAlpha(0)
    );
    this.tweens.add({ targets: title, alpha: 1, y: 236, duration: 900, delay: 400 });
    this.tweens.add({ targets: title, alpha: 0, delay: 5200, duration: 900 });
    // Goldene Funken am Himmel (wie Feuerwerk)
    this.fireworks = this.time.addEvent({ delay: 1100, loop: true, callback: () => this.firework() });
    this.firework();
    this.nextButton('Weiter zum Abspann', 5000);
    if (import.meta.env.DEV) console.log('[ende] Fest');
  }

  firework() {
    const x = Phaser.Math.Between(160, 1120);
    const y = Phaser.Math.Between(60, 230);
    const tint = Phaser.Utils.Array.GetRandom([
      [0xffd860, 0xffffff],
      [0xff8a7a, 0xffd0c0],
      [0x8fd3ff, 0xffffff],
      [0xb8ff80, 0xffffff],
    ]);
    particles(this, x, y, { count: 34, speed: [60, 190], life: 1100, gravity: 70, tint, scale: [1.4, 0.1], depth: 0.5 });
    sfx('firework', { vol: 0.7 });
    const flash = this.add.image(x, y, 'fx-soft-glow').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(120, 120).setAlpha(0.5).setDepth(0.4);
    this.tweens.add({ targets: flash, alpha: 0, duration: 600, onComplete: () => flash.destroy() });
  }

  // ---------- 3. Abspann (Rolltext) ----------

  showCredits() {
    this.clearOverlay(300);
    const D = 60;
    const shade = this.keep(this.add.rectangle(640, 360, 1280, 720, 0x0a0814, 0.72).setDepth(D).setAlpha(0));
    this.tweens.add({ targets: shade, alpha: 1, duration: 800 });

    const heroes = HERO_ORDER.map((id) => HEROES[id].name).join(' · ');
    const gods = GOD_ORDER.map((id) => GODS[id].name).join(' · ');
    const all = Object.entries(ENEMIES).filter(([, e]) => e.name);
    const bosses = all.filter(([, e]) => e.boss).map(([, e]) => e.name);
    const foes = all.filter(([, e]) => !e.boss).map(([, e]) => e.name);
    const lines = [
      ['title', "Yanndalf's Revenge"],
      ['small', `Ein Geburtstagsgeschenk für Yannick · ${ENDING.date}`],
      ['gap'],
      ['head', 'Idee, Entscheidungen und Testspiele'],
      ['name', ENDING.signature],
      ['gap'],
      ['head', 'Programmiert und gezeichnet mit'],
      ['name', 'Claude'],
      ['gap'],
      ['head', 'Die Helden'],
      ['name', heroes],
      ['gap'],
      ['head', 'Die Götter'],
      ['name', gods],
      ['gap'],
      ['head', 'Die Karten'],
      ...CAMPAIGN.map((m, i) => ['line', `${i + 1}. ${m.name}`]),
      ['gap'],
      ['head', 'Die Bosse'],
      ...bosses.map((n) => ['line', n]),
      ['gap'],
      ['head', 'Das Heer der Unterwelt'],
      ...foes.map((n) => ['line', n]),
      ['gap'],
      ['head', 'Mit Dank an'],
      ['line', 'Homer, Hesiod und alle alten Griechen'],
      ['line', 'Phaser (die Spiel-Bibliothek)'],
      ['gap'],
      ['gap'],
      ['title', 'Danke fürs Spielen!'],
    ];
    const roll = this.keep(this.add.container(640, 760).setDepth(D + 1));
    let y = 0;
    for (const [kind, text] of lines) {
      if (kind === 'gap') {
        y += 34;
        continue;
      }
      const style = {
        title: { fontFamily: BUTTON_FONT, fontSize: '44px', fontStyle: '700', color: '#ffd860', stroke: '#2a0a06', strokeThickness: 6 },
        small: { fontFamily: FONT, fontSize: '20px', fontStyle: 'italic', color: '#f4e9dc' },
        head: { fontFamily: FONT, fontSize: '18px', fontStyle: 'italic', color: '#bfae9c' },
        name: { fontFamily: BUTTON_FONT, fontSize: '28px', fontStyle: '700', color: '#f4e9dc' },
        line: { fontFamily: FONT, fontSize: '22px', color: '#f4e9dc' },
      }[kind];
      const t = this.add.text(0, y, text, { ...style, align: 'center' }).setOrigin(0.5, 0);
      roll.add(t);
      y += t.height + (kind === 'head' ? 4 : 8);
    }
    this.rollHeight = y;
    this.roll = roll;
    this.rollSpeed = 46; // Bildschirm-Pixel pro Sekunde
    if (import.meta.env.DEV) console.log(`[ende] Abspann, ${Math.round(y)} px`);
    this.nextButton('Weiter', 1500);
  }

  // ---------- 4. Schriftrolle mit der Botschaft ----------

  showScroll() {
    this.roll = null;
    this.clearOverlay(500);
    const D = 60;
    this.keep(this.add.rectangle(640, 360, 1280, 720, 0x0a0814, 0.6).setDepth(D));
    const top = 100;
    const height = 470;
    const paper = this.keep(this.add.graphics().setDepth(D + 1));
    const rodTop = this.keep(this.scrollRod(640, top).setDepth(D + 3));
    const rodBottom = this.keep(this.scrollRod(640, top).setDepth(D + 3));
    const state = { h: 0 };
    const drawPaper = () => {
      paper.clear();
      paper.fillStyle(0x000000, 0.35).fillRect(352, top + 8, 590, state.h);
      paper.fillStyle(0xf0e2bc, 1).fillRect(345, top, 590, state.h);
      paper.fillStyle(0xe0cc9c, 1).fillRect(345, top, 590, Math.min(state.h, 10));
      paper.lineStyle(2, 0xb08a50, 1).strokeRect(363, top + 14, 554, Math.max(0, state.h - 28));
    };
    this.busy = true;
    this.tweens.add({
      targets: state,
      h: height,
      duration: 1400,
      delay: 400,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        drawPaper();
        rodBottom.y = top + state.h;
      },
      onComplete: () => this.writeScroll(top, height, D),
    });
    if (import.meta.env.DEV) console.log('[ende] Schriftrolle');
  }

  // Holzstab der Schriftrolle mit goldenen Knäufen
  scrollRod(x, y) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0x5a3a1e, 1).fillRoundedRect(-315, -9, 630, 18, 8);
    g.fillStyle(0x8a5a2e, 1).fillRoundedRect(-315, -9, 630, 7, 4);
    for (const s of [-1, 1]) {
      g.fillStyle(0xa07010, 1).fillCircle(s * 322, 0, 13);
      g.fillStyle(0xf0c040, 1).fillCircle(s * 322, -1, 11);
      g.fillStyle(0xfff4b0, 1).fillCircle(s * 325, -4, 4);
    }
    c.add(g);
    return c;
  }

  writeScroll(top, height, D) {
    const parts = [];
    parts.push(this.add.image(395, top + height - 70, 'fest-laurel').setScale(2.2).setFlipX(true).setDepth(D + 2));
    parts.push(this.add.image(885, top + height - 70, 'fest-laurel').setScale(2.2).setDepth(D + 2));
    parts.push(
      this.add
        .text(640, top + 52, ENDING.greeting, { fontFamily: BUTTON_FONT, fontSize: '36px', fontStyle: '700', color: '#8a2a10' })
        .setOrigin(0.5)
        .setDepth(D + 2)
    );
    parts.push(
      this.add
        .text(640, top + 106, ENDING.message, {
          fontFamily: FONT,
          fontSize: '22px',
          fontStyle: 'italic',
          color: '#3a2a1e',
          align: 'center',
          wordWrap: { width: 560 },
          lineSpacing: 8,
        })
        .setOrigin(0.5, 0)
        .setDepth(D + 2)
    );
    parts.push(
      this.add
        .text(830, top + height - 64, ENDING.signature, { fontFamily: BUTTON_FONT, fontSize: '30px', fontStyle: '700', color: '#6a2a10' })
        .setOrigin(1, 0.5)
        .setDepth(D + 2)
    );
    parts.forEach((p, i) => {
      this.keep(p);
      p.setAlpha(0);
      this.tweens.add({ targets: p, alpha: 1, duration: 700, delay: 200 + i * 350 });
    });
    // Funken rund um die Rolle
    this.sparkle = this.time.addEvent({
      delay: 300,
      loop: true,
      callback: () => {
        const side = Math.random() < 0.5 ? -1 : 1;
        particles(this, 640 + side * Phaser.Math.Between(300, 340), Phaser.Math.Between(top, top + height), {
          count: 4, speed: [20, 60], life: 700, tint: [0xffd860, 0xffffff], scale: [1, 0.1], depth: D + 4,
        });
      },
    });
    this.busy = false;
    this.nextButton('Zum Startbildschirm', 2600, 640, 660);
    if (import.meta.env.DEV) console.log('[ende] Botschaft steht');
  }

  update(time, delta) {
    // Der Held steht vor dem Feuer und schaut sich um, ab und zu hebt er die Waffe (Ausholen-Bild)
    if (this.heroAnim) {
      const cheer = this.festOn && Math.floor(time / 900) % 3 === 0;
      this.heroAnim.show({ windup: cheer });
      this.hero.setFlipX(Math.floor(time / 2700) % 2 === 1);
    }
    // Tanz im Kreis um das Feuer (nur während des Fests, vorher stehen sie)
    const f = FEST.fire;
    for (const d of this.dancers) {
      if (this.festOn) d.a += delta * 0.00045;
      const x = f.x + Math.cos(d.a) * 150;
      const y = f.y + 26 + Math.sin(d.a) * 44;
      const hop = this.festOn ? Math.abs(Math.sin(time * 0.006 + d.hop)) * 9 : 0;
      d.img.setPosition(x, y - hop).setDepth(y > f.y + 26 ? 25 + y / 100 : 5 + y / 1000);
      d.img.setFlipX(Math.sin(d.a) > 0);
      const up = this.festOn && Math.sin(time * 0.003 + d.hop) > 0.3;
      const key = `fest-person-${d.kind}${up ? '-up' : ''}`;
      if (d.img.texture.key !== key) d.img.setTexture(key);
    }
    for (const c of this.cheer) {
      const up = this.festOn && Math.sin(time * 0.004 + c.t) > 0;
      const key = `fest-person-${c.kind}${up ? '-up' : ''}`;
      if (c.img.texture.key !== key) c.img.setTexture(key);
      c.img.y = 700 - (up ? 4 : 0);
    }
    // Rolltext läuft nach oben; ist er durch, kommt die Schriftrolle
    if (this.roll) {
      this.roll.y -= (this.rollSpeed * delta) / 1000;
      if (this.roll.y < -this.rollHeight - 20) {
        this.roll = null;
        this.busy = false;
        this.next();
      }
    }
  }
}
