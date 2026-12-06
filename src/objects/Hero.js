import {
  HERO_MAX_LEVEL,
  HERO_LEVEL_BONUS,
  xpToNextLevel,
  MAX_RANK,
  RANK_POWER,
  RANK_COOLDOWN,
  respawnTime,
} from '../data/heroes.js';

const FONT = 'Georgia, serif';
const MELEE_ACQUIRE = 110; // so nah müssen Gegner sein, damit ein Nahkämpfer sie von selbst angreift
const LEASH = 170; // läuft ein selbst gewähltes Ziel weiter weg, lässt er es los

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

    this.level = startLevel;
    this.xp = 0;
    this.skillPoints = startLevel - 1;
    this.ranks = def.abilities.map(() => 1);
    this.abilityCooldowns = def.abilities.map(() => 0);

    this.health = this.maxHealth;
    this.dead = false;
    this.respawnTimer = 0;
    this.target = null; // wen er gerade angreift
    this.forcedTarget = null; // wen der Spieler ihm per Rechtsklick befohlen hat
    this.moveTarget = null; // wohin der Spieler ihn geschickt hat
    this.attackCooldown = 0;
    this.shieldTimer = 0;
    this.attackCount = 0; // zählt die Angriffe (Athene: jeder dritte Speer durchbohrt)
    this.leaping = false; // mitten im Kempa-Sprung

    this.body = scene.add.circle(this.x, this.y, 15, def.color).setStrokeStyle(3, 0xffffff).setDepth(16);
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

  get maxHealth() {
    return this.def.health * this.levelFactor;
  }

  get damage() {
    return this.def.damage * this.levelFactor;
  }

  get xpNeeded() {
    return xpToNextLevel(this.level);
  }

  // Wert einer Fähigkeit (Schaden oder Dauer) beim aktuellen Rang
  power(index, value) {
    return value * (1 + RANK_POWER * (this.ranks[index] - 1));
  }

  cooldownOf(index) {
    return this.def.abilities[index].cooldown * (1 - RANK_COOLDOWN * (this.ranks[index] - 1));
  }

  // ---------- Ablauf (läuft viele Male pro Sekunde) ----------

  update(delta, enemies) {
    for (let i = 0; i < this.abilityCooldowns.length; i++) {
      this.abilityCooldowns[i] = Math.max(0, this.abilityCooldowns[i] - delta);
    }
    if (this.shieldTimer > 0) {
      this.shieldTimer -= delta;
      if (this.shieldTimer <= 0) this.body.setStrokeStyle(3, 0xffffff);
    }

    if (this.dead) {
      this.respawnTimer -= delta;
      if (this.respawnTimer <= 0) this.revive();
      return;
    }
    if (this.leaping) return;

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
        if (this.attackCooldown <= 0) {
          this.attackCount += 1;
          const pierce = this.def.pierceEvery && this.attackCount % this.def.pierceEvery === 0;
          if (pierce) this.scene.firePiercingSpear(this, this.target, this.def.pierceExtra);
          else if (this.ranged) this.scene.fireHeroProjectile(this, this.target);
          else this.target.takeDamage(this.damage, 'physical');
          this.attackCooldown = this.def.attackDelay;
        }
      }
    } else if (this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + (this.def.regen * delta) / 1000);
    }
    this.draw();
  }

  // Nahkämpfer erreichen keine Flieger
  canAttack(enemy) {
    return enemy.targetable && (this.ranged || !enemy.flying);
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
    const step = Math.min((this.def.speed * delta) / 1000, remaining);
    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
    return step >= remaining;
  }

  // ---------- Befehle des Spielers ----------

  orderMove(x, y) {
    if (this.dead || this.leaping) return;
    this.releaseTarget();
    this.forcedTarget = null;
    this.moveTarget = { x, y };
  }

  // Gibt false zurück, wenn er diesen Gegner nicht angreifen kann
  orderAttack(enemy) {
    if (this.dead || this.leaping) return false;
    if (!this.canAttack(enemy)) return false;
    this.moveTarget = null;
    this.forcedTarget = enemy;
    return true;
  }

  // ---------- Schaden, Niederlage, Rückkehr ----------

  takeDamage(amount) {
    if (this.dead) return;
    let dmg = amount * (1 - this.def.armor);
    if (this.shieldTimer > 0) dmg *= 0.3;
    this.health -= dmg;
    if (this.health <= 0) this.die();
    else this.draw();
  }

  die() {
    this.dead = true;
    this.respawnTimer = respawnTime(this.level);
    this.releaseTarget();
    this.forcedTarget = null;
    this.moveTarget = null;
    this.setVisible(false);
    this.scene.announce(`${this.def.name} ist gefallen und kommt in ${Math.ceil(this.respawnTimer / 1000)} s zurück`);
  }

  revive() {
    this.dead = false;
    this.health = this.maxHealth;
    this.x = this.respawnPoint.x;
    this.y = this.respawnPoint.y;
    this.setVisible(true);
    this.draw();
  }

  // Zwischen den Wellen: wieder voll geheilt (und zurück, falls er gefallen war)
  restoreForBuildPhase() {
    if (this.dead) this.revive();
    this.health = this.maxHealth;
    this.releaseTarget();
    this.forcedTarget = null;
    this.draw();
  }

  // ---------- Erfahrung und Fähigkeitspunkte ----------

  gainXp(amount) {
    if (this.level >= HERO_MAX_LEVEL) return;
    this.xp += amount;
    while (this.level < HERO_MAX_LEVEL && this.xp >= this.xpNeeded) {
      this.xp -= this.xpNeeded;
      const ratio = this.health / this.maxHealth;
      this.level += 1;
      this.skillPoints += 1;
      this.health = this.maxHealth * ratio;
      if (!this.dead) this.scene.floatText(this.x, this.y - 34, `Stufe ${this.level}!`, '#e9c25a');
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
        for (const e of hit) e.takeDamage(dmg, 'physical');
        used = hit.length > 0;
        if (used) scene.burst(this.x, this.y, ab.radius, 0xd35400);
        break;
      }
      case 'stomp': {
        const hit = near(ground, this.x, this.y, ab.radius);
        for (const e of hit) {
          e.takeDamage(dmg, 'physical');
          e.stun(dur);
        }
        used = hit.length > 0;
        if (used) scene.burst(this.x, this.y, ab.radius, 0x8d6e63);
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
            this.body.setStrokeStyle(4, 0x5b9bd8);
          } else {
            unit.applyShield(dur);
          }
          unit.draw();
          scene.shieldBubble(unit, unit === this ? 24 : 16);
          scene.floatText(unit.x, unit.y - 22, '+', '#7ec8ff');
        }
        used = true;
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
      case 'hold': {
        // Der Gegner, der am nächsten bei der Maus ist (in Reichweite des Helden)
        let best = null;
        let bestD = 70;
        for (const e of scene.enemies) {
          if (!e.targetable || this.distTo(e) > ab.castRange) continue;
          const d = Math.hypot(e.x - tx, e.drawY - ty);
          if (d < bestD) {
            best = e;
            bestD = d;
          }
        }
        if (best) {
          const ms = best.stats.boss ? this.power(index, ab.bossDuration) : dur;
          best.stun(ms, 'held');
          scene.floatText(best.x, best.drawY - 40, 'Festgehalten!', '#7dcea0');
          used = true;
        }
        break;
      }
      case 'confuse': {
        const hit = near(ground.filter((e) => !e.stats.boss), this.x, this.y, ab.radius);
        for (const e of hit) e.confuse(dur);
        used = hit.length > 0;
        if (used) scene.burst(this.x, this.y, ab.radius, 0x9b59b6);
        break;
      }
      case 'kempa': {
        const p = clampToRange(ab.castRange);
        this.leap(p.x, p.y, () => {
          const hit = near(ground, this.x, this.y, ab.radius);
          for (const e of hit) {
            e.takeDamage(dmg, 'physical');
            e.stun(ab.duration);
          }
          scene.burst(this.x, this.y, ab.radius, 0x16a085);
        });
        used = true;
        break;
      }
    }

    if (!used) {
      scene.floatText(this.x, this.y - 40, 'Kein Ziel in der Nähe', '#ff8a7a');
      return false;
    }
    this.abilityCooldowns[index] = this.cooldownOf(index);
    return true;
  }

  // Sprung an eine Stelle (Kempa-Trick)
  leap(x, y, onLand) {
    this.releaseTarget();
    this.forcedTarget = null;
    this.moveTarget = null;
    this.leaping = true;
    const pos = { x: this.x, y: this.y, s: 1 };
    this.scene.tweens.add({
      targets: pos,
      x,
      y,
      duration: 380,
      onUpdate: (tween) => {
        this.x = pos.x;
        this.y = pos.y;
        // Im Sprung grösser zeichnen, als wäre er in der Luft
        const t = tween.progress;
        this.body.setScale(1 + Math.sin(t * Math.PI) * 0.6);
        this.draw();
      },
      onComplete: () => {
        this.leaping = false;
        this.body.setScale(1);
        this.draw();
        if (!this.dead) onLand();
      },
    });
  }

  // ---------- Aussehen ----------

  draw() {
    this.body.setPosition(this.x, this.y);
    this.nameText.setPosition(this.x, this.y + 26);
    this.barBack.setPosition(this.x - 17, this.y - 24);
    this.bar.setPosition(this.x - 17, this.y - 24);
    this.bar.setScale(Math.max(0, this.health / this.maxHealth), 1);
  }

  setVisible(visible) {
    this.body.setVisible(visible);
    this.nameText.setVisible(visible);
    this.barBack.setVisible(visible);
    this.bar.setVisible(visible);
  }
}
