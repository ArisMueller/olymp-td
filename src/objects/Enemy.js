import Phaser from 'phaser';
import { Animator } from './Animator.js';
import { particles } from '../art/effects.js';
import { stoneKey, stoneCrumble } from '../art/stone.js';
import { HADES_HELM } from '../art/hades.js';
import { sfx } from '../audio/sound.js';

// Ein Gegner läuft den Weg entlang, bis er besiegt wird oder das Stadttor erreicht.
// Er ist eine Pixel-Figur (art/units.js) mit Lebensbalken.
// Seine Werte und Fähigkeiten stehen in data/enemies.js.

const FLY_HEIGHT = 22; // so hoch über dem Weg fliegen fliegende Gegner
const REVIVE_TIME = 1500; // so lange liegt ein Skelett am Boden, bevor es aufsteht
const WINDUP = 180; // so lange vor dem Schlag holt er aus (Millisekunden)
const HIT_STOP = 25; // ab so viel Schaden vom Helden friert er kurz ein (Wucht)

export class Enemy {
  // healthFactor: spätere Wellen schicken zähere Gegner (z. B. 1.3 = 30 % mehr Leben)
  constructor(scene, stats, path, healthFactor = 1) {
    this.scene = scene;
    this.stats = stats;
    this.path = path;

    this.maxHealth = stats.health * healthFactor;
    this.health = this.maxHealth;
    this.nextPoint = 1; // zu welchem Wegpunkt er gerade läuft
    this.traveled = 0; // wie weit er schon gelaufen ist (für die Zielwahl der Türme)
    this.x = path[0].x;
    this.y = path[0].y;

    this.dead = false;
    this.reachedEnd = false;
    this.flying = !!stats.flying;
    this.flyLift = stats.swarm ? Math.random() * 14 - 4 : 0; // Schwarm: jeder Vogel fliegt etwas anders hoch
    this.revivesLeft = stats.revives || 0;
    this.downed = false; // liegt am Boden (Skelett vor dem Aufstehen)
    this.downTimer = 0;

    this.blocker = null; // der Hoplit (oder Held), der ihn gerade aufhält
    this.attackCooldown = 0;
    this.rangedCooldown = 0;

    // Zustände durch Heldenfähigkeiten
    this.stunTimer = 0; // betäubt oder festgehalten: kann nichts tun
    this.stunKind = 'stun'; // 'stun' (betäubt) oder 'held' (festgehalten)
    this.confuseTimer = 0; // verwirrt: greift andere Gegner an

    // Zustände durch Götterkräfte
    this.fearTimer = 0; // Ares: rennt den Weg zurück
    this.slowTimer = 0; // läuft langsamer (Faktor slowFactor)
    this.slowFactor = 1;
    this.curseTimer = 0; // Hera: nimmt mehr Schaden (Faktor curseFactor)
    this.curseFactor = 1;
    this.cowTimer = 0; // Hera: ist eine Kuh
    this.burnTimer = 0; // brennt (legendäres Schwert): verliert laufend Leben
    this.burnDps = 0;
    this.stoneTimer = 0; // versteinert (Medusenhaupt oder gespiegelter Blick): steht als Statue da

    // Fähigkeiten der Gegner im Labyrinth (Karte 3)
    this.charging = false; // Stierkrieger stürmt gerade los
    this.chargeTimer = 0;
    this.chargeWait = 0; // so lange, bis er wieder stürmen kann
    this.dustClock = 0;
    this.webCooldown = stats.web ? stats.web.first : 0; // Spinne: bis zum nächsten Netz
    this.webPause = 0; // Spinne bleibt kurz stehen, während sie das Netz schiesst

    // Fähigkeiten der Gegner in der Unterwelt (Karte 4)
    this.screamCooldown = stats.scream ? stats.scream.first : 0; // Erinye: bis zum nächsten Schrei
    this.frenzyTimer = 0; // Höllenhund: rast nach dem Tod eines Rudel-Gefährten

    this.createShapes();
  }

  // Kann ein Turm ihn gerade anvisieren?
  get targetable() {
    return !this.dead && !this.reachedEnd && !this.downed;
  }

  // Wo er gezeichnet wird (Flieger etwas höher als ihr Schatten)
  get drawY() {
    return this.flying ? this.y - FLY_HEIGHT - this.flyLift : this.y;
  }

