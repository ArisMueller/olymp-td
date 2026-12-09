import { TOWERS } from '../data/towers.js';
import { tutorialDone, markTutorialDone, tipSeen, markTipSeen } from '../data/save.js';
import { sfx } from '../audio/sound.js';
import { getSetting } from '../data/settings.js';

const FONT = 'Georgia, serif';
const D = 75; // über der Leiste unten und dem Händler, unter der Hilfe

// Hermes, der Götterbote, erklärt das Spiel (Wahl «F1 A1 T1 W1»).
//
// 1. Einführung: Beim allerersten Spiel führt er Schritt für Schritt durch die erste Welle von Karte 1.
//    Streng geführt (A1): Das Spiel wartet bei jedem Schritt, bis der Spieler ihn gemacht hat.
//    In der Welle steht dafür alles still (scene.guideHold), bis er z. B. Q gedrückt hat.
// 2. Tipps beim ersten Mal (T1): Passiert etwas Neues (erster Flieger, erster Stufenaufstieg, erster Boss …),
//    fliegt Hermes kurz herein und sagt einen Satz. Das Spiel läuft dabei weiter. Jeder Tipp kommt nur einmal.
//
// Die Spielszene meldet, was passiert: guide.on('build', 'archer'), guide.on('waveStart') usw.
export class Guide {
  constructor(scene) {
    this.scene = scene;
    const q = new URLSearchParams(window.location.search);
    const forced = import.meta.env.DEV && q.has('tutorial'); // Testlink ?tutorial
    // Testläufe und der Testspieler bekommen keine Erklärungen (ausser mit ?tutorial)
    this.quiet = !forced && (scene.testRun || q.has('autotest'));
    // Die Einführung gibt es nur bei einem neuen Spiel auf Karte 1
    this.tutorial = forced || (!this.quiet && scene.isNewGame && scene.mapId === 'map1' && !tutorialDone());
    this.step = null;
    this.tipQueue = [];
    this.tipTimer = 0;
    this.tipShowing = null;
    this.wait = 0; // Wartezeit in der Welle bis zum nächsten Schritt
    this.build();
    if (this.tutorial) scene.time.delayedCall(600, () => this.nextBuildStep());
  }

  // ---------- Bild: Hermes, Sprechblase, Pfeil ----------

