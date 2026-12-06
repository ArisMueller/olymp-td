import {
  RARITIES,
  GEAR,
  GEAR_ORDER,
  GEAR_COSTS,
  POTIONS,
  POTION_ORDER,
  statText,
} from '../data/items.js';

const FONT = 'Georgia, serif';
const DEPTH = 60;

// Das Fenster des Händlers (nur in der Bauphase).
// Links die Ausrüstung (kaufen, aufwerten, verkaufen), rechts die Tränke,
// unten rechts ein Feld mit allen Details zum Teil, über dem die Maus gerade ist.
// Die eigentlichen Käufe erledigt die Spielszene (buyGear, upgradeGear, sellGear, buyPotion).
export class Shop {
  constructor(scene) {
    this.scene = scene;
    this.objects = []; // alles, was gerade gezeichnet ist (wird bei jeder Änderung neu gezeichnet)
    this.isOpen = false;
    this.infoId = null; // Teil, dessen Details gerade angezeigt werden
  }

  open() {
    this.isOpen = true;
    this.refresh();
  }

  close() {
    this.isOpen = false;
    this.clear();
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  clear() {
    for (const o of this.objects) o.destroy();
    this.objects = [];
  }

  // Hilfen zum Zeichnen: alles kommt in this.objects, damit es beim Neuzeichnen verschwindet
  add(obj) {
    obj.setDepth(obj.depth || DEPTH);
    this.objects.push(obj);
    return obj;
  }

  text(x, y, str, size, color, extra = {}) {
    return this.add(this.scene.add.text(x, y, str, { fontFamily: FONT, fontSize: `${size}px`, color, ...extra }));
  }

  button(x, y, w, label, color, enabled, onClick) {
    const rect = this.add(
      this.scene.add
        .rectangle(x, y, w, 30, enabled ? 0x3a2a1c : 0x241a12)
        .setStrokeStyle(2, color)
        .setInteractive({ useHandCursor: enabled })
    );
    rect.depth = DEPTH + 1;
    rect.setDepth(DEPTH + 1);
    const t = this.text(x, y, label, 14, enabled ? '#f4e9dc' : '#8a7a6a').setOrigin(0.5);
    t.setDepth(DEPTH + 2);
    if (t.width > w - 10) t.setScale((w - 10) / t.width);
    rect.on('pointerdown', (pointer) => {
      if (pointer.rightButtonDown()) return;
      onClick();
    });
    return rect;
  }

  refresh() {
    this.clear();
    if (!this.isOpen) return;
    const scene = this.scene;
    const hero = scene.hero;
    const gold = scene.gold;

    // Dunkler Hintergrund (fängt auch Klicks ab, damit nichts dahinter passiert)
    this.add(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.55).setInteractive());
    this.add(scene.add.rectangle(640, 350, 1000, 540, 0x1f1813).setStrokeStyle(3, 0xd8743a));
    this.text(160, 92, 'Händler', 30, '#d8743a');
    this.text(330, 102, `Gold: ${gold}`, 20, '#e9c25a');
    this.button(1060, 104, 140, '✕ Schliessen (H)', 0xd8743a, true, () => this.close());

    // ---------- Ausrüstung ----------
    const used = hero.gear.filter(Boolean).length;
    this.text(160, 132, `Ausrüstung · ${used} von ${hero.gear.length} Plätzen belegt`, 17, '#bfae9c');
    GEAR_ORDER.forEach((id, i) => {
      const item = GEAR[id];
      const y = 175 + i * 54;
      const slot = hero.gear.findIndex((g) => g && g.id === id);
      const owned = slot >= 0 ? hero.gear[slot] : null;

      const row = this.add(scene.add.rectangle(450, y, 590, 50, 0x2a2017).setInteractive());
      row.on('pointerover', () => this.showInfo(id));
      if (owned) row.setStrokeStyle(2, RARITIES[owned.rarity].color);

      this.text(172, y, item.icon, 24, '#ffffff').setOrigin(0.5);
      const nameColor = owned ? RARITIES[owned.rarity].text : '#f4e9dc';
      const name = owned ? `${item.name} · ${RARITIES[owned.rarity].name}` : item.name;
      this.text(196, y - 20, name, 16, nameColor);
      let line = statText(item.stat, item.values[owned ? owned.rarity : 0]);
      if (owned && owned.rarity < 3) line += `   ›  ${statText(item.stat, item.values[owned.rarity + 1])}`;
      if (owned && owned.rarity === 3) line += '   ★ legendärer Effekt';
      this.text(196, y + 2, line, 13, '#bfae9c');

      if (owned) {
        const refund = scene.gearRefund(owned);
        this.button(578, y, 104, `Verkaufen +${refund}`, 0x8a7a6a, true, () => scene.sellGear(slot));
        if (owned.rarity < 3) {
          const next = RARITIES[owned.rarity + 1];
          const cost = GEAR_COSTS[owned.rarity + 1];
          this.button(686, y, 100, `${next.name} ${cost}`, next.color, gold >= cost, () => scene.upgradeGear(slot));
        } else {
          this.text(686, y, 'Max ★', 15, RARITIES[3].text).setOrigin(0.5);
        }
      } else {
        const full = used >= hero.gear.length;
        const cost = GEAR_COSTS[0];
        const label = full ? 'Kein Platz' : `Kaufen ${cost}`;
        this.button(686, y, 100, label, RARITIES[0].color, !full && gold >= cost, () => scene.buyGear(id));
      }
    });

    // ---------- Tränke ----------
    this.text(780, 132, 'Tränke · Tasten 1 und 2 im Kampf', 17, '#bfae9c');
    POTION_ORDER.forEach((id, i) => {
      const p = POTIONS[id];
      const y = 175 + i * 54;
      const row = this.add(scene.add.rectangle(950, y, 350, 50, 0x2a2017).setInteractive());
      row.on('pointerover', () => this.showInfo(id));
      this.text(800, y, p.icon, 22, '#ffffff').setOrigin(0.5);
      this.text(822, y - 20, p.name, 16, '#f4e9dc');
      this.text(822, y + 2, p.passive ? 'wirkt von selbst' : 'zum Einsetzen', 13, '#bfae9c');
      const can = scene.canAddPotion(id);
      const label = can ? `Kaufen ${p.cost}` : 'Kein Platz';
      this.button(1068, y, 92, label, 0x5b9bd8, can && gold >= p.cost, () => scene.buyPotion(id));
    });

    // ---------- Details ----------
    this.add(scene.add.rectangle(950, 510, 350, 200, 0x14100d).setStrokeStyle(2, 0x3e2f24));
    this.infoText = this.text(785, 418, '', 14, '#e2d4c4', { wordWrap: { width: 330 }, lineSpacing: 3 });
    this.showInfo(this.infoId);
  }

  // Zeigt alle Stufen eines Ausrüstungsteils oder die Beschreibung eines Tranks
  showInfo(id) {
    this.infoId = id;
    if (!this.infoText) return;
    if (!id) {
      this.infoText.setText('Fahre mit der Maus über ein Item, um alles darüber zu sehen.');
      return;
    }
    if (POTIONS[id]) {
      const p = POTIONS[id];
      this.infoText.setText(`${p.icon} ${p.name}\n\n${p.desc}\n\nBis zu 3 gleiche Tränke passen in ein Fach.`);
      return;
    }
    const item = GEAR[id];
    const lines = [`${item.icon} ${item.name}`, ''];
    RARITIES.forEach((r, i) => lines.push(`${r.name}: ${statText(item.stat, item.values[i])}`));
    lines.push('', `★ Legendär zusätzlich: ${item.legendary}`);
    this.infoText.setText(lines.join('\n'));
  }
}
