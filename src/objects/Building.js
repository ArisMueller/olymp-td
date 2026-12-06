import { SELL_REFUND } from '../data/towers.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

// Gemeinsamer Grundbaustein für alle Türme: Stufe, Ausbauen, Verkaufen, Aussehen.
// Die einzelnen Turmarten (Fernkampf, Kaserne) bauen darauf auf.
export class Building {
  constructor(scene, type, def, x, y) {
    this.scene = scene;
    this.type = type;
    this.def = def;
    this.x = x;
    this.y = y;
    this.level = 0;
    this.spent = def.levels[0].cost;

    // Platzhalter-Aussehen: Kaserne eckig, andere Türme rund
    if (def.kind === 'barracks') {
      this.base = scene.add.rectangle(x, y, 50, 50, def.color).setStrokeStyle(3, 0x1a1a1a);
    } else {
      this.base = scene.add.circle(x, y, 26, def.color).setStrokeStyle(3, 0x1a1a1a);
    }
    this.base.setDepth(5).setInteractive({ useHandCursor: true });
    this.base.setData('keepMenu', true);

    this.label = scene.add
      .text(x, y, ROMAN[0], {
        fontFamily: 'Georgia, serif',
        fontSize: '18px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(6);
  }

  get stats() {
    return this.def.levels[this.level];
  }

  get canUpgrade() {
    return this.level < this.def.levels.length - 1;
  }

  get upgradeCost() {
    return this.canUpgrade ? this.def.levels[this.level + 1].cost : null;
  }

  get sellValue() {
    return Math.floor(this.spent * SELL_REFUND);
  }

  upgrade() {
    if (!this.canUpgrade) return;
    this.level += 1;
    this.spent += this.stats.cost;
    this.label.setText(ROMAN[this.level]);
    this.base.setScale(1 + this.level * 0.08);
    this.onUpgrade();
  }

  // Wird von den Turmarten überschrieben, wenn sie beim Ausbauen etwas tun müssen
  onUpgrade() {}

  destroy() {
    this.base.destroy();
    this.label.destroy();
  }
}
