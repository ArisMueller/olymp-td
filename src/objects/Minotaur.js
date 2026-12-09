import Phaser from 'phaser';
import { Enemy } from './Enemy.js';
import { particles, arcTween } from '../art/effects.js';
import { MINO_EYES, MINO_NOSE, MINO_HAND } from '../art/minotaur.js';
import { sfx } from '../audio/sound.js';

// Der Minotaurus, Boss im Labyrinth (Entscheid des Nutzers: B3 F2 F3 G1 P2 A2 R1, Aussehen M1 X1 Y1).
// Er stapft wie ein normaler Gegner den Weg entlang und schlägt mit der Doppelaxt zu, dazu:
//   Ansturm und Packen (B3), abwechselnd: Vorher scharrt er mit dem Huf und schnaubt, ein roter Pfeil
//               am Boden zeigt, wohin er gleich rennt (Ansturm) oder wen er packt.
//               Ansturm: rennt ein langes Stück den Gang entlang, wer im Weg steht, fliegt zur Seite und liegt 2 s.
//               Packen: hebt den Helden oder einen Hopliten hoch und schleudert ihn gegen die Wand (3 s betäubt).
//   Erschöpft (G1): nach jedem Ansturm steht er 3 s keuchend da und nimmt doppelten Schaden.
//   Gebrüll (F2): alle 12 s brüllt er, aus beiden Eingängen kommt je ein Stierkrieger.
//   Felsbrocken (F3): reisst einen Stein aus der Wand und wirft ihn auf einen Turm (4 s kein Schuss).
//   Wut (P2): ab halbem Leben glühen die Augen rot, Dampf aus den Nüstern, er wird rötlich,
//               rennt schneller und stürmt öfter.
// Die Werte stehen in data/enemies.js (minotaur), die Bilder in art/minotaur.js.

const RED = 0xff2a1a;

export class Minotaur extends Enemy {
  constructor(scene, stats, path, healthFactor) {
    super(scene, stats, path, healthFactor);
    this.moveTimer = stats.move.first;
    this.nextMove = 'rush'; // als Nächstes: 'rush' (Ansturm) oder 'grab' (Packen)
    this.roarTimer = stats.roar.first;
    this.boulderTimer = stats.boulder.first;
    this.act = null; // was er gerade tut: { kind, timer, total, at: [{ t, fn }] … }
    this.pose = null; // eigenes Bild (z. B. 'charge'), sonst die normalen Posen
    this.raging = false;
    this.steamClock = 0;
    this.tipShown = false;

    this.eyeGlow = scene.add.circle(0, 0, 3, 0xff3a1a, 0).setDepth(11).setBlendMode(Phaser.BlendModes.ADD);
    this.aimGfx = scene.add.graphics().setDepth(8);
  }

  get speed() {
    if (this.act && this.act.kind === 'rush') return this.stats.rush.speed;
    return super.speed * (this.raging ? this.stats.rage.speed : 1);
  }

  update(delta) {
    if (this.dead || this.reachedEnd) return;
    // Versteinert, Kuh, betäubt oder voller Angst: bricht ab, was er gerade tut
    const busy = this.stoneTimer > 0 || this.cowTimer > 0 || this.stunTimer > 0 || this.fearTimer > 0;
    if (busy && this.act) this.cancelAct();
    if (this.act && this.act.kind === 'rush') {
      this.updateRush(delta);
      return;
    }
    if (!busy && !this.downed) {
      if (this.act) this.updateAct(delta);
      else this.pickAct(delta);
    }
    super.update(delta);
    if (this.raging && !busy) this.steam(delta, 450);
  }

  // Erschöpft nimmt er mehr Schaden; ab halbem Leben wird er wütend
  takeDamage(amount, type, src) {
    const tired = this.act && this.act.kind === 'tired';
    super.takeDamage(tired ? amount * this.stats.rush.tiredTaken : amount, type, src);
    if (!this.raging && !this.dead && this.health > 0 && this.health <= this.maxHealth * this.stats.rage.at) this.enrage();
  }

  // ---------- Was tut er als Nächstes? ----------

