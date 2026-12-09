import { TOWERS, BUILD_ORDER, SELL_REFUND } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { loadSeenFoes } from '../data/save.js';
import { sfx } from '../audio/sound.js';

const FONT = 'Georgia, serif';
const D = 90; // über allem anderen
const INK = '#f4e9dc';
const GOLD = '#e9c25a';
const MUTE = '#bfae9c';

// Reihenfolge im Gegner-Buch: Karte für Karte, Bosse am Ende ihrer Karte
const BOOK = [
  ['soldier', 'satyr', 'skeleton', 'hoplite', 'harpy', 'centaur', 'crab'],
  ['golem', 'crane', 'shade', 'snake', 'medusa', 'bullman', 'spider'],
  ['beetle', 'minotaur', 'soul', 'erinys', 'hound', 'kerberos', 'hades'],
];
const BOOK_TEXT = {
  soldier: 'Das Fussvolk der Unterwelt: nicht besonders stark, aber sie kommen in Scharen.',
};

// Die Hilfe-Seite (Wahl «H3 I1 I2 I3»): Knopf «?» oben rechts. Das Spiel pausiert, solange sie offen ist.
// Drei Laschen: Tasten, Türme, Gegner-Buch (gesehene Gegner mit Bild, noch nicht gesehene als Schatten).
export class Help {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.tab = 'keys';
    // Knopf «?»
    const s = scene;
    this.button = s.add.circle(1256, 22, 15, 0xe9c25a).setStrokeStyle(2, 0x5a3a14).setDepth(42).setInteractive({ useHandCursor: true });
    this.buttonText = s.add.text(1256, 22, '?', { fontFamily: FONT, fontSize: '20px', fontStyle: '700', color: '#2a1406' }).setOrigin(0.5).setDepth(43);
    this.button.on('pointerover', () => this.button.setFillStyle(0xffe08a));
    this.button.on('pointerout', () => this.button.setFillStyle(0xe9c25a));
    this.button.on('pointerdown', (p) => !p.rightButtonDown() && this.toggle());
    s.input.keyboard.on('keydown-ESC', () => this.isOpen && this.close());
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  open() {
    const s = this.scene;
    if (this.isOpen || s.state !== 'playing') return;
    this.isOpen = true;
    s.stopAiming();
    s.menu.close();
    if (s.shop.isOpen) s.shop.close();
    // Spiel anhalten (ohne das grosse «Pause»), danach wieder so wie vorher
    this.wasPaused = s.paused;
    if (!s.paused) {
      s.paused = true;
      s.tweens.pauseAll();
    }
    this.layer = s.add.container(0, 0).setDepth(D);
    const shade = s.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setInteractive();
    shade.on('pointerdown', (p) => !p.rightButtonDown() && this.close());
    this.layer.add(shade);
    const panel = s.add.rectangle(640, 376, 1080, 600, 0x1f1813).setStrokeStyle(3, 0xd8743a).setInteractive();
    this.layer.add(panel);
    this.layer.add(s.add.text(110, 92, 'Hilfe', { fontFamily: 'Cinzel, Georgia, serif', fontSize: '30px', fontStyle: '700', color: GOLD }).setOrigin(0, 0.5));
    // Schliessen
    const close = s.add.text(1160, 92, '✕', { fontFamily: FONT, fontSize: '26px', color: INK }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', (p) => !p.rightButtonDown() && this.close());
    this.layer.add(close);
    this.layer.add(s.add.text(1136, 650, 'Esc oder Klick daneben: weiter spielen', { fontFamily: FONT, fontSize: '13px', fontStyle: 'italic', color: MUTE }).setOrigin(1, 0.5));
    // Laschen
    const tabs = [
      ['keys', 'Tasten'],
      ['towers', 'Türme'],
      ['book', 'Gegner-Buch'],
    ];
    this.tabButtons = tabs.map(([id, label], i) => {
      const x = 300 + i * 170;
      const bg = s.add.rectangle(x, 92, 156, 38, 0x2b1e15).setStrokeStyle(2, 0xd8743a).setInteractive({ useHandCursor: true });
      const t = s.add.text(x, 92, label, { fontFamily: FONT, fontSize: '17px', color: INK }).setOrigin(0.5);
      bg.on('pointerdown', (p) => !p.rightButtonDown() && this.show(id));
      this.layer.add([bg, t]);
      return { id, bg, t };
    });
    this.page = null;
    this.show(this.tab);
    sfx('page');
    if (import.meta.env.DEV) console.log('[hilfe] offen');
  }

  close() {
    const s = this.scene;
    if (!this.isOpen) return;
    this.isOpen = false;
    this.layer.destroy();
    this.layer = null;
    if (!this.wasPaused && s.state === 'playing') {
      s.paused = false;
      s.tweens.resumeAll();
    }
  }

  show(tab) {
    const s = this.scene;
    this.tab = tab;
    for (const b of this.tabButtons) {
      const on = b.id === tab;
      b.bg.setFillStyle(on ? 0xd8743a : 0x2b1e15);
      b.t.setColor(on ? '#1c0c02' : INK);
    }
    if (this.page) this.page.destroy();
    this.page = s.add.container(0, 0);
    this.layer.add(this.page);
    if (tab === 'keys') this.keysPage();
    else if (tab === 'towers') this.towersPage();
    else this.bookPage();
  }

  // ---------- Tasten ----------

  keysPage() {
    const s = this.scene;
    const hero = s.hero.def;
    const god = s.god;
    const left = [
      ['Rechtsklick', 'Auf den Boden: Der Held läuft dorthin. Auf einen Gegner: Er greift ihn an.'],
      ...hero.abilities.map((ab) => [ab.key, `${ab.name}: ${ab.desc}`]),
      ...god.powers.map((p) => [p.key, `${p.name} (${god.name}): ${p.desc}`]),
      ['Linksklick', 'Beim Zielen: auslösen. Rechtsklick oder Esc bricht das Zielen ab.'],
    ];
    const right = [
      ['Linksklick', 'Auf einen Bauplatz: Turm bauen. Auf einen Turm: ausbauen, verkaufen oder Sammelplatz der Hopliten. Bauen geht nur zwischen den Wellen.'],
      ['+', 'Nach einem Stufenaufstieg: Punkt in eine Fähigkeit stecken, sie wird stärker.'],
      ['1  2', 'Tränke aus den beiden Trankfächern.'],
      ['R  G  Z', 'Trophäen der Bosse (Medusenhaupt, Horn des Minotaurus, Halsband des Kerberos), je einmal pro Welle.'],
      ['H', 'Händler: Ausrüstung und Tränke für den Helden (zwischen den Wellen).'],
      ['Leertaste', 'Pause'],
      ['T', 'Tempo 1× oder 2×'],
      ['M', 'Ton aus oder an (auch mit dem Lautsprecher oben rechts)'],
      ['?', 'Diese Hilfe'],
      ['Zahnrad', 'Einstellungen (oben rechts): Lautstärke, Wackeln, Lichtblitze, Schadenszahlen, Tipps'],
    ];
    this.page.add(s.add.text(130, 130, 'Held und Kampf', { fontFamily: FONT, fontSize: '18px', fontStyle: '700', color: GOLD }));
    this.page.add(s.add.text(660, 130, 'Bauen und Spiel', { fontFamily: FONT, fontSize: '18px', fontStyle: '700', color: GOLD }));
    this.keyRows(130, 164, left, 470);
    this.keyRows(660, 164, right, 470);
  }

  keyRows(x, y, rows, width) {
    const s = this.scene;
    for (const [key, text] of rows) {
      const chip = s.add.text(x, y, key, {
        fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: '#2a1406', backgroundColor: GOLD, padding: { x: 7, y: 3 },
      });
      const chipW = Math.max(36, chip.width);
      const t = s.add.text(x + 112, y + 1, text, { fontFamily: FONT, fontSize: '15px', color: INK, wordWrap: { width: width - 112 }, lineSpacing: 2 });
      if (chipW > 104) chip.setScale(104 / chipW);
      this.page.add([chip, t]);
      y += Math.max(chip.height, t.height) + 11;
    }
  }

  // ---------- Türme ----------

  towersPage() {
    const s = this.scene;
    const about = {
      archer: 'Schiessen Pfeile, schnell und weit. Treffen auch Flieger. Gegen Rüstung schwach.',
      temple: 'Magie geht durch jede Rüstung. Langsam, aber stark. Gegen Magie-Schutz schwach.',
      barracks: 'Hopliten stellen sich auf den Weg und halten Gegner auf. Flieger und Seelen kommen an ihnen vorbei.',
    };
    BUILD_ORDER.forEach((type, i) => {
      const def = TOWERS[type];
      const x = 290 + i * 350;
      const key = `tower-${type}-2`;
      if (s.textures.exists(key)) {
        const img = s.add.image(x, 236, key).setOrigin(0.5, 1);
        img.setScale(Math.min(1.6, 110 / img.height));
        this.page.add(img);
      }
      this.page.add(s.add.text(x, 254, def.name, { fontFamily: FONT, fontSize: '20px', fontStyle: '700', color: GOLD }).setOrigin(0.5, 0));
      this.page.add(s.add.text(x, 286, about[type], { fontFamily: FONT, fontSize: '15px', color: INK, align: 'center', wordWrap: { width: 300 }, lineSpacing: 2 }).setOrigin(0.5, 0));
      let y = 370;
      def.levels.forEach((lv, n) => {
        const roman = ['I', 'II', 'III'][n];
        const price = n === 0 ? `bauen ${lv.cost} Gold` : `ausbauen ${lv.cost} Gold`;
        let what;
        if (def.kind === 'barracks') what = `${lv.soldiers} Hopliten mit je ${lv.health} Leben`;
        else what = `Schaden ${lv.damage}, Reichweite ${lv.range}`;
        if (lv.perk && def.kind !== 'barracks') what += `\n${lv.perk}`;
        this.page.add(s.add.text(x - 140, y, `Stufe ${roman}`, { fontFamily: FONT, fontSize: '15px', fontStyle: '700', color: GOLD }));
        this.page.add(s.add.text(x + 140, y, price, { fontFamily: FONT, fontSize: '14px', color: MUTE }).setOrigin(1, 0));
        const t = s.add.text(x - 140, y + 21, what, { fontFamily: FONT, fontSize: '15px', color: INK, wordWrap: { width: 280 }, lineSpacing: 2 });
        this.page.add(t);
        y += 30 + t.height;
      });
    });
    this.page.add(
      s.add.text(640, 618, `Verkaufen gibt ${Math.round(SELL_REFUND * 100)} % des bezahlten Golds zurück. Die Kaserne hat einen Sammelplatz, den du verschieben kannst.`, {
        fontFamily: FONT, fontSize: '14px', fontStyle: 'italic', color: MUTE,
      }).setOrigin(0.5)
    );
  }

  // ---------- Gegner-Buch ----------

  bookPage() {
    const s = this.scene;
    const seen = new Set([...loadSeenFoes(), ...s.seenTypes]);
    const all = BOOK.flat();
    const found = all.filter((t) => seen.has(t)).length;
    this.page.add(s.add.text(1160, 134, `${found} von ${all.length} entdeckt`, { fontFamily: FONT, fontSize: '15px', color: MUTE }).setOrigin(1, 0.5));
    // Feld unten: Beschreibung des Gegners unter der Maus
    const infoName = s.add.text(130, 566, '', { fontFamily: FONT, fontSize: '18px', fontStyle: '700', color: GOLD });
    const infoText = s.add.text(130, 592, 'Fahre mit der Maus über einen Gegner.', { fontFamily: FONT, fontSize: '15px', color: INK, wordWrap: { width: 1020 } });
    this.page.add([infoName, infoText]);
    BOOK.forEach((row, r) => {
      row.forEach((type, c) => {
        const x = 186 + c * 151;
        const y = 210 + r * 120;
        const st = ENEMIES[type];
        const known = seen.has(type);
        const cell = s.add.rectangle(x, y, 140, 110, known ? 0x2b1e15 : 0x18120e).setStrokeStyle(1, 0x3e2f24).setInteractive();
        this.page.add(cell);
        const key = `enemy-${st.sprite}`;
        if (s.textures.exists(key)) {
          const img = s.add.image(x, y + 18, key).setOrigin(0.5, 1);
          img.setScale(Math.min(2, 62 / img.height, 120 / img.width));
          if (!known) {
            img.setTint(0x000000);
            img.setAlpha(0.7);
          }
          this.page.add(img);
        }
        if (!known) this.page.add(s.add.text(x, y - 12, '?', { fontFamily: FONT, fontSize: '28px', fontStyle: '700', color: '#6a5a4a' }).setOrigin(0.5));
        this.page.add(
          s.add.text(x, y + 36, known ? st.name : '???', { fontFamily: FONT, fontSize: '13px', color: known ? INK : '#6a5a4a', align: 'center', wordWrap: { width: 132 } }).setOrigin(0.5)
        );
        cell.on('pointerover', () => {
          cell.setStrokeStyle(2, 0xe9c25a);
          if (!known) {
            infoName.setText('Noch nicht entdeckt');
            infoText.setText('Dieser Gegner ist dir noch nicht begegnet.');
            return;
          }
          infoName.setText(`${st.name}${tags(st)}`);
          infoText.setText(describe(type, st));
        });
        cell.on('pointerout', () => cell.setStrokeStyle(1, 0x3e2f24));
      });
    });
  }
}

// Kurze Merkmale hinter dem Namen
function tags(st) {
  const t = [];
  if (st.boss) t.push('Boss');
  if (st.flying) t.push('fliegt');
  if ((st.armor || 0) >= 0.4) t.push('Rüstung');
  if ((st.magicResist || 0) >= 0.4) t.push('Magie-Schutz');
  if (st.ghost) t.push('geht durch Hopliten');
  return t.length ? `  ·  ${t.join(' · ')}` : '';
}

// Beschreibung: aus dem Hinweis beim ersten Auftauchen («Satyrn: sehr schnell …» → «Sehr schnell …»)
function describe(type, st) {
  if (BOOK_TEXT[type]) return BOOK_TEXT[type];
  let text = st.intro || '';
  text = text.replace(/^(END)?BOSS:\s*/, '');
  const colon = text.indexOf(':');
  if (colon > 0 && colon < 40) text = text.slice(colon + 1).trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
