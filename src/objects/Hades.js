import Phaser from 'phaser';
import { Enemy } from './Enemy.js';
import { particles } from '../art/effects.js';
import { HADES_TIP } from '../art/hades.js';
import { sfx } from '../audio/sound.js';

// Hades, Herr der Unterwelt: der Endboss in Welle 12 auf Karte 4.
// Entscheid des Nutzers: HA1 HF1 HF2 HP2 HG3 HE1, Aussehen HL1 HX1.
//   Auftritt (HA1): sitzt von Anfang an auf seinem Thron am Styx (GameScene: createHadesThrone).
//               Ab Welle 6 lähmt er von dort manchmal kurz einen Turm. In Welle 12 steht er auf,
//               verschwindet in Rauch und kommt aus der mittleren Höhle, um selbst zu kämpfen.
//   Helm der Unsichtbarkeit (HF1): alle 15 s ist er 4 s unsichtbar. Die Türme treffen ihn dann nicht,
//               nur ein Schimmern am Boden zeigt, wo er ist. Der Held kann ihn weiter schlagen.
//   Totenheer (HF2): er hebt den Zweizack, und die zuletzt besiegten Gegner stehen als Schatten wieder auf.
//   Schwarze Flammen (HP2): ab halbem Leben brennt er schwarz, läuft schneller und zaubert öfter.
//   Licht der Oberwelt (HG3): je näher er dem Tor kommt, desto mehr Schaden nimmt er.
//   Ende (HE1): er zerfällt zu Rauch, der Helm fällt klirrend zu Boden, die Höhlen stürzen ein,
//               warmes Licht flutet die Unterwelt (Enemy.playDeath und GameScene.underworldEnding).
// Die Werte stehen in data/enemies.js (hades), die Bilder in art/hades.js.

export class Hades extends Enemy {
  constructor(scene, stats, path, healthFactor) {
    super(scene, stats, path, healthFactor);
    this.helmTimer = stats.helm.first;
    this.armyTimer = stats.army.first;
    this.hiddenTimer = 0; // so lange ist er noch unsichtbar
    this.act = null;
    this.pose = null;
    this.raging = false;
    this.flameClock = 0;
    this.lightClock = 0;
    this.tips = new Set();
    // Schimmern am Boden, solange er unsichtbar ist
    this.shimmer = scene.add.ellipse(this.x, this.y, 46, 14, 0x9ad8ff, 0).setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
  }

  // Unsichtbar: die Türme sehen ihn nicht (Tower.findTargets)
  get hidden() {
    return this.hiddenTimer > 0;
  }

  get speed() {
    return super.speed * (this.raging ? this.stats.rage.speed : 1);
  }

  // Wie stark ihn das Licht der Oberwelt schwächt (0 = gar nicht, 1 = direkt vor dem Tor)
  get light() {
    const l = this.stats.light;
    return Phaser.Math.Clamp((this.x - l.from) / (l.to - l.from), 0, 1);
  }

  update(delta) {
    if (this.dead || this.reachedEnd) return;
    const busy = this.stoneTimer > 0 || this.cowTimer > 0 || this.stunTimer > 0 || this.fearTimer > 0;
    if (busy && this.act) this.endAct();
    if (this.hiddenTimer > 0) {
      this.hiddenTimer -= delta;
      if (this.hiddenTimer <= 0) this.reveal();
    }
    if (!busy && !this.downed) {
      if (this.act) this.updateAct(delta);
      else this.pickAct(delta);
    }
    super.update(delta);
    if (this.raging) this.blackFlames(delta);
    if (this.light > 0.15) this.sizzle(delta);
  }

  // Im Licht der Oberwelt nimmt er mehr Schaden; ab halbem Leben brennt er in schwarzen Flammen
  takeDamage(amount, type, src) {
    super.takeDamage(amount * (1 + this.stats.light.taken * this.light), type, src);
    if (!this.raging && !this.dead && this.health > 0 && this.health <= this.maxHealth * this.stats.rage.at) this.enrage();
  }

