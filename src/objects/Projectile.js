// Ein Geschoss (Pfeil, Magiekugel oder Speer) fliegt seinem Ziel hinterher, bis es trifft.
// Ist das Ziel schon vorher besiegt (oder liegt am Boden), verschwindet das Geschoss.
// damageType: 'physical' (wird von Rüstung gebremst) oder 'magic' (von Magie-Schutz).

export class Projectile {
  // onHit (freiwillig): wird beim Treffer aufgerufen, z. B. damit ein Schwert-Effekt wirkt
  constructor(scene, x, y, target, damage, look, damageType = 'physical', onHit = null) {
    this.x = x;
    this.y = y;
    this.target = target;
    this.damage = damage;
    this.damageType = damageType;
    this.onHit = onHit;
    this.speed = look.speed;
    this.done = false;

    if (look.shape === 'orb') {
      this.shape = scene.add.circle(x, y, 6, look.color).setStrokeStyle(2, 0xffffff);
    } else {
      this.shape = scene.add.rectangle(x, y, 14, 3, look.color);
    }
    this.shape.setDepth(30);
  }

  update(delta) {
    if (this.done) return;
    const t = this.target;
    if (t.dead || t.reachedEnd || t.downed) {
      this.done = true;
      return;
    }

    const ty = t.drawY !== undefined ? t.drawY : t.y;
    const dx = t.x - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);
    const step = (this.speed * delta) / 1000;

    if (dist <= step) {
      t.takeDamage(this.damage, this.damageType);
      if (this.onHit) this.onHit(t);
      this.done = true;
      return;
    }

    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
    this.shape.setPosition(this.x, this.y);
    this.shape.setRotation(Math.atan2(dy, dx));
  }

  destroy() {
    this.shape.destroy();
  }
}
