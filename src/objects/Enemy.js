// Ein Gegner läuft den Weg entlang, bis er besiegt wird oder das Ende erreicht.
// Im Moment ist er ein einfaches Quadrat mit Lebensbalken.

export class Enemy {
  constructor(scene, stats, path) {
    this.scene = scene;
    this.stats = stats;
    this.path = path;

    this.health = stats.health;
    this.nextPoint = 1; // zu welchem Wegpunkt er gerade läuft
    this.traveled = 0; // wie weit er schon gelaufen ist (für die Zielwahl der Türme)
    this.x = path[0].x;
    this.y = path[0].y;
    this.dead = false;
    this.reachedEnd = false;
    this.blocker = null; // der Hoplit, der ihn gerade aufhält
    this.attackCooldown = 0;

    const s = stats.size;
    this.body = scene.add.rectangle(this.x, this.y, s, s, stats.color).setStrokeStyle(2, 0x000000);
    this.barBack = scene.add.rectangle(this.x, this.y - s / 2 - 8, s + 6, 5, 0x000000);
    // Der grüne Balken wächst von links aus, damit er beim Schaden nach links schrumpft.
    this.bar = scene.add.rectangle(this.x - (s + 6) / 2, this.y - s / 2 - 8, s + 6, 5, 0x6fd16f).setOrigin(0, 0.5);
    this.body.setDepth(10);
    this.barBack.setDepth(11);
    this.bar.setDepth(12);
  }

  update(delta) {
    if (this.dead || this.reachedEnd) return;

    // Wird er von einem Hopliten aufgehalten, bleibt er stehen und kämpft
    if (this.blocker && this.blocker.dead) this.blocker = null;
    if (this.blocker) {
      const dist = Math.hypot(this.blocker.x - this.x, this.blocker.y - this.y);
      if (dist <= 34) {
        this.attackCooldown -= delta;
        if (this.attackCooldown <= 0) {
          this.blocker.takeDamage(this.stats.damage);
          this.attackCooldown = this.stats.attackDelay;
        }
      }
      return;
    }

    let step = (this.stats.speed * delta) / 1000;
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

    if (this.nextPoint >= this.path.length) {
      this.reachedEnd = true;
    }
    this.draw();
  }

  draw() {
    const s = this.stats.size;
    this.body.setPosition(this.x, this.y);
    this.barBack.setPosition(this.x, this.y - s / 2 - 8);
    const full = s + 6;
    const part = Math.max(0, this.health / this.stats.health);
    this.bar.setScale(part, 1);
    this.bar.setPosition(this.x - full / 2, this.y - s / 2 - 8);
  }

  takeDamage(amount) {
    if (this.dead) return;
    this.health -= amount;
    if (this.health <= 0) {
      this.dead = true;
    } else {
      this.draw();
    }
  }

  destroy() {
    this.body.destroy();
    this.barBack.destroy();
    this.bar.destroy();
  }
}