  pickAct(delta) {
    this.moveTimer -= delta;
    this.roarTimer -= delta;
    this.boulderTimer -= delta;
    if (this.x < 20 || this.x > 1260) return; // erst, wenn man ihn sieht
    if (this.moveTimer <= 0) this.startMove();
    else if (this.roarTimer <= 0) this.startRoar();
    else if (this.boulderTimer <= 0) this.startBoulder();
  }

  // at: Ereignisse während der Handlung ({ t: nach so vielen ms, fn })
  begin(kind, ms, pose, extra = {}) {
    this.act = { kind, timer: ms, total: ms, at: [], ...extra };
    if (import.meta.env.DEV) console.log(`[minotaur] ${kind}${extra.next ? ' -> ' + extra.next : ''}, Leben ${Math.round(this.health)}, Weg ${Math.round(this.traveled)}`);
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
    if (a.kind === 'warn') {
      // scharrt mit dem Huf (zwei Bilder im Wechsel) und schnaubt
      this.pose = Math.floor(elapsed / 170) % 2 ? 'paw2' : 'paw1';
      this.drawWarn();
      this.steam(delta, 260);
      if (a.timer <= 0) {
        this.aimGfx.clear();
        if (a.next === 'rush') this.startRush();
        else this.doGrab(a.victim);
      }
      return;
    }
    if (a.kind === 'tired' && Math.random() < delta / 400) this.sweat();
    if (a.rock && a.holding) this.holdRock(a.rock);
    if (a.timer <= 0) this.endAct();
  }

  endAct() {
    this.act = null;
    this.pose = null;
    this.holdStill = false;
    this.aimGfx.clear();
  }

  // Betäubt oder versteinert: lässt fallen, was er gerade tut (Gepackte fliegen trotzdem fertig)
  cancelAct() {
    const a = this.act;
    if (a.rock && a.holding) {
      const rock = a.rock;
      this.scene.tweens.add({ targets: rock, y: this.y, alpha: 0, duration: 300, onComplete: () => rock.destroy() });
    }
    this.endAct();
  }

  // ---------- Ansturm und Packen ----------

  startMove() {
    const m = this.stats.move;
    let kind = this.nextMove;
    const victim = kind === 'grab' ? this.findVictim() : null;
    if (kind === 'grab' && !victim) kind = 'rush'; // niemand in der Nähe: dann eben ein Ansturm
    this.nextMove = kind === 'rush' ? 'grab' : 'rush';
    this.moveTimer = m.every * (this.raging ? this.stats.rage.move : 1);
    const a = this.begin('warn', m.warn, 'paw1', { next: kind, victim });
    if (kind === 'rush') {
      a.route = this.routeAhead(this.stats.rush.distance);
      const end = a.route[1] || a.route[0];
      this.body.setFlipX(end.x < this.x);
    } else {
      a.spot = { x: victim.x, y: victim.y };
      this.body.setFlipX(victim.x < this.x);
    }
    this.scene.floatText(this.x, this.body.y - this.body.displayHeight / 2 - 24, 'Schnaub!', '#ff8a6a');
    sfx('scrape');
    sfx('warn');
    if (!this.tipShown) {
      this.tipShown = true;
      this.scene.announce('Tipp: Geh dem roten Pfeil aus dem Weg! Nach dem Ansturm ist er erschöpft: dann zuschlagen!');
    }
  }

  // Wen er packt: lieber den, der ihn aufhält, sonst den Nächsten in Reichweite
  findVictim() {
    const range = this.stats.grab.range;
    // Mit den Flügeln des Ikarus flattert der Held davon: den packt er nicht
    const ok = (u) => !u.seized && !u.winged && !(u.knockTimer > 0) && !u.leaping && Math.hypot(u.x - this.x, u.y - this.y) <= range;
    if (this.blocker && ok(this.blocker)) return this.blocker;
    let best = null;
    for (const u of this.scene.allSoldiers()) {
      if (!ok(u)) continue;
      if (!best || Math.hypot(u.x - this.x, u.y - this.y) < Math.hypot(best.x - this.x, best.y - this.y)) best = u;
    }
    return best;
  }

  // Die Punkte des Wegs vor ihm (so weit, wie er beim Ansturm rennt)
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