  createShapes() {
    const { size } = this.stats;
    const scene = this.scene;
    const depth = this.flying ? 25 : 10;

    // Schatten am Boden (bei Fliegern weiter unten, damit man sieht, dass sie fliegen)
    this.shadow = scene.add
      .ellipse(this.x, this.y, size * 1.1, size * 0.4, 0x000000, this.flying ? 0.3 : this.stats.hover ? 0.14 : 0.25)
      .setDepth(9);

    // Pixel-Figur (schaut nach rechts, nach links wird sie gespiegelt)
    this.texKey = `enemy-${this.stats.sprite}`;
    this.body = scene.add.image(this.x, this.y, this.texKey).setDepth(depth);
    this.flashTimer = 0; // kurz weiss aufblitzen, wenn er getroffen wird
    this.walkPhase = Math.random() * Math.PI * 2;
    this.lastX = this.x;
    this.anim = new Animator(this.body, this.texKey); // wechselt die Bilder (laufen, ausholen, zuschlagen)
    this.animClock = Math.random() * 1000; // für den Flügelschlag
    this.moving = false;
    this.windingUp = false;
    this.kickX = 0; // Rückstoss bei Treffern (nur fürs Aussehen)
    this.hitStop = 0; // friert nach einem harten Treffer kurz ein

    const barW = size + 6;
    this.barBack = scene.add.rectangle(0, 0, barW, 5, 0x000000).setOrigin(0, 0.5).setDepth(depth + 1);
    this.bar = scene.add.rectangle(0, 0, barW, 5, 0x6fd16f).setOrigin(0, 0.5).setDepth(depth + 2);

    if (this.stats.boss) {
      this.nameText = scene.add
        .text(0, 0, this.stats.name, {
          fontFamily: 'Georgia, serif',
          fontSize: '16px',
          color: '#ffffff',
          stroke: '#000000',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(depth + 2);
    }
    this.draw();
  }

  // Wie schnell er gerade läuft (Kühe trotten, Verlangsamte schleichen)
  get speed() {
    let s = this.stats.speed;
    if (this.cowTimer > 0) s *= 0.4;
    if (this.slowTimer > 0) s *= this.slowFactor;
    if (this.charging) s *= this.stats.charge.boost;
    if (this.frenzyTimer > 0) s *= this.stats.pack.boost;
    return s;
  }

  update(delta) {
    if (this.dead || this.reachedEnd) return;
    this.anim.tick(delta);
    this.animClock += delta;
    this.moving = false;
    this.windingUp = false;

    // Götter-Zustände laufen ab
    if (this.slowTimer > 0) this.slowTimer -= delta;
    if (this.curseTimer > 0) this.curseTimer -= delta;
    if (this.frenzyTimer > 0) this.frenzyTimer -= delta;
    if (this.flashTimer > 0) this.flashTimer -= delta;
    if (this.cowTimer > 0) {
      this.cowTimer -= delta;
      if (this.cowTimer <= 0) this.anim.setKey(this.texKey);
    }
    if (this.stoneTimer > 0) {
      this.stoneTimer -= delta;
      if (this.stoneTimer <= 0) stoneCrumble(this.scene, this.x, this.drawY - 10);
    }
    if (this.burnTimer > 0) {
      this.burnTimer -= delta;
      this.takeDamage((this.burnDps * delta) / 1000, 'magic');
      if (this.dead) return;
    }

    // Skelett liegt am Boden und steht gleich wieder auf
    if (this.downed) {
      this.downTimer -= delta;
      if (this.downTimer <= 0) {
        // Die Knochen setzen sich wieder zusammen
        this.downed = false;
        this.health = this.maxHealth / 2;
        this.body.setScale(1.15, 0.6);
        this.scene.tweens.add({ targets: this.body, scaleX: 1, scaleY: 1, duration: 220, ease: 'Back.easeOut' });
        particles(this.scene, this.x, this.y, {
          texture: 'fx-smoke', count: 6, speed: [20, 50], angle: [180, 360], life: 400,
          tint: [0xd9c08a, 0xb8ae98], alpha: [0.7, 0], depth: 7,
        });
        this.draw();
      }
      return;
    }

    // Nach einem harten Treffer friert er einen Augenblick ein
    if (this.hitStop > 0) {
      this.hitStop -= delta;
      this.draw();
      return;
    }

    // Bleibt kurz stehen (Medusa, während ihr Blick sich auflädt)
    if (this.holdStill) {
      this.draw();
      return;
    }

    // Betäubt oder festgehalten: steht still und tut nichts
    if (this.stunTimer > 0) {
      this.stunTimer -= delta;
      this.draw();
      return;
    }

    // Verwirrt: bleibt stehen und schlägt auf andere Gegner in der Nähe ein
    if (this.confuseTimer > 0) {
      this.confuseTimer -= delta;
      this.attackCooldown -= delta;
      this.windingUp = this.attackCooldown <= WINDUP;
      if (this.attackCooldown <= 0) {
        const victim = this.scene.enemies.find(
          (e) => e !== this && e.targetable && !e.flying && Math.hypot(e.x - this.x, e.y - this.y) <= 70
        );
        if (victim) {
          this.lunge(victim.x);
          victim.takeDamage(Math.max(this.stats.damage * 2, 8), 'physical');
          this.attackCooldown = this.stats.attackDelay;
        }
      }
      this.draw();
      return;
    }

    // Voller Angst: rennt den Weg zurück
    if (this.fearTimer > 0) {
      this.fearTimer -= delta;
      this.walkBack(delta);
      this.moving = true;
      this.draw();
      return;
    }

    // Wird er von einem Hopliten oder Helden aufgehalten, bleibt er stehen und kämpft
    // (Kühe kämpfen nicht, sie stehen nur da)
    if (this.blocker && (this.blocker.dead || this.blocker.stoneTimer > 0 || this.blocker.knockTimer > 0)) this.blocker = null;
    // Seelen der Toten gehen einfach durch Hopliten und Helden hindurch
    if (this.stats.ghost) this.blocker = null;

    // Stierkrieger: Ansturm. Er rennt weiter, bis er den ersten Hopliten erreicht, und wirft ihn um.
    if (this.chargeWait > 0) this.chargeWait -= delta;
    if (this.charging) {
      this.chargeTimer -= delta;
      if (this.chargeTimer <= 0 || this.cowTimer > 0) this.charging = false;
    }
    if (this.charging && this.blocker) {
      const foe = this.blocker;
      if (Math.hypot(foe.x - this.x, foe.y - this.y) <= 28) {
        this.ram(foe);
      } else {
        this.walk(delta);
        this.moving = true;
        this.windingUp = true;
        this.chargeDust(delta);
        this.draw();
        return;
      }
    }
    if (this.blocker) {
      const dist = Math.hypot(this.blocker.x - this.x, this.blocker.y - this.y);
      if (dist <= 34 && this.cowTimer <= 0) {
        this.attackCooldown -= delta;
        this.windingUp = this.attackCooldown <= WINDUP;
        if (this.attackCooldown <= 0) {
          const foe = this.blocker;
          this.lunge(foe.x);
          // Funken am Schild oder an der Rüstung (Bosse und Satyrn schlagen dumpf zu)
          const blunt = this.stats.boss || this.stats.blunt || this.stats.sprite === 'satyr';
          this.scene.hitFx((this.x + foe.x) / 2, foe.y - 14, blunt ? 'blunt' : 'blade', 0.6);
          sfx('enemyHit', { vol: this.stats.boss ? 2.5 : 1 });
          foe.takeDamage(this.stats.damage); // danach kann blocker leer sein (falls er fällt)
          if (this.onMeleeHit) this.onMeleeHit(foe);
          this.attackCooldown = this.stats.attackDelay;
        }
      }
      this.draw();
      return;
    }

    // Spinne: bleibt kurz stehen, während das Netz fliegt
    if (this.webPause > 0) {
      this.webPause -= delta;
      this.draw();
      return;
    }

    // Zentauren werfen im Vorbeilaufen Speere auf Hopliten
    if (this.stats.ranged && this.cowTimer <= 0) this.updateRanged(delta);
    if (this.stats.web && this.cowTimer <= 0) this.updateWeb(delta);
    if (this.stats.charge && this.cowTimer <= 0) this.updateCharge(delta);
    if (this.stats.scream && this.cowTimer <= 0) this.updateScream(delta);

    this.walk(delta);
    this.moving = true;
    if (this.charging) {
      this.windingUp = true; // Axt hoch beim Losrennen
      this.chargeDust(delta);
    }
    this.draw();
  }

  // ---------- Stierkrieger ----------

  // Sieht er Hopliten in der Nähe, stürmt er los
  updateCharge() {
    if (this.charging || this.chargeWait > 0) return;
    const { range } = this.stats.charge;
    const near = this.scene.allSoldiers().some((s) => !(s.knockTimer > 0) && Math.hypot(s.x - this.x, s.y - this.y) <= range);
    if (!near) return;
    this.charging = true;
    this.chargeTimer = this.stats.charge.time;
    this.chargeWait = this.stats.charge.again;
    this.scene.floatText(this.x, this.drawY - 40, 'Ansturm!', '#ff9a5a');
    sfx('charge');
  }

  // Er erreicht den ersten Hopliten: der fliegt um (der Held hält stand, bekommt aber einen harten Stoss)
  ram(foe) {
    this.charging = false;
    this.lunge(foe.x);
    this.scene.hitFx((this.x + foe.x) / 2, foe.y - 12, 'blunt', 1);
    this.scene.cameras.main.shake(120, 0.003);
    sfx('knock');
    if (foe.knockDown) {
      // false: er fällt nicht um (Held mit den Flügeln des Ikarus), dann kämpfen sie weiter
      if (foe.knockDown(this.stats.charge.knock, this.x) !== false) this.blocker = null;
    } else {
      foe.takeDamage(this.stats.damage * 2);
    }
    this.attackCooldown = this.stats.attackDelay;
  }

  // Staubwolken hinter den Hufen beim Losrennen
  chargeDust(delta) {
    this.dustClock -= delta;
    if (this.dustClock > 0) return;
    this.dustClock = 90;
    particles(this.scene, this.x - (this.body.flipX ? -8 : 8), this.y + 4, {
      texture: 'fx-smoke', count: 2, speed: [10, 30], angle: [180, 360], life: 450,
      tint: [0x8a8090, 0x5a5460], scale: [0.8, 1.4], alpha: [0.5, 0], depth: 7,
    });
  }

  // ---------- Höhlenspinne ----------

  updateWeb(delta) {
    this.webCooldown -= delta;
    if (this.webCooldown > 0) return;
    const { range } = this.stats.web;
    let best = null;
    let bestDist = range;
    for (const t of this.scene.towers) {
      if (typeof t.web !== 'function' || t.webTimer > 0 || t.stoneTimer > 0) continue;
      const d = Math.hypot(t.x - this.x, t.y - this.y);
      if (d <= bestDist) {
        best = t;
        bestDist = d;
      }
    }
    if (!best) {
      this.webCooldown = 400; // gleich nochmals schauen
      return;
    }
    this.webCooldown = this.stats.web.every;
    this.webPause = 450;
    this.shootWeb(best);
  }

  // Eine Netzkugel fliegt im Bogen zum Turm und spinnt ihn ein
  shootWeb(tower) {
    const scene = this.scene;
    const { duration, slow } = this.stats.web;
    this.body.setFlipX(tower.x < this.x);
    this.anim.strike(350);
    sfx('web');
    const ball = scene.add.image(this.x, this.drawY - 6, 'fx-webball').setDepth(27);
    const tx = tower.x;
    const ty = tower.y - 26;
    const sx = ball.x;
    const sy = ball.y;
    const d = Math.hypot(tx - sx, ty - sy);
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 250 + d * 1.2,
      onUpdate: (tw) => {
        const t = tw.getValue();
        ball.setPosition(sx + (tx - sx) * t, sy + (ty - sy) * t - Math.sin(t * Math.PI) * (20 + d * 0.15));
        ball.setAngle(t * 300);
      },
      onComplete: () => {
        ball.destroy();
        if (scene.towers.includes(tower)) tower.web(duration, slow);
      },
    });
  }

