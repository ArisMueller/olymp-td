import Phaser from 'phaser';
import { SELL_REFUND } from '../data/towers.js';
import { TOWER_H, TOWER_GROUND_Y } from '../art/buildings.js';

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

    // Pixel-Bild des Turms (eins pro Stufe). Der Boden des Turms steht auf dem Bauplatz.
    const groundY = (TOWER_GROUND_Y + 1) / (TOWER_H + 2);
    this.base = scene.add
      .image(x, y + 8, this.textureKey())
      .setOrigin(0.5, groundY)
      .setDepth(5 + y / 1000); // weiter unten = weiter vorne
    // Anklickbar ist nur der Turm selbst, nicht der leere Rand des Bildes
    this.base.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(10, 14, this.base.width - 20, this.base.height - 22),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    this.base.setData('keepMenu', true);

    // Kleine Stufenanzeige (I, II, III) unten rechts
    this.label = scene.add
      .text(x + 26, y + 10, ROMAN[0], {
        fontFamily: 'Georgia, serif',
        fontSize: '13px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(6);
  }

  textureKey() {
    return `tower-${this.type}-${this.level}`;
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
    this.base.setTexture(this.textureKey());
    // kleiner Hüpfer beim Ausbauen
    this.scene.tweens.add({ targets: this.base, scaleX: 1.08, scaleY: 1.08, duration: 120, yoyo: true });
    this.onUpgrade();
  }

  // Wird von den Turmarten überschrieben, wenn sie beim Ausbauen etwas tun müssen
  onUpgrade() {}

  destroy() {
    this.base.destroy();
    this.label.destroy();
  }
}