  tip(id, text) {
    if (this.tips.has(id)) return;
    this.tips.add(id);
    this.scene.announce(text);
  }

  say(text, color) {
    this.scene.floatText(Phaser.Math.Clamp(this.x, 90, 1190), this.body.y - this.body.displayHeight / 2 - 10, text, color);
  }

  // ---------- Was tut er als Nächstes? ----------

  pickAct(delta) {
    if (this.x < 30 || this.x > 1250) return; // die Uhren laufen erst, wenn man ihn sieht
    const often = this.raging ? this.stats.rage.often : 1;
    this.helmTimer -= delta / often;
    this.armyTimer -= delta / often;
    if (this.helmTimer <= 0 && !this.hidden) this.vanish();
    else if (this.armyTimer <= 0) this.startArmy();
  }

  begin(kind, ms, pose) {
    this.act = { kind, timer: ms, total: ms, at: [] };
    if (import.meta.env.DEV) console.log(`[hades] ${kind}, Leben ${Math.round(this.health)}, Weg ${Math.round(this.traveled)}`);
    this.pose = pose;
    this.holdStill = true;
    return this.act;
  }

  updateAct(delta) {
    const a = this.act;
    a.timer -= delta;
    const elapsed = a.total - a.timer;
    for (const ev of a.at) {
      if (!ev.done && elapsed >= ev.t) {
        ev.done = true;
        ev.fn();
        if (this.act !== a) return;
      }
    }
    if (a.timer <= 0) this.endAct();
  }

  endAct() {
    this.act = null;
    this.pose = null;
    this.holdStill = false;
  }

  // Wo die Zinken des Zweizacks gerade sind
  tipPos() {
    const key = this.body.texture.key;
    const name = key.startsWith('enemy-hades-') ? key.slice('enemy-hades-'.length) : '';
    const t = HADES_TIP[name] || HADES_TIP[''];
    const flip = this.body.flipX ? -1 : 1;
    return { x: this.body.x + t.dx * flip, y: this.body.y + t.dy };
  }

  // ---------- Helm der Unsichtbarkeit ----------

  vanish() {
    const h = this.stats.helm;
    this.helmTimer = h.every;
    this.hiddenTimer = h.time;
    this.blocker = null; // wer ihn aufgehalten hat, verliert ihn aus den Augen
    sfx('vanish');
    particles(this.scene, this.x, this.y - 30, {
      texture: 'fx-smoke', count: 12, speed: [20, 60], life: 600, tint: [0x3a2a50, 0x1a1420], scale: [1, 2], alpha: [0.7, 0], depth: 11,
    });
    this.say('Der Helm der Unsichtbarkeit!', '#9ad8ff');
    this.tip('helm', 'Hades ist unsichtbar: die Türme sehen ihn nicht! Nur dein Held kann ihn jetzt treffen');
    if (import.meta.env.DEV) console.log(`[hades] unsichtbar, Leben ${Math.round(this.health)}, Weg ${Math.round(this.traveled)}`);
  }

  reveal() {
    this.hiddenTimer = 0;
    sfx('reveal');
    particles(this.scene, this.x, this.y - 30, {
      texture: 'fx-smoke', count: 8, speed: [20, 50], life: 500, tint: [0x3a2a50, 0x1a1420], scale: [1, 1.8], alpha: [0.6, 0], depth: 11,
    });
  }

  // ---------- Totenheer ----------

  startArmy() {
    const fallen = this.scene.fallen;
    if (!fallen.length) {
      this.armyTimer = 1500; // noch niemand gefallen: bald nochmals schauen
      return;
    }
    this.armyTimer = this.stats.army.every;
    const a = this.begin('army', 1400, 'cast');
    a.at.push({ t: 500, fn: () => this.raiseDead() });
  }

