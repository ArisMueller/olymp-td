import { Building } from './Building.js';

// Ein Fernkampf-Turm (Bogenschützen, Tempel) schiesst auf Gegner in seiner Reichweite.
// Er zielt immer auf den Gegner, der am weitesten gelaufen ist (also am gefährlichsten ist).
export class Tower extends Building {
  constructor(scene, type, def, x, y) {
    super(scene, type, def, x, y);
    this.cooldown = 0;
  }

  update(delta, enemies) {
    this.cooldown -= delta;
    if (this.cooldown > 0) return;

    const target = this.findTarget(enemies);
    if (!target) return;

    this.scene.fireProjectile(this, target);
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
