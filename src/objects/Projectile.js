import { particles } from '../art/effects.js';
import { sfx } from '../audio/sound.js';

// Ein Geschoss (Pfeil, Magiekugel oder Speer) fliegt seinem Ziel hinterher, bis es trifft.
// Ist das Ziel schon vorher besiegt (oder liegt am Boden), verschwindet das Geschoss.
// damageType: 'physical' (wird von Rüstung gebremst) oder 'magic' (von Magie-Schutz).
// look: { key (Pixel-Bild aus art/effects.js), speed, shape }

export class Projectile {
  // onHit (freiwillig): wird beim Treffer aufgerufen, z. B. damit ein Schwert-Effekt wirkt
  constructor(scene, x, y, target, damage, look, damageType = 'physical', onHit = null) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.target = target;
    this.damage = damage;
    this.damageType = damageType;
    this.onHit = onHit;
    this.speed = look.speed;
    this.done = false;
    this.isOrb = look.shape === 'orb';
    this.src = look.src || null; // 'hero': Schadenszahl anzeigen
    this.from = look.from || null; // wer geschossen hat (Gegner), für den legendären Spiegelschild
    this.look = look;

    const key = look.key || (this.isOrb ? 'fx-orb' : 'fx-arrow');
    this.shape = scene.add.image(x, y, key).setDepth(30);
    if (this.isOrb) {
      // Magiekugel: zieht einen Schweif aus blauen Funken hinter sich her
      this.trail = scene.add
        .particles(0, 0, 'fx-spark', {
          speed: { min: 2, max: 12 },
          lifespan: 300,
          scale: { start: 0.8, end: 0 },
          alpha: { start: 0.9, end: 0 },
          tint: [0x8fd3ff, 0xffffff],
          frequency: 30,
        })
        .setDepth(29);
      this.trail.startFollow(this.shape);
    }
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
      // Legendärer Spiegelschild: Das Geschoss prallt am Helden ab und fliegt zum Schützen zurück
      if (this.from && t.reflectsMissiles && t.reflectsMissiles()) {
        this.done = true;
        if (this.from.targetable) {
          const back = { ...this.look, from: null, src: 'hero' };
          this.scene.projectiles.push(new Projectile(this.scene, t.x, ty, this.from, this.damage, back));
          this.scene.floatText(t.x, ty - 20, 'Abgeprallt!', '#ffa040');
        }
        return;
      }
      t.takeDamage(this.damage, this.damageType, this.from ? 'ranged' : this.src); // 'ranged': Geschoss eines Gegners
      if (this.onHit) this.onHit(t);
      this.done = true;
      sfx(this.from ? 'enemyHit' : 'hit');
      // kleine Funken beim Treffer
      particles(this.scene, t.x, ty - 4, {
        count: this.isOrb ? 10 : 5,
        speed: [30, 90],
        life: 260,
        tint: this.isOrb ? [0x8fd3ff, 0xffffff] : [0xffffff, 0xd9c08a],
        scale: [0.8, 0.1],
      });
      return;
    }

    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
    this.shape.setPosition(this.x, this.y);
    if (this.isOrb) this.shape.setScale(1 + Math.sin(this.scene.time.now * 0.03) * 0.15);
    else this.shape.setRotation(Math.atan2(dy, dx));
  }

  destroy() {
    this.shape.destroy();
    if (this.trail) {
      const trail = this.trail;
      trail.stop();
      this.scene.time.delayedCall(350, () => trail.destroy());
    }
  }
}
