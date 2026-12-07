import { Building } from './Building.js';
import { stoneKey, stoneCrumble } from '../art/stone.js';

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
    this.stoneTimer = 0; // von Medusas Blick versteinert: schiesst nicht
    this.webTimer = 0; // von einer Höhlenspinne eingesponnen: schiesst langsamer
    this.webSlow = 1;
    this.webImg = null;
    // Bogenschützen-Turm: kleiner Schütze oben, der sich zum Ziel dreht
    if (type === 'archer') {
      this.archer = scene.add.image(x, 0, 'tower-archer-man').setOrigin(0.5, 1).setDepth(this.base.depth + 0.001);
      this.placeArcher();
    }
  }

  placeArcher() {
    if (!this.archer) return;
    const standY = [-44, -48, -52][this.level];
    this.archer.setPosition(this.x, this.y + 8 + standY);
  }

  onUpgrade() {
    this.placeArcher();
  }

  destroy() {
    super.destroy();
    if (this.archer) this.archer.destroy();
    if (this.webImg) this.webImg.destroy();
  }

  get range() {
    return this.stats.range * (this.buffTimer > 0 ? BUFF_RANGE : 1);
  }

  get fireDelay() {
    return this.stats.fireDelay / (this.buffTimer > 0 ? BUFF_SPEED : 1) / (this.webTimer > 0 ? this.webSlow : 1);
  }

  // Höhlenspinne: der Turm wird eingesponnen und schiesst ms lang nur slow-mal so schnell
  web(ms, slow) {
    this.webTimer = Math.max(this.webTimer, ms);
    this.webSlow = slow;
    if (!this.webImg) {
      this.webImg = this.scene.add.image(this.x, this.y - 22, 'fx-web').setDepth(this.base.depth + 0.002);
    }
    this.scene.tweens.killTweensOf(this.webImg);
    this.webImg.setVisible(true).setAlpha(0).setScale(0.5);
    this.scene.tweens.add({ targets: this.webImg, alpha: 0.9, scale: 1, duration: 200, ease: 'Back.easeOut' });
  }

  applyBuff(ms) {
    this.buffTimer = Math.max(this.buffTimer, ms);
    this.base.setTint(0xfff0a0);
  }

  // Medusas Blick: Der Turm wird eine Weile zu Stein und schiesst nicht
  petrify(ms) {
    this.stoneTimer = Math.max(this.stoneTimer, ms);
    this.applyStone();
    stoneCrumble(this.scene, this.x, this.y - 20, 6);
  }

  applyStone() {
    const stone = this.stoneTimer > 0;
    const key = this.textureKey();
    this.base.setTexture(stone ? stoneKey(this.scene, key) : key);
    if (this.archer) this.archer.setTexture(stone ? stoneKey(this.scene, 'tower-archer-man') : 'tower-archer-man');
  }

  update(delta, enemies) {
    if (this.webTimer > 0) {
      this.webTimer -= delta;
      if (this.webTimer <= 0 && this.webImg) {
        const img = this.webImg;
        this.scene.tweens.add({ targets: img, alpha: 0, duration: 300, onComplete: () => img.setVisible(false) });
      }
    }
    if (this.stoneTimer > 0) {
      this.stoneTimer -= delta;
      if (this.stoneTimer <= 0) {
        this.applyStone();
        stoneCrumble(this.scene, this.x, this.y - 20, 8);
      }
      return;
    }
    if (this.buffTimer > 0) {
      this.buffTimer -= delta;
      if (this.buffTimer <= 0) this.base.clearTint();
    }

    this.cooldown -= delta;
    if (this.cooldown > 0) return;

    const target = this.findTarget(enemies);
    if (!target) return;

    this.scene.fireProjectile(this, target);
    this.cooldown = this.fireDelay;
    this.shotAnimation(target);
  }

  // Kleine Bewegung beim Schiessen
  shotAnimation(target) {
    if (this.archer) {
      this.archer.setFlipX(target.x < this.x);
      this.scene.tweens.add({ targets: this.archer, x: this.x + (target.x < this.x ? 2 : -2), duration: 70, yoyo: true });
    } else {
      // Tempel: die blaue Flamme leuchtet kurz auf
      const glow = this.scene.add.circle(this.x, this.y - 24, 8, 0x8fd3ff, 0.7).setDepth(this.base.depth + 0.01);
      this.scene.tweens.add({ targets: glow, alpha: 0, scale: 2.2, duration: 300, onComplete: () => glow.destroy() });
    }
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