  // Roter Pfeil am Boden: pulsiert und wird kräftiger, je näher der Ansturm
  drawWarn() {
    const a = this.act;
    const g = this.aimGfx;
    const t = 1 - a.timer / a.total;
    const pulse = 0.5 + 0.5 * Math.sin(this.scene.time.now * 0.02);
    const pts = a.next === 'rush' ? a.route : [{ x: this.x, y: this.y }, a.spot];
    g.clear();
    if (pts.length < 2) return;
    const width = a.next === 'rush' ? this.stats.rush.width * 1.4 : 22;
    g.lineStyle(width, RED, 0.12 + 0.2 * t + 0.08 * pulse);
    g.strokePoints(pts, false, false);
    g.lineStyle(3, RED, 0.45 + 0.4 * t);
    g.strokePoints(pts, false, false);
    // Pfeilspitze am Ende
    const p1 = pts[pts.length - 1];
    const p0 = pts[pts.length - 2];
    const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    const s = width * 0.9;
    const tip = { x: p1.x + Math.cos(ang) * s * 0.6, y: p1.y + Math.sin(ang) * s * 0.6 };
    g.fillStyle(RED, 0.4 + 0.45 * t);
    g.fillTriangle(
      tip.x, tip.y,
      p1.x + Math.cos(ang + 2.4) * s, p1.y + Math.sin(ang + 2.4) * s,
      p1.x + Math.cos(ang - 2.4) * s, p1.y + Math.sin(ang - 2.4) * s
    );
  }

  startRush() {
    this.act = { kind: 'rush', left: this.stats.rush.distance, hit: new Set(), dust: 0 };
    this.pose = 'charge';
    this.holdStill = false;
    this.blocker = null;
    this.scene.floatText(this.x, this.body.y - this.body.displayHeight / 2 - 24, 'Ansturm!', '#ff6a4a');
    this.scene.cameras.main.shake(150, 0.004);
    sfx('charge', { vol: 1.5 });
  }

  // Rennt den Weg entlang, wirft alle im Weg zur Seite
  updateRush(delta) {
    const r = this.stats.rush;
    const a = this.act;
    this.anim.tick(delta);
    const fromX = this.x;
    const fromY = this.y;
    const before = this.traveled;
    this.walk(Math.min(delta, (a.left / r.speed) * 1000));
    a.left -= this.traveled - before;
    this.blocker = null;
    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    for (const u of this.scene.allSoldiers()) {
      if (a.hit.has(u) || u.seized || u.knockTimer > 0 || u.leaping) continue;
      if (Math.hypot(u.x - this.x, u.y - this.y) > r.width) continue;
      a.hit.add(u);
      if (import.meta.env.DEV) console.log(`[minotaur] Ansturm trifft ${u === this.scene.hero ? 'Held' : 'Hoplit'}`);
      // fliegt zur Seite: quer zur Laufrichtung, auf die Seite, auf der er stand
      const nx = -dy / len;
      const ny = dx / len;
      const side = (u.x - this.x) * nx + (u.y - this.y) * ny >= 0 ? 1 : -1;
      this.scene.hitFx(u.x, u.y - 12, 'blunt', 1.2);
      sfx('knock');
      u.takeDamage(this.stats.damage * r.hit);
      if (!u.dead && u.knockDown) u.knockDown(r.knock, this.x, { x: nx * side * 32, y: ny * side * 32 });
      this.scene.cameras.main.shake(120, 0.004);
    }
    // Staub hinter den Hufen
    a.dust -= delta;
    if (a.dust <= 0) {
      a.dust = 60;
      particles(this.scene, this.x - (dx / len) * 20, this.y + 4, {
        texture: 'fx-smoke', count: 3, speed: [15, 45], angle: [180, 360], life: 500,
        tint: [0x8a8090, 0x5a5460], scale: [1.2, 2.2], alpha: [0.55, 0], depth: 7,
      });
    }
    this.moving = true;
    this.windingUp = false;
    if (this.reachedEnd) return;
    if (a.left <= 0.5) this.startTired();
    this.draw();
  }

  // Nach dem Ansturm: keucht 3 s und nimmt doppelten Schaden
  startTired() {
    const r = this.stats.rush;
    this.begin('tired', r.tired, 'tired');
    sfx('snore', { vol: 0.8 }); // schweres Keuchen
    this.scene.floatText(this.x, this.body.y - this.body.displayHeight / 2 - 24, 'Erschöpft! Doppelter Schaden', '#9fd0ff');
  }

