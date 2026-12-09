import Phaser from 'phaser';
import { createUnitTextures } from '../art/units.js';
import { createScreenTextures } from '../art/screens.js';
import { createEffectTextures, particles } from '../art/effects.js';
import { createGreeceMapTextures } from '../art/greeceMap.js';
import { CAMPAIGN, campaignEntry } from '../data/campaign.js';
import { HEROES } from '../data/heroes.js';
import { DIFFICULTIES, DIFFICULTY_ORDER, loadDifficulty, saveDifficulty } from '../data/difficulty.js';
import { goldTitle, goldButton, makeStarTextures, makeSoftGlow, BUTTON_FONT } from '../ui/gameStyle.js';
import { Animator } from '../objects/Animator.js';
import { clickSounds } from '../audio/sound.js';

const FONT = 'Georgia, serif';

// Der Weg auf der Landkarte vom vorherigen Ort zu diesem (Bildschirm-Pixel)
const ROUTES = {
  map2: [[902, 352], [830, 318], [740, 300], [660, 250], [574, 196]],
  map3: [[574, 196], [520, 280], [500, 370], [560, 430], [660, 520], [790, 610]],
  map4: [[790, 610], [700, 660], [560, 664], [404, 600]],
};

// Aus «Der Bergpass» wird «Zum Bergpass» (für den Knopf)
function towards(name) {
  return name.replace(/^(Der|Das) /, 'Zum ').replace(/^Die /, 'Zur ');
}

// Punkt auf einem Weg (Liste von Punkten) nach einer Strecke dist
function pointAlong(points, dist) {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (dist <= len) return { x: x0 + ((x1 - x0) * dist) / len, y: y0 + ((y1 - y0) * dist) / len };
    dist -= len;
  }
  const [x, y] = points[points.length - 1];
  return { x, y };
}

function pathLength(points) {
  let len = 0;
  for (let i = 1; i < points.length; i++) len += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return len;
}

// Landkarte von Griechenland zwischen zwei Karten (Entscheid A2).
// Geschaffte Orte zeigen ihre Sterne, der Held wandert zum nächsten Ort, dieser leuchtet.
// Rechts unten: Schwierigkeit für die nächste Karte (D2) und der Knopf weiter (Geschichte, dann Götterwahl).
// data.campaign: { heroId, lastMap, nextMap, stars, seenTypes, hero }; data.arrived: kommt gerade vom Siegbild
export class MapScene extends Phaser.Scene {
  constructor() {
    super('MapScene');
  }

