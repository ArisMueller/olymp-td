import {
  HERO_MAX_LEVEL,
  HERO_LEVEL_BONUS,
  xpToNextLevel,
  MAX_RANK,
  RANK_POWER,
  RANK_COOLDOWN,
  respawnTime,
} from '../data/heroes.js';
import { GEAR, GEAR_SLOTS, CHEST_SLOTS, POTION_SLOTS, POTIONS } from '../data/items.js';
import { particles } from '../art/effects.js';
import { sfx } from '../audio/sound.js';
import { Animator } from './Animator.js';
import { stoneKey, stoneCrumble } from '../art/stone.js';

const FONT = 'Georgia, serif';
const MELEE_ACQUIRE = 110; // so nah müssen Gegner sein, damit ein Nahkämpfer sie von selbst angreift
const LEASH = 170; // läuft ein selbst gewähltes Ziel weiter weg, lässt er es los
const WINDUP = 200; // so lange vor dem Schlag holt er aus (Millisekunden)
const STRIDE = 28; // so viele Bildpunkte dauert ein ganzer Schritt
const SCALE = 1.25; // der Held ist grösser als alle anderen, damit man ihn gut erkennt
const FEET_Y = 11; // so weit unter seiner Position stehen die Füsse (auf dem Ring)
const FEET_ORIGIN = 35 / 36; // im Bild liegt die Sohle in der zweitletzten Zeile

