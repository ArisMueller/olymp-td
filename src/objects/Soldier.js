// Ein Hoplit aus der Kaserne. Er steht am Sammelplatz, läuft zu Gegnern in der Nähe,
// hält sie auf und kämpft mit ihnen. Fällt er, kommt nach einer Weile ein neuer.

const SPEED = 110; // Bildpunkte pro Sekunde
const REACH = 24; // so nah muss er am Gegner sein, um zuzuschlagen

// Aufstellung am Sammelplatz (drei Plätze im Dreieck)
const POSTS = [
  { x: -20, y: -12 },
  { x: 20, y: -12 },
  { x: 0, y: 16 },
];

export class Soldier {
  constructor(scene, barracks, index) {
    this.scene = scene;
    this.barracks = barracks;
    this.offset = POSTS[index % POSTS.length];
    this.updatePost();

    this.x = barracks.x;
    this.y = barracks.y;
    this.maxHealth = barracks.stats.health;
    this.health = this.maxHealth;
    this.dead = false;
    this.respawnTimer = 0;
    this.target = null;
    this.cooldown = 0;
    this.shieldTimer = 0; // Athenes Ägis-Schild: weniger Schaden

    this.body = scene.add.circle(this.x, this.y, 9, barracks.soldierColor || 0xc9a227).setStrokeStyle(2, 0x3a2a1a).setDepth(13);
    this.barBack = scene.add.rectangle(this.x - 11, this.y - 16, 22, 4, 0x000000).setOrigin(0, 0.5).setDepth(14);
    this.bar = scene.add.rectangle(this.x - 11, this.y - 16, 22, 4, 0x6fd16f).setOrigin(0, 0.5).setDepth(15);
  }

  get stats() {
    return this.barracks.stats;
  }

  // Sein Platz am Sammelplatz der Kaserne
  updatePost() {
    const r = this.barracks.rally;
    this.post = { x: r.x + this.offset.x, y: r.y + this.offset.y };
  }

  update(delta, enemies) {
    if (this.shieldTimer > 0) {
      this.shieldTimer -= delta;
      if (this.shieldTimer <= 0) this.body.setStrokeStyle(2, 0x3a2a1a);
    }
    if (this.dead) {
      this.respawnTimer -= delta;
      if (this.respawnTimer <= 0) this.revive();
      return;
    }

    // Ziel loslassen, wenn es besiegt ist oder zu weit weg
    if (this.target && (!this.target.targetable || !this.barracks.isInBlockRange(this.target))) {
      if (this.target.blocker === this) this.target.blocker = null;
      this.target = null;
    }
    if (!this.target) this.target = this.barracks.findEnemyFor(this, enemies);
    // Wenn der Hoplit, der den Gegner aufhielt, gefallen ist, übernimmt dieser hier
    if (this.target && !this.target.blocker) this.target.blocker = this;

    if (this.target) {
      const dist = Math.hypot(this.target.x - this.x, this.target.y - this.y);
      if (dist > REACH) {
        this.moveTowards(this.target.x, this.target.y, delta, REACH);
      } else {
        this.cooldown -= delta;
        if (this.cooldown <= 0) {
          this.target.takeDamage(this.stats.damage, 'physical');
          this.cooldown = this.stats.attackDelay;
        }
      }
    } else {
      this.moveTowards(this.post.x, this.post.y, delta, 0);
    }
    this.draw();
  }

  moveTowards(tx, ty, delta, stopAt) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);
    const remaining = dist - stopAt;
    if (remaining <= 0) return;
    const step = Math.min((SPEED * delta) / 1000, remaining);
    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
  }

  applyShield(ms) {
    this.shieldTimer = Math.max(this.shieldTimer, ms);
    this.body.setStrokeStyle(3, 0x5b9bd8);
  }

  takeDamage(amount) {
    if (this.dead) return;
    this.health -= this.shieldTimer > 0 ? amount * 0.3 : amount;
    if (this.health <= 0) this.die();
    else this.draw();
  }

  die() {
    this.dead = true;
    this.respawnTimer = this.stats.respawn;
    if (this.target && this.target.blocker === this) this.target.blocker = null;
    this.target = null;
    this.setVisible(false);
  }

  revive() {
    this.dead = false;
    this.health = this.maxHealth;
    this.x = this.barracks.x;
    this.y = this.barracks.y;
    this.cooldown = 0;
    this.setVisible(true);
    this.draw();
  }

  // Beim Ausbauen der Kaserne werden die Hopliten stärker und geheilt
  applyLevel() {
    this.maxHealth = this.stats.health;
    if (!this.dead) this.health = this.maxHealth;
    this.draw();
  }

  draw() {
    this.body.setPosition(this.x, this.y);
    this.barBack.setPosition(this.x - 11, this.y - 16);
    this.bar.setPosition(this.x - 11, this.y - 16);
    this.bar.setScale(Math.max(0, this.health / this.maxHealth), 1);
  }

  setVisible(visible) {
    this.body.setVisible(visible);
    this.barBack.setVisible(visible);
    this.bar.setVisible(visible);
  }

  destroy() {
    if (this.target && this.target.blocker === this) this.target.blocker = null;
    this.body.destroy();
    this.barBack.destroy();
    this.bar.destroy();
  }
}
