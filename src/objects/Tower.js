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
    this.dazeTimer = 0; // vom Felsbrocken des Minotaurus getroffen: schiesst nicht
    this.dazeIcon = null;
    this.artemisTimer = 0; // Pfeile der Artemis: schiesst eine Weile doppelt so schnell
    this.artemisSpeed = 1;
    // Bogenschützen-Turm: kleiner Schütze oben, der sich zum Ziel dreht
    if (type === 'archer') {
      this.archer = scene.add.image(x, 0, 'tower-archer-man').setOrigin(0.5, 1).setDepth(this.base.depth + 0.001);
      this.placeArcher();
    }
  }

  // Ab Stufe III stehen zwei Schützen oben (sie schiessen zwei Pfeile auf einmal)
  placeArcher() {
    if (!this.archer) return;
    const standY = this.y + 8 + [-44, -48, -52][this.level];
    if ((this.stats.arrows || 1) > 1 && !this.archer2) {
      this.archer2 = this.scene.add.image(this.x, standY, 'tower-archer-man').setOrigin(0.5, 1).setDepth(this.base.depth + 0.001);
      this.archer2.setFlipX(true);
    }
    this.archer.setPosition(this.archer2 ? this.x - 6 : this.x, standY);
    if (this.archer2) this.archer2.setPosition(this.x + 6, standY);
  }

  onUpgrade() {
    this.placeArcher();
  }

  destroy() {
    super.destroy();
    if (this.archer) this.archer.destroy();
    if (this.archer2) this.archer2.destroy();
    if (this.webImg) this.webImg.destroy();
    if (this.dazeIcon) this.dazeIcon.destroy();
    if (this.artemisGlow) this.artemisGlow.destroy();
  }

  get range() {
    return this.stats.range * (this.buffTimer > 0 ? BUFF_RANGE : 1);
  }

  get fireDelay() {
    const artemis = this.artemisTimer > 0 ? this.artemisSpeed : 1;
    return this.stats.fireDelay / (this.buffTimer > 0 ? BUFF_SPEED : 1) / (this.webTimer > 0 ? this.webSlow : 1) / artemis;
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

  // Felsbrocken des Minotaurus: Der Turm wackelt und schiesst ms lang nicht (Sterne drehen sich über ihm)
  daze(ms) {
    this.dazeTimer = Math.max(this.dazeTimer, ms);
    if (!this.dazeIcon) this.dazeIcon = this.scene.add.image(this.x, this.y - 70, 'st-stun').setDepth(35).setScale(1.4);
    this.dazeIcon.setVisible(true);
    this.scene.tweens.add({ targets: this.base, x: this.x + 3, duration: 50, yoyo: true, repeat: 3 });
  }

  // Pfeile der Artemis: ms lang speed-mal so schnell, ein Spinnennetz fällt sofort ab (silberner Schimmer)
  artemis(ms, speed) {
    this.artemisTimer = Math.max(this.artemisTimer, ms);
    this.artemisSpeed = speed;
    this.cooldown = Math.min(this.cooldown, 100);
    if (this.webTimer > 0) {
      this.webTimer = 0;
      if (this.webImg) {
        const img = this.webImg;
        this.scene.tweens.add({ targets: img, alpha: 0, y: img.y + 10, duration: 300, onComplete: () => img.setVisible(false).setY(this.y - 22) });
      }
    }
    if (!this.artemisGlow) {
      this.artemisGlow = this.scene.add
        .ellipse(this.x, this.y - 28, 54, 72, 0xcfe4ff, 0.45)
        .setBlendMode('ADD')
        .setDepth(this.base.depth + 0.003);
    }
    this.scene.tweens.killTweensOf(this.artemisGlow);
    this.artemisGlow.setVisible(true).setAlpha(0.8).setScale(1);
    this.base.setTint(0xdce8ff);
    this.scene.tweens.add({ targets: this.artemisGlow, alpha: 0.35, scale: 1.15, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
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
    for (const a of [this.archer, this.archer2]) if (a) a.setTexture(stone ? stoneKey(this.scene, 'tower-archer-man') : 'tower-archer-man');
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
    if (this.dazeTimer > 0) {
      this.dazeTimer -= delta;
      this.dazeIcon.setAngle((this.scene.time.now * 0.2) % 360);
      if (this.dazeTimer > 0) return;
      this.dazeIcon.setVisible(false);
    }
    if (this.artemisTimer > 0) {
      this.artemisTimer -= delta;
      if (this.artemisTimer <= 0 && this.artemisGlow) {
        this.scene.tweens.killTweensOf(this.artemisGlow);
        this.artemisGlow.setVisible(false);
        if (this.buffTimer > 0) this.base.setTint(0xfff0a0);
        else this.base.clearTint();
      }
    }
    if (this.buffTimer > 0) {
      this.buffTimer -= delta;
      if (this.buffTimer <= 0) this.base.clearTint();
    }

    this.cooldown -= delta;
    if (this.cooldown > 0) return;

    // Mehrere Pfeile: auf die gefährlichsten Gegner, jeder auf einen anderen
    // (gibt es nur einen Gegner, treffen ihn beide Pfeile)
    const targets = this.findTargets(enemies, this.stats.arrows || 1);
    if (targets.length === 0) return;
    const shooters = this.archer2 ? [this.archer, this.archer2] : [this.archer];
    shooters.forEach((shooter, i) => {
      const target = targets[i % targets.length];
      this.scene.fireProjectile(this, target, shooter ? shooter.x - this.x : 0);
      this.shotAnimation(target, shooter);
    });
    this.cooldown = this.fireDelay;
  }

  // Kleine Bewegung beim Schiessen
  shotAnimation(target, shooter) {
    if (shooter) {
      const left = target.x < this.x;
      shooter.setFlipX(left);
      this.scene.tweens.add({ targets: shooter, x: shooter.x + (left ? 2 : -2), duration: 70, yoyo: true });
    } else {
      // Tempel: die blaue Flamme leuchtet kurz auf
      const glow = this.scene.add.circle(this.x, this.y - 24, 8, 0x8fd3ff, 0.7).setDepth(this.base.depth + 0.01);
      this.scene.tweens.add({ targets: glow, alpha: 0, scale: 2.2, duration: 300, onComplete: () => glow.destroy() });
    }
  }

  // Die count Gegner in Reichweite, die am weitesten gelaufen sind
  findTargets(enemies, count) {
    const range = this.range;
    const inRange = enemies.filter((e) => e.targetable && !e.hidden && Math.hypot(e.x - this.x, e.y - this.y) <= range);
    inRange.sort((a, b) => b.traveled - a.traveled);
    return inRange.slice(0, count);
  }
}