  create(data) {
    clickSounds(this);
    this.campaign = data.campaign;
    this.storyOpen = false;
    createUnitTextures(this);
    createScreenTextures(this);
    createEffectTextures(this);
    createGreeceMapTextures(this);
    makeStarTextures(this);
    makeSoftGlow(this);
    this.add.image(0, 0, 'bg-greece').setOrigin(0, 0);
    this.addShips();
    goldTitle(this, 640, 44, 'Griechenland', { size: 38, glow: false, edgeDepth: 4 }).setDepth(20);

    const c = this.campaign;
    this.next = campaignEntry(c.nextMap);
    this.nextReady = !!this.next && this.next.ready !== false;
    this.drawRoutes();
    CAMPAIGN.forEach((m, i) => this.addPlace(m, i));
    this.addHero(!!data.arrived);
    this.addPanel();

    const back = this.add
      .text(24, 20, '← Startbildschirm', { fontFamily: BUTTON_FONT, fontSize: '16px', fontStyle: '700', color: '#f8e0c8', stroke: '#1a0406', strokeThickness: 4 })
      .setDepth(20)
      .setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => this.scene.start('TitleScene'));
  }

  // Zwei Segelschiffe schaukeln auf dem Meer
  addShips() {
    for (const [x, y, flip] of [[118, 520, false], [1010, 236, true]]) {
      const ship = this.add.image(x, y, 'gm-ship').setFlipX(flip).setDepth(2);
      this.tweens.add({ targets: ship, y: y + 3, angle: flip ? -3 : 3, duration: 1400 + x, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: ship, x: x + (flip ? -30 : 30), duration: 9000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  // Punkte auf dem Weg: schon gegangen golden, der nächste Weg hell, spätere Wege blass
  drawRoutes() {
    const stars = this.campaign.stars || {};
    const g = this.add.graphics().setDepth(3);
    this.routeDots = [];
    for (const [id, points] of Object.entries(ROUTES)) {
      const done = !!stars[id];
      const isNext = id === this.campaign.nextMap;
      const len = pathLength(points);
      for (let d = 14; d < len - 14; d += 13) {
        const p = pointAlong(points, d);
        if (done) {
          g.fillStyle(0x3a2412, 1).fillCircle(p.x, p.y, 4.5);
          g.fillStyle(0xe9c25a, 1).fillCircle(p.x, p.y, 3);
        } else if (isNext) {
          const dot = this.add.circle(p.x, p.y, 3.2, 0xffffff, 0.95).setStrokeStyle(1.5, 0x3a2412).setDepth(3);
          this.routeDots.push({ dot, d });
        } else {
          g.fillStyle(0xffffff, 0.35).fillCircle(p.x, p.y, 2.5);
        }
      }
    }
  }

  // Ein Ort: Bild, Name, darunter Sterne (geschafft), «bald» (noch nicht gebaut) oder ein Leuchten (als Nächstes)
  addPlace(m, i) {
    const stars = (this.campaign.stars || {})[m.id] || 0;
    const soon = m.ready === false;
    const isNext = m.id === this.campaign.nextMap && !soon;
    const { x, y } = m.at;

    if (isNext) {
      const ring = this.add.ellipse(x, y + 6, 92, 34).setStrokeStyle(3, 0xffd860, 1).setDepth(4);
      this.tweens.add({ targets: ring, scale: 1.25, alpha: 0.2, duration: 1100, repeat: -1, ease: 'Sine.easeOut' });
      const glow = this.add.image(x, y - 4, 'fx-soft-glow').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(150, 100).setAlpha(0.45).setDepth(4);
      this.tweens.add({ targets: glow, alpha: 0.8, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    this.add.ellipse(x, y + 6, 56, 14, 0x000000, 0.25).setDepth(4);
    const icon = this.add.image(x, y + 8, `gm-${m.id}`).setOrigin(0.5, 1).setDepth(5);
    if (soon) icon.setTint(0x8a8078);

    const label = `${i + 1} · ${m.name}`;
    this.add
      .text(x, y + 24, label, {
        fontFamily: BUTTON_FONT,
        fontSize: '15px',
        fontStyle: '700',
        color: soon ? '#d8cfc4' : isNext ? '#ffd860' : '#ffffff',
        stroke: '#1a0406',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(6);
    if (stars) {
      for (let s = 0; s < 3; s++) {
        this.add.image(x + (s - 1) * 24, y + 56, s < stars ? 'ui-star' : 'ui-star-empty').setScale(0.36).setDepth(6);
      }
    } else if (soon) {
      this.add
        .text(x, y + 46, 'bald', { fontFamily: FONT, fontSize: '14px', fontStyle: 'italic', color: '#f4e9dc', stroke: '#1a0406', strokeThickness: 3 })
        .setOrigin(0.5, 0)
        .setDepth(6);
    }
  }

  // Der Held auf der Landkarte. Kommt er gerade vom Siegbild, wandert er zum nächsten Ort.
  addHero(arrived) {
    const c = this.campaign;
    const def = HEROES[c.heroId];
    const key = `hero-${c.heroId}`;
    const size = def.size || 1;
    const shadow = this.add.ellipse(0, 0, 26, 8, 0x000000, 0.35).setDepth(7);
    const hero = this.add
      .image(0, 0, key)
      .setOrigin(0.5, 1)
      .setScale(1.5 * size * (def.wide || 1), 1.5 * size)
      .setDepth(8);
    const anim = new Animator(hero, key);
    const place = (p) => {
      hero.setPosition(p.x + 26, p.y + 10);
      shadow.setPosition(p.x + 26, p.y + 10);
    };
    const last = campaignEntry(c.lastMap);
    const route = ROUTES[c.nextMap];
    if (!this.nextReady || !route) {
      // Die nächste Karte gibt es noch nicht: Der Held wartet am letzten Ort
      place(last ? last.at : this.next.at);
      this.heroReady = true;
      return;
    }
    if (!arrived) {
      place(this.next.at);
      this.heroReady = true;
      return;
    }
    // Wanderung entlang der Punkte
    const len = pathLength(route);
    const state = { d: 0 };
    let lastX = route[0][0];
    place({ x: route[0][0], y: route[0][1] });
    this.heroReady = false;
    this.walk = this.tweens.add({
      targets: state,
      d: len,
      delay: 500,
      duration: len * 9,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const p = pointAlong(route, state.d);
        if (Math.abs(p.x - lastX) > 0.05) hero.setFlipX(p.x < lastX);
        lastX = p.x;
        place(p);
        anim.show({ moving: true, phase: state.d / 26 });
        // die Punkte hinter dem Helden werden golden
        for (const r of this.routeDots) if (r.d < state.d) r.dot.setFillStyle(0xe9c25a, 1);
      },
      onComplete: () => {
        anim.show({ moving: false });
        hero.setFlipX(false);
        this.heroReady = true;
        particles(this, this.next.at.x, this.next.at.y - 10, {
          texture: 'fx-spark', count: 14, speed: [40, 120], life: 600, tint: [0xffd860, 0xffffff], scale: [1.1, 0.1], depth: 9,
        });
      },
    });
  }

  // Feld rechts unten: nächste Karte, Schwierigkeit und Knopf (oder «Fortsetzung folgt»)
  addPanel() {
    const cx = 1100;
    const g = this.add.graphics().setDepth(20);
    g.fillStyle(0x14100d, 0.88).fillRoundedRect(cx - 170, 438, 340, 268, 16);
    g.lineStyle(3, 0xd8743a, 1).strokeRoundedRect(cx - 170, 438, 340, 268, 16);
    const text = (y, str, size, color, extra = {}) =>
      this.add.text(cx, y, str, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', ...extra }).setOrigin(0.5).setDepth(21);

    // Alle Karten geschafft: Abspann nochmals ansehen oder zurück
    if (!this.next) {
      text(478, 'Geschafft!', 32, '#ffd860', { fontFamily: BUTTON_FONT, fontStyle: '700' });
      text(530, 'Du hast alle Karten geschafft.\nGriechenland ist gerettet!', 17, '#f4e9dc', { lineSpacing: 4 });
      goldButton(this, cx, 594, 'Abspann ansehen', {
        width: 280,
        height: 60,
        fontSize: 21,
        pulse: true,
        onClick: () => this.scene.start('EndingScene', { heroId: this.campaign.heroId }),
      }).setDepth(21);
      goldButton(this, cx, 664, 'Startbildschirm', { width: 280, height: 56, fontSize: 20, onClick: () => this.scene.start('TitleScene') }).setDepth(21);
      return;
    }
    if (!this.nextReady) {
      text(480, 'Fortsetzung folgt!', 30, '#ffd860', { fontFamily: BUTTON_FONT, fontStyle: '700' });
      const what = this.next ? `Karte ${CAMPAIGN.indexOf(this.next) + 1} «${this.next.name}» ist noch in Arbeit.` : 'Du hast alle Karten geschafft!';
      text(552, `${what}\nDein Held wartet hier mit allen Items.`, 17, '#f4e9dc', { wordWrap: { width: 300 }, lineSpacing: 4 });
      goldButton(this, cx, 650, 'Startbildschirm', { width: 280, height: 64, fontSize: 22, onClick: () => this.scene.start('TitleScene') }).setDepth(21);
      return;
    }

    text(462, `Nächste Karte (${CAMPAIGN.indexOf(this.next) + 1})`, 15, '#bfae9c');
    text(492, this.next.name, 26, '#ffd860', { fontFamily: BUTTON_FONT, fontStyle: '700' });
    text(530, 'Schwierigkeit', 15, '#bfae9c');
    let chosen = loadDifficulty();
    const buttons = {};
    const refresh = () => {
      for (const id of DIFFICULTY_ORDER) buttons[id].setAlpha(id === chosen ? 1 : 0.45);
    };
    DIFFICULTY_ORDER.forEach((id, i) => {
      buttons[id] = goldButton(this, cx + (i - 1) * 106, 566, DIFFICULTIES[id].name, {
        width: 100,
        height: 46,
        fontSize: 16,
        onClick: () => {
          chosen = id;
          saveDifficulty(id);
          refresh();
        },
      }).setDepth(21);
    });
    refresh();
    goldButton(this, cx, 650, towards(this.next.name), { width: 300, height: 70, fontSize: 24, pulse: true, onClick: () => this.go() }).setDepth(21);
    this.input.keyboard.on('keydown-ENTER', () => this.go());
  }

  // Weiter: erst die Geschichte (falls es eine gibt), dann die Götterwahl
  go() {
    if (this.storyOpen) return;
    // Klickt man, während der Held noch wandert, ist er sofort da
    if (!this.heroReady && this.walk) this.walk.complete();
    if (!this.heroReady) return;
    if (!this.next.story) {
      this.scene.start('GodSelectScene', { campaign: this.campaign });
      return;
    }
    this.showStory(this.next);
  }

  // Die kurze Geschichte vor der Karte, auf einer Pergamentrolle
  showStory(entry) {
    this.storyOpen = true;
    const D = 50;
    const parts = [];
    parts.push(this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setDepth(D).setInteractive());
    const g = this.add.graphics().setDepth(D + 1);
    g.fillStyle(0x000000, 0.4).fillRoundedRect(293, 133, 710, 470, 18);
    g.fillStyle(0xead9b0, 1).fillRoundedRect(285, 125, 710, 470, 18);
    g.lineStyle(4, 0x6a4a2a, 1).strokeRoundedRect(285, 125, 710, 470, 18);
    g.lineStyle(2, 0xb08a50, 1).strokeRoundedRect(297, 137, 686, 446, 12);
    parts.push(g);
    parts.push(this.add.image(640, 178, `gm-${entry.id}`).setScale(1.5).setDepth(D + 2));
    parts.push(
      this.add
        .text(640, 228, `Karte ${CAMPAIGN.indexOf(entry) + 1}`, { fontFamily: FONT, fontSize: '16px', fontStyle: 'italic', color: '#7a5a3a' })
        .setOrigin(0.5)
        .setDepth(D + 2)
    );
    parts.push(
      this.add
        .text(640, 258, entry.name, { fontFamily: BUTTON_FONT, fontSize: '34px', fontStyle: '700', color: '#6a2a10' })
        .setOrigin(0.5)
        .setDepth(D + 2)
    );
    parts.push(
      this.add
        .text(640, 290, entry.story, { fontFamily: FONT, fontSize: '19px', color: '#3a2a1e', wordWrap: { width: 620 }, lineSpacing: 6 })
        .setOrigin(0.5, 0)
        .setDepth(D + 2)
    );
    for (const p of parts) {
      const a = p.alpha;
      p.setAlpha(0);
      this.tweens.add({ targets: p, alpha: a, duration: 350 });
    }
    this.time.delayedCall(400, () => {
      goldButton(this, 640, 540, 'Weiter zur Götterwahl', {
        width: 340,
        height: 68,
        fontSize: 23,
        pulse: true,
        onClick: () => this.scene.start('GodSelectScene', { campaign: this.campaign }),
      }).setDepth(D + 3);
      this.input.keyboard.once('keydown-ENTER', () => this.scene.start('GodSelectScene', { campaign: this.campaign }));
    });
  }
}
