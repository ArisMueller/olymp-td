import Phaser from 'phaser';

// Gemeinsamer Spiel-Stil für Titel und Knöpfe (Startbildschirm, Helden- und Götterwahl).
export const TITLE_FONT = '"Cinzel Decorative", Georgia, serif';
export const BUTTON_FONT = 'Cinzel, Georgia, serif';

// Goldener Titel: Goldverlauf, dicker dunkler Rand, 3D-Kante und (wahlweise) Feuerglühen.
// Gibt einen Container zurück (für Tweens), den Glüh-Text in .glow.
export function goldTitle(scene, x, y, text, { size = 66, depth = 10, glow = true, edgeDepth = 7 } = {}) {
  const style = { fontFamily: TITLE_FONT, fontSize: `${size}px`, fontStyle: '900' };
  const stroke = Math.round(size / 8);
  const logo = scene.add.container(x, y).setDepth(depth);
  const parts = [];
  if (glow) {
    logo.glow = scene.add
      .text(0, 0, text, { ...style, color: '#ff7a20', stroke: '#ff5a10', strokeThickness: stroke + 2 })
      .setOrigin(0.5)
      .setPadding(48, 48, 48, 48) // Platz, damit das Glühen nicht abgeschnitten wird
      .setShadow(0, 0, '#ff6a1a', Math.round(size * 0.42), true, true)
      .setAlpha(0.55);
    parts.push(logo.glow);
  }
  // 3D-Kante: mehrere dunkle Kopien nach unten versetzt
  for (let i = edgeDepth; i >= 1; i--) {
    const c = i > edgeDepth * 0.6 ? '#1e0604' : '#5a1a0a';
    parts.push(scene.add.text(0, i, text, { ...style, color: c, stroke: c, strokeThickness: stroke }).setOrigin(0.5));
  }
  // Vorderseite mit Goldverlauf
  const face = scene.add.text(0, 0, text, { ...style, color: '#ffd860', stroke: '#3a0a06', strokeThickness: stroke }).setOrigin(0.5);
  const g = face.context.createLinearGradient(0, 0, 0, face.height);
  g.addColorStop(0.2, '#fff6c8');
  g.addColorStop(0.45, '#ffd860');
  g.addColorStop(0.62, '#e89a1e');
  g.addColorStop(0.85, '#b85a10');
  face.setFill(g);
  parts.push(face);
  logo.add(parts);
  return logo;
}

// Goldener Knopf mit Beschriftung. Pulsiert auf Wunsch, wird beim Darüberfahren grösser und glüht,
// sieht beim Klicken kurz eingedrückt aus. Gibt den Container zurück.
export function goldButton(scene, x, y, label, { width = 260, height = 84, fontSize = 32, pulse = false, onClick } = {}) {
  const key = makeGoldButton(scene, width, height);
  const btn = scene.add.container(x, y);
  const glow = scene.add
    .image(0, 4, 'fx-btn-glow')
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDisplaySize(width * 1.3, height * 1.6)
    .setAlpha(0.3);
  const plate = scene.add.image(0, 0, key);
  const text = scene.add
    .text(0, -4 * (height / 84), label, { fontFamily: BUTTON_FONT, fontSize: `${fontSize}px`, fontStyle: '700', color: '#2a1406' })
    .setOrigin(0.5)
    .setShadow(0, 1, '#fff0b0', 0, false, true);
  btn.add([glow, plate, text]);
  btn.setSize(width, height).setInteractive({ useHandCursor: true });
  const tween = pulse ? scene.tweens.add({ targets: btn, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }) : null;
  btn.hover = (on) => {
    if (on) {
      tween?.pause();
      btn.setScale(1.1);
      glow.setAlpha(0.8);
    } else {
      btn.setScale(1);
      glow.setAlpha(0.3);
      tween?.resume();
    }
  };
  btn.on('pointerover', () => btn.hover(true));
  btn.on('pointerout', () => btn.hover(false));
  const textY = text.y;
  btn.press = () => {
    // kurz eingedrückt, dann wieder oben
    plate.y = 3;
    text.y = textY + 4;
    scene.time.delayedCall(140, () => {
      plate.y = 0;
      text.y = textY;
    });
  };
  if (onClick)
    btn.on('pointerdown', () => {
      btn.press();
      scene.time.delayedCall(90, onClick);
    });
  return btn;
}

