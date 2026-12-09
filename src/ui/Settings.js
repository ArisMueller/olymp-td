import { sfx, isMuted, setMuted, getLevel, setLevel } from '../audio/sound.js';
import { getSetting, setSetting } from '../data/settings.js';

const FONT = 'Georgia, serif';
const D = 95; // über allem anderen, auch über der Hilfe
const INK = '#f4e9dc';
const GOLD = '#e9c25a';
const MUTE = '#bfae9c';

// Zahnrad (Graphics): Kreis mit acht Zähnen und einem Loch in der Mitte
export function drawGear(g, x, y, r, color, hole) {
  g.fillStyle(color);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const w = 0.22; // halbe Breite eines Zahns (im Winkel)
    const r0 = r * 0.62;
    const r1 = r;
    g.fillPoints(
      [
        { x: x + Math.cos(a - w) * r0, y: y + Math.sin(a - w) * r0 },
        { x: x + Math.cos(a - w * 0.7) * r1, y: y + Math.sin(a - w * 0.7) * r1 },
        { x: x + Math.cos(a + w * 0.7) * r1, y: y + Math.sin(a + w * 0.7) * r1 },
        { x: x + Math.cos(a + w) * r0, y: y + Math.sin(a + w) * r0 },
      ],
      true
    );
  }
  g.fillCircle(x, y, r * 0.7);
  g.fillStyle(hole);
  g.fillCircle(x, y, r * 0.28);
}