  sweat() {
    particles(this.scene, this.x + (Math.random() - 0.5) * 30, this.body.y - 20, {
      texture: 'fx-spark', count: 1, speed: [20, 50], angle: [220, 320], gravity: 200, life: 500,
      tint: [0x9fd0ff, 0xd8f0ff], scale: [0.8, 0.3],
    });
  }

  // Packen: hebt den Gepackten hoch und schleudert ihn gegen die Wand
  doGrab(victim) {
    const g = this.stats.grab;
    const ok =
      victim && !victim.dead && !victim.seized && !(victim.stoneTimer > 0) && !victim.leaping &&
      Math.hypot(victim.x - this.x, victim.y - this.y) <= g.range + 20;
    if (!ok) {
      // ausgewichen: er greift ins Leere
      this.begin('swipe', 500, 'grab');
      sfx('swing');
      this.scene.floatText(this.x, this.body.y - this.body.displayHeight / 2 - 24, 'Daneben!', '#ffe27a');
      return;
    }
    const scene = this.scene;
    this.body.setFlipX(victim.x < this.x);
    victim.seize();
    sfx('growl');
    const a = this.begin('grab', 1350, 'grab', { victim });
    a.at.push({ t: 260, fn: () => (this.pose = 'lift') });
    a.at.push({ t: 820, fn: () => (this.pose = 'grab') });

    // Wohin er fliegt: quer zum Gang, auf die Seite, auf der er stand, und etwas nach hinten
    const prev = this.path[Math.max(0, this.nextPoint - 1)];
    const next = this.path[Math.min(this.path.length - 1, this.nextPoint)];
    const dl = Math.hypot(next.x - prev.x, next.y - prev.y) || 1;
    const dir = { x: (next.x - prev.x) / dl, y: (next.y - prev.y) / dl };
    const n = { x: -dir.y, y: dir.x };
    const side = (victim.x - this.x) * n.x + (victim.y - this.y) * n.y >= 0 ? 1 : -1;
    const lx = Phaser.Math.Clamp(this.x + n.x * side * 85 - dir.x * 35, 30, 1250);
    const ly = Phaser.Math.Clamp(this.y + n.y * side * 85 - dir.y * 35, 70, 620);

    const body = victim.body;
    const hero = victim === scene.hero;
    const hand = (pose) => {
      const h = MINO_HAND[pose];
      const flip = this.body.flipX ? -1 : 1;
      return { x: this.body.x + h.dx * flip, y: this.body.y + h.dy + (hero ? 12 : 0) };
    };
    const g1 = hand('grab');
    const g2 = hand('lift');
    scene.tweens.chain({
      targets: body,
      tweens: [
        { x: g1.x, y: g1.y, duration: 220, ease: 'Quad.easeOut' },
        { x: g2.x, y: g2.y - 4, angle: this.body.flipX ? -90 : 90, duration: 380, ease: 'Quad.easeInOut' },
        { x: g2.x, y: g2.y - 8, duration: 200, yoyo: true, ease: 'Sine.easeInOut' },
      ],
      onComplete: () => {
        if (!body.active || victim.dead) return;
        scene.floatText(this.x, this.body.y - this.body.displayHeight / 2 - 24, 'Weg mit dir!', '#ff8a6a');
        arcTween(scene, body, body.x, body.y, lx, ly + (hero ? 11 : 2), {
          height: 50,
          duration: 420,
          spin: side * 360,
          onComplete: () => {
            if (!body.active) return;
            victim.land(lx, ly, g.stun);
            if (import.meta.env.DEV) console.log(`[minotaur] geschleudert: ${hero ? 'Held' : 'Hoplit'}`);
            victim.takeDamage(this.stats.damage * g.throw);
            scene.cameras.main.shake(160, 0.005);
            sfx('boom', { vol: 0.8 });
            scene.dustPuff(lx, ly + 6);
            particles(scene, lx, ly, {
              texture: 'fx-pebble', count: 6, speed: [40, 100], angle: [200, 340], gravity: 320, life: 450,
              tint: [0x8a8090, 0x5a5460], rotate: [0, 360],
            });
            if (!victim.dead) scene.floatText(lx, ly - 40, 'Geschleudert!', '#ff8a7a');
          },
        });
      },
    });
  }

