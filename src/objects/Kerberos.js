import Phaser from 'phaser';
import { Enemy } from './Enemy.js';
import { particles } from '../art/effects.js';
import { KERB_MOUTH } from '../art/kerberos.js';
import { sfx } from '../audio/sound.js';

// Kerberos, der dreiköpfige Wächter der Unterwelt (Boss in Welle 11 auf Karte 4).
// Entscheid des Nutzers: KK1 KF1 KF2 KG1 KA1 KR1, Aussehen KL1 KX1.
// Er läuft wie ein normaler Gegner den Weg entlang und beisst zu, dazu:
//   Drei Köpfe (KK1): abwechselnd beisst der vordere Kopf fest zu, der obere speit Feuer in einem Kegel
//               (Hopliten und Held brennen) und alle drei heulen (Hopliten in der Nähe fliehen kurz).
//   Rudel rufen (KF1): alle 12 s heult er, und aus jeder Höhle rennt ein Höllenhund heraus.
//   Riesensprung (KF2): hält ihn jemand auf, duckt er sich (roter Kreis zeigt, wo er landet) und springt
//               über die Hopliten hinweg ein Stück den Weg entlang. Wo er landet, fallen alle um.
//   Leier des Orpheus (KG1): trägt der Held die Leier und steht nah bei ihm, schläft er alle 15 s
//               für 3 s ein und nimmt dann doppelten Schaden.
// Die Werte stehen in data/enemies.js (kerberos), die Bilder in art/kerberos.js.

const HEAD_ORDER = ['bite', 'fire', 'howl'];
const RED = 0xff2a1a;

export class Kerberos extends Enemy {
  constructor(scene, stats, path, healthFactor) {
    super(scene, stats, path, healthFactor);
    this.headTimer = stats.heads.first;
    this.headIndex = 0;
    this.callTimer = stats.call.first;
    this.jumpTimer = stats.jump.first;
    this.sleepTimer = stats.sleep.first;
    this.act = null; // was er gerade tut: { kind, timer, total, at: [{ t, fn }] … }
    this.pose = null; // eigenes Bild (z. B. 'fire'), sonst die normalen Posen
    this.hop = 0; // so hoch ist er gerade in der Luft (Riesensprung)
    this.tips = new Set(); // welche Tipps schon gezeigt wurden
    this.aimGfx = scene.add.graphics().setDepth(8);
  }

  get speed() {
    if (this.act && this.act.kind === 'leap') return this.stats.jump.speed;
    return super.speed;
  }

  update(delta) {
    if (this.dead || this.reachedEnd) return;
    // Versteinert, Kuh, betäubt oder voller Angst: bricht ab, was er gerade tut (einen Sprung macht er fertig)
    const busy = this.stoneTimer > 0 || this.cowTimer > 0 || this.stunTimer > 0 || this.fearTimer > 0;
    if (this.act && this.act.kind === 'leap') {
      this.updateLeap(delta);
      return;
    }
    if (busy && this.act) this.cancelAct();
    this.sleepTimer -= delta;
    if (!busy && !this.downed) {
      if (this.act) this.updateAct(delta);
      else this.pickAct(delta);
    }
    super.update(delta);
  }

  // Schlafend nimmt er doppelten Schaden
  takeDamage(amount, type, src) {
    const asleep = this.act && this.act.kind === 'sleep';
    super.takeDamage(asleep ? amount * this.stats.sleep.taken : amount, type, src);
  }

  tip(id, text) {
    if (this.tips.has(id)) return;
    this.tips.add(id);
    this.scene.announce(text);
  }

  headY() {
    return this.body.y - this.body.displayHeight / 2 - 20;
  }

  // Text über ihm, aber nie halb ausserhalb des Bilds (er kommt ganz links aus der Höhle)
  say(text, color, dy = 0) {
    this.scene.floatText(Phaser.Math.Clamp(this.x, 90, 1190), this.headY() + dy, text, color);
  }

  // ---------- Was tut er als Nächstes? ----------

