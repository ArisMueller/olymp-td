import { Building } from './Building.js';

// Athenes «Schlachtplan»: so viel schneller und weiter schiessen Türme
const BUFF_SPEED = 1.5;
const BUFF_RANGE = 1.2;

// Ein Fernkampf-Turm (Bogenschützen, Tempel) schiesst auf Gegner in seiner Reichweite.
// Er zielt immer auf den Gegner, der am weitesten gelaufen ist (also am gefährlichsten ist).
export class Tower extends Building {
  constructor(scene, type, def, x, y) {
    super(scene, type, def, x, y);
    this.cooldown = 0;
    this.buffTimer = 0;
  }

  get range() {
    return this.stats.range * (this.buffTimer > 0 ? BUFF_RANGE : 1);
  }

  get fireDelay() {
    return this.stats.fireDelay / (this.buffTimer > 0 ? BUFF_SPEED : 1);
  }

  applyBuff(ms) {
    this.buffTimer = Math.max(this.buffTimer, ms);
    this.base.setStrokeStyle(4, 0xe9c25a);
  }

  update(delta, enemies) {
    if (this.buffTimer > 0) {
      this.buffTimer -= delta;
      if (this.buffTimer <= 0) this.base.setStrokeStyle(3, 0x1a1a1a);
    }

    this.cooldown -= delta;
    if (this.cooldown > 0) return;

    const target = this.findTarget(enemies);
    if (!target) return;

    this.scene.fireProjectile(this, target);
    this.cooldown = this.fireDelay;
  }

  findTarget(enemies) {
    const range = this.range;
    let best = null;
    for (const enemy of enemies) {
      if (!enemy.targetable) continue;
      const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
      if (dist > range) continue;
      if (!best || enemy.traveled > best.traveled) best = enemy;
    }
    return best;
  }
}