// Der Held: Der Spieler steuert ihn mit der Maus wie in einem MOBA.
// - Rechtsklick auf den Boden: hinlaufen. Rechtsklick auf einen Gegner: diesen angreifen.
// - Steht er, greift er von selbst Gegner in Reichweite an (Auto-Angriff).
// - Drei Fähigkeiten (Q, W, E), die mit Fähigkeitspunkten stärker werden.
// - Sammelt Erfahrung, steigt auf und kommt nach einer Niederlage am Stadttor zurück.
export class Hero {
  constructor(scene, def, start, respawnPoint, startLevel = 1) {
    this.scene = scene;
    this.def = def;
    this.respawnPoint = respawnPoint;
    this.x = start.x;
    this.y = start.y;
    this.ranged = def.attackRange > 60;
    this.S = SCALE * (def.size || 1); // Grösse der Figur (Brahm grösser, Arisienne kleiner)
    this.W = this.S * (def.wide || 1); // Breite der Figur (Yanndalf ist breiter gebaut)

    this.level = startLevel;
    this.xp = 0;
    this.skillPoints = startLevel - 1;
    this.ranks = def.abilities.map(() => 1);
    this.abilityCooldowns = def.abilities.map(() => 0);

    // Inventar: Ausrüstung { id, rarity, spent } und Tränke { id, count }
    // Angelegte Ausrüstung wirkt, die Truhe (chest) bewahrt abgelegte Teile auf
    this.gear = new Array(GEAR_SLOTS).fill(null);
    this.chest = new Array(CHEST_SLOTS).fill(null);
    this.potions = new Array(POTION_SLOTS).fill(null);
    this.hermesTimer = 0; // Trank des Hermes: schneller
    this.pomTimer = 0; // Granatapfel: heilt und rettet, solange er wirkt
    this.torchTick = 0; // legendäre Fackel der Hekate: wann sie wieder Feuer verteilt
    this.lyreTick = 0; // Leier des Orpheus: wann die Musik wieder wirkt
    this.lyreNotes = 0; // zählt mit, damit nur ab und zu eine Note aufsteigt
    this.sprintTimer = 0; // legendäre Flügelschuhe: kurz noch schneller
    this.hitsTaken = 0; // für das legendäre Hoplon
    this.beltUsed = false; // legendärer Gürtel: schon in dieser Welle gerettet?
    this.abilitiesUsed = 0; // für das legendäre Eulenamulett
    this.trophies = []; // Belohnungen von Bossen (z. B. 'medusaHead'), bleiben über alle Karten
    this.headUsed = false; // Medusenhaupt in dieser Welle schon eingesetzt?
    this.hornUsed = false; // Horn des Minotaurus in dieser Welle schon eingesetzt?
    this.knockTimer = 0; // vom Minotaurus umgeworfen oder geworfen: liegt am Boden
    this.seized = false; // vom Minotaurus gepackt (wird gerade getragen oder geworfen)
    this.stoneTimer = 0; // von Medusas Blick versteinert
    this.poisonTimer = 0; // von Medusas Schlangenhaar vergiftet
    this.poisonDps = 0;

    this.health = this.maxHealth;
    this.dead = false;
    this.respawnTimer = 0;
    this.target = null; // wen er gerade angreift
    this.forcedTarget = null; // wen der Spieler ihm per Rechtsklick befohlen hat
    this.moveTarget = null; // wohin der Spieler ihn geschickt hat
    this.attackCooldown = 0;
    this.shieldTimer = 0;
    this.attackCount = 0; // zählt die Angriffe (Athene: jeder dritte Speer durchbohrt)
    this.ringCharge = 0; // Blitzring des Zeus: lädt sich in Wellen auf
    this.ringSpark = 0;
    this.leaping = false; // mitten im Kempa-Sprung
    this.clinch = null; // Yannicks Klammern läuft gerade (Daten der Wand)

    // Pixel-Figur mit Schatten und einem farbigen Ring am Boden (so findet man den Helden schnell)
    this.ring = scene.add.ellipse(this.x, this.y, 40, 15).setStrokeStyle(2, def.color, 0.9).setDepth(15);
    this.shadow = scene.add.ellipse(this.x, this.y, 27, 9, 0x000000, 0.3).setDepth(15);
    this.body = scene.add.image(this.x, this.y, `hero-${scene.heroId}`).setDepth(16).setScale(this.W, this.S).setOrigin(0.5, FEET_ORIGIN);
    this.lastX = this.x;
    this.lastY = this.y;
    this.anim = new Animator(this.body, `hero-${scene.heroId}`); // wechselt die Bilder
    this.walkDist = 0; // gelaufene Strecke (für die Schritte)
    this.windingUp = false;
    this.kickX = 0; // kurzer Rückstoss, wenn er getroffen wird
    this.nameText = scene.add
      .text(this.x, this.y + 26, def.name, {
        fontFamily: FONT,
        fontSize: '14px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(16);
    this.barBack = scene.add.rectangle(0, 0, 34, 5, 0x000000).setOrigin(0, 0.5).setDepth(16);
    this.bar = scene.add.rectangle(0, 0, 34, 5, 0x6fd16f).setOrigin(0, 0.5).setDepth(17);
    this.draw();
  }

  // ---------- Werte, die mit der Stufe wachsen ----------

  get levelFactor() {
    return 1 + HERO_LEVEL_BONUS * (this.level - 1);
  }

  // ---------- Ausrüstung ----------

  // Summe aller Boni für einen Wert (z. B. 'damage') aus der Ausrüstung
  bonus(stat) {
    let sum = 0;
    for (const g of this.gear) {
      if (g && GEAR[g.id].stat === stat) sum += GEAR[g.id].values[g.rarity];
    }
    return sum;
  }

  // Trägt er dieses Teil in legendärer Seltenheit?
  hasLegendary(id) {
    return this.gear.some((g) => g && g.id === id && g.rarity === 3);
  }

  get maxHealth() {
    return this.def.health * this.levelFactor + this.bonus('health');
  }

  get damage() {
    return this.def.damage * this.levelFactor * (1 + this.bonus('damage'));
  }

  get armor() {
    return Math.min(0.8, this.def.armor + this.bonus('armor'));
  }

  get speed() {
    let s = this.def.speed * (1 + this.bonus('speed'));
    if (this.hermesTimer > 0) s *= 1.6;
    if (this.sprintTimer > 0) s *= 1.4;
    return s;
  }

  get attackDelay() {
    return this.def.attackDelay / (1 + this.bonus('attackSpeed'));
  }

  get xpNeeded() {
    return xpToNextLevel(this.level);
  }

  // Wert einer Fähigkeit (Schaden oder Dauer) beim aktuellen Rang
  power(index, value) {
    return value * (1 + RANK_POWER * (this.ranks[index] - 1));
  }

  cooldownOf(index) {
    const rank = 1 - RANK_COOLDOWN * (this.ranks[index] - 1);
    return this.def.abilities[index].cooldown * rank * (1 - this.bonus('cooldown'));
  }

  // ---------- Ablauf (läuft viele Male pro Sekunde) ----------

  update(delta, enemies) {
    this.anim.tick(delta);
    this.windingUp = false;
    // Abklingzeit läuft nur während einer Welle (in der Bauphase bleibt sie stehen,
    // sonst wären zu Beginn jeder Welle immer alle Fähigkeiten bereit)
    if (this.scene.phase === 'wave') {
      for (let i = 0; i < this.abilityCooldowns.length; i++) {
        this.abilityCooldowns[i] = Math.max(0, this.abilityCooldowns[i] - delta);
      }
    }
    if (this.shieldTimer > 0) {
      this.shieldTimer -= delta;
      if (this.shieldTimer <= 0) this.refreshTint();
    }
    if (this.hermesTimer > 0) this.hermesTimer -= delta;
    if (this.sprintTimer > 0) this.sprintTimer -= delta;

    if (this.dead) {
      this.respawnTimer -= delta;
      if (this.respawnTimer <= 0) this.revive();
      return;
    }

    // Granatapfel: heilt über einige Sekunden
    if (this.pomTimer > 0) {
      const def = POTIONS.pomegranate;
      this.pomTimer -= delta;
      this.health = Math.min(this.maxHealth, this.health + (this.maxHealth * def.heal * delta) / def.duration);
    }
    // Legendäre Fackel der Hekate: Gegner in der Nähe fangen Feuer
    if (this.hasLegendary('torch') && this.scene.phase === 'wave' && this.stoneTimer <= 0) {
      this.torchTick -= delta;
      if (this.torchTick <= 0) {
        this.torchTick = 1000;
        for (const e of this.scene.enemies) {
          if (e.targetable && this.distTo(e) <= 90) e.burn(2000, this.damage * 0.25);
        }
      }
    }

    // Goldenes Vlies: heilt auch im Kampf (legendär: auch Hopliten in der Nähe)
    const regen = this.bonus('regen');
    if (regen > 0) {
      const heal = (regen * delta) / 1000;
      this.health = Math.min(this.maxHealth, this.health + heal);
      if (this.hasLegendary('fleece')) {
        for (const s of this.scene.allSoldiers()) {
          if (s !== this && this.distTo(s) <= 150) s.health = Math.min(s.maxHealth, s.health + heal);
        }
      }
    }

    // Versteinert: steht als Statue da, tut nichts, nimmt keinen Schaden
    if (this.stoneTimer > 0) {
      this.stoneTimer -= delta;
      if (this.stoneTimer > 0) return this.draw();
      stoneCrumble(this.scene, this.x, this.y - 10, 7);
      this.refreshTint();
    }
    this.playLyre(delta);
    this.chargeRing(delta);
    // Gift: verliert laufend Leben
    if (this.poisonTimer > 0) {
      this.poisonTimer -= delta;
      this.health -= (this.poisonDps * delta) / 1000;
      if (this.health <= 0) return this.die();
      if (this.poisonTimer <= 0) this.refreshTint();
    }

    // Vom Minotaurus umgeworfen oder gepackt: liegt am Boden (oder fliegt gerade durch die Luft)
    if (this.knockTimer > 0) {
      this.knockTimer -= delta;
      if (this.knockTimer <= 0 && !this.seized) this.standUp();
      return;
    }

    if (this.leaping) return;

    // Klammern: steht fest wie eine Wand, bewegt sich nicht und greift nicht normal an
    if (this.clinch) {
      this.updateClinch(delta);
      this.draw();
      return;
    }

    // Vom Spieler geschickt: hinlaufen, nicht kämpfen
    if (this.moveTarget) {
      if (this.moveTowards(this.moveTarget.x, this.moveTarget.y, delta, 0)) this.moveTarget = null;
      this.draw();
      return;
    }

    if (this.forcedTarget && !this.canAttack(this.forcedTarget)) this.forcedTarget = null;
    if (this.forcedTarget && this.target !== this.forcedTarget) {
      this.releaseTarget();
      this.target = this.forcedTarget;
    }
    if (this.target && !this.forcedTarget && (!this.canAttack(this.target) || this.distTo(this.target) > LEASH)) {
      this.releaseTarget();
    }
    if (!this.target) this.target = this.findEnemy(enemies);

    if (this.target) {
      const reach = this.def.attackRange + (this.target.stats.size || 20) / 2;
      if (this.distTo(this.target) > reach) {
        // Noch unterwegs: Der Gegner läuft weiter, bis der Held bei ihm ist
        if (this.target.blocker === this) this.target.blocker = null;
        this.moveTowards(this.target.x, this.target.y, delta, reach - 2);
      } else {
        // Angekommen: Nahkämpfer halten ihren Gegner auf, er bleibt stehen und kämpft
        if (!this.ranged && !this.target.blocker) this.target.blocker = this;
        this.attackCooldown -= delta;
        this.windingUp = this.attackCooldown <= WINDUP;
        if (this.attackCooldown <= 0) {
          this.attackCount += 1;
          // Legendäre Sehne des Apollon: jeder 4. Angriff doppelt
          const crit = this.hasLegendary('string') && this.attackCount % 4 === 0;
          const dmg = this.damage * (crit ? 2 : 1);
          if (crit) this.scene.floatText(this.target.x, this.target.drawY - 30, 'Doppelt!', '#ffa040');
          const onHit = (enemy) => this.onAttackHit(enemy);
          this.swing(this.target.x);
          const pierce = this.def.pierceEvery && this.attackCount % this.def.pierceEvery === 0;
          if (pierce) this.scene.firePiercingSpear(this, this.target, this.def.pierceExtra, dmg);
          else if (this.ranged) this.scene.fireHeroProjectile(this, this.target, dmg, onHit);
          else {
            this.scene.hitFx(this.target.x, this.target.drawY - 12, 'blunt', crit ? 1.6 : 1);
            sfx('swing', { vol: crit ? 1.4 : 1 });
            this.target.takeDamage(dmg, 'physical', 'hero');
            onHit(this.target);
          }
          this.attackCooldown = this.attackDelay;
        }
      }
    } else if (this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + (this.def.regen * delta) / 1000);
    }
    this.draw();
  }

  // Yannicks Klammern: Gegner am Boden in der Nähe bleiben stehen und nehmen leichten Schaden.
  // Bosse werden nur die halbe Zeit gehalten, Flieger gar nicht.
  updateClinch(delta) {
    const c = this.clinch;
    c.timer -= delta;
    c.tick -= delta;
    const hit = c.tick <= 0;
    if (hit) c.tick = 500;
    for (const e of this.scene.enemies) {
      if (!e.targetable || e.flying || this.distTo(e) > c.radius) continue;
      const held = (c.held.get(e) || 0) + delta;
      c.held.set(e, held);
      if (e.stats.boss && held > c.duration / 2) continue;
      e.stun(250, 'held');
      if (hit) {
        e.takeDamage(c.damage, 'physical');
        this.scene.clinchHit(e);
      }
    }
    if (c.timer <= 0) this.endClinch();
  }

  endClinch() {
    if (!this.clinch) return;
    this.scene.clinchEnd(this.clinch.fx);
    this.clinch = null;
    this.body.setScale(this.W, this.S);
  }

  // Leier des Orpheus: Gegner rund um den Helden laufen langsamer (legendär: Hopliten heilen sich)
  playLyre(delta) {
    const slow = this.bonus('lyre');
    if (slow <= 0 || this.scene.phase !== 'wave') return;
    this.lyreTick -= delta;
    if (this.lyreTick > 0) return;
    this.lyreTick = 250;
    const def = GEAR.lyre;
    for (const e of this.scene.enemies) {
      if (e.targetable && this.distTo(e) <= def.radius) e.slow(400, 1 - slow);
    }
    if (this.hasLegendary('lyre')) {
      for (const s of this.scene.allSoldiers()) {
        if (s !== this && !s.dead && this.distTo(s) <= def.radius + 20) s.health = Math.min(s.maxHealth, s.health + def.heal / 4);
      }
    }
    // ab und zu steigt eine Note auf
    this.lyreNotes = (this.lyreNotes + 1) % 3;
    if (this.lyreNotes === 0) this.scene.lyreNote(this);
  }

  // Blitzring des Zeus: lädt sich während der Wellen auf; ist er voll, knistern Funken um den Helden
  chargeRing(delta) {
    if (this.bonus('bolt') <= 0 || this.scene.phase !== 'wave') return;
    const full = GEAR.zeusRing.charge;
    this.ringCharge = Math.min(full, this.ringCharge + delta);
    if (this.ringCharge < full) return;
    this.ringSpark -= delta;
    if (this.ringSpark > 0) return;
    this.ringSpark = 350;
    particles(this.scene, this.x + (Math.random() - 0.5) * 22, this.y - 14 - Math.random() * 22, {
      count: 2, speed: [10, 40], life: 260, tint: [0xfff6c8, 0x8fd3ff, 0xffffff], scale: [1, 0.2], depth: 18,
    });
  }

  // Flügel des Ikarus: wer sie trägt, wird nicht umgeworfen und nicht gepackt
  get winged() {
    return this.gear.some((g) => g && g.id === 'wings');
  }

  // Nach jedem Treffer des normalen Angriffs (legendäres Schwert: in Brand setzen)
  onAttackHit(enemy) {
    if (this.hasLegendary('sword')) enemy.burn(3000, this.damage * 0.3);
    // Dreizack des Poseidon: Gegner direkt daneben bekommen einen Teil des Schadens
    const splash = this.bonus('splash');
    if (splash > 0) {
      const def = GEAR.trident;
      let n = 0;
      for (const e of this.scene.enemies) {
        if (n >= 2) break;
        if (e === enemy || !this.canAttack(e) || Math.hypot(e.x - enemy.x, e.y - enemy.y) > def.radius) continue;
        e.takeDamage(this.damage * splash, 'physical', 'hero');
        particles(this.scene, e.x, e.drawY - 12, { count: 5, speed: [20, 70], life: 320, tint: [0x5ac8ff, 0xbfe6ff], angle: [200, 340] });
        n++;
      }
      particles(this.scene, enemy.x, enemy.drawY - 12, { count: 6, speed: [30, 80], life: 360, tint: [0x5ac8ff, 0xbfe6ff, 0xffffff], angle: [200, 340] });
      // legendär: jeder 5. Angriff eine Flutwelle
      if (this.hasLegendary('trident') && this.attackCount % def.flood.every === 0) this.scene.floodWave(this, enemy.x, enemy.y);
    }
    // Blitzring des Zeus: ist er aufgeladen, wird dieser Treffer zum grossen Blitzschlag
    const bolt = this.bonus('bolt');
    if (bolt > 0 && this.ringCharge >= GEAR.zeusRing.charge && enemy.targetable) {
      this.ringCharge = 0;
      this.scene.ringBolt(this, enemy, bolt);
    }
    // Fackel der Hekate: Zusatzschaden mit Feuer, das durch Rüstung und Magie-Schutz geht
    const fire = this.bonus('fire');
    if (fire > 0 && enemy.targetable) {
      enemy.takeDamage(this.damage * fire, 'pure');
      particles(this.scene, enemy.x, enemy.drawY - 14, { count: 5, speed: [20, 60], life: 350, tint: [0xff8a1f, 0xffd060], angle: [230, 310] });
    }
  }

  // Ein Gegner ist in seiner Nähe gefallen (legendäre Flügelschuhe)
  onNearbyKill() {
    if (this.hasLegendary('boots')) this.sprintTimer = 2000;
  }

  // Nahkämpfer erreichen keine Flieger (ausser mit den legendären Flügeln des Ikarus)
  canAttack(enemy) {
    return enemy.targetable && (this.ranged || !enemy.flying || this.hasLegendary('wings'));
  }

  findEnemy(enemies) {
    const range = this.ranged ? this.def.attackRange + 20 : MELEE_ACQUIRE;
    let best = null;
    let bestDist = range;
    for (const enemy of enemies) {
      if (!this.canAttack(enemy)) continue;
      const d = this.distTo(enemy);
      // Nahkämpfer nehmen lieber Gegner, die noch niemand aufhält
      const score = !this.ranged && enemy.blocker ? d + 60 : d;
      if (score <= bestDist) {
        best = enemy;
        bestDist = score;
      }
    }
    return best;
  }

  releaseTarget() {
    if (this.target && this.target.blocker === this) this.target.blocker = null;
    this.target = null;
  }

  distTo(obj) {
    return Math.hypot(obj.x - this.x, obj.y - this.y);
  }

  // Gibt true zurück, wenn er angekommen ist
  moveTowards(tx, ty, delta, stopAt) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);
    const remaining = dist - stopAt;
    if (remaining <= 0.5) return true;
    const step = Math.min((this.speed * delta) / 1000, remaining);
    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
    return step >= remaining;
  }

  // ---------- Befehle des Spielers ----------

  orderMove(x, y) {
    if (this.dead || this.leaping) return;
    if (this.knockTimer > 0) {
      this.scene.floatText(this.x, this.y - 44, 'Liegt am Boden!', '#ff8a7a');
      return;
    }
    if (this.stoneTimer > 0) {
      this.scene.floatText(this.x, this.y - 44, 'Versteinert!', '#d8d4c8');
      return;
    }
    if (this.clinch) this.scene.floatText(this.x, this.y - 44, 'Klammert noch …', '#7dcea0');
    this.releaseTarget();
    this.forcedTarget = null;
    this.moveTarget = { x, y };
  }

  // Gibt false zurück, wenn er diesen Gegner nicht angreifen kann
  orderAttack(enemy) {
    if (this.dead || this.leaping || this.stoneTimer > 0 || this.knockTimer > 0) return false;
    if (!this.canAttack(enemy)) return false;
    this.moveTarget = null;
    this.forcedTarget = enemy;
    return true;
  }

  // ---------- Schaden, Niederlage, Rückkehr ----------

  // src 'ranged': Pfeil, Speer oder Feder eines Gegners (dagegen hilft das Löwenfell)
  takeDamage(amount, type, src) {
    if (this.dead || this.stoneTimer > 0) return;
    if (src === 'ranged') {
      if (this.hasLegendary('lionskin')) {
        this.scene.floatText(this.x, this.y - 40, 'Löwenfell!', '#ffa040');
        return;
      }
      amount *= 1 - this.bonus('rangedArmor');
    }
    // Legendäres Hoplon: jeder 4. Treffer wird abgeblockt
    this.hitsTaken += 1;
    if (this.hasLegendary('hoplon') && this.hitsTaken % 4 === 0) {
      this.scene.floatText(this.x, this.y - 40, 'Geblockt!', '#ffa040');
      return;
    }
    let dmg = amount * (1 - this.armor);
    if (this.shieldTimer > 0) dmg *= 0.3;
    this.health -= dmg;
    if (!this.clinch) this.kickX = this.body.flipX ? 2 : -2; // kleiner Ruck nach hinten (als Wand wankt er nicht)
    // Legendärer Gürtel: einmal pro Welle einen tödlichen Treffer überleben
    if (this.health <= 0 && this.hasLegendary('belt') && !this.beltUsed) {
      this.beltUsed = true;
      this.health = 1;
      this.scene.floatText(this.x, this.y - 40, 'Gürtel der Hippolyta!', '#ffa040');
    }
    if (this.health <= 0) this.die();
    else this.draw();
  }

  die() {
    // Granatapfel der Persephone: Solange er wirkt, steht der Held sofort wieder auf
    if (this.pomTimer > 0) {
      this.pomTimer = 0;
      this.health = this.maxHealth * POTIONS.pomegranate.revive;
      this.scene.floatText(this.x, this.y - 40, 'Persephones Granatapfel!', '#ff6a7a');
      sfx('heroBack');
      this.scene.burst(this.x, this.y, 60, 0xe0203a);
      this.draw();
      return;
    }
    // Obolus für Charon: Er bringt den Helden sofort zurück (die Münze ist dann weg)
    const coin = this.potions.findIndex((p) => p && p.id === 'obolus');
    if (coin >= 0) {
      this.scene.consumePotion(coin);
      this.health = this.maxHealth * 0.5;
      this.scene.floatText(this.x, this.y - 40, 'Charon schickt dich zurück!', '#e9c25a');
      sfx('coin');
      sfx('heroBack');
      this.scene.burst(this.x, this.y, 60, 0xe9c25a);
      this.draw();
      return;
    }
    this.endClinch();
    this.dead = true;
    sfx('heroDown');
    this.scene.guide?.on('heroDown');
    this.knockTimer = 0;
    this.seized = false;
    this.stoneTimer = 0;
    this.poisonTimer = 0;
    this.respawnTimer = respawnTime(this.level);
    this.releaseTarget();
    this.forcedTarget = null;
    this.moveTarget = null;
    this.playDeath();
    this.scene.announce(`${this.def.name} ist gefallen und kommt in ${Math.ceil(this.respawnTimer / 1000)} s zurück`);
  }

  // Niederlage: sinkt auf die Knie, kippt zur Seite und verblasst (Ring und Balken verschwinden sofort)
  playDeath() {
    const scene = this.scene;
    const body = this.body;
    const back = body.flipX ? 1 : -1;
    for (const part of [this.ring, this.nameText, this.barBack, this.bar]) part.setVisible(false);
    if (this.wings) this.wings.setVisible(false);
    scene.tweens.killTweensOf(body);
    body.setScale(this.W, this.S);
    body.setTint(0xff6a5a);
    this.fallTween = scene.tweens.chain({
      targets: body,
      tweens: [
        { scaleY: 0.85 * this.S, duration: 220, ease: 'Quad.easeOut' }, // in die Knie
        { angle: back * 80, x: body.x + back * 6, y: body.y + 2, duration: 320, ease: 'Quad.easeIn' }, // kippt um
        {
          alpha: 0,
          delay: 600,
          duration: 500,
          onComplete: () => {
            body.setVisible(false);
            this.shadow.setVisible(false);
          },
        },
      ],
    });
    scene.time.delayedCall(540, () => {
      if (this.dead) scene.dustPuff(this.x + back * 10, this.y + 8);
    });
  }

  revive() {
    if (this.scene.phase === 'wave') sfx('heroBack'); // kommt am Tor zurück
    this.dead = false;
    this.health = this.maxHealth;
    this.x = this.respawnPoint.x;
    this.y = this.respawnPoint.y;
    if (this.fallTween) this.fallTween.stop();
    this.fallTween = null;
    this.scene.tweens.killTweensOf(this.body);
    this.body.setAngle(0).setAlpha(1).setScale(this.W, this.S).clearTint();
    this.lastX = this.x;
    this.lastY = this.y;
    this.setVisible(true);
    this.draw();
  }

  // ---------- Medusa: Stein, Gift, Spiegeln ----------

  petrify(ms) {
    if (this.dead || this.leaping || this.seized) return;
    this.endClinch();
    this.releaseTarget();
    this.forcedTarget = null;
    this.moveTarget = null;
    this.stoneTimer = Math.max(this.stoneTimer, ms);
    this.poisonTimer = 0;
    this.body.clearTint();
    stoneCrumble(this.scene, this.x, this.y - 10, 5);
    sfx('stone');
    this.scene.floatText(this.x, this.y - 50, 'Versteinert!', '#d8d4c8');
    this.draw();
  }

  // fire: brennt (Feuer von Kerberos) statt vergiftet: gleich viel Schaden, nur orange statt grün
  poison(ms, dps, fire = false) {
    if (this.dead || this.stoneTimer > 0) return;
    this.poisonTimer = Math.max(this.poisonTimer, ms);
    this.poisonDps = dps;
    this.poisonFire = fire;
    this.refreshTint();
  }

  refreshTint() {
    if (this.dead || this.stoneTimer > 0) return;
    if (this.shieldTimer > 0) this.body.setTint(0x9fd0ff);
    else if (this.poisonTimer > 0) this.body.setTint(this.poisonFire ? 0xffa070 : 0xa8f090);
    else this.body.clearTint();
  }

  // ---------- Minotaurus: umgeworfen, gepackt, geworfen ----------

  // Vom Ansturm umgeworfen: fliegt zur Seite (push) oder weg vom Stier, liegt ms am Boden
  // Gibt false zurück, wenn er nicht umfällt (Flügel des Ikarus)
  knockDown(ms, fromX, push = null) {
    if (this.dead || this.stoneTimer > 0 || this.leaping || this.seized) return false;
    if (this.winged) {
      this.flutter();
      return false;
    }
    this.endClinch();
    this.releaseTarget();
    this.forcedTarget = null;
    this.moveTarget = null;
    const away = this.x < fromX ? -1 : 1;
    this.x += push ? push.x : away * 12;
    this.y += push ? push.y : 0;
    this.lastX = this.x;
    this.lastY = this.y;
    this.knockTimer = Math.max(this.knockTimer, ms);
    this.body.setFlipX(away > 0); // schaut zum Stier zurück
    this.draw();
    this.scene.tweens.killTweensOf(this.body);
    this.scene.tweens.add({ targets: this.body, angle: -away * 90, duration: 220, ease: 'Quad.easeOut' });
    sfx('knock');
    this.scene.floatText(this.x, this.y - 44, 'Umgeworfen!', '#ff8a7a');
  }

  // Flügel des Ikarus: flattert kurz hoch, statt umzufallen
  flutter() {
    this.scene.floatText(this.x, this.y - 50, 'Flattert davon!', '#bfe6ff');
    particles(this.scene, this.x, this.y - 20, { texture: 'fx-feather', count: 6, speed: [30, 80], angle: [180, 360], gravity: 60, life: 700, rotate: [0, 360] });
    this.hop = 1;
  }

  standUp() {
    this.knockTimer = 0;
    this.scene.tweens.killTweensOf(this.body);
    this.scene.tweens.add({ targets: this.body, angle: 0, duration: 200, ease: 'Back.easeOut' });
  }

  // Der Minotaurus packt ihn: lässt alles los, das Bild bewegt jetzt der Minotaurus
  seize() {
    this.endClinch();
    this.releaseTarget();
    this.forcedTarget = null;
    this.moveTarget = null;
    this.seized = true;
    this.knockTimer = 60000;
    this.scene.tweens.killTweensOf(this.body);
    for (const part of [this.ring, this.shadow, this.nameText, this.barBack, this.bar]) part.setVisible(false);
  }

  // Landet nach dem Wurf bei (x, y) und bleibt ms betäubt liegen
  land(x, y, ms) {
    this.seized = false;
    if (this.dead) return;
    this.x = x;
    this.y = y;
    this.lastX = x;
    this.lastY = y;
    this.knockTimer = ms;
    this.setVisible(true);
    this.draw();
    this.body.setAngle(this.body.flipX ? 90 : -90);
  }

  // Horn des Minotaurus: stürmt in gerader Linie nach (x, y); onPass(x, y) bei jedem Schritt
  hornCharge(x, y, onPass) {
    this.endClinch();
    this.releaseTarget();
    this.forcedTarget = null;
    this.moveTarget = null;
    this.leaping = true;
    this.body.setFlipX(x < this.x);
    const pos = { x: this.x, y: this.y };
    const duration = Math.max(160, Math.hypot(x - this.x, y - this.y) / 0.75);
    this.anim.strike(duration + 120);
    let ghostTimer = 0;
    this.scene.tweens.add({
      targets: pos,
      x,
      y,
      duration,
      onUpdate: () => {
        this.x = pos.x;
        this.y = pos.y;
        this.draw();
        onPass(this.x, this.y);
        if (++ghostTimer % 2 === 0) this.scene.afterimage(this.body);
      },
      onComplete: () => {
        this.leaping = false;
        this.draw();
      },
    });
  }

  // Wirft er Medusas Blick zurück? Mit aktivem Hagges-Schild (Arisienne) oder mit dem Spiegelschild
  canReflectGaze() {
    const aegis = this.shieldTimer > 0 && this.def.abilities.some((a) => a.id === 'aegis');
    return aegis || this.gear.some((g) => g && g.id === 'mirror');
  }

  // Legendärer Spiegelschild: Geschosse prallen ab
  reflectsMissiles() {
    return this.hasLegendary('mirror');
  }

  // Zwischen den Wellen: wieder voll geheilt (und zurück, falls er gefallen war)
  restoreForBuildPhase() {
    if (this.dead) this.revive();
    this.endClinch();
    this.health = this.maxHealth;
    this.beltUsed = false;
    this.hermesTimer = 0;
    this.pomTimer = 0;
    this.stoneTimer = 0;
    this.poisonTimer = 0;
    if (this.knockTimer > 0 || this.seized) {
      this.knockTimer = 0;
      this.seized = false;
      this.scene.tweens.killTweensOf(this.body);
      this.body.setAngle(0);
      this.setVisible(true);
    }
    this.refreshTint();
    this.releaseTarget();
    this.forcedTarget = null;
    this.draw();
  }

  // ---------- Erfahrung und Fähigkeitspunkte ----------

  gainXp(amount) {
    if (this.level >= HERO_MAX_LEVEL) return;
    this.xp += amount * (1 + this.bonus('xp'));
    while (this.level < HERO_MAX_LEVEL && this.xp >= this.xpNeeded) {
      this.xp -= this.xpNeeded;
      const ratio = this.health / this.maxHealth;
      this.level += 1;
      this.skillPoints += 1;
      this.health = this.maxHealth * ratio;
      if (!this.dead) {
        this.scene.floatText(this.x, this.y - 34, `Stufe ${this.level}!`, '#e9c25a');
        this.scene.levelUpFx(this);
      }
      this.scene.guide?.on('levelUp');
    }
    if (this.level >= HERO_MAX_LEVEL) this.xp = 0;
  }

  canRankUp(index) {
    return this.skillPoints > 0 && this.ranks[index] < MAX_RANK;
  }

  rankUp(index) {
    if (!this.canRankUp(index)) return false;
    this.ranks[index] += 1;
    this.skillPoints -= 1;
    return true;
  }

  // ---------- Fähigkeiten ----------

  // tx, ty = wo die Maus gerade ist. Gibt true zurück, wenn die Fähigkeit eingesetzt wurde.
  useAbility(index, tx, ty) {
    const ab = this.def.abilities[index];
    if (!ab || this.dead || this.leaping || this.abilityCooldowns[index] > 0) return false;
    if (this.stoneTimer > 0) {
      this.scene.floatText(this.x, this.y - 44, 'Versteinert!', '#d8d4c8');
      return false;
    }
    if (this.knockTimer > 0) {
      this.scene.floatText(this.x, this.y - 44, 'Liegt am Boden!', '#ff8a7a');
      return false;
    }

    const scene = this.scene;
    const near = (list, x, y, radius) => list.filter((o) => Math.hypot(o.x - x, o.y - y) <= radius);
    const ground = scene.enemies.filter((e) => e.targetable && !e.flying);
    const dmg = ab.damage ? this.power(index, ab.damage) * this.levelFactor : 0;
    const dur = ab.duration ? this.power(index, ab.duration) : 0;

    // Zielpunkt höchstens castRange vom Helden entfernt
    const clampToRange = (range) => {
      const d = Math.hypot(tx - this.x, ty - this.y);
      if (d <= range) return { x: tx, y: ty };
      return { x: this.x + ((tx - this.x) / d) * range, y: this.y + ((ty - this.y) / d) * range };
    };

    let used = false;
    switch (ab.id) {
      case 'club': {
        const hit = near(ground, this.x, this.y, ab.radius);
        for (const e of hit) e.takeDamage(dmg, 'physical', 'hero');
        used = hit.length > 0;
        if (used) scene.clubSpin(this, ab.radius);
        break;
      }
      case 'stomp': {
        const hit = near(ground, this.x, this.y, ab.radius);
        for (const e of hit) {
          e.takeDamage(dmg, 'physical', 'hero');
          e.stun(dur);
        }
        used = hit.length > 0;
        if (used) scene.groundStomp(this.x, this.y, ab.radius);
        break;
      }
      case 'boulder': {
        const p = clampToRange(ab.castRange);
        scene.throwBoulder(this.x, this.y, p.x, p.y, ab.radius, dmg);
        used = true;
        break;
      }
      case 'rain': {
        const p = clampToRange(ab.castRange);
        scene.spearRain(p.x, p.y, ab.radius, dmg, ab.volleys);
        used = true;
        break;
      }
      case 'aegis': {
        const soldiers = near(scene.allSoldiers().filter((s) => s !== this), this.x, this.y, ab.radius);
        for (const unit of [this, ...soldiers]) {
          unit.health = Math.min(unit.maxHealth, unit.health + unit.maxHealth * ab.heal);
          if (unit === this) {
            this.shieldTimer = dur;
            this.body.setTint(0x9fd0ff);
          } else {
            unit.applyShield(dur);
          }
          unit.draw();
          scene.shieldBubble(unit, unit === this ? 24 : 16);
          scene.floatText(unit.x, unit.y - 22, '+', '#7ec8ff');
        }
        used = true;
        sfx('shield');
        scene.burst(this.x, this.y, ab.radius, 0x5b9bd8);
        break;
      }
      case 'spear': {
        const d = Math.hypot(tx - this.x, ty - this.y) || 1;
        const end = { x: this.x + ((tx - this.x) / d) * ab.length, y: this.y + ((ty - this.y) / d) * ab.length };
        scene.spearLine(this.x, this.y, end.x, end.y, ab.width, dmg);
        used = true;
        break;
      }
      case 'clinch': {
        // Nur wenn Gegner am Boden in der Nähe sind (sonst wäre die Abklingzeit verschwendet)
        if (near(ground, this.x, this.y, ab.radius * 1.6).length === 0) break;
        this.releaseTarget();
        this.forcedTarget = null;
        this.moveTarget = null;
        this.clinch = {
          timer: dur,
          duration: dur,
          radius: ab.radius,
          damage: this.power(index, ab.damage) * this.levelFactor,
          tick: 0,
          held: new Map(), // wie lange jeder Gegner schon gehalten wird (für Bosse)
        };
        scene.floatText(this.x, this.y - 44, 'Klammern!', '#7dcea0');
        this.clinch.fx = scene.clinchStart(this, ab.radius);
        this.body.setScale(1.15 * this.W, 0.95 * this.S); // macht sich breit
        used = true;
        break;
      }
      case 'confuse': {
        const hit = near(ground.filter((e) => !e.stats.boss), this.x, this.y, ab.radius);
        for (const e of hit) e.confuse(dur);
        used = hit.length > 0;
        if (used) scene.confuseBurst(this.x, this.y, ab.radius);
        break;
      }
      case 'kempa': {
        const p = clampToRange(ab.castRange);
        sfx('whistle'); // Schiedsrichterpfiff beim Kempa-Trick (Wahl S2)
        this.leap(p.x, p.y, () => {
          const hit = near(ground, this.x, this.y, ab.radius);
          for (const e of hit) {
            e.takeDamage(dmg, 'physical', 'hero');
            e.stun(ab.duration);
          }
          scene.kempaLand(this.x, this.y, ab.radius);
        });
        used = true;
        break;
      }
    }

    if (!used) {
      scene.floatText(this.x, this.y - 40, 'Kein Ziel in der Nähe', '#ff8a7a');
      sfx('nope');
      return false;
    }
    this.abilityCooldowns[index] = this.cooldownOf(index);
    if (!this.leaping) this.anim.strike(260); // Fähigkeit: kräftige Zuschlag-Pose
    // Legendäres Eulenamulett: jede 5. Fähigkeit ist sofort wieder bereit
    this.abilitiesUsed += 1;
    if (this.hasLegendary('amulet') && this.abilitiesUsed % 5 === 0) {
      this.abilityCooldowns[index] = 0;
      scene.floatText(this.x, this.y - 54, 'Sofort wieder bereit!', '#ffa040');
    }
    return true;
  }

  // Sprung an eine Stelle (Kempa-Trick)
  leap(x, y, onLand) {
    this.endClinch(); // ein Sprung beendet das Klammern
    this.releaseTarget();
    this.forcedTarget = null;
    this.moveTarget = null;
    this.leaping = true;
    this.anim.strike(150); // im Sprung (und kurz danach): Wurfarm nach vorne
    const pos = { x: this.x, y: this.y, s: 1 };
    let ghostTimer = 0;
    this.scene.tweens.add({
      targets: pos,
      x,
      y,
      duration: 380,
      onUpdate: (tween) => {
        this.x = pos.x;
        this.y = pos.y;
        // Im Sprung grösser und höher zeichnen, als wäre er in der Luft; Schatten bleibt am Boden
        const t = tween.progress;
        const air = Math.sin(t * Math.PI);
        this.body.setScale(this.W * (1 + air * 0.5), this.S * (1 + air * 0.5));
        this.draw();
        this.body.y -= air * 40;
        this.shadow.setScale(1 - air * 0.4);
        if (++ghostTimer % 3 === 0) this.scene.afterimage(this.body);
      },
      onComplete: () => {
        this.leaping = false;
        this.body.setScale(this.W, this.S);
        this.shadow.setScale(1);
        this.draw();
        if (!this.dead) onLand();
      },
    });
  }

  // ---------- Aussehen ----------

  // Zuschlagen: Zuschlag-Bild und ein Ruck nach vorne
  swing(targetX) {
    const left = targetX < this.x;
    this.body.setFlipX(left);
    this.anim.strike(170);
    this.kickX = left ? -4 : 4;
  }

  draw() {
    // Blickrichtung, Schritte und Wippen beim Laufen
    const dx = this.x - this.lastX;
    const dy = this.y - this.lastY;
    if (dx > 0.05) this.body.setFlipX(false);
    else if (dx < -0.05) this.body.setFlipX(true);
    else if (this.target && this.target.targetable) this.body.setFlipX(this.target.x < this.x);
    const step = Math.hypot(dx, dy);
    const moving = step > 0.05 && !this.leaping;
    if (moving) this.walkDist += step;
    this.lastX = this.x;
    this.lastY = this.y;
    if (this.stoneTimer > 0) {
      const k = stoneKey(this.scene, this.anim.key);
      if (this.body.texture.key !== k) this.body.setTexture(k);
    } else this.anim.show({ moving, phase: this.walkDist / STRIDE, windup: this.windingUp });
    this.kickX *= 0.8;
    if (Math.abs(this.kickX) < 0.2) this.kickX = 0;

    // Die Füsse stehen fest auf dem Boden (Mitte des Rings), ohne Wippen, damit er nicht schwebt.
    // Ausnahme: legendäre Flügel des Ikarus (schwebt ein wenig) und das kurze Hochflattern
    let lift = 0;
    if (this.hop > 0) {
      lift = Math.sin(this.hop * Math.PI) * 18;
      this.hop = Math.max(0, this.hop - 0.06);
    }
    if (this.stoneTimer <= 0 && !this.dead && this.hasLegendary('wings')) lift += 6 + Math.sin(this.scene.time.now * 0.004) * 2;
    this.body.setPosition(this.x + this.kickX, this.y + FEET_Y - lift);
    this.placeWings();
    this.shadow.setPosition(this.x, this.y + 10);
    this.ring.setPosition(this.x, this.y + 10);
    this.nameText.setPosition(this.x, this.y + 26);
    const barY = this.y + FEET_Y - this.body.displayHeight - 3; // knapp über dem Kopf
    this.barBack.setPosition(this.x - 17, barY);
    this.bar.setPosition(this.x - 17, barY);
    this.bar.setScale(Math.max(0, this.health / this.maxHealth), 1);
  }

  // Flügel des Ikarus: kleine weisse Flügel hinter den Schultern (schlagen beim Laufen)
  placeWings() {
    const on = this.winged && this.body.visible && this.stoneTimer <= 0;
    if (!on) {
      if (this.wings) this.wings.setVisible(false);
      return;
    }
    if (!this.wings) this.wings = this.scene.add.image(0, 0, 'fx-icarus-wings').setOrigin(0.5, 0.75);
    const flap = 1 + Math.sin(this.scene.time.now * 0.012) * 0.12;
    this.wings
      .setVisible(true)
      .setDepth(this.body.depth - 0.01)
      .setAngle(this.body.angle)
      .setAlpha(this.body.alpha)
      .setScale(flap * this.S * 1.25, this.S * 1.25)
      .setPosition(this.body.x + (this.body.flipX ? 2 : -2), this.body.y - this.body.displayHeight * 0.55);
  }

  setVisible(visible) {
    this.ring.setVisible(visible);
    this.shadow.setVisible(visible);
    this.body.setVisible(visible);
    this.nameText.setVisible(visible);
    this.barBack.setVisible(visible);
    this.bar.setVisible(visible);
  }
}