  pickAct(delta) {
    if (this.x < 30 || this.x > 1250) return; // die Uhren laufen erst, wenn man ihn sieht
    this.headTimer -= delta;
    this.callTimer -= delta;
    this.jumpTimer -= delta;
    if (this.sleepTimer <= 0 && this.lyreNear()) this.startSleep();
    else if (this.callTimer <= 0) this.startCall();
    else if (this.jumpTimer <= 0 && this.blocker) this.startJump();
    else if (this.headTimer <= 0) this.startHead();
  }

  // at: Ereignisse während der Handlung ({ t: nach so vielen ms, fn })
  begin(kind, ms, pose, extra = {}) {
    this.act = { kind, timer: ms, total: ms, at: [], ...extra };
    if (import.meta.env.DEV) console.log(`[kerberos] ${kind}, Leben ${Math.round(this.health)}, Weg ${Math.round(this.traveled)}`);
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
        if (this.act !== a) return; // das Ereignis hat eine neue Handlung begonnen
      }
    }
    if (a.kind === 'crouch') {
      this.drawLanding();
      if (a.timer <= 0) this.startLeap();
      return;
    }
    if (a.kind === 'fire' && a.flames) this.spitFlames(delta);
    if (a.kind === 'sleep') this.snore(delta);
    if (a.timer <= 0) this.endAct();
  }

  endAct() {
    this.act = null;
    this.pose = null;
    this.holdStill = false;
    this.hop = 0;
    this.aimGfx.clear();
  }

  // Betäubt oder versteinert: bricht ab (einen abgebrochenen Sprung versucht er bald nochmals)
  cancelAct() {
    if (this.act.kind === 'crouch') this.jumpTimer = Math.min(this.jumpTimer, 1500);
    this.endAct();
  }

  // Wer ist in der Nähe? (Hopliten, Krieger und der Held)
  foesNear(range) {
    return this.scene.allSoldiers().filter((u) => !u.seized && Math.hypot(u.x - this.x, u.y - this.y) <= range);
  }

  nearest(list) {
    let best = null;
    for (const u of list) {
      if (!best || Math.hypot(u.x - this.x, u.y - this.y) < Math.hypot(best.x - this.x, best.y - this.y)) best = u;
    }
    return best;
  }

  // Wo das Maul eines Kopfes gerade ist (top, front oder bot)
  mouth(which) {
    const key = this.body.texture.key;
    const name = key.startsWith('enemy-kerberos-') ? key.slice('enemy-kerberos-'.length) : '';
    const m = (KERB_MOUTH[name] || KERB_MOUTH[''])[which];
    const flip = this.body.flipX ? -1 : 1;
    return { x: this.body.x + m.dx * flip, y: this.body.y + m.dy };
  }

  // ---------- Drei Köpfe: Biss, Feuer, Heulen ----------

  startHead() {
    const near = this.foesNear(this.stats.heads.range);
    if (!near.length) {
      this.headTimer = 400; // niemand da: gleich nochmals schauen
      return;
    }
    const kind = HEAD_ORDER[this.headIndex];
    this.headIndex = (this.headIndex + 1) % HEAD_ORDER.length;
    this.headTimer = this.stats.heads.every;
    const target = this.blocker && near.includes(this.blocker) ? this.blocker : this.nearest(near);
    if (kind === 'bite') this.startBite(target);
    else if (kind === 'fire') this.startFire(target);
    else this.startHowl();
  }

  // Der vordere Kopf schnappt zu: ein harter Biss
  startBite(target) {
    this.body.setFlipX(target.x < this.x);
    const a = this.begin('bite', 650, 'a1');
    a.at.push({
      t: 300,
      fn: () => {
        this.pose = 'a2';
        if (target.dead || Math.hypot(target.x - this.x, target.y - this.y) > this.stats.heads.range + 20) return;
        this.scene.hitFx(target.x, target.y - 14, 'blade', 1.2);
        sfx('bite');
        target.takeDamage(this.stats.damage * this.stats.bite.hit);
        this.scene.floatText(target.x, target.y - 44, 'Biss!', '#ff8a6a');
        this.scene.cameras.main.shake(100, 0.003);
      },
    });
  }

  // Der obere Kopf holt Luft und speit Feuer in einem Kegel: wer drin steht, brennt
  startFire(target) {
    const f = this.stats.fire;
    this.body.setFlipX(target.x < this.x);
    const angle = Math.atan2(target.y - this.y, target.x - this.x);
    const a = this.begin('fire', 1300, 'a1', { angle, flameClock: 0 });
    sfx('growl');
    a.at.push({ t: 120, fn: () => this.smokePuff() });
    a.at.push({
      t: 400,
      fn: () => {
        this.pose = 'fire';
        a.flames = true;
        sfx('flame');
        const half = Phaser.Math.DegToRad(f.angle / 2);
        this.scene.gazeCone(this.x, this.y, angle, f.range, half, 0xff7a20);
        this.say('Feuer!', '#ffb040');
        let hit = 0;
        for (const u of this.foesNear(f.range)) {
          const diff = Phaser.Math.Angle.Wrap(Math.atan2(u.y - this.y, u.x - this.x) - angle);
          if (Math.abs(diff) > half) continue;
          u.takeDamage(this.stats.damage * f.hit);
          if (!u.dead && u.poison) u.poison(f.burn, this.stats.damage * f.dps, true);
          hit++;
        }
        if (import.meta.env.DEV) console.log(`[kerberos] Feuer trifft ${hit}`);
      },
    });
    a.at.push({ t: 1050, fn: () => (a.flames = false) });
  }

  smokePuff() {
    const m = this.mouth('top');
    particles(this.scene, m.x, m.y, {
      texture: 'fx-smoke', count: 4, speed: [10, 30], angle: [230, 310], life: 500,
      tint: [0x5a4a40, 0x3a3030], scale: [0.6, 1.4], alpha: [0.6, 0], depth: 11,
    });
  }

  // Feuerstrahl aus dem oberen Maul (Funken fliegen in Richtung des Kegels)
  spitFlames(delta) {
    const a = this.act;
    a.flameClock -= delta;
    if (a.flameClock > 0) return;
    a.flameClock = 45;
    const m = this.mouth('top');
    const deg = Phaser.Math.RadToDeg(a.angle);
    const spread = this.stats.fire.angle / 2;
    particles(this.scene, m.x, m.y, {
      texture: 'fx-spark', count: 4, speed: [140, 260], angle: [deg - spread, deg + spread], life: 420,
      tint: [0xffd850, 0xff5a10], scale: [1.6, 0.3], depth: 28,
    });
    particles(this.scene, m.x, m.y, {
      texture: 'fx-smoke', count: 1, speed: [90, 160], angle: [deg - spread, deg + spread], life: 500,
      tint: [0xff8a30, 0x5a3020], scale: [0.6, 1.6], alpha: [0.6, 0], depth: 27,
    });
  }

  // Alle drei Köpfe heulen: Hopliten in der Nähe fliehen kurz zu ihrer Kaserne
  startHowl() {
    const h = this.stats.howl;
    const a = this.begin('howl', 900, 'howl');
    a.at.push({
      t: 150,
      fn: () => {
        this.say('AUUUUH!', '#ffb060');
        sfx('howl');
        this.rings(h.radius, 0xff9a40);
        const scared = this.foesNear(h.radius).filter((s) => typeof s.scare === 'function');
        for (const s of scared) s.scare(h.flee);
        if (import.meta.env.DEV) console.log(`[kerberos] Heulen: ${scared.length} Hopliten fliehen`);
      },
    });
  }

  // Schallringe am Boden
  rings(radius, color) {
    for (let i = 0; i < 3; i++) {
      const ring = this.scene.add.ellipse(this.x, this.y, 24, 10).setStrokeStyle(3, color, 0.9).setDepth(8);
      this.scene.tweens.add({
        targets: ring,
        scaleX: (radius * 2) / 24,
        scaleY: (radius * 2 * 0.45) / 10,
        alpha: 0,
        delay: i * 150,
        duration: 560,
        ease: 'Quad.easeOut',
        onComplete: () => ring.destroy(),
      });
    }
  }

  // ---------- Rudel rufen ----------

  startCall() {
    const c = this.stats.call;
    this.callTimer = c.every;
    const a = this.begin('call', 1300, 'howl');
    a.at.push({
      t: 200,
      fn: () => {
        this.say('AUUUUUUUH!', '#ff8a3a', -10);
        sfx('howl', { vol: 1.3 });
        this.scene.cameras.main.shake(400, 0.004);
        this.rings(160, 0xff5a2a);
        this.scene.spawnAtEntrances(c.type, c.count);
        this.tip('call', 'Kerberos ruft sein Rudel: aus jeder Höhle kommt ein Höllenhund!');
      },
    });
  }

  // ---------- Riesensprung ----------

  startJump() {
    const j = this.stats.jump;
    this.jumpTimer = j.every;
    const route = this.routeAhead(j.distance);
    const spot = route[route.length - 1];
    this.body.setFlipX(spot.x < this.x);
    this.begin('crouch', j.warn, 'crouch', { spot });
    this.say('Knurr …', '#ff8a6a');
    sfx('growl');
    sfx('warn');
    this.tip('jump', 'Tipp: Der rote Kreis zeigt, wo Kerberos landet. Wer dort steht, fällt um!');
  }

  // Die Punkte des Wegs vor ihm (so weit, wie er springt)
  routeAhead(dist) {
    const pts = [{ x: this.x, y: this.y }];
    let x = this.x;
    let y = this.y;
    let left = dist;
    for (let i = this.nextPoint; left > 0 && i < this.path.length; i++) {
      const t = this.path[i];
      const d = Math.hypot(t.x - x, t.y - y);
      if (d <= left) {
        x = t.x;
        y = t.y;
        left -= d;
      } else {
        x += ((t.x - x) / d) * left;
        y += ((t.y - y) / d) * left;
        left = 0;
      }
      pts.push({ x, y });
    }
    return pts;
  }

  // Roter Kreis am Boden, wo er landen wird: pulsiert und wird kräftiger
  drawLanding() {
    const a = this.act;
    const g = this.aimGfx;
    const t = 1 - a.timer / a.total;
    const pulse = 0.5 + 0.5 * Math.sin(this.scene.time.now * 0.02);
    const r = this.stats.jump.radius;
    g.clear();
    g.fillStyle(RED, 0.1 + 0.15 * t + 0.06 * pulse);
    g.fillEllipse(a.spot.x, a.spot.y, r * 2, r * 0.9);
    g.lineStyle(3, RED, 0.45 + 0.4 * t);
    g.strokeEllipse(a.spot.x, a.spot.y, r * 2, r * 0.9);
  }

  startLeap() {
    const j = this.stats.jump;
    const spot = this.act.spot;
    this.act = { kind: 'leap', left: j.distance, total: j.distance, spot };
    this.pose = 'leap';
    this.holdStill = false;
    this.blocker = null;
    this.scene.cameras.main.shake(120, 0.003);
    this.scene.dustPuff(this.x, this.y + 6);
    sfx('toss');
  }

  // Fliegt den Weg entlang (in einem hohen Bogen über alle hinweg)
  updateLeap(delta) {
    const j = this.stats.jump;
    const a = this.act;
    this.anim.tick(delta);
    const before = this.traveled;
    this.walk(Math.min(delta, (a.left / j.speed) * 1000));
    a.left -= this.traveled - before;
    this.blocker = null;
    this.hop = Math.sin(Math.PI * Phaser.Math.Clamp(1 - a.left / a.total, 0, 1)) * j.height;
    this.moving = true;
    this.windingUp = false;
    if (this.reachedEnd) return;
    if (a.left <= 0.5) this.landJump();
    this.draw();
  }

  // Landung: die Erde bebt, wer in der Nähe steht, fällt um
  landJump() {
    const j = this.stats.jump;
    const scene = this.scene;
    this.hop = 0;
    this.aimGfx.clear();
    scene.cameras.main.shake(300, 0.008);
    scene.dustPuff(this.x, this.y + 6);
    sfx('boom', { vol: 1.3 });
    particles(scene, this.x, this.y + 4, {
      texture: 'fx-smoke', count: 14, speed: [40, 110], angle: [150, 390], life: 600,
      tint: [0x6a6058, 0x4a4440], scale: [1.2, 2.4], alpha: [0.6, 0], depth: 7,
    });
    const ring = scene.add.ellipse(this.x, this.y + 4, 20, 9).setStrokeStyle(4, 0xffb080, 0.7).setDepth(8);
    scene.tweens.add({ targets: ring, scaleX: (j.radius * 2) / 20, scaleY: (j.radius * 0.9) / 9, alpha: 0, duration: 450, onComplete: () => ring.destroy() });
    let hit = 0;
    for (const u of this.foesNear(j.radius)) {
      if (u.knockTimer > 0 || u.leaping) continue;
      u.takeDamage(this.stats.damage * j.hit);
      if (!u.dead && u.knockDown) u.knockDown(j.knock, this.x);
      hit++;
    }
    if (import.meta.env.DEV) console.log(`[kerberos] Landung wirft ${hit} um`);
    this.say('BUMM!', '#ffb080');
    this.begin('land', 500, 'crouch');
  }

  // ---------- Leier des Orpheus ----------

  // Spielt der Held mit der Leier nah bei ihm?
  lyreNear() {
    const hero = this.scene.hero;
    if (!hero || hero.dead || !(hero.bonus('lyre') > 0)) return false;
    return Math.hypot(hero.x - this.x, hero.y - this.y) <= this.stats.sleep.radius;
  }

  startSleep() {
    const s = this.stats.sleep;
    this.sleepTimer = s.every;
    this.begin('sleep', s.time, 'sleep', { zClock: 0 });
    this.blocker = null;
    const hero = this.scene.hero;
    for (let i = 0; i < 4; i++) this.scene.time.delayedCall(i * 120, () => this.scene.lyreNote(hero));
    this.say('Eingeschlafen! Doppelter Schaden', '#bfe6ff');
    this.tip('sleep', 'Die Leier des Orpheus: Kerberos schläft ein! Jetzt nimmt er doppelten Schaden');
  }

  // Zzz steigt aus den schlafenden Köpfen
  snore(delta) {
    const a = this.act;
    a.zClock -= delta;
    if (a.zClock > 0) return;
    a.zClock = 650;
    sfx('snore');
    const m = this.mouth(['top', 'front', 'bot'][Math.floor(Math.random() * 3)]);
    const z = this.scene.add
      .text(m.x, m.y - 10, 'z', { fontFamily: 'Georgia, serif', fontSize: '16px', color: '#dff2ff', stroke: '#000000', strokeThickness: 3 })
      .setOrigin(0.5)
      .setDepth(30);
    this.scene.tweens.add({ targets: z, y: z.y - 30, x: z.x + 10, alpha: 0, scale: 1.5, duration: 1100, onComplete: () => z.destroy() });
  }

  // ---------- Aussehen ----------

  draw() {
    super.draw();
    if (!this.aimGfx) return; // beim allerersten Zeichnen (im Konstruktor) gibt es das noch nicht
    if (this.pose && this.stoneTimer <= 0 && this.cowTimer <= 0) {
      const key = `enemy-kerberos-${this.pose}`;
      if (this.body.texture.key !== key) this.body.setTexture(key);
    }
    if (this.hop) {
      this.body.y -= this.hop;
      this.shadow.setScale(1 - this.hop / 120);
    } else if (this.shadow.scaleX !== 1) this.shadow.setScale(1);
  }

  // Besiegt: das Halsband des Kerberos gehört dem Helden
  onDefeat() {
    this.scene.grantTrophy('kerberosCollar');
  }

  destroy() {
    super.destroy();
    this.aimGfx.destroy();
  }
}