  // ---------- Erinye ----------

  // Schreit, sobald Hopliten unter ihr sind: die fliehen eine Weile zu ihrer Kaserne
  updateScream(delta) {
    this.screamCooldown -= delta;
    if (this.screamCooldown > 0) return;
    const { radius, flee, every } = this.stats.scream;
    const scared = this.scene.allSoldiers().filter((s) => typeof s.scare === 'function' && !(s.fleeTimer > 0) && Math.hypot(s.x - this.x, s.y - this.y) <= radius);
    if (!scared.length) {
      this.screamCooldown = 300; // gleich nochmals schauen
      return;
    }
    this.screamCooldown = every;
    this.anim.strike(600);
    const scene = this.scene;
    scene.floatText(this.x, this.drawY - 34, 'Schrei!', '#ff6a5a');
    sfx('scream');
    // Schallringe breiten sich am Boden aus
    for (let i = 0; i < 3; i++) {
      const ring = scene.add.ellipse(this.x, this.y, 20, 8).setStrokeStyle(3, 0xff5a4a, 0.9).setDepth(8);
      scene.tweens.add({
        targets: ring,
        scaleX: (radius * 2) / 20,
        scaleY: (radius * 2 * 0.45) / 8,
        alpha: 0,
        delay: i * 140,
        duration: 520,
        ease: 'Quad.easeOut',
        onComplete: () => ring.destroy(),
      });
    }
    for (const s of scared) s.scare(flee);
    if (import.meta.env.DEV) console.log(`[gegner] Erinye schreit: ${scared.length} Hopliten fliehen`);
  }