// Einstellungen (Wahl «Extras: S1 I1–I6»): Zahnrad oben rechts, auf dem Titelbild und im Spiel.
// Im Spiel ist das Spiel angehalten, solange das Fenster offen ist.
export class Settings {
  // scene: die Szene; x/y/r: wo das Zahnrad sitzt; game: true im Spiel (dann pausieren)
  constructor(scene, { x, y, r = 15, depth = 42, inGame = false }) {
    this.scene = scene;
    this.inGame = inGame;
    this.isOpen = false;
    this.button = scene.add.circle(x, y, r, 0x2b1e15).setStrokeStyle(2, 0xe9c25a).setDepth(depth).setInteractive({ useHandCursor: true });
    this.icon = scene.add.graphics().setDepth(depth + 1);
    drawGear(this.icon, x, y, r * 0.66, 0xf4e9dc, 0x2b1e15);
    this.button.on('pointerover', () => this.button.setFillStyle(0x4a3220));
    this.button.on('pointerout', () => this.button.setFillStyle(0x2b1e15));
    this.button.on('pointerdown', (p) => !p.rightButtonDown() && this.toggle());
    scene.input.keyboard.on('keydown-ESC', () => this.isOpen && this.close());
    // Schieber ziehen: solange die Maus gedrückt ist, folgt der Knopf
    this.dragging = null;
    scene.input.on('pointermove', (p) => {
      if (this.dragging && p.isDown) this.dragging.set(p.x);
    });
    scene.input.on('pointerup', () => {
      if (!this.dragging) return;
      const d = this.dragging;
      this.dragging = null;
      if (d.name !== 'ambient') sfx('coin'); // zum Hören, wie laut es jetzt ist
    });
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  open() {
    const s = this.scene;
    if (this.isOpen) return;
    if (this.inGame) {
      if (s.state !== 'playing') return;
      s.stopAiming();
      s.menu.close();
      if (s.shop.isOpen) s.shop.close();
      if (s.help.isOpen) s.help.close();
      // Spiel anhalten (ohne das grosse «Pause»), danach wieder so wie vorher
      this.wasPaused = s.paused;
      if (!s.paused) {
        s.paused = true;
        s.tweens.pauseAll();
      }
    }
    this.isOpen = true;
    const L = (this.layer = s.add.container(0, 0).setDepth(D));
    const shade = s.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setInteractive();
    shade.on('pointerdown', (p) => !p.rightButtonDown() && this.close());
    L.add(shade);
    L.add(s.add.rectangle(640, 366, 620, 540, 0x1f1813).setStrokeStyle(3, 0xd8743a).setInteractive());
    L.add(s.add.text(360, 130, 'Einstellungen', { fontFamily: 'Cinzel, Georgia, serif', fontSize: '30px', fontStyle: '700', color: GOLD }).setOrigin(0, 0.5));
    const close = s.add.text(920, 130, '✕', { fontFamily: FONT, fontSize: '26px', color: INK }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', (p) => !p.rightButtonDown() && this.close());
    L.add(close);

    let y = 190;
    L.add(s.add.text(360, y, 'Ton', { fontFamily: FONT, fontSize: '18px', fontStyle: '700', color: GOLD }).setOrigin(0, 0.5));
    y += 38;
    this.toggleRow(y, 'Ton an', () => !isMuted(), (on) => {
      setMuted(!on);
      if (this.inGame && s.drawSoundIcon) s.drawSoundIcon();
    });
    y += 42;
    this.slider(y, 'Lautstärke', 'volume');
    y += 42;
    this.slider(y, 'Kampf-Geräusche', 'fx');
    y += 42;
    this.slider(y, 'Umgebung', 'ambient');
    y += 54;
    L.add(s.add.text(360, y, 'Bild', { fontFamily: FONT, fontSize: '18px', fontStyle: '700', color: GOLD }).setOrigin(0, 0.5));
    y += 38;
    for (const [name, label] of [
      ['shake', 'Bildschirm wackelt bei Einschlägen'],
      ['flashes', 'Helle Lichtblitze (Blitz des Zeus)'],
      ['numbers', 'Schadenszahlen über den Gegnern'],
      ['tips', 'Tipps von Hermes'],
    ]) {
      this.toggleRow(y, label, () => getSetting(name), (on) => setSetting(name, on));
      y += 42;
    }
    L.add(
      s.add
        .text(920, 612, this.inGame ? 'Esc oder Klick daneben: weiter spielen' : 'Esc oder Klick daneben: schliessen', {
          fontFamily: FONT, fontSize: '13px', fontStyle: 'italic', color: MUTE,
        })
        .setOrigin(1, 0.5)
    );
    sfx('page');
    if (import.meta.env.DEV) console.log('[einstellungen] offen');
  }

  // Zeile mit Schalter rechts (an: gold, aus: grau)
  toggleRow(y, label, get, set) {
    const s = this.scene;
    const L = this.layer;
    L.add(s.add.text(380, y, label, { fontFamily: FONT, fontSize: '16px', color: INK }).setOrigin(0, 0.5));
    const x = 880;
    const track = s.add.rectangle(x, y, 52, 26, 0x3e2f24).setStrokeStyle(2, 0x6a5040).setInteractive({ useHandCursor: true });
    const knob = s.add.circle(x, y, 10, INK_NUM);
    const text = s.add.text(x - 42, y, '', { fontFamily: FONT, fontSize: '14px', color: MUTE }).setOrigin(1, 0.5);
    const draw = () => {
      const on = get();
      track.setFillStyle(on ? 0xd8a03a : 0x3e2f24);
      knob.x = on ? x + 13 : x - 13;
      knob.setFillStyle(on ? 0xfff4d8 : 0x9a8a78);
      text.setText(on ? 'an' : 'aus');
    };
    draw();
    track.on('pointerdown', (p) => {
      if (p.rightButtonDown()) return;
      set(!get());
      draw();
    });
    L.add([track, knob, text]);
  }

  // Zeile mit Schieber 0 … 100 %
  slider(y, label, name) {
    const s = this.scene;
    const L = this.layer;
    L.add(s.add.text(380, y, label, { fontFamily: FONT, fontSize: '16px', color: INK }).setOrigin(0, 0.5));
    const x0 = 620;
    const w = 220;
    const bg = s.add.rectangle(x0, y, w, 8, 0x3e2f24).setOrigin(0, 0.5);
    const fill = s.add.rectangle(x0, y, w, 8, 0xd8a03a).setOrigin(0, 0.5);
    const knob = s.add.circle(x0, y, 10, 0xfff4d8).setStrokeStyle(2, 0x8a5a20);
    const pct = s.add.text(x0 + w + 64, y, '', { fontFamily: FONT, fontSize: '14px', color: MUTE }).setOrigin(1, 0.5);
    // unsichtbare, grössere Fläche zum Anklicken und Ziehen
    const hit = s.add.rectangle(x0 + w / 2, y, w + 24, 30, 0x000000, 0).setInteractive({ useHandCursor: true });
    const draw = () => {
      const v = getLevel(name);
      fill.width = w * v;
      knob.x = x0 + w * v;
      pct.setText(`${Math.round(v * 100)} %`);
    };
    const d = {
      name,
      set: (px) => {
        setLevel(name, Math.round(((px - x0) / w) * 20) / 20); // in 5-%-Schritten
        draw();
      },
    };
    hit.on('pointerdown', (p) => {
      if (p.rightButtonDown()) return;
      this.dragging = d;
      d.set(p.x);
    });
    draw();
    L.add([bg, fill, knob, pct, hit]);
  }

  close() {
    const s = this.scene;
    if (!this.isOpen) return;
    this.isOpen = false;
    this.dragging = null;
    this.layer.destroy();
    this.layer = null;
    if (this.inGame && !this.wasPaused && s.state === 'playing') {
      s.paused = false;
      s.tweens.resumeAll();
    }
  }
}

const INK_NUM = 0xf4e9dc;
