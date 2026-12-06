// Ein Turm steht auf einem Bauplatz und schiesst auf Gegner in seiner Reichweite.
// Er zielt immer auf den Gegner, der am weitesten gelaufen ist (also am gefährlichsten ist).

export class Tower {
  constructor(scene, stats, x, y) {
    this.scene = scene;
    this.stats = stats;
    this.x = x;
    this.y = y;
    this.cooldown = 0;

    this.base = scene.add.circle(x, y, 26, stats.color).setStrokeStyle(3, 0x1a1a1a).setDepth(5);
    this.top = scene.add.circle(x, y, 10, 0xf4e9dc).setDepth(6);
  }

  update(delta, enemies) {
    this.cooldown -= delta;
    if (this.cooldown > 0) return;

    const target = this.findTarget(enemies);
    if (!target) return;

    this.scene.fireArrow(this, target);
    this.cooldown = this.stats.fireDelay;
  }

  findTarget(enemies) {
    let best = null;
    for (const enemy of enemies) {
      if (enemy.dead || enemy.reachedEnd) continue;
      const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
      if (dist > this.stats.range) continue;
      if (!best || enemy.traveled > best.traveled) best = enemy;
    }
    return best;
  }
}
