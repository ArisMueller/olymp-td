import { goldButton, BUTTON_FONT } from './gameStyle.js';
import { createLaurelTexture } from '../art/ending.js';
import { markGreeted } from '../data/save.js';
import { sfx } from '../audio/sound.js';

const D = 100; // über allem auf dem Titelbild

// Begrüssung beim allerersten Öffnen (Wahl «Übergabe: E1»): Über dem abgedunkelten Titelbild rollt
// eine Schriftrolle auf (wie die Botschaft am Schluss) mit dem Geburtstagsgruss. «Zum Abenteuer»
// rollt sie wieder zu, dann ist man auf dem Titelbild. Kommt nur einmal.
export class Greeting {
  constructor(scene, onDone) {
    this.scene = scene;
    this.onDone = onDone;
    this.isOpen = true;
    createLaurelTexture(scene);
    const s = scene;
    this.parts = [];
    const keep = (o) => {
      this.parts.push(o);
      return o;
    };
    keep(s.add.rectangle(640, 360, 1280, 720, 0x0a0814, 0.7).setDepth(D).setInteractive());
    const top = 150;
    const height = 400;
    const paper = keep(s.add.graphics().setDepth(D + 1));
    keep(this.rod(640, top).setDepth(D + 3));
    const rodBottom = keep(this.rod(640, top).setDepth(D + 3));
    const state = { h: 0 };
    const draw = () => {
      paper.clear();
      paper.fillStyle(0x000000, 0.35).fillRect(352, top + 8, 590, state.h);
      paper.fillStyle(0xf0e2bc, 1).fillRect(345, top, 590, state.h);
      paper.fillStyle(0xe0cc9c, 1).fillRect(345, top, 590, Math.min(state.h, 10));
      paper.lineStyle(2, 0xb08a50, 1).strokeRect(363, top + 14, 554, Math.max(0, state.h - 28));
    };
    this.state = state;
    this.draw = draw;
    this.rodBottom = rodBottom;
    this.top = top;
    s.tweens.add({
      targets: state,
      h: height,
      duration: 1400,
      delay: 500,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        draw();
        rodBottom.y = top + state.h;
      },
      onComplete: () => this.write(top, height),
    });
    if (import.meta.env.DEV) console.log('[gruss] offen');
  }

  // Holzstab mit goldenen Knäufen (wie am Schluss)
  rod(x, y) {
    const s = this.scene;
    const c = s.add.container(x, y);
    const g = s.add.graphics();
    g.fillStyle(0x5a3a1e, 1).fillRoundedRect(-315, -9, 630, 18, 8);
    g.fillStyle(0x8a5a2e, 1).fillRoundedRect(-315, -9, 630, 7, 4);
    for (const side of [-1, 1]) {
      g.fillStyle(0xa07010, 1).fillCircle(side * 322, 0, 13);
      g.fillStyle(0xf0c040, 1).fillCircle(side * 322, -1, 11);
      g.fillStyle(0xfff4b0, 1).fillCircle(side * 325, -4, 4);
    }
    c.add(g);
    return c;
  }

  write(top, height) {
    const s = this.scene;
    const texts = [];
    texts.push(s.add.image(400, top + height - 92, 'fest-laurel').setScale(2.2).setFlipX(true));
    texts.push(s.add.image(880, top + height - 92, 'fest-laurel').setScale(2.2));
    texts.push(
      s.add.text(640, top + 70, 'Alles Gute zum Geburtstag,\nYannick!', {
        fontFamily: BUTTON_FONT, fontSize: '34px', fontStyle: '700', color: '#8a2a10', align: 'center', lineSpacing: 4,
      }).setOrigin(0.5)
    );
    texts.push(
      s.add.text(640, top + 178, 'Die Götter des Olymp schenken dir ein Abenteuer.\nDie Unterwelt wartet schon auf dich, Yanndalf.', {
        fontFamily: 'Georgia, serif', fontSize: '20px', color: '#3a2412', align: 'center', lineSpacing: 8,
      }).setOrigin(0.5)
    );
    for (const t of texts) {
      t.setDepth(D + 2).setAlpha(0);
      this.parts.push(t);
    }
    s.tweens.add({ targets: texts, alpha: 1, duration: 700 });
    const btn = goldButton(s, 640, top + height - 70, 'Zum Abenteuer ▶', { width: 300, height: 70, fontSize: 24, pulse: true, onClick: () => this.close() });
    btn.setDepth(D + 4).setAlpha(0);
    this.parts.push(btn);
    s.tweens.add({ targets: btn, alpha: 1, duration: 700, delay: 500 });
    this.ready = true;
    // Enter und Leertaste gehen auch
    this.keyHandler = () => this.close();
    s.input.keyboard.once('keydown-ENTER', this.keyHandler);
    s.input.keyboard.once('keydown-SPACE', this.keyHandler);
  }

  // Rolle wieder zu, dann weg
  close() {
    if (!this.ready || !this.isOpen) return;
    this.isOpen = false;
    markGreeted();
    sfx('page');
    const s = this.scene;
    s.input.keyboard.off('keydown-ENTER', this.keyHandler);
    s.input.keyboard.off('keydown-SPACE', this.keyHandler);
    // Text weg, Rolle zu, Schatten weg
    const fading = this.parts.filter((p) => p !== this.parts[0] && p !== this.rodBottom && p.type !== 'Graphics' && p.type !== 'Container');
    s.tweens.add({ targets: fading, alpha: 0, duration: 250 });
    const btn = this.parts[this.parts.length - 1];
    s.tweens.add({ targets: btn, alpha: 0, duration: 250 });
    s.tweens.add({
      targets: this.state,
      h: 0,
      duration: 700,
      delay: 200,
      ease: 'Cubic.easeIn',
      onUpdate: () => {
        this.draw();
        this.rodBottom.y = this.top + this.state.h;
      },
      onComplete: () => {
        s.tweens.add({
          targets: this.parts,
          alpha: 0,
          duration: 400,
          onComplete: () => {
            for (const p of this.parts) p.destroy();
            if (this.onDone) this.onDone();
          },
        });
      },
    });
    if (import.meta.env.DEV) console.log('[gruss] zu');
  }
}
