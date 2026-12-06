import { HERO_RESPAWN, HERO_MAX_LEVEL, HERO_LEVEL_BONUS } from '../data/heroes.js';

const FONT = 'Georgia, serif';
const REACH = 26; // so nah muss er am Gegner sein, um zuzuschlagen
const ENGAGE_RANGE = 90; // so nah müssen Gegner sein, damit er sie von selbst angreift
const LEASH = 150; // läuft ein Gegner weiter weg, lässt er ihn los

// Der Held: wird vom Spieler herumgeschickt, kämpft von selbst mit Gegnern in der Nähe
// und hat zwei Fähigkeiten.
export class Hero {
  constructor(scene, def, x, y) {
    this.scene = scene;
    this.def = def;
    this.home = { x, y };
    this.x = x;
    this.y = y;

    this.level = 1;
    this.maxHealth = def.health;
    this.health = def.health;
    this.dead = false;
    this.respawnTimer = 0;
    this.target = null;
    this.attackCooldown = 0;
    this.moveTarget = null;
    this.selected = false;
    this.shieldTimer = 0;
    this.abilityCooldowns = def.abilities.map(() => 0);

    this.ring = scene.add.circle(x, y, 22).setStrokeStyle(3, 0xffffff).setDepth(15).setVisible(false);
    this.body = scene.add.circle(x, y, 15, def.color).setStrokeStyle(3, 0xffffff).setDepth(16);
    this.body.setInteractive({ useHandCursor: true });
    this.body.setData('keepMenu', true);
    this.nameText = scene.add
      .text(x, y + 26, def.name, {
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

  get damage() {
    return this.def.damage * (1 + HERO_LEVEL_BONUS * (this.level - 1));
  }

  // ---------- Bewegung und Kampf ----------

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

    // Der Spieler hat ihn irgendwohin geschickt: hinlaufen, nicht kämpfen
    if (this.moveTarget) {
      const arrived = this.moveTowards(this.moveTarget.x, this.moveTarget.y, delta, 0);
      if (arrived) this.moveTarget = null;
      this.draw();
      return;
    }

    if (this.target && (!this.target.targetable || this.target.flying || this.distTo(this.target) > LEASH)) {
      this.releaseTarget();
    }
    if (!this.target) this.target = this.findEnemy(enemies);
    if (this.target && !this.target.blocker) this.target.blocker = this;

    if (this.target) {
      if (this.distTo(this.target) > REACH) {
        this.moveTowards(this.target.x, this.target.y, delta, REACH);
      } else {
        this.attackCooldown -= delta;
        if (this.attackCooldown <= 0) {
          this.target.takeDamage(this.damage, 'physical');
          this.attackCooldown = this.def.attackDelay;
        }
      }
    } else if (this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + (this.def.regen * delta) / 1000);
    }
    this.draw();
  }

  findEnemy(enemies) {
    let free = null;
    let busy = null;
    for (const enemy of enemies) {
      if (!enemy.targetable || enemy.flying) continue;
      const d = this.distTo(enemy);
      if (d > ENGAGE_RANGE) continue;
      if (!enemy.blocker) {
        if (!free || d < this.distTo(free)) free = enemy;
      } else if (!busy || d < this.distTo(busy)) {
        busy = enemy;
      }
    }
    if (free) {
      free.blocker = this;
      return free;
    }
    return busy;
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

  orderMove(x, y) {
    if (this.dead) return;
    this.releaseTarget();
    this.moveTarget = { x, y };
  }

  setSelected(on) {
    this.selected = on && !this.dead;
    this.ring.setVisible(this.selected);
  }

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
    this.respawnTimer = HERO_RESPAWN;
    this.releaseTarget();
    this.moveTarget = null;
    this.setSelected(false);
    this.setVisible(false);
    this.scene.announce(`${this.def.name} ist gefallen und kommt in 15 Sekunden zurück`);
  }

  revive() {
    this.dead = false;
    this.health = this.maxHealth;
    this.x = this.home.x;
    this.y = this.home.y;
    this.setVisible(true);
    this.draw();
  }

  levelUp() {
    if (this.level >= HERO_MAX_LEVEL) return;
    this.level += 1;
    const ratio = this.health / this.maxHealth;
    this.maxHealth = this.def.health * (1 + HERO_LEVEL_BONUS * (this.level - 1));
    this.health = this.maxHealth * ratio;
    if (!this.dead) this.scene.floatText(this.x, this.y - 30, `Stufe ${this.level}`, '#e9c25a');
  }

  // ---------- Fähigkeiten ----------

  // Gibt true zurück, wenn die Fähigkeit eingesetzt wurde
  useAbility(index) {
    const ability = this.def.abilities[index];
    if (!ability || this.dead || this.abilityCooldowns[index] > 0) return false;

    const scene = this.scene;
    const near = (list, radius) => list.filter((o) => Math.hypot(o.x - this.x, o.y - this.y) <= radius);
    const groundEnemies = scene.enemies.filter((e) => e.targetable && !e.flying);
    let used = false;

    switch (ability.id) {
      case 'club': {
        const hit = near(groundEnemies, ability.radius);
        for (const e of hit) e.takeDamage(ability.damage * (this.damage / this.def.damage), 'physical');
        used = hit.length > 0;
        if (used) scene.burst(this.x, this.y, ability.radius, 0xd35400);
        break;
      }
      case 'stomp': {
        const hit = near(groundEnemies, ability.radius);
        for (const e of hit) {
          e.takeDamage(ability.damage, 'physical');
          e.stun(ability.duration);
        }
        used = hit.length > 0;
        if (used) scene.burst(this.x, this.y, ability.radius, 0x8d6e63);
        break;
      }
      case 'plan': {
        const towers = near(scene.towers.filter((t) => t.def.kind === 'ranged'), ability.radius);
        for (const t of towers) t.applyBuff(ability.duration);
        used = towers.length > 0;
        if (used) scene.burst(this.x, this.y, ability.radius, 0xe9c25a);
        break;
      }
      case 'aegis': {
        const soldiers = near(scene.allSoldiers().filter((s) => s !== this), ability.radius);
        for (const s of soldiers) s.applyShield(ability.duration);
        this.shieldTimer = ability.duration;
        this.body.setStrokeStyle(4, 0x5b9bd8);
        used = true;
        scene.burst(this.x, this.y, ability.radius, 0x5b9bd8);
        break;
      }
      case 'hold': {
        // Der stärkste Gegner in der Nähe: der mit den meisten Lebenspunkten (Flieger auch)
        const candidates = near(scene.enemies.filter((e) => e.targetable), ability.radius);
        let strongest = null;
        for (const e of candidates) if (!strongest || e.health > strongest.health) strongest = e;
        if (strongest) {
          strongest.stun(strongest.stats.boss ? ability.bossDuration : ability.duration, 'held');
          scene.floatText(strongest.x, strongest.drawY - 40, 'Festgehalten!', '#7dcea0');
          used = true;
        }
        break;
      }
      case 'confuse': {
        const hit = near(groundEnemies.filter((e) => !e.stats.boss), ability.radius);
        for (const e of hit) e.confuse(ability.duration);
        used = hit.length > 0;
        if (used) scene.burst(this.x, this.y, ability.radius, 0x9b59b6);
        break;
      }
    }

    if (!used) {
      scene.floatText(this.x, this.y - 40, 'Kein Ziel in der Nähe', '#ff8a7a');
      return false;
    }
    this.abilityCooldowns[index] = ability.cooldown;
    return true;
  }

  // ---------- Aussehen ----------

  draw() {
    this.ring.setPosition(this.x, this.y);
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
    if (!visible) this.ring.setVisible(false);
  }
}
