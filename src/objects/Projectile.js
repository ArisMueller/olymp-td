// Ein Geschoss (Pfeil oder Magiekugel) fliegt einem Gegner hinterher, bis es ihn trifft.
// Ist der Gegner schon vorher besiegt, verschwindet das Geschoss.

export class Projectile {
  constructor(scene, x, y, target, damage, look) {
    this.x = x;
    this.y = y;
    this.target = target;
    this.damage = damage;
    this.speed = look.speed;
    this.done = false;

    if (look.shape === 'orb') {
      this.shape = scene.add.circle(x, y, 6, look.color).setStrokeStyle(2, 0xffffff);
    } else {
      this.shape = scene.add.rectangle(x, y, 14, 3, look.color);
    }
    this.shape.setDepth(20);
  }

  update(delta) {
    if (this.done) return;
    if (this.target.dead || this.target.reachedEnd) {
      this.done = true;
      return;
    }

    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.hypot(dx, dy);
    const step = (this.speed * delta) / 1000;

    if (dist <= step) {
      this.target.takeDamage(this.damage);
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