// Bild des Knopfs: Verlauf, dunkler Rand, helle Oberkante, dunkle Unterkante und Schatten
function makeGoldButton(scene, W, H) {
  const key = `ui-btn-gold-${W}x${H}`;
  makeButtonGlow(scene);
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, W, H);
  const c = tex.getContext();
  const r = Math.min(14, H / 5);
  const round = (x, y, w, h, rr) => {
    c.beginPath();
    c.roundRect(x, y, w, h, rr);
  };
  c.fillStyle = '#2a0806'; // Schatten unten
  round(4, 12, W - 8, H - 16, r);
  c.fill();
  const g = c.createLinearGradient(0, 4, 0, H - 12);
  g.addColorStop(0, '#ffe9a0');
  g.addColorStop(0.55, '#e9b440');
  g.addColorStop(1, '#b8761c');
  c.fillStyle = g;
  round(4, 4, W - 8, H - 16, r);
  c.fill();
  c.fillStyle = 'rgba(138, 74, 16, 0.85)'; // dunkle Unterkante innen
  round(12, H - 18 - H * 0.07, W - 24, Math.max(3, H * 0.07), 3);
  c.fill();
  c.strokeStyle = '#fff6d0'; // helle Oberkante
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(22, 9);
  c.lineTo(W - 22, 9);
  c.stroke();
  c.strokeStyle = '#4a1e08';
  c.lineWidth = 3;
  round(5.5, 5.5, W - 11, H - 19, r - 1);
  c.stroke();
  tex.refresh();
  return key;
}

// Sterne für die Bewertung einer Karte: 'ui-star' (gold) und 'ui-star-empty' (dunkel), 64 × 64
export function makeStarTextures(scene) {
  const draw = (key, full) => {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, 64, 64);
    const c = tex.getContext();
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 13 : 29;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      c.lineTo(32 + Math.cos(a) * r, 34 + Math.sin(a) * r);
    }
    c.closePath();
    if (full) {
      const g = c.createLinearGradient(0, 6, 0, 60);
      g.addColorStop(0, '#fff6c8');
      g.addColorStop(0.45, '#ffd860');
      g.addColorStop(1, '#c8701a');
      c.fillStyle = g;
    } else {
      c.fillStyle = '#3a2c22';
    }
    c.fill();
    c.lineWidth = 4;
    c.lineJoin = 'round';
    c.strokeStyle = full ? '#4a1e08' : '#1c130d';
    c.stroke();
    tex.refresh();
  };
  draw('ui-star', true);
  draw('ui-star-empty', false);
}

// Rundes, weiches goldenes Leuchten ('fx-soft-glow', 128 × 128), z. B. hinter den Sternen
export function makeSoftGlow(scene) {
  if (scene.textures.exists('fx-soft-glow')) return;
  const tex = scene.textures.createCanvas('fx-soft-glow', 128, 128);
  const c = tex.getContext();
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255, 200, 90, 1)');
  g.addColorStop(0.5, 'rgba(255, 150, 40, 0.45)');
  g.addColorStop(1, 'rgba(255, 120, 20, 0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  tex.refresh();
}

// Weiches oranges Glühen hinter dem Knopf ('fx-btn-glow')
export function makeButtonGlow(scene) {
  if (scene.textures.exists('fx-btn-glow')) return;
  const tex = scene.textures.createCanvas('fx-btn-glow', 128, 64);
  const c = tex.getContext();
  const g = c.createRadialGradient(64, 32, 0, 64, 32, 64);
  g.addColorStop(0, 'rgba(255, 170, 60, 1)');
  g.addColorStop(1, 'rgba(255, 90, 20, 0)');
  c.fillStyle = g;
  c.setTransform(1, 0, 0, 0.5, 0, 16);
  c.fillRect(0, 0, 128, 128);
  tex.refresh();
}
