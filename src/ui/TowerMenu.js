const FONT = 'Georgia, serif';
const W = 150;
const H = 58;
const GAP = 8;

// Ein kleines Menü mit Knöpfen nebeneinander, z. B. «Bogenschützen 70» oder «Verkaufen +42».
// options: Liste von { title, sub, enabled, warn, onClick, onHover(an/aus), onDisabled }
//   enabled = false: Knopf ist ausgegraut und tut nichts (z. B. «Höchste Stufe»)
//   warn = true: Preis wird rot gezeigt (zu wenig Gold)
export class TowerMenu {
  constructor(scene) {
    this.scene = scene;
    this.container = null;
    this.onClose = null;
  }

  get isOpen() {
    return this.container !== null;
  }

  open(x, y, options, onClose = null) {
    this.close();
    this.onClose = onClose;

    const total = options.length * W + (options.length - 1) * GAP;
    const cx = Math.max(total / 2 + 8, Math.min(1280 - total / 2 - 8, x));
    let cy = y - 78;
    if (cy < 80) cy = y + 78; // zu weit oben: Menü unter dem Bauplatz zeigen

    const scene = this.scene;
    this.container = scene.add.container(0, 0).setDepth(60);

    options.forEach((opt, i) => {
      const bx = cx - total / 2 + W / 2 + i * (W + GAP);
      const rect = scene.add
        .rectangle(bx, cy, W, H, 0x2b1e15, 0.95)
        .setStrokeStyle(2, opt.enabled ? 0xd8743a : 0x5a4a3a)
        .setInteractive({ useHandCursor: true });
      rect.setData('keepMenu', true);

      const title = scene.add
        .text(bx, cy - 11, opt.title, { fontFamily: FONT, fontSize: '16px', color: '#f4e9dc' })
        .setOrigin(0.5);
      const sub = scene.add
        .text(bx, cy + 13, opt.sub, {
          fontFamily: FONT,
          fontSize: '15px',
          color: opt.warn ? '#ff8a7a' : '#e9c25a',
        })
        .setOrigin(0.5);
      if (!opt.enabled) {
        title.setAlpha(0.6);
        sub.setAlpha(0.6);
      }

      rect.on('pointerover', () => {
        rect.setFillStyle(0x3b2a1d, 0.95);
        if (opt.onHover) opt.onHover(true);
      });
      rect.on('pointerout', () => {
        rect.setFillStyle(0x2b1e15, 0.95);
        if (opt.onHover) opt.onHover(false);
      });
      rect.on('pointerdown', (pointer) => {
        if (pointer.rightButtonDown()) return; // Rechtsklick ist für den Helden
        if (!opt.enabled) {
          if (opt.onDisabled) opt.onDisabled();
          return;
        }
        opt.onClick();
        this.close();
      });

      this.container.add([rect, title, sub]);
    });
  }

  close() {
    if (!this.container) return;
    this.container.destroy();
    this.container = null;
    const cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  }
}