  // ---------- Gebrüll ----------

  startRoar() {
    const r = this.stats.roar;
    this.roarTimer = r.every;
    const a = this.begin('roar', 1100, 'roar');
    a.at.push({ t: 200, fn: () => this.roar() });
  }

  roar() {
    const scene = this.scene;
    const r = this.stats.roar;
    scene.cameras.main.shake(500, 0.006);
    sfx('roar');
    scene.floatText(this.x, this.body.y - this.body.displayHeight / 2 - 30, 'GRROOOAAARR!', '#ff6a4a');
    this.steam(0, 0, 8);
    // Ein Ring aus Staub breitet sich aus
    const ring = scene.add.circle(this.x, this.y, 20).setStrokeStyle(4, 0xffb080, 0.6).setDepth(8);
    scene.tweens.add({ targets: ring, scale: 6, alpha: 0, duration: 600, onComplete: () => ring.destroy() });
    scene.spawnAtEntrances(r.type, r.count);
  }

  // ---------- Felsbrocken ----------

  // Der nächste Turm in Reichweite, der gerade schiesst
  findTower() {
    let best = null;
    let bestD = this.stats.boulder.range;
    for (const t of this.scene.towers) {
      if (typeof t.daze !== 'function' || t.dazeTimer > 0 || t.stoneTimer > 0) continue;
      const d = Math.hypot(t.x - this.x, t.y - this.y);
      if (d < bestD) {
        best = t;
        bestD = d;
      }
    }
    return best;
  }

  startBoulder() {
    const b = this.stats.boulder;
    const tower = this.findTower();
    if (!tower) {
      this.boulderTimer = 1500; // kein Turm in der Nähe: bald nochmals schauen
      return;
    }
    this.boulderTimer = b.every;
    const scene = this.scene;
    // Erst zur Wand gedreht (weg vom Turm) reisst er einen Stein heraus
    this.body.setFlipX(tower.x > this.x);
    const a = this.begin('boulder', 1500, 'grab', { tower });
    a.at.push({
      t: 300,
      fn: () => {
        const h = this.handPos('grab');
        a.rock = scene.add.image(h.x, h.y, 'fx-boulder').setDepth(31);
        a.holding = true;
        sfx('stone');
        particles(scene, h.x, h.y, {
          texture: 'fx-pebble', count: 7, speed: [30, 90], angle: [180, 360], gravity: 300, life: 450,
          tint: [0x8a8090, 0x5a5460], rotate: [0, 360],
        });
        scene.cameras.main.shake(120, 0.003);
      },
    });
    a.at.push({
      t: 600,
      fn: () => {
        this.pose = 'lift';
        this.body.setFlipX(tower.x < this.x);
      },
    });
    a.at.push({ t: 1000, fn: () => this.throwRock(a) });
  }

  handPos(pose) {
    const h = MINO_HAND[pose];
    const flip = this.body.flipX ? -1 : 1;
    return { x: this.body.x + h.dx * flip, y: this.body.y + h.dy };
  }

  holdRock(rock) {
    const h = this.handPos(this.pose === 'lift' ? 'lift' : 'grab');
    rock.setPosition(h.x, h.y - (this.pose === 'lift' ? 8 : 0));
  }