  // ---------- Höllenhund ----------

  // Ein Hund ist gefallen: die anderen in der Nähe heulen auf und rasen los
  packHowl() {
    const { radius, time } = this.stats.pack;
    let angry = 0;
    for (const e of this.scene.enemies) {
      if (e === this || e.dead || e.stats.sprite !== 'hound' || e.cowTimer > 0) continue;
      if (Math.hypot(e.x - this.x, e.y - this.y) > radius) continue;
      e.frenzyTimer = time;
      angry++;
      particles(e.scene, e.x, e.y - 10, {
        texture: 'fx-spark', count: 6, speed: [20, 60], angle: [220, 320], life: 450, tint: [0xff9a20, 0xffd850], scale: [1, 0.1],
      });
    }
    if (angry) {
      this.scene.floatText(this.x, this.drawY - 26, 'Das Rudel heult!', '#ff8a3a');
      sfx('growl');
    }
    if (import.meta.env.DEV && angry) console.log(`[gegner] Rudel wütend: ${angry} Hunde rasen los`);
  }

  // ---------- Bronzekäfer ----------

  // Zerbricht: Funken sprühen auf Hopliten und Helden in der Nähe
  sparkBurst() {
    const { radius, damage } = this.stats.sparks;
    sfx('sparks');
    particles(this.scene, this.x, this.y - 6, {
      texture: 'fx-spark', count: 14, speed: [60, 150], angle: [0, 360], life: 380,
      tint: [0xffe0a0, 0xff9a3a], scale: [1, 0.1],
    });
    particles(this.scene, this.x, this.y - 4, {
      texture: 'fx-pebble', count: 5, speed: [40, 100], angle: [200, 340], gravity: 320, life: 450,
      tint: [0xd09850, 0x9a6428], scale: [1, 0.8], rotate: [0, 360],
    });
    for (const s of this.scene.allSoldiers()) {
      if (Math.hypot(s.x - this.x, s.y - this.y) <= radius) s.takeDamage(damage);
    }
  }