  build() {
    const s = this.scene;
    makeArrowTexture(s);
    this.homeX = 64;
    this.homeY = 640;
    this.hermes = s.add.image(-80, this.homeY, 'god-hermes').setOrigin(0.5, 1).setScale(2.2).setDepth(D + 1).setVisible(false);
    this.shadow = s.add.ellipse(-80, this.homeY + 14, 46, 10, 0x000000, 0.3).setDepth(D).setVisible(false);
    this.bob = s.tweens.add({ targets: this.hermes, y: this.homeY - 8, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Sprechblase rechts neben Hermes
    this.bubble = s.add.container(0, 0).setDepth(D + 2).setVisible(false);
    this.bubbleBg = s.add.graphics();
    this.bubbleName = s.add.text(0, 0, 'Hermes', { fontFamily: FONT, fontSize: '14px', fontStyle: 'italic', color: '#9a6a2a' });
    this.bubbleText = s.add.text(0, 0, '', { fontFamily: FONT, fontSize: '17px', color: '#2a1a10', wordWrap: { width: 362 }, lineSpacing: 3 });
    this.bubbleBtn = s.add.text(0, 0, '', {
      fontFamily: FONT, fontSize: '16px', fontStyle: '700', color: '#2a1406', backgroundColor: '#e9c25a', padding: { x: 12, y: 5 },
    }).setInteractive({ useHandCursor: true });
    this.skipLink = s.add.text(0, 0, 'Einführung überspringen', {
      fontFamily: FONT, fontSize: '13px', color: '#8a7a6a',
    }).setInteractive({ useHandCursor: true });
    this.skipLink.on('pointerover', () => this.skipLink.setColor('#c0392b'));
    this.skipLink.on('pointerout', () => this.skipLink.setColor('#8a7a6a'));
    this.skipLink.on('pointerdown', (p) => !p.rightButtonDown() && this.skip());
    this.bubbleBtn.on('pointerdown', (p) => !p.rightButtonDown() && this.onButton && this.onButton());
    this.bubble.add([this.bubbleBg, this.bubbleName, this.bubbleText, this.bubbleBtn, this.skipLink]);
    // Ein Klick auf die Sprechblase schliesst einen Tipp
    this.hitZone = s.add.zone(0, 0, 10, 10).setOrigin(0, 0).setInteractive();
    this.hitZone.on('pointerdown', (p) => {
      if (!p.rightButtonDown() && this.tipShowing) this.endTip();
    });
    this.bubble.addAt(this.hitZone, 1);

    // Pfeil, der auf etwas zeigt, und ein Leuchtring darunter
    this.arrow = s.add.image(0, 0, 'fx-guide-arrow').setOrigin(0.5, 1).setDepth(D + 3).setVisible(false);
    this.arrowAt = { x: 0, y: 0 };
    this.ring = s.add.ellipse(0, 0, 60, 40).setStrokeStyle(3, 0xffe27a, 1).setDepth(D - 1).setVisible(false);
    s.tweens.add({ targets: this.ring, scale: 1.2, alpha: 0.35, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // Hermes fliegt herein (falls er nicht schon da ist) und sagt etwas
  say(text, { button = null, onButton = null, skip = false } = {}) {
    const s = this.scene;
    if (!this.hermes.visible || this.leaving) {
      if (this.leaving) this.leaving.stop();
      this.leaving = null;
      this.hermes.setVisible(true).setX(-80);
      this.shadow.setVisible(true).setX(-80);
      s.tweens.add({ targets: [this.hermes, this.shadow], x: this.homeX, duration: 420, ease: 'Back.easeOut' });
    }
    if (import.meta.env.DEV) console.log(`[hermes] ${text.slice(0, 60).replace(/\n/g, ' ')}`);
    this.bubbleText.setText(text);
    this.onButton = onButton;
    this.bubbleBtn.setVisible(!!button).setText(button || '');
    this.skipLink.setVisible(skip);
    this.layoutBubble();
    this.bubble.setVisible(true).setAlpha(0);
    s.tweens.add({ targets: this.bubble, alpha: 1, duration: 200 });
    sfx('bubble');
  }

  layoutBubble() {
    const pad = 14;
    const w = 392;
    let h = pad + 18 + this.bubbleText.height + pad;
    const btnH = this.bubbleBtn.visible || this.skipLink.visible ? 36 : 0;
    h += btnH;
    const x = 118;
    const y = 600 - h; // Unterkante über dem Inventar
    this.bubble.setPosition(x, y);
    this.bubbleName.setPosition(pad, pad - 4);
    this.bubbleText.setPosition(pad, pad + 14);
    const by = pad + 18 + this.bubbleText.height + 6;
    this.bubbleBtn.setPosition(w - pad - this.bubbleBtn.width, by);
    this.skipLink.setPosition(pad, by + 8);
    const g = this.bubbleBg;
    g.clear();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(4, 5, w, h, 12);
    g.fillStyle(0xf4e9d0, 1).fillRoundedRect(0, 0, w, h, 12);
    g.lineStyle(3, 0x8a5a2a, 1).strokeRoundedRect(0, 0, w, h, 12);
    // Spitze zu Hermes hin
    g.fillStyle(0xf4e9d0, 1).fillTriangle(0, h - 34, 0, h - 14, -16, h - 8);
    g.lineStyle(3, 0x8a5a2a, 1).lineBetween(0, h - 34, -16, h - 8).lineBetween(-16, h - 8, 0, h - 14);
    this.hitZone.setSize(w, h);
    this.bubbleW = w;
  }

  quietDown() {
    this.bubble.setVisible(false);
    this.hideArrow();
  }

  // Hermes fliegt wieder weg
  leave() {
    this.quietDown();
    if (!this.hermes.visible || this.leaving) return;
    this.leaving = this.scene.tweens.add({
      targets: [this.hermes, this.shadow], x: -80, duration: 380, ease: 'Back.easeIn',
      onComplete: () => {
        this.hermes.setVisible(false);
        this.shadow.setVisible(false);
        this.leaving = null;
      },
    });
  }

  // Pfeil über einen Punkt (ring = Leuchtring der Grösse w × h darunter)
  pointAt(x, y, ring = null) {
    // Ziele am oberen Rand: Pfeil steht darunter und zeigt nach oben
    const up = y < 90;
    this.arrowUp = up;
    this.arrowAt = { x, y };
    this.arrow.setFlipY(up).setOrigin(0.5, up ? 0 : 1).setPosition(x, y).setVisible(true);
    if (ring) this.ring.setPosition(ring.x, ring.y).setSize(ring.w, ring.h).setVisible(true);
    else this.ring.setVisible(false);
  }

  hideArrow() {
    this.arrow.setVisible(false);
    this.ring.setVisible(false);
  }

  // ---------- Einführung: die Schritte ----------

  get active() {
    return this.tutorial && this.step !== null && this.step !== 'done';
  }

  // Bauphase: zuerst ein Bogenturm, dann eine Kaserne, dann Welle starten
  nextBuildStep() {
    const s = this.scene;
    const has = (type) => s.towers.some((t) => t.type === type);
    const hero = s.hero.def.name;
    if (!has('archer') && s.gold >= TOWERS.archer.levels[0].cost) {
      const first = this.step === null;
      this.step = 'archer';
      const spot = this.freeSpot(1);
      this.pointAt(spot.x, spot.y - 22, { x: spot.x, y: spot.y + 2, w: 66, h: 46 });
      this.say(
        (first
          ? `Sei gegrüsst, ${hero}! Ich bin Hermes, der Götterbote. Die Unterwelt greift das Küstendorf an!\n\n`
          : '') + 'Klicke auf den leuchtenden Bauplatz und baue einen Turm mit Bogenschützen.',
        { skip: true }
      );
      return;
    }
    if (!has('barracks') && s.gold >= TOWERS.barracks.levels[0].cost) {
      this.step = 'barracks';
      const spot = this.freeSpot(11);
      this.pointAt(spot.x, spot.y - 22, { x: spot.x, y: spot.y + 2, w: 66, h: 46 });
      this.say('Sehr gut! Baue jetzt eine Kaserne. Ihre Hopliten stellen sich auf den Weg und halten die Gegner auf.', { skip: true });
      return;
    }
    this.step = 'start';
    this.pointAt(1172, 646);
    this.say('Gut gebaut! Die Gegner kommen von links über den Weg. Bist du bereit? Starte die erste Welle!', { skip: true });
  }

  // Der vorgeschlagene Bauplatz (oder der nächste freie, falls er schon besetzt ist)
  freeSpot(index) {
    const entries = this.scene.spotCircles;
    const want = entries[index] || entries[0];
    if (!want.tower) return want.spot;
    const free = entries.filter((e) => !e.tower);
    free.sort((a, b) => Math.hypot(a.spot.x - want.spot.x, a.spot.y - want.spot.y) - Math.hypot(b.spot.x - want.spot.x, b.spot.y - want.spot.y));
    return (free[0] || want).spot;
  }

  // Darf die Welle schon starten? (Erst, wenn gebaut ist)
  allowWaveStart() {
    if (!this.active || this.step === 'start') return true;
    if (this.step === 'archer' || this.step === 'barracks') {
      this.bubble.setAlpha(0.4);
      this.scene.tweens.add({ targets: this.bubble, alpha: 1, duration: 300 });
      this.scene.floatText(1172, 630, 'Erst bauen!', '#ffd860');
      return false;
    }
    return true;
  }

  // Das Spiel anhalten, bis der Spieler den Schritt gemacht hat
  hold(on) {
    this.scene.guideHold = on;
  }

  // Die Spielszene meldet, was passiert ist
  on(event, data) {
    if (this.active) this.tutorialEvent(event, data);
    this.tipEvent(event, data);
  }

  tutorialEvent(event, data) {
    const s = this.scene;
    switch (event) {
      case 'build':
        if (this.step === 'archer' || this.step === 'barracks') {
          this.hideArrow();
          s.time.delayedCall(350, () => this.active && this.nextBuildStep());
        }
        break;
      case 'waveStart':
        if (this.step === 'start') {
          this.step = 'waitEnemy';
          this.leave();
        }
        break;
      case 'heroCommand':
        if (this.step === 'move') {
          this.hold(false);
          this.step = 'waitAbility';
          this.wait = 2600;
          this.say('Genau so! Dein Held kämpft von selbst, sobald ein Gegner in der Nähe ist.');
          this.hideArrow();
        }
        break;
      case 'aimStart':
        if (this.step === 'ability' && data === 'hero') {
          this.hideArrow();
          this.say('Jetzt mit Linksklick dorthin klicken, wo die Fähigkeit treffen soll. Am besten mitten in die Gegner!');
        }
        if (this.step === 'god' && data === 'god') {
          this.hideArrow();
          this.say('Und jetzt mit Linksklick auf die Gegner!');
        }
        break;
      case 'abilityFail':
        // Trifft die Fähigkeit nichts, läuft das Spiel weiter, bis die Gegner nah genug sind
        if (this.step === 'ability') {
          this.hold(false);
          this.hideArrow();
          this.step = 'waitAbility';
          this.wait = 1500;
          this.say('Noch ist kein Gegner nah genug. Warte, bis sie bei deinem Helden sind, dann versuch es nochmals!');
        }
        break;
      case 'heroAbility':
        if (this.step === 'ability') {
          this.hold(false);
          this.hideArrow();
          this.step = 'waitGod';
          this.wait = 3000;
          this.say('Stark! Nach dem Einsatz muss eine Fähigkeit wieder laden. Die Zahl auf dem Knopf zeigt, wie lange noch.');
        }
        break;
      case 'godPower':
        if (this.step === 'god') {
          this.hold(false);
          this.hideArrow();
          this.step = 'waitEnd';
          this.say('Die Götter sind mit dir! Ihre Kräfte laden lange, setze sie gut ein. Jetzt mach die Welle fertig!');
          s.time.delayedCall(4500, () => this.step === 'waitEnd' && this.leave());
        }
        break;
      case 'waveEnd':
        this.hold(false);
        this.finalWords();
        break;
      default:
    }
  }

  // Nach der ersten Welle: was man zwischen den Wellen macht, dann ist die Einführung fertig
  finalWords() {
    this.step = 'final';
    this.hideArrow();
    this.pointAt(1140, 600);
    this.say(
      'Welle geschafft! Zwischen den Wellen kannst du wieder bauen. Klicke auf einen Turm, um ihn auszubauen. ' +
        'Mit H kommst du zum Händler: Ausrüstung und Tränke für deinen Helden.\n\n' +
        'Und wenn du etwas vergisst: Der Knopf «?» oben rechts erklärt alles. Viel Glück!',
      { button: 'Los geht\'s! ▶', onButton: () => this.finish() }
    );
  }

  finish() {
    this.step = 'done';
    this.hold(false);
    markTutorialDone();
    this.leave();
    if (import.meta.env.DEV) console.log('[hermes] Einführung fertig');
  }

  skip() {
    if (import.meta.env.DEV) console.log('[hermes] Einführung übersprungen');
    this.finish();
  }

  // ---------- Tipps beim ersten Mal ----------

  tipEvent(event, data) {
    const s = this.scene;
    const stats = data || {};
    switch (event) {
      case 'spawn':
        if (stats.boss) this.tip('boss');
        else if (stats.flying) this.tip('flying');
        else if ((stats.armor || 0) >= 0.5) this.tip('armor');
        else if ((stats.magicResist || 0) >= 0.5) this.tip('magicResist');
        else if (stats.ghost) this.tip('ghost');
        break;
      case 'levelUp':
        this.tip('levelUp');
        break;
      case 'heroDown':
        this.tip('heroDown');
        break;
      case 'lifeLost':
        this.tip('lifeLost');
        break;
      case 'trophy':
        this.tip('trophy');
        break;
      case 'build':
        if (data === 'barracks' && !this.active) this.tip('rally');
        break;
      case 'waveEnd':
        if (s.waveIndex === 2) this.tip('shop');
        break;
      case 'newMap':
        this.tip('newMap');
        break;
      default:
    }
  }

  tip(id) {
    if (this.quiet || !getSetting('tips') || tipSeen(id) || this.tipQueue.includes(id) || this.tipShowing === id) return;
    this.tipQueue.push(id);
  }

  showTip(id) {
    const s = this.scene;
    const t = TIPS[id];
    markTipSeen(id);
    this.tipShowing = id;
    this.tipTimer = t.time || 7500;
    this.say(t.text);
    const target = t.at && t.at(s);
    if (target) this.pointAt(target.x, target.y);
    else this.hideArrow();
    if (import.meta.env.DEV) console.log(`[hermes] Tipp: ${id}`);
  }

  endTip() {
    this.tipShowing = null;
    this.tipTimer = 0;
    this.leave();
  }

  // Läuft jedes Bild (auch während das Spiel für die Einführung wartet)
  update(delta) {
    const s = this.scene;
    // Der Pfeil wippt auf und ab
    if (this.arrow.visible) this.arrow.y = this.arrowAt.y + (this.arrowUp ? 6 : -6) + Math.sin(s.time.now / 140) * 6;
    if (s.state !== 'playing') {
      if (this.hermes.visible) this.leave();
      return;
    }
    if (this.active) this.updateTutorial(delta);
    // Tipps: einer nach dem anderen, nicht während der Einführung spricht
    if (this.tipShowing) {
      if (!s.paused) this.tipTimer -= delta;
      if (this.tipTimer <= 0) this.endTip();
    } else if (this.tipQueue.length && !getSetting('tips')) {
      this.tipQueue.length = 0; // Tipps wurden in den Einstellungen ausgeschaltet
    } else if (this.tipQueue.length && !this.active && !s.paused) {
      this.showTip(this.tipQueue.shift());
    }
  }

  updateTutorial(delta) {
    const s = this.scene;
    if (s.paused || s.phase !== 'wave') return;
    if (this.wait > 0) {
      if (!s.guideHold) this.wait -= delta;
      return;
    }
    const hero = s.hero;
    const enemies = s.enemies.filter((e) => e.targetable && e.x > 60 && e.x < 1220);
    switch (this.step) {
      case 'waitEnemy':
        // Die ersten Gegner sind auf dem Bildschirm: jetzt den Helden laufen lassen
        if (enemies.length) {
          this.wait = 900;
          this.step = 'move';
          this.pendingHold = true;
        }
        break;
      case 'move':
        if (this.pendingHold) {
          this.pendingHold = false;
          this.hold(true);
          this.pointAt(hero.x, hero.y - 58);
          this.say(
            `Halt! Das Spiel wartet auf dich.\n\nDas ist ${hero.def.name}. Rechtsklick auf den Boden: Er läuft dorthin. ` +
              'Rechtsklick auf einen Gegner: Er greift ihn an. Probier es aus!'
          );
        }
        break;
      case 'waitAbility': {
        // Erst wenn Gegner in Reichweite der Fähigkeit sind (sonst trifft sie nichts)
        const ab0 = hero.def.abilities[0];
        const reach = ab0.target === 'self' ? (ab0.radius || 90) * 0.85 : Math.min(ab0.castRange || 300, 300);
        const inReach = enemies.some((e) => !e.flying && Math.hypot(e.x - hero.x, e.y - hero.y) < reach);
        this.waited = (this.waited || 0) + delta;
        if (!inReach && this.waited > 12000 && !this.nudged) {
          this.nudged = true;
          this.say('Lauf mit Rechtsklick zu den Gegnern, damit dein Held sie erreicht!');
        }
        if (!hero.dead && inReach && !hero.leaping) {
          this.waited = 0;
          this.step = 'ability';
          this.hold(true);
          const ab = hero.def.abilities[0];
          const btn = s.abilityButtons[0].rect;
          this.pointAt(btn.x, btn.y - 22);
          const how = ab.target === 'self' ? 'Drücke Q!' : 'Drücke Q und klicke dann mit der linken Maustaste dorthin, wo sie treffen soll.';
          this.say(`Zeit für eine Fähigkeit! Mit Q setzt ${hero.def.name} «${ab.name}» ein: ${ab.desc}\n\n${how}`);
        }
        break;
      }
      case 'waitGod':
        if (s.godCooldowns[0] <= 0 && enemies.length) {
          this.step = 'god';
          this.hold(true);
          const power = s.god.powers[0];
          const btn = s.godButtons[0].rect;
          this.pointAt(btn.x, btn.y - 22);
          const how = power.target === 'none' ? 'Drücke D!' : 'Drücke D und klicke dann mit der linken Maustaste auf die Gegner.';
          this.say(`Auch ${s.god.name} hilft dir! «${power.name}»: ${power.desc}\n\n${how}`);
        }
        break;
      default:
    }
  }
}

// Die Tipps beim ersten Mal (Wahl «T1»). at = worauf der Pfeil zeigt (oder keiner)
const TIPS = {
  levelUp: {
    text: 'Stufe aufgestiegen! Klicke auf ein goldenes + über einer Fähigkeit: Sie wird stärker.',
    at: (s) => {
      const b = s.abilityButtons.find((btn) => btn.plus.visible);
      return b && { x: b.plus.x, y: b.plus.y - 16 };
    },
  },
  flying: { text: 'Achtung, Flieger! Deine Hopliten kommen nicht an sie heran. Bogenschützen und Tempel holen sie vom Himmel.' },
  armor: { text: 'Dieser Gegner ist gepanzert: Pfeile und Hopliten machen wenig Schaden. Die Magie der Tempel geht durch jede Rüstung!' },
  magicResist: { text: 'Magie-Schutz! Gegen diesen Gegner helfen Tempel kaum. Nimm Bogenschützen und Hopliten.' },
  ghost: { text: 'Seelen gehen einfach durch deine Hopliten hindurch! Nur Türme und dein Held können sie aufhalten.' },
  boss: { text: 'Ein Boss! Er ist viel stärker als alle anderen. Jetzt ist der Moment für deine Fähigkeiten, die Götter und deine Tränke!', time: 8500 },
  heroDown: { text: 'Dein Held ist gefallen! Keine Sorge: Nach ein paar Sekunden steht er beim Stadttor wieder auf.' },
  lifeLost: {
    text: 'Ein Gegner ist durchs Tor gekommen! Das kostet ein Leben (oben links). Sind alle Leben weg, ist die Karte verloren.',
    at: () => ({ x: 186, y: 40 }),
  },
  trophy: { text: 'Eine Trophäe! Du setzt sie mit ihrer Taste ein, einmal in jeder Welle. Ihr Feld ist über der Heldenleiste.' },
  rally: { text: 'Tipp: Klicke auf eine Kaserne und wähle «Sammelplatz». Dann bestimmst du, wo die Hopliten stehen.' },
  shop: {
    text: 'Du hast Gold gesammelt! Baue Türme aus oder schau beim Händler vorbei (Taste H): Ausrüstung und Tränke machen deinen Helden stärker.',
    at: (s) => s.shopButton && { x: s.shopButton.x, y: s.shopButton.y - 22 },
    time: 9000,
  },
  newMap: {
    text: 'Eine neue Karte! Der Händler (H) hat jetzt Dinge, die es vorher noch nicht gab. Schau mal rein!',
    at: (s) => s.shopButton && { x: s.shopButton.x, y: s.shopButton.y - 22 },
  },
};

// Goldener Pfeil, der nach unten zeigt
function makeArrowTexture(scene) {
  if (scene.textures.exists('fx-guide-arrow')) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.fillStyle(0x1c130d, 1);
  g.fillTriangle(2, 18, 34, 18, 18, 42);
  g.fillRect(10, 0, 16, 20);
  g.fillStyle(0xffd860, 1);
  g.fillTriangle(6, 20, 30, 20, 18, 38);
  g.fillRect(13, 2, 10, 19);
  g.fillStyle(0xfff3c0, 1);
  g.fillRect(14, 3, 3, 17);
  g.generateTexture('fx-guide-arrow', 36, 44);
  g.destroy();
}
