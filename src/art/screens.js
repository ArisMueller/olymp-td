import { makeTexture, mix, lighten, darken, hash, fbm } from './pixel.js';

// Pixel-Bilder für den Startbildschirm und die Wahlbildschirme.
// Gezeichnet in 640 × 360 Kunst-Pixeln, jedes Kunst-Pixel wird 2 × 2 Bildschirm-Pixel gross.

const W = 640;
const H = 360;

// Farbverlauf in Stufen (wie bei Pixel-Kunst), an den Übergängen gerastert
function bandedGradient(p, y0, y1, stops, steps = 14) {
  for (let y = y0; y < y1; y++) {
    const t = (y - y0) / (y1 - y0);
    const tq = Math.floor(t * steps) / steps;
    const next = Math.min(1, tq + 1 / steps);
    const frac = t * steps - Math.floor(t * steps);
    for (let x = 0; x < W; x++) {
      // Raster: im letzten Viertel jeder Stufe jedes zweite Pixel schon in der nächsten Farbe
      const useNext = frac > 0.75 && (x + y) % 2 === 0;
      p.px(x, y, colorAt(stops, useNext ? next : tq));
    }
  }
}

function colorAt(stops, t) {
  for (let i = 0; i < stops.length - 1; i++) {
    const [ta, ca] = stops[i];
    const [tb, cb] = stops[i + 1];
    if (t <= tb) return mix(ca, cb, (t - ta) / (tb - ta || 1));
  }
  return stops[stops.length - 1][1];
}

// Weiche Wolke aus mehreren Ellipsen, oben hell, unten dunkler
function cloud(p, x, y, w, light, dark) {
  for (let i = 0; i < 5; i++) {
    const cx = x + (i - 2) * w * 0.22;
    const r = w * (0.18 + 0.1 * (1 - Math.abs(i - 2) / 2));
    p.ellipse(cx, y + 2, r, r * 0.55, dark);
  }
  for (let i = 0; i < 5; i++) {
    const cx = x + (i - 2) * w * 0.22;
    const r = w * (0.18 + 0.1 * (1 - Math.abs(i - 2) / 2));
    p.ellipse(cx, y - 1, r * 0.92, r * 0.45, light);
  }
}

// ---------- Tempel für die Wahlbildschirme ----------

function column(p, x, w, top, bottom) {
  const marble = '#ece4d2';
  const shade = '#c9bea6';
  const dark = '#a89c84';
  // Schaft mit Rillen
  for (let i = 0; i < w; i++) {
    const t = i / w;
    let c = t < 0.25 ? '#faf6ea' : t < 0.7 ? marble : t < 0.88 ? shade : dark;
    if (i % 5 === 4) c = darken(c, 0.1); // Rillen
    p.rect(x + i, top + 14, 1, bottom - top - 24, c);
  }
  // Kapitell und Sockel
  p.rect(x - 6, top + 8, w + 12, 6, shade);
  p.rect(x - 6, top + 8, w + 12, 2, marble);
  p.rect(x - 9, top, w + 18, 8, marble);
  p.rect(x - 9, top + 6, w + 18, 2, shade);
  p.ellipse(x - 5, top + 11, 4, 3, marble); // Schnecken (Voluten)
  p.ellipse(x + w + 4, top + 11, 4, 3, marble);
  p.ellipse(x - 5, top + 11, 1.5, 1.5, dark);
  p.ellipse(x + w + 4, top + 11, 1.5, 1.5, dark);
  p.rect(x - 5, bottom - 10, w + 10, 4, marble);
  p.rect(x - 8, bottom - 6, w + 16, 6, shade);
  p.rect(x - 8, bottom - 6, w + 16, 1, marble);
}

function drawTemple(p) {
  // Himmel mit Wolken
  bandedGradient(p, 0, 290, [
    [0, '#5a9ad8'],
    [0.6, '#9ac8ec'],
    [1, '#f4e8c8'],
  ]);
  cloud(p, 200, 110, 120, '#ffffff', '#d8e4f0');
  cloud(p, 470, 80, 100, '#ffffff', '#d8e4f0');
  cloud(p, 330, 170, 160, '#ffffff', '#dce6f0');
  // Ferne Insel mit dem Olymp
  for (let x = 220; x < 420; x++) {
    const top = 250 - Math.max(0, 40 - Math.abs(x - 320) * 0.45) - (fbm(x * 0.05, 1, 2) - 0.5) * 8;
    for (let y = Math.floor(top); y < 262; y++) p.px(x, y, y < 222 ? '#e8eef4' : '#8aa0b8');
  }
  // Meer
  for (let y = 258; y < 290; y++) {
    for (let x = 0; x < W; x++) p.px(x, y, (x * 3 + y * 7) % 19 === 0 ? '#8ac4e0' : '#4a8ac0');
  }
  // Marmorboden mit Fugen
  for (let y = 290; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const n = fbm(x * 0.04, y * 0.08, 11);
      let c = n > 0.6 ? '#ddd3bc' : '#e8dfca';
      if (y === 290 || y === 291) c = '#b8ac94';
      if ((y - 290) % 18 === 0) c = '#c9bea6';
      if ((x + Math.floor((y - 290) / 18) * 24) % 48 === 0) c = '#c9bea6';
      p.px(x, y, c);
    }
  }
  // Säulen links und rechts
  for (const x of [8, 64]) column(p, x, 30, 36, 292);
  for (const x of [W - 38, W - 94]) column(p, x, 30, 36, 292);
  // Gebälk oben mit blauem Fries und goldenem Mäander
  p.rect(0, 0, W, 30, '#ece4d2');
  p.rect(0, 26, W, 4, '#c9bea6');
  p.rect(0, 8, W, 14, '#2c4f9e');
  for (let x = 0; x < W; x += 10) {
    // Mäander-Muster
    p.rect(x, 10, 8, 2, '#e9c25a');
    p.rect(x + 6, 10, 2, 8, '#e9c25a');
    p.rect(x + 2, 16, 6, 2, '#e9c25a');
    p.rect(x + 2, 13, 2, 4, '#e9c25a');
  }
  p.rect(0, 30, W, 6, 'rgba(0,0,0,0.15)'); // Schatten unter dem Gebälk
}

// Tafel aus Marmor mit Goldrand (für Helden- und Götterkarten)
function drawTablet(w, h) {
  return (p) => {
    p.rect(0, 0, w, h, '#b08a3a');
    p.rect(1, 1, w - 2, h - 2, '#e9c25a');
    p.rect(3, 3, w - 6, h - 6, '#8a6a2a');
    for (let y = 4; y < h - 4; y++) {
      for (let x = 4; x < w - 4; x++) {
        const n = fbm(x * 0.05, y * 0.05, 21);
        const vein = Math.abs(fbm(x * 0.03 + y * 0.02, y * 0.03, 22) - 0.5) < 0.006;
        p.px(x, y, vein ? '#e6dcc6' : n > 0.62 ? '#f1eadb' : '#f6f0e2');
      }
    }
    // Ecken-Verzierung
    for (const [x, y] of [
      [6, 6],
      [w - 9, 6],
      [6, h - 9],
      [w - 9, h - 9],
    ])
      p.rect(x, y, 3, 3, '#e9c25a');
  };
}

export function createScreenTextures(scene) {
  makeTexture(scene, 'bg-temple', W, H, drawTemple);
  makeTexture(scene, 'ui-tablet', 145, 285, drawTablet(145, 285)); // 290 × 570 Bildschirm-Pixel
}