  walk(delta) {
    let step = (this.speed * delta) / 1000;
    while (step > 0 && this.nextPoint < this.path.length) {
      const target = this.path[this.nextPoint];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= step) {
        this.x = target.x;
        this.y = target.y;
        this.traveled += dist;
        step -= dist;
        this.nextPoint += 1;
      } else {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        this.traveled += step;
        step = 0;
      }
    }
    if (this.nextPoint >= this.path.length) this.reachedEnd = true;
  }

  // Den Weg rückwärts laufen (höchstens bis zum Anfang)
  walkBack(delta) {
    this.stepBack((this.speed * delta) / 1000);
  }

  // Weggeblasen oder weggespült (Schlauch des Aiolos, Dreizack): rutscht px Bildpunkte den Weg zurück.
  // Wer ihn aufgehalten hat, lässt ihn los. Bosse rutschen nur ein Viertel so weit, Flieger 1,5-mal.
  pushBack(px) {
    if (!this.targetable || this.stoneTimer > 0) return;
    const dist = px * (this.stats.boss ? 0.25 : this.flying ? 1.5 : 1);
    this.blocker = null;
    this.charging = false;
    const state = { d: 0 };
    let done = 0;
    this.scene.tweens.add({
      targets: state,
      d: dist,
      duration: 320,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        if (this.dead || this.reachedEnd) return;
        this.stepBack(state.d - done);
        done = state.d;
        this.draw();
      },
    });
  }

  stepBack(step) {
    while (step > 0 && this.nextPoint > 1) {
      const target = this.path[this.nextPoint - 1];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= step) {
        this.x = target.x;
        this.y = target.y;
        this.traveled -= dist;
        step -= dist;
        this.nextPoint -= 1;
      } else {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        this.traveled -= step;
        step = 0;
      }
    }
    // Ganz am Anfang angekommen: nicht weiter zurück als zum ersten Wegpunkt
    if (this.nextPoint <= 1) {
      const start = this.path[0];
      const dx = start.x - this.x;
      const dy = start.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && step > 0) {
        const s = Math.min(step, dist);
        this.x += (dx / dist) * s;
        this.y += (dy / dist) * s;
        this.traveled = Math.max(0, this.traveled - s);
      }
    }
  }

  // Ares: Angst, rennt zurück. Wer ihn aufgehalten hat, lässt ihn los.
  fear(ms) {
    if (!this.targetable) return;
    this.fearTimer = Math.max(this.fearTimer, ms);
    this.blocker = null;
    this.draw();
  }

  slow(ms, factor) {
    if (!this.targetable) return;
    // Wer schon verlangsamt ist, behält die stärkere Verlangsamung
    this.slowFactor = this.slowTimer > 0 ? Math.min(this.slowFactor, factor) : factor;
    this.slowTimer = Math.max(this.slowTimer, ms);
    this.draw();
  }

  curse(ms, factor) {
    if (!this.targetable) return;
    this.curseTimer = Math.max(this.curseTimer, ms);
    this.curseFactor = factor;
    this.draw();
  }

  // Brennt eine Weile (dps = Schaden pro Sekunde)
  burn(ms, dps) {
    if (!this.targetable) return;
    this.burnTimer = Math.max(this.burnTimer, ms);
    this.burnDps = Math.max(this.burnTimer > ms ? this.burnDps : 0, dps);
  }

  // Hera: wird eine Kuh (weiss), läuft langsam, kämpft nicht
  turnIntoCow(ms) {
    if (!this.targetable) return;
    this.cowTimer = Math.max(this.cowTimer, ms);
    this.confuseTimer = 0;
    this.anim.setKey('enemy-cow');
    this.draw();
  }

  updateRanged(delta) {
    const { range, damage, delay } = this.stats.ranged;
    this.rangedCooldown -= delta;
    if (this.rangedCooldown > 0) return;

    let closest = null;
    let closestDist = range;
    for (const soldier of this.scene.allSoldiers()) {
      const d = Math.hypot(soldier.x - this.x, soldier.y - this.y);
      if (d <= closestDist) {
        closest = soldier;
        closestDist = d;
      }
    }
    if (!closest) return;
    this.anim.strike(220); // Wurf-Bild: der Arm zeigt nach vorne
    this.scene.fireEnemySpear(this, closest, damage);
    this.rangedCooldown = delay;
  }

  // Zu Stein: steht still, tut nichts, ist grau. Bosse nur halb so lange.
  // full: auch Bosse die ganze Zeit (z. B. Medusa, wenn ihr eigener Blick zurückgespiegelt wird)
  petrify(ms, full = false) {
    if (!this.targetable) return;
    const t = this.stats.boss && !full ? ms / 2 : ms;
    this.stoneTimer = Math.max(this.stoneTimer, t);
    this.stunTimer = Math.max(this.stunTimer, t);
    this.stunKind = 'stone';
    this.fearTimer = 0;
    this.confuseTimer = 0;
    stoneCrumble(this.scene, this.x, this.drawY - 10, 5);
    this.draw();
  }

  // Auf dieselbe Stelle des Wegs setzen wie ein anderer Gegner (z. B. Schlangen aus Medusas Haar),
  // offset Bildpunkte weiter vorne (positiv) oder weiter hinten (negativ)
  placeAt(other, offset = 0) {
    this.x = other.x;
    this.y = other.y;
    this.nextPoint = other.nextPoint;
    this.traveled = other.traveled;
    const ms = (Math.abs(offset) * 1000) / Math.max(1, this.speed);
    if (offset > 0) this.walk(ms);
    else if (offset < 0) this.walkBack(ms);
    this.lastX = this.x;
    this.draw();
  }

  // kind: 'stun' (betäubt), 'held' (festgehalten) oder 'wonder' (staunt das Trojanische Pferd an)
  stun(ms, kind = 'stun') {
    if (!this.targetable) return;
    this.stunTimer = Math.max(this.stunTimer, ms);
    this.stunKind = kind;
    this.draw();
  }

  confuse(ms) {
    if (!this.targetable) return;
    this.confuseTimer = Math.max(this.confuseTimer, ms);
    this.draw();
  }

  // type: 'physical' (Pfeile, Hopliten), 'magic' (Tempel) oder 'pure' (geht durch alles)
  // src: 'hero', wenn der Held trifft (dann erscheint die Schadenszahl)
  takeDamage(amount, type = 'physical', src = null) {
    if (!this.targetable) return;
    // 'pure' (Feuer der Hekate) geht durch Rüstung und Magie-Schutz
    const blocked = type === 'pure' ? 0 : type === 'magic' ? this.stats.magicResist || 0 : this.stats.armor || 0;
    const cursed = this.curseTimer > 0 ? this.curseFactor : 1;
    const dealt = amount * (1 - blocked) * cursed;
    this.health -= dealt;
    if (amount >= 3) {
      this.flashTimer = 70; // nicht bei jedem kleinen Brand-Schaden blinken
      // Rückstoss nach hinten (weg von der Blickrichtung), stärker bei mehr Schaden; Bosse wanken nur
      const push = Math.min(this.stats.boss ? 2 : 6, 1 + dealt / 8);
      this.kickX = (this.body.flipX ? 1 : -1) * push;
    }
    if (src === 'hero') {
      this.scene.damageNumber(this.x, this.body.y - this.body.displayHeight / 2, dealt);
      if (dealt >= HIT_STOP && !this.stats.boss) this.hitStop = 70;
    }

    if (this.health > 0) {
      this.draw();
      return;
    }

    if (this.revivesLeft > 0) {
      // Skelett fällt um und steht gleich wieder auf
      this.revivesLeft -= 1;
      this.downed = true;
      this.downTimer = REVIVE_TIME;
      this.health = 0;
      if (this.blocker) this.blocker = null;
      // zerfällt in einen Knochenhaufen
      this.body.setTexture('enemy-skeleton-bones');
      this.boneBurst();
      sfx('bones');
      this.draw();
      this.scene.floatText(this.x, this.drawY - 24, 'steht wieder auf …', '#e0d8c0');
      return;
    }
    this.dead = true;
  }

  draw() {
    const size = this.stats.size;
    const y = this.drawY;
    const now = this.scene.time.now;

    // Blickrichtung: nach links gespiegelt, wenn er nach links läuft
    const dx = this.x - this.lastX;
    if (dx > 0.05) this.body.setFlipX(false);
    else if (dx < -0.05) this.body.setFlipX(true);
    this.lastX = this.x;

    // Bild wählen: Schritte beim Laufen (Flieger: Flügelschlag), Ausholen, Zuschlagen
    if (this.stoneTimer > 0) {
      const k = stoneKey(this.scene, this.anim.key);
      if (this.body.texture.key !== k) this.body.setTexture(k);
    } else if (!this.downed) {
      const stride = this.stats.boss ? 60 : this.stats.sprite === 'golem' ? 34 : 26; // so viele Bildpunkte dauert ein ganzer Schritt
      // Flieger schlagen immer mit den Flügeln, Geister wehen immer (auch im Stehen)
      const always = this.flying || this.stats.hover;
      this.anim.show({
        moving: always || this.moving,
        phase: always ? this.animClock / (this.flying ? 420 : 700) + this.walkPhase : this.traveled / stride + this.walkPhase,
        windup: this.windingUp,
      });
    }

    // Läufer wippen leicht bei jedem Schritt, Flieger schweben auf und ab, Geister sanft
    let bob = 0;
    if (this.stoneTimer > 0) bob = 0;
    else if (this.flying) bob = Math.sin(now * 0.005 + this.walkPhase) * 3;
    else if (this.stats.hover) bob = Math.sin(now * 0.003 + this.walkPhase) * 2 - 3;
    else if (this.moving) bob = -Math.abs(Math.sin(this.traveled * ((Math.PI * 2) / (this.stats.boss ? 60 : 26)))) * 1;

    // Rückstoss klingt ab; beim Einfrieren nach hartem Treffer zittert er
    this.kickX *= 0.8;
    if (Math.abs(this.kickX) < 0.2) this.kickX = 0;
    const shake = this.hitStop > 0 ? (Math.random() < 0.5 ? -1.5 : 1.5) : 0;

    // Die Füsse stehen ungefähr auf dem Wegpunkt
    const lift = this.body.displayHeight * 0.5 - size * 0.4;
    this.body.setPosition(this.x + this.kickX + shake, y - lift + bob);
    this.shadow.setPosition(this.x, this.y + size * 0.4);
    // Geister flackern leicht (werden etwas blasser und wieder kräftiger)
    if (this.stats.hover) this.body.setAlpha(this.stoneTimer > 0 ? 1 : 0.85 + Math.sin(now * 0.004 + this.walkPhase * 3) * 0.15);
    // Seelen der Toten sind halb durchsichtig
    if (this.stats.ghost) this.body.setAlpha(this.stoneTimer > 0 ? 1 : 0.72 + Math.sin(now * 0.003 + this.walkPhase * 3) * 0.08);

    // Farbe: weiss beim Treffer, sonst je nach Zustand leicht eingefärbt
    let tint = 'none';
    if (this.stoneTimer > 0) tint = 'none';
    else if (this.flashTimer > 0) tint = 'flash';
    else if (this.burnTimer > 0) tint = 'burn';
    else if (this.curseTimer > 0) tint = 'curse';
    else if (this.slowTimer > 0) tint = 'slow';
    else if (this.frenzyTimer > 0) tint = 'frenzy';
    if (tint !== this.tintState) {
      this.tintState = tint;
      if (tint === 'none') {
        // eigene Grundfarbe (z. B. der wütende Minotaurus leicht rötlich), sonst ohne Färbung
        if (this.baseTint) this.body.setTint(this.baseTint).setTintMode(Phaser.TintModes.MULTIPLY);
        else this.body.clearTint();
      }
      else if (tint === 'flash') this.body.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      else this.body.setTint({ burn: 0xffb080, curse: 0xe0a0ff, slow: 0xa8d4ff, frenzy: 0xff9070 }[tint]).setTintMode(Phaser.TintModes.MULTIPLY);
    }

    const barW = size + 6;
    const barY = this.body.y - this.body.displayHeight / 2 - 6;
    this.barBack.setPosition(this.x - barW / 2, barY);
    this.bar.setPosition(this.x - barW / 2, barY);
    this.bar.setScale(Math.max(0, this.health / this.maxHealth), 1);
    if (this.nameText) this.nameText.setPosition(this.x, barY - 14);

    // Pixel-Zeichen über dem Kopf (art/effects.js): festgehalten, betäubt, Angst, verwirrt,
    // verflucht, langsam, brennt. Kühe brauchen kein Zeichen, man sieht sie ja.
    let icon = '';
    if (this.stoneTimer > 0) icon = '';
    else if (this.stunTimer > 0) icon = this.stunKind === 'held' || this.stunKind === 'wonder' ? this.stunKind : 'stun';
    else if (this.cowTimer > 0) icon = '';
    else if (this.fearTimer > 0) icon = 'fear';
    else if (this.confuseTimer > 0) icon = 'confuse';
    else if (this.curseTimer > 0) icon = 'curse';
    else if (this.slowTimer > 0) icon = 'slow';
    else if (this.burnTimer > 0) icon = 'burn';
    if (icon && !this.statusIcon) {
      this.statusIcon = this.scene.add.image(0, 0, `st-${icon}`).setDepth(35);
    }
    if (this.statusIcon) {
      this.statusIcon.setVisible(!!icon);
      if (icon && this.statusIcon.texture.key !== `st-${icon}`) this.statusIcon.setTexture(`st-${icon}`);
      // leichtes Schweben; betäubt: Sterne drehen sich
      this.statusIcon.setPosition(this.x + size / 2 + 8, barY - 6 + Math.sin(now * 0.006) * 1.5);
      this.statusIcon.setAngle(icon === 'stun' ? (now * 0.2) % 360 : 0);
    }
  }

  // Zuschlagen: Zuschlag-Bild und ein kleiner Ruck nach vorne
  lunge(targetX) {
    const left = targetX < this.x;
    this.body.setFlipX(left);
    this.anim.strike(160);
    this.kickX = left ? -3 : 3;
  }

  // Knochen fliegen herum (Skelett zerfällt)
  boneBurst() {
    particles(this.scene, this.x, this.y - 12, {
      texture: 'fx-pebble',
      count: 9,
      speed: [50, 120],
      angle: [200, 340],
      gravity: 320,
      life: 520,
      tint: [0xebe3cc, 0xa89e88],
      scale: [1.3, 0.9],
      rotate: [0, 360],
    });
  }

  // Wie er fällt, wenn er besiegt ist (je nach Gegner verschieden)
  playDeath() {
    const scene = this.scene;
    const body = this.body;
    const fadeOut = (delay, duration = 300) =>
      scene.tweens.add({ targets: body, alpha: 0, delay, duration, onComplete: () => body.destroy() });
    const dust = (x, y, count = 8) =>
      particles(scene, x, y, {
        texture: 'fx-smoke', count, speed: [20, 70], angle: [160, 380], life: 500,
        tint: [0xd9c08a, 0xb8ae98], scale: [1, 1.8], alpha: [0.7, 0], depth: 7,
      });

    // kurz weiss aufblitzen
    body.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    scene.time.delayedCall(80, () => body.active && body.clearTint());
    const back = body.flipX ? 1 : -1; // nach hinten = weg von der Blickrichtung
    const kind = this.cowTimer > 0 ? 'cow' : this.stats.sprite;
    // Geräusch je nach Gegner
    if (this.stats.boss) sfx('bossDown');
    else if (kind === 'skeleton') sfx('bones');
    else if (this.flying && kind !== 'cow') sfx('fall');
    else if (kind === 'golem') sfx('stone');
    else if (kind === 'cow') sfx('poof', { vol: 0.4 });
    else sfx('die');

    if (kind === 'skeleton') {
      // zerfällt in einen Knochenhaufen
      body.setTexture('enemy-skeleton-bones');
      this.boneBurst();
      fadeOut(700, 400);
    } else if (this.flying) {
      // Absturz: trudelt zu Boden, Federn fliegen
      particles(scene, body.x, body.y, {
        texture: 'fx-feather', count: 8, speed: [30, 90], gravity: 80, life: 900,
        tint: this.stats.featherTint || [0x8e44ad, 0x6a2c8a], rotate: [0, 360], scale: [1.4, 1],
      });
      scene.tweens.add({
        targets: body,
        y: this.y - 6,
        x: body.x + back * 10,
        angle: back * 200,
        duration: 380,
        ease: 'Quad.easeIn',
        onComplete: () => {
          dust(this.x + back * 10, this.y);
          fadeOut(250, 250);
        },
      });
    } else if (kind === 'crab') {
      // Der Riesenkrebs kippt auf den Rücken und zappelt mit den Beinen
      body.setFlipY(true);
      scene.cameras.main.shake(250, 0.006);
      dust(this.x - 25, this.y, 10);
      dust(this.x + 25, this.y, 10);
      scene.tweens.add({ targets: body, angle: 5, duration: 90, yoyo: true, repeat: 6 });
      fadeOut(1500, 600);
    } else if (kind === 'medusa') {
      // Medusa wird selbst zu Stein und zerfällt zu Staub
      body.clearTint();
      body.setTexture(stoneKey(scene, 'enemy-medusa'));
      scene.cameras.main.shake(300, 0.006);
      scene.time.delayedCall(700, () => {
        stoneCrumble(scene, this.x, this.y - 30, 16);
        stoneCrumble(scene, this.x, this.y - 10, 12);
        dust(this.x, this.y, 14);
      });
      scene.tweens.add({ targets: body, scaleY: 0.2, y: body.y + 20, delay: 700, duration: 500, ease: 'Quad.easeIn' });
      fadeOut(900, 400);
    } else if (kind === 'minotaur') {
      // Der Minotaurus sinkt erschöpft in die Knie und kippt dann schwer zur Seite
      body.setTexture('enemy-minotaur-tired');
      scene.cameras.main.shake(300, 0.006);
      scene.tweens.chain({
        targets: body,
        tweens: [
          { y: body.y + 6, duration: 500, ease: 'Quad.easeOut' },
          {
            angle: back * 90,
            x: body.x + back * 24,
            y: body.y + 22,
            duration: 420,
            ease: 'Quad.easeIn',
            onComplete: () => {
              scene.cameras.main.shake(350, 0.01);
              dust(this.x + back * 20, this.y + 4, 16);
              dust(this.x + back * 44, this.y + 4, 10);
            },
          },
        ],
      });
      fadeOut(2400, 700);
    } else if (kind === 'kerberos') {
      // Kerberos sinkt zu Boden, seine Flammen erlöschen in Rauch, dann kippt er zur Seite
      body.setTexture('enemy-kerberos-sleep');
      scene.cameras.main.shake(300, 0.006);
      for (let i = 0; i < 4; i++) {
        scene.time.delayedCall(i * 250, () =>
          particles(scene, this.x + (Math.random() - 0.5) * 50, this.y - 16, {
            texture: 'fx-smoke', count: 6, speed: [10, 40], angle: [240, 300], life: 900,
            tint: [0x5a4a40, 0x2a2420], scale: [1, 2.2], alpha: [0.7, 0], depth: 11,
          })
        );
      }
      scene.tweens.add({
        targets: body,
        angle: back * 12,
        y: body.y + 6,
        delay: 700,
        duration: 400,
        ease: 'Quad.easeIn',
        onComplete: () => {
          scene.cameras.main.shake(300, 0.008);
          dust(this.x, this.y + 4, 16);
        },
      });
      fadeOut(2400, 700);
    } else if (kind === 'hades') {
      // Hades zerfällt zu schwarzem Rauch, sein Helm fällt klirrend zu Boden
      body.setAlpha(1);
      scene.cameras.main.shake(500, 0.008);
      for (let i = 0; i < 7; i++) {
        scene.time.delayedCall(i * 200, () =>
          particles(scene, this.x + (Math.random() - 0.5) * 30, body.y - 30 + Math.random() * 50, {
            texture: 'fx-smoke', count: 8, speed: [15, 50], angle: [240, 300], life: 1100,
            tint: [0x2a1a3a, 0x060408], scale: [1.2, 2.6], alpha: [0.8, 0], depth: 12,
          })
        );
      }
      scene.tweens.add({ targets: body, alpha: 0, scaleX: 1.15, y: body.y - 12, delay: 300, duration: 1400, onComplete: () => body.destroy() });
      const flip = body.flipX ? -1 : 1;
      const helm = scene.add.image(body.x + HADES_HELM.dx * flip, body.y + HADES_HELM.dy, 'fx-hades-helm').setDepth(12);
      scene.tweens.add({
        targets: helm,
        y: this.y + 12,
        angle: flip * 100,
        delay: 500,
        duration: 600,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          helm.setDepth(9);
          sfx('sword', { vol: 3 });
          scene.floatText(helm.x, helm.y - 20, 'Klirr!', '#c8c8d4');
        },
      });
    } else if (kind === 'golem') {
      // Der Steinwächter zerfällt in Brocken, das grüne Leuchten erlischt
      stoneCrumble(scene, this.x, this.y - 26, 10);
      stoneCrumble(scene, this.x, this.y - 10, 8);
      dust(this.x, this.y, 10);
      particles(scene, this.x, this.y - 22, {
        texture: 'fx-spark', count: 8, speed: [20, 60], angle: [200, 340], life: 500, tint: [0x9dff5a, 0x4e9a3e], scale: [0.9, 0.1],
      });
      scene.tweens.add({ targets: body, scaleY: 0.3, y: body.y + 14, duration: 420, ease: 'Quad.easeIn' });
      fadeOut(250, 300);
    } else if (kind === 'shade') {
      // Der Schattengeist löst sich auf und steigt als Rauch nach oben
      particles(scene, body.x, body.y, {
        texture: 'fx-smoke', count: 10, speed: [10, 40], angle: [240, 300], life: 800,
        tint: [0x583c80, 0x341e4e], scale: [1, 2], alpha: [0.6, 0], depth: 11,
      });
      particles(scene, body.x, body.y - 10, {
        texture: 'fx-spark', count: 5, speed: [10, 30], angle: [250, 290], life: 600, tint: [0x7af0ff, 0xffffff], scale: [0.7, 0.1],
      });
      scene.tweens.add({ targets: body, y: body.y - 18, alpha: 0, scaleX: 0.5, duration: 650, ease: 'Quad.easeOut', onComplete: () => body.destroy() });
    } else if (kind === 'soul') {
      // Die Seele löst sich in grauen Nebel auf, ihre Münzen fallen klimpernd zu Boden
      particles(scene, body.x, body.y, {
        texture: 'fx-smoke', count: 9, speed: [10, 35], angle: [240, 300], life: 800,
        tint: [0x8a9c88, 0x5e705e], scale: [1, 2], alpha: [0.55, 0], depth: 11,
      });
      particles(scene, body.x + 6, body.y - 8, {
        texture: 'fx-spark', count: 2, speed: [30, 60], angle: [250, 290], gravity: 300, life: 500, tint: [0xf0c850, 0xfff0b0], scale: [1.2, 1],
      });
      scene.tweens.add({ targets: body, y: body.y - 16, alpha: 0, scaleX: 0.6, duration: 700, ease: 'Quad.easeOut', onComplete: () => body.destroy() });
    } else if (kind === 'beetle') {
      // Der Bronzekäfer zerspringt (die Funken kommen aus sparkBurst)
      scene.tweens.add({ targets: body, alpha: 0, scaleX: 1.4, scaleY: 0.4, duration: 180, onComplete: () => body.destroy() });
    } else if (kind === 'spider') {
      // Die Spinne kippt auf den Rücken, die Beine zucken
      body.setFlipY(true);
      scene.tweens.add({ targets: body, y: body.y + 4, duration: 120 });
      scene.tweens.add({ targets: body, scaleX: 0.9, duration: 80, yoyo: true, repeat: 3 });
      fadeOut(500, 350);
    } else if (kind === 'cow') {
      // Puff! Weg ist die Kuh
      dust(this.x, this.y - 8, 12);
      scene.tweens.add({ targets: body, alpha: 0, scale: 0.4, duration: 250, onComplete: () => body.destroy() });
    } else {
      // Wird zurückgeworfen und kippt nach hinten um, bleibt kurz liegen
      scene.tweens.add({
        targets: body,
        x: body.x + back * 8,
        y: body.y + 6,
        angle: back * 90,
        duration: 260,
        ease: 'Quad.easeIn',
        onComplete: () => {
          dust(body.x, this.y + 4, 6);
          fadeOut(350, 300);
        },
      });
    }
  }

  destroy() {
    // Besiegt: eigene Niederlage je nach Gegner. Am Tor angekommen: verschwindet einfach.
    if (this.dead && this.stats.sparks && this.cowTimer <= 0) this.sparkBurst();
    if (this.dead && this.stats.pack && this.cowTimer <= 0) this.packHowl();
    if (this.dead) this.playDeath();
    else this.body.destroy();
    this.barBack.destroy();
    this.bar.destroy();
    if (this.shadow) this.shadow.destroy();
    if (this.nameText) this.nameText.destroy();
    if (this.statusIcon) this.statusIcon.destroy();
  }
}
