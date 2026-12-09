import {
  RARITIES,
  GEAR,
  GEAR_ORDER,
  GEAR_COSTS,
  POTIONS,
  POTION_ORDER,
  statText,
} from '../data/items.js';
import { gearIconKey, potionIconKey } from '../art/items.js';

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

  button(x, y, w, label, color, enabled, onClick, h = 30) {
    const rect = this.add(
      this.scene.add
        .rectangle(x, y, w, h, enabled ? 0x3a2a1c : 0x241a12)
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
    const inChest = hero.chest.filter(Boolean).length;
    this.text(
      160,
      132,
      `Ausrüstung · angelegt ${used} von ${hero.gear.length} · Truhe ${inChest} von ${hero.chest.length}`,
      17,
      '#bfae9c'
    );
    // Manche Teile gibt es erst ab einer späteren Karte; bei mehr als 8 Teilen rücken die Zeilen zusammen
    const gearList = GEAR_ORDER.filter((id) => scene.gearAvailable(id));
    const n = gearList.length;
    const gap = n > 8 ? Math.min(49, 432 / (n - 1)) : 54;
    const compact = gap < 44; // enge Zeilen: Schrift etwas kleiner
    gearList.forEach((id, i) => {
      const item = GEAR[id];
      const y = (n > 8 ? 170 : 175) + i * gap;
      const where = scene.findOwned(id); // { list, slot } oder null
      const owned = where ? hero[where.list][where.slot] : null;
      const equipped = where && where.list === 'gear';

      const row = this.add(scene.add.rectangle(450, y, 590, gap - 4, 0x2a2017).setInteractive());
      row.on('pointerover', () => this.showInfo(id));
      if (owned) row.setStrokeStyle(equipped ? 3 : 1, RARITIES[owned.rarity].color);

      // Teile in der Truhe sind blasser: Sie wirken erst, wenn sie angelegt sind
      this.add(scene.add.image(176, y, gearIconKey(id, owned ? owned.rarity : 0)))
        .setAlpha(owned && !equipped ? 0.45 : 1)
        .setScale(compact ? 0.8 : 1);
      this.text(196, y - (compact ? 17 : 20), item.name, compact ? 14 : 15, owned ? RARITIES[owned.rarity].text : '#f4e9dc');
      let line = statText(item.stat, item.values[owned ? owned.rarity : 0]);
      if (owned) line = `${RARITIES[owned.rarity].name} · ${line}${owned.rarity === 3 ? ' ★' : ''}`;
      if (owned && !equipped) line = `📦 Truhe · ${line}`;
      this.text(196, y + (compact ? 0 : 2), line, compact ? 11 : 12, '#bfae9c');

      if (owned) {
        const { list, slot } = where;
        this.button(492, y, 80, equipped ? 'Ablegen' : 'Anlegen', 0xe9c25a, true, () => scene.toggleEquip(list, slot));
        const refund = scene.gearRefund(owned);
        this.button(590, y, 100, `Verkaufen +${refund}`, 0x8a7a6a, true, () => scene.sellGear(list, slot));
        if (owned.rarity < 3) {
          const next = RARITIES[owned.rarity + 1];
          const cost = GEAR_COSTS[owned.rarity + 1];
          this.button(692, y, 96, `${next.name} ${cost}`, next.color, gold >= cost, () => scene.upgradeGear(list, slot));
        } else {
          this.text(692, y, 'Max ★', 15, RARITIES[3].text).setOrigin(0.5);
        }
      } else {
        const can = scene.canBuyGear(id);
        const cost = GEAR_COSTS[0];
        const label = can ? `Kaufen ${cost}` : 'Kein Platz';
        this.button(692, y, 96, label, RARITIES[0].color, can && gold >= cost, () => scene.buyGear(id));
      }
    });

    // ---------- Tränke ----------
    this.text(780, 132, 'Tränke · Tasten 1 und 2 im Kampf', 17, '#bfae9c');
    const potionList = POTION_ORDER.filter((id) => scene.potionAvailable(id));
    const pgap = potionList.length > 4 ? 44 : 54;
    // Viele Tränke (ab Karte 3): zwei Spalten, damit das Feld mit den Details frei bleibt
    const twoCols = potionList.length > 6;
    // ab 9 Tränken (Karte 4) fünf Reihen: etwas enger, damit sie über dem Feld mit den Details bleiben
    const rowGap = potionList.length > 8 ? 52 : 62;
    potionList.forEach((id, i) => {
      const p = POTIONS[id];
      if (twoCols) {
        const x0 = 776 + (i % 2) * 176;
        const y = 178 + Math.floor(i / 2) * rowGap;
        const row = this.add(scene.add.rectangle(x0 + 86, y, 170, rowGap - 4, 0x2a2017).setInteractive());
        row.on('pointerover', () => this.showInfo(id));
        this.add(scene.add.image(x0 + 18, y - 2, potionIconKey(id)));
        const name = this.text(x0 + 38, y - rowGap / 2 + 6, p.name, 13, '#f4e9dc');
        if (name.width > 128) name.setScale(128 / name.width);
        const can = scene.canAddPotion(id);
        const label = can ? `Kaufen ${p.cost}` : 'Kein Platz';
        const btnH = rowGap < 60 ? 24 : 30;
        this.button(x0 + 118, y + rowGap / 2 - 3 - btnH / 2, 92, label, 0x5b9bd8, can && gold >= p.cost, () => scene.buyPotion(id), btnH);
        return;
      }
      const y = 175 + i * pgap;
      const row = this.add(scene.add.rectangle(950, y, 350, pgap - 4, 0x2a2017).setInteractive());
      row.on('pointerover', () => this.showInfo(id));
      this.add(scene.add.image(800, y, potionIconKey(id)));
      this.text(822, y - (pgap < 50 ? 18 : 20), p.name, pgap < 50 ? 15 : 16, '#f4e9dc');
      this.text(822, y + (pgap < 50 ? 0 : 2), p.passive ? 'wirkt von selbst' : 'zum Einsetzen', pgap < 50 ? 12 : 13, '#bfae9c');
      const can = scene.canAddPotion(id);
      const label = can ? `Kaufen ${p.cost}` : 'Kein Platz';
      this.button(1068, y, 92, label, 0x5b9bd8, can && gold >= p.cost, () => scene.buyPotion(id));
    });

    // ---------- Details ----------
    this.add(scene.add.rectangle(950, 522, 350, 184, 0x14100d).setStrokeStyle(2, 0x3e2f24));
    this.infoText = this.text(785, 436, '', 13, '#e2d4c4', { wordWrap: { width: 330 }, lineSpacing: 1 });
    this.showInfo(this.infoId);
  }

  // Zeigt alle Stufen eines Ausrüstungsteils oder die Beschreibung eines Tranks
  showInfo(id) {
    this.infoId = id;
    if (!this.infoText) return;
    // Bilder aller 4 Seltenheiten oben rechts im Feld
    for (const icon of this.infoIcons || []) icon.destroy();
    this.infoIcons = [];
    if (id && GEAR[id]) {
      RARITIES.forEach((r, i) => {
        const icon = this.add(this.scene.add.image(968 + i * 40, 456, gearIconKey(id, i)).setScale(0.9));
        this.infoIcons.push(icon);
      });
    }
    if (!id) {
      this.infoText.setText('Fahre mit der Maus über ein Item, um alles darüber zu sehen.');
      this.fitInfo();
      return;
    }
    if (POTIONS[id]) {
      const p = POTIONS[id];
      this.infoIcons.push(this.add(this.scene.add.image(1088, 456, potionIconKey(id))));
      this.infoText.setText(`${p.name}\n\n${p.desc}\n\nBis zu 3 gleiche Tränke passen in ein Fach.`);
      this.fitInfo();
      return;
    }
    const item = GEAR[id];
    const lines = [item.name, ''];
    RARITIES.forEach((r, i) => lines.push(`${r.name}: ${statText(item.stat, item.values[i])}`));
    if (item.special) lines.push('', `Immer: ${item.special}`);
    lines.push('', `★ Legendär zusätzlich: ${item.legendary}`);
    if (item.stat === 'armor' && !item.special) lines.push('Rüstung wehrt diesen Anteil vom Schaden ab.');
    lines.push('Abgelegte Teile kommen in die Truhe.');
    this.infoText.setText(lines.join('\n'));
    this.fitInfo();
  }

  // Langer Text (z. B. Spiegelschild mit «Immer:»): Schrift etwas kleiner, damit alles im Feld bleibt
  fitInfo() {
    let size = 13;
    this.infoText.setFontSize(size);
    while (this.infoText.height > 170 && size > 10) {
      size--;
      this.infoText.setFontSize(size);
    }
  }
}