  throwRock(a) {
    const scene = this.scene;
    const { tower, rock } = a;
    a.holding = false;
    this.pose = 'grab';
    if (!rock) return;
    if (!scene.towers.includes(tower)) {
      scene.tweens.add({ targets: rock, alpha: 0, duration: 200, onComplete: () => rock.destroy() });
      return;
    }
    sfx('toss');
    arcTween(scene, rock, rock.x, rock.y, tower.x, tower.y - 30, {
      height: 90,
      duration: 600,
      spin: 540,
      onComplete: () => {
        scene.cameras.main.shake(140, 0.004);
        sfx('boom');
        particles(scene, tower.x, tower.y - 24, {
          texture: 'fx-pebble', count: 9, speed: [40, 120], angle: [190, 350], gravity: 320, life: 500,
          tint: [0x8a8090, 0x5a5460], rotate: [0, 360],
        });
        scene.dustPuff(tower.x, tower.y - 10);
        // Der Stein prallt ab und bleibt kurz am Fuss des Turms liegen
        scene.tweens.add({ targets: rock, x: rock.x + 18, y: tower.y + 8, angle: rock.angle + 90, duration: 250, ease: 'Quad.easeIn' });
        scene.tweens.add({ targets: rock, alpha: 0, delay: 900, duration: 500, onComplete: () => rock.destroy() });
        if (!scene.towers.includes(tower)) return;
        tower.daze(this.stats.boulder.silence);
        if (import.meta.env.DEV) console.log('[minotaur] Felsbrocken trifft Turm');
        scene.floatText(tower.x, tower.y - 80, 'Getroffen! 4 s kein Schuss', '#ffb080');
      },
    });
  }

  // ---------- Wut ----------

  enrage() {
    this.raging = true;
    this.baseTint = 0xffb4a8; // leicht rötlich
    this.tintState = null; // Farbe neu setzen
    this.scene.announce('Der Minotaurus ist wütend! Er rennt schneller und stürmt öfter', true);
    sfx('roar', { vol: 1.3 });
    this.scene.cameras.main.shake(300, 0.006);
    this.scene.burst(this.x, this.y, 80, 0xff3a1a);
    this.moveTimer = Math.min(this.moveTimer, 1500);
  }

  // Dampf aus den Nüstern (in der Wut immer, sonst beim Scharren); count > 0: ein grosser Stoss sofort
  steam(delta, every, count = 0) {
    if (!count) {
      this.steamClock -= delta;
      if (this.steamClock > 0) return;
      this.steamClock = every;
    }
    const key = this.body.texture.key;
    const name = key.startsWith('enemy-minotaur-') ? key.slice('enemy-minotaur-'.length) : '';
    const nose = MINO_NOSE[name] || MINO_NOSE[''];
    const flip = this.body.flipX ? -1 : 1;
    particles(this.scene, this.body.x + nose.dx * flip, this.body.y + nose.dy, {
      texture: 'fx-smoke', count: count || 2, speed: [15, 40], angle: flip > 0 ? [-60, 10] : [170, 240], life: 600,
      tint: this.raging ? [0xffd0c0, 0xc8a8a0] : [0xe8e8f0, 0xb8b8c8], scale: [0.5, 1.4], alpha: [0.6, 0], depth: 11,
    });
  }

  // ---------- Aussehen ----------

  draw() {
    super.draw();
    if (!this.eyeGlow) return; // beim allerersten Zeichnen (im Konstruktor) gibt es das Leuchten noch nicht
    if (this.pose && this.stoneTimer <= 0 && this.cowTimer <= 0) {
      const key = `enemy-minotaur-${this.pose}`;
      if (this.body.texture.key !== key) this.body.setTexture(key);
    }
    // Das Auge glüht leicht, in der Wut hell und gross
    const key = this.body.texture.key;
    const name = key.startsWith('enemy-minotaur-') ? key.slice('enemy-minotaur-'.length) : '';
    const eye = MINO_EYES[name];
    if (!eye || this.stoneTimer > 0 || this.cowTimer > 0) {
      this.eyeGlow.setAlpha(0);
      return;
    }
    const flip = this.body.flipX ? -1 : 1;
    this.eyeGlow.setPosition(this.body.x + eye.dx * flip, this.body.y + eye.dy);
    const now = this.scene.time.now;
    if (this.raging) this.eyeGlow.setRadius(5 + Math.sin(now * 0.012) * 1.5).setAlpha(0.85);
    else this.eyeGlow.setRadius(3).setAlpha(0.3 + 0.1 * Math.sin(now * 0.005));
  }

  // Besiegt: das Horn des Minotaurus gehört dem Helden
  onDefeat() {
    this.scene.grantTrophy('minotaurHorn');
  }

  destroy() {
    if (this.act && this.act.rock && this.act.holding) this.act.rock.destroy();
    super.destroy();
    this.eyeGlow.destroy();
    this.aimGfx.destroy();
  }
}