  raiseDead() {
    const scene = this.scene;
    const army = this.stats.army;
    const tip = this.tipPos();
    this.say('Erhebt euch!', '#b89aff');
    sfx('laugh');
    particles(scene, tip.x, tip.y, {
      texture: 'fx-spark', count: 14, speed: [30, 90], life: 600, tint: [0xd8f4ff, 0x8a6aff], scale: [1.4, 0.2],
    });
    const list = scene.fallen.splice(-army.count);
    for (const f of list) scene.raiseShadow(f, army.health, tip);
    if (import.meta.env.DEV) console.log(`[hades] Totenheer: ${list.length} stehen auf`);
    this.tip('army', 'Das Totenheer: Hades lässt besiegte Gegner als Schatten wieder aufstehen!');
  }

  // ---------- Schwarze Flammen ----------

  enrage() {
    this.raging = true;
    this.baseTint = 0xb4a4cc;
    this.tintState = null;
    this.scene.announce('Hades brennt in schwarzen Flammen! Er wird schneller und zaubert öfter', true);
    sfx('flame');
    sfx('laugh');
    this.scene.cameras.main.shake(300, 0.006);
    this.scene.burst(this.x, this.y - 30, 80, 0x6a3a9a);
    this.helmTimer = Math.min(this.helmTimer, 2500);
  }

  blackFlames(delta) {
    this.flameClock -= delta;
    if (this.flameClock > 0) return;
    this.flameClock = 110;
    const alpha = this.hidden ? 0.15 : 0.75;
    particles(this.scene, this.x + (Math.random() - 0.5) * 26, this.y - 10 - Math.random() * 50, {
      texture: 'fx-smoke', count: 2, speed: [20, 50], angle: [250, 290], life: 600,
      tint: [0x2a1a3a, 0x0a0610], scale: [0.6, 1.4], alpha: [alpha, 0], depth: 11,
    });
  }

  // Im Licht der Oberwelt dampft er
  sizzle(delta) {
    this.lightClock -= delta;
    if (this.lightClock > 0) return;
    this.lightClock = 500 - 300 * this.light;
    particles(this.scene, this.x + (Math.random() - 0.5) * 24, this.y - 20 - Math.random() * 40, {
      texture: 'fx-smoke', count: 1, speed: [10, 30], angle: [250, 290], life: 700,
      tint: [0xfff0c0, 0xc8b8a0], scale: [0.4, 1.2], alpha: [0.5, 0], depth: 11,
    });
    if (this.light > 0.3) this.tip('light', 'Im Licht der Oberwelt wird Hades schwächer: je näher am Tor, desto mehr Schaden nimmt er!');
  }

  // ---------- Aussehen ----------

  draw() {
    super.draw();
    if (!this.shimmer) return; // beim allerersten Zeichnen (im Konstruktor)
    if (this.pose && this.stoneTimer <= 0 && this.cowTimer <= 0) {
      const key = `enemy-hades-${this.pose}`;
      if (this.body.texture.key !== key) this.body.setTexture(key);
    }
    // unsichtbar: kaum zu sehen, ohne Lebensbalken und Namen, nur ein Schimmern am Boden
    const hid = this.hidden;
    const now = this.scene.time.now;
    this.body.setAlpha(hid ? 0.1 + 0.05 * Math.sin(now * 0.01) : 1);
    for (const part of [this.bar, this.barBack, this.nameText]) part.setAlpha(hid ? 0 : 1);
    this.shimmer.setPosition(this.x, this.y + 18);
    this.shimmer.setFillStyle(0x9ad8ff, hid ? 0.25 + 0.15 * Math.sin(now * 0.012) : 0);
  }

  // Besiegt: die Unterwelt bricht zusammen (GameScene.underworldEnding)
  onDefeat() {
    this.scene.underworldEnding();
  }

  destroy() {
    super.destroy();
    this.shimmer.destroy();
  }
}
