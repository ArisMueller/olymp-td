import Phaser from 'phaser';
import { Enemy } from './Enemy.js';
import { MEDUSA_EYES } from '../art/medusa.js';
import { sfx } from '../audio/sound.js';

// Medusa, der Boss vom Bergpass (Entscheid des Nutzers: B3 F1 F2 G1 P2 A2 R1).
// Sie gleitet wie ein normaler Gegner den Weg entlang und schiesst mit dem Bogen, dazu:
//   Blick (B3): abwechselnd auf den nächsten Turm (wird 5 s zu Stein) und als Kegel vor ihr
//               (Held und Hopliten darin werden 3 s zu Stein). Vorher leuchten ihre Augen 1,5 s,
//               beim Kegel zeigt ein grüner Kegel am Boden, wohin sie schaut. Währenddessen steht sie still.
//   Spiegeln (G1): Hat der Held den Hagges-Schild aktiv oder trägt er den Spiegelschild,
//               wird der Blick zurückgeworfen: Medusa selbst wird 3 s zu Stein.
//   Schlangenhaar (F1): beisst alle, die nah bei ihr kämpfen (Gift).
//   Schlangenbrut (F2): alle paar Sekunden kriechen kleine Schlangen aus ihrem Haar.
//   Wut (P2): ab halbem Leben schneller, blickt und brütet öfter.
// Die Werte stehen in data/enemies.js (medusa).

const GREEN = 0x9dff5a;

export class Medusa extends Enemy {
  constructor(scene, stats, path, healthFactor) {
    super(scene, stats, path, healthFactor);
    this.gazeTimer = stats.gaze.first;
    this.gazeMode = 'tower'; // nächster Blick: 'tower' oder 'cone'
    this.warn = null; // läuft gerade eine Warnung? { mode, timer, total, tower, angle }
    this.broodTimer = stats.brood.first;
    this.biteTimer = stats.poison.every;
    this.raging = false;
    this.tipShown = false;

    this.eyes = scene.add.circle(0, 0, 4, GREEN, 0).setDepth(26).setBlendMode(Phaser.BlendModes.ADD);
    this.aimGfx = scene.add.graphics().setDepth(8);
  }

  get speed() {
    return super.speed * (this.raging ? this.stats.rage.speed : 1);
  }

  update(delta) {
    if (this.dead || this.reachedEnd) return;
    // Versteinert, Kuh oder eingefroren: kein Blick, keine Schlangen
    const busy = this.stoneTimer > 0 || this.cowTimer > 0 || this.stunTimer > 0 || this.fearTimer > 0;
    if (busy) {
      if (this.warn) this.endWarn();
    } else {
      this.updateGaze(delta);
      this.updateBrood(delta);
      this.updateBite(delta);
    }
    super.update(delta);
    this.drawEyes();
  }

  takeDamage(amount, type, src) {
    super.takeDamage(amount, type, src);
    if (!this.raging && !this.dead && this.health > 0 && this.health <= this.maxHealth * this.stats.rage.at) this.enrage();
  }

  // ---------- Blick ----------

  updateGaze(delta) {
    const g = this.stats.gaze;
    if (this.warn) {
      this.warn.timer -= delta;
      this.drawWarn();
      if (this.warn.timer <= 0) this.releaseGaze();
      return;
    }
    this.gazeTimer -= delta;
    if (this.gazeTimer > 0) return;

    const tower = this.gazeMode === 'tower' ? this.findTower() : null;
    const victim = this.findConeVictim();
    if (tower) this.startWarn({ mode: 'tower', tower });
    else if (victim) this.startWarn({ mode: 'cone', angle: Math.atan2(victim.y - this.y, victim.x - this.x) });
    else {
      this.gazeTimer = 1000; // niemand da: gleich nochmals schauen
      return;
    }
    // abwechselnd Turm und Kegel
    this.gazeMode = this.warn.mode === 'tower' ? 'cone' : 'tower';
    this.gazeTimer = g.every * (this.raging ? this.stats.rage.gaze : 1);
  }

