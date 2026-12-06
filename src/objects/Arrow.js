// Ein Pfeil fliegt einem Gegner hinterher, bis er ihn trifft.
// Ist der Gegner schon vorher besiegt, verschwindet der Pfeil.

export class Arrow {
  constructor(scene, x, y, target, damage, speed) {
    this.x = x;
    this.y = y;
    this.target = target;
    this.damage = damage;
    this.speed = speed;
    this.done = false;
    this.shape = scene.add.rectangle(x, y, 14, 3, 0x3b2a1a).setDepth(20);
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