  // Der nächste Turm in Reichweite, der noch nicht versteinert ist
  findTower() {
    let best = null;
    let bestD = this.stats.gaze.towerRange;
    for (const t of this.scene.towers) {
      if (!t.petrify || t.stoneTimer > 0) continue;
      const d = Math.hypot(t.x - this.x, t.y - this.y);
      if (d < bestD) {
        best = t;
        bestD = d;
      }
    }
    return best;
  }

  // Wen sie mit dem Kegel anschaut: lieber den Helden, sonst den nächsten Hopliten
  findConeVictim() {
    const reach = this.stats.gaze.coneRange + 30;
    const units = this.scene.allSoldiers().filter((u) => Math.hypot(u.x - this.x, u.y - this.y) <= reach);
    const hero = units.find((u) => u === this.scene.hero);
    if (hero) return hero;
    units.sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y));
    return units[0] || null;
  }

  startWarn(w) {
    const g = this.stats.gaze;
    this.warn = { ...w, timer: g.warn, total: g.warn };
    this.holdStill = true;
    const tx = w.mode === 'tower' ? w.tower.x : this.x + Math.cos(w.angle);
    this.body.setFlipX(tx < this.x);
    this.scene.floatText(this.x, this.body.y - this.body.displayHeight / 2 - 26, 'Hsss …', '#b8ff80');
    sfx('hiss');
    sfx('warn');
    // Tipp für Arisienne: Der Hagges-Schild spiegelt den Blick
    const hero = this.scene.hero;
    if (w.mode === 'cone' && !this.tipShown && hero.def.abilities.some((a) => a.id === 'aegis')) {
      this.tipShown = true;
      this.scene.announce('Tipp: Hagges-Schild (W) im richtigen Moment spiegelt Medusas Blick!');
    }
  }

  endWarn() {
    this.warn = null;
    this.holdStill = false;
    this.aimGfx.clear();
  }

  // Warnung zeichnen: Strahl zum Turm oder grüner Kegel am Boden (pulsiert, wird kräftiger)
  drawWarn() {
    const w = this.warn;
    const g = this.aimGfx;
    const t = 1 - w.timer / w.total;
    const pulse = 0.5 + 0.5 * Math.sin(this.scene.time.now * 0.025);
    g.clear();
    const eye = this.eyePos();
    if (w.mode === 'tower') {
      if (!this.scene.towers.includes(w.tower)) return this.endWarn();
      g.lineStyle(2 + t * 3, GREEN, 0.25 + 0.5 * t * pulse);
      g.lineBetween(eye.x, eye.y, w.tower.x, w.tower.y - 30);
      g.fillStyle(GREEN, 0.15 + 0.25 * t).fillCircle(w.tower.x, w.tower.y - 10, 26);
      return;
    }
    const { coneRange, coneAngle } = this.stats.gaze;
    const half = Phaser.Math.DegToRad(coneAngle / 2);
    g.fillStyle(GREEN, 0.12 + 0.22 * t + 0.08 * pulse);
    g.slice(this.x, this.y, coneRange, w.angle - half, w.angle + half, false);
    g.fillPath();
    g.lineStyle(2, GREEN, 0.5 + 0.4 * t);
    g.slice(this.x, this.y, coneRange, w.angle - half, w.angle + half, false);
    g.strokePath();
  }

  releaseGaze() {
    const w = this.warn;
    const g = this.stats.gaze;
    const scene = this.scene;
    this.endWarn();
    this.anim.strike(300);
    sfx('gaze');
    if (w.mode === 'tower') {
      sfx('stone');
      if (!scene.towers.includes(w.tower)) return;
      w.tower.petrify(g.towerStone);
      scene.gazeFlash(this.eyePos(), { x: w.tower.x, y: w.tower.y - 30 });
      scene.floatText(w.tower.x, w.tower.y - 70, 'Versteinert!', '#d8d4c8');
      return;
    }
    // Kegel: alle Hopliten und der Held darin (der Held spiegelt, wenn er kann)
    const half = Phaser.Math.DegToRad(g.coneAngle / 2);
    let reflected = false;
    for (const u of scene.allSoldiers()) {
      const d = Math.hypot(u.x - this.x, u.y - this.y);
      const diff = Phaser.Math.Angle.Wrap(Math.atan2(u.y - this.y, u.x - this.x) - w.angle);
      if (d > g.coneRange || Math.abs(diff) > half) continue;
      if (u === scene.hero && u.canReflectGaze()) reflected = true;
      else u.petrify(g.coneStone);
    }
    scene.gazeCone(this.x, this.y, w.angle, g.coneRange, half);
    if (import.meta.env.DEV) console.log(`[medusa] Kegel-Blick${reflected ? ', gespiegelt!' : ''}`);
    if (reflected) {
      const hero = scene.hero;
      scene.gazeFlash({ x: hero.x, y: hero.y - 20 }, this.eyePos(), 0xffe27a);
      scene.floatText(hero.x, hero.y - 50, 'Gespiegelt!', '#ffe27a');
      this.petrify(g.coneStone, true);
    }
  }

  eyePos() {
    const flip = this.body.flipX ? -1 : 1;
    return { x: this.body.x + MEDUSA_EYES.dx * flip, y: this.body.y + MEDUSA_EYES.dy };
  }

  // Augen leuchten leicht, während der Warnung immer stärker
  drawEyes() {
    if (!this.eyes.active) return;
    const p = this.eyePos();
    this.eyes.setPosition(p.x, p.y);
    if (this.stoneTimer > 0 || this.dead) {
      this.eyes.setAlpha(0);
      return;
    }
    if (this.warn) {
      const t = 1 - this.warn.timer / this.warn.total;
      this.eyes.setRadius(3 + t * 6).setAlpha(0.5 + 0.5 * t);
    } else {
      this.eyes.setRadius(3).setAlpha(0.25 + 0.1 * Math.sin(this.scene.time.now * 0.005));
    }
  }

  // ---------- Schlangenhaar und Schlangenbrut ----------

  // Alle, die nah bei ihr sind, werden gebissen und vergiftet
  updateBite(delta) {
    const p = this.stats.poison;
    this.biteTimer -= delta;
    if (this.biteTimer > 0) return;
    this.biteTimer = p.every;
    let bit = false;
    for (const u of this.scene.allSoldiers()) {
      if (Math.hypot(u.x - this.x, u.y - this.y) > p.radius) continue;
      u.poison(p.duration, p.dps);
      this.scene.snakeBite(u);
      bit = true;
    }
    if (bit) sfx('hiss', { vol: 0.5 });
  }

  updateBrood(delta) {
    const b = this.stats.brood;
    this.broodTimer -= delta;
    if (this.broodTimer > 0) return;
    this.broodTimer = b.every * (this.raging ? this.stats.rage.brood : 1);
    this.scene.spawnMinions(b.type, this, b.count);
  }

  // ---------- Wut ----------

  enrage() {
    this.raging = true;
    this.scene.announce('Medusa ist wütend! Sie wird schneller und blickt öfter', true);
    sfx('roar');
    this.scene.cameras.main.shake(200, 0.004);
    this.scene.burst(this.x, this.y, 70, 0x9dff5a);
    this.gazeTimer = Math.min(this.gazeTimer, 1500);
  }

  // Besiegt: das Medusenhaupt gehört dem Helden
  onDefeat() {
    this.scene.grantTrophy('medusaHead');
  }

  destroy() {
    super.destroy();
    this.eyes.destroy();
    this.aimGfx.destroy();
  }
}
