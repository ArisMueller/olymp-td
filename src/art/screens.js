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

// ---------- Titelbild: Abend am Küstendorf, der Olymp in den Wolken ----------

function drawTitle(p) {
  // Himmel: oben dunkles Violett, unten glühendes Orange
  bandedGradient(p, 0, 240, [
    [0, '#1e1438'],
    [0.45, '#5a2a5e'],
    [0.75, '#c0504e'],
    [1, '#f4a450'],
  ]);
  // Sterne ganz oben
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(hash(i, 1, 7) * W);
    const y = Math.floor(hash(i, 2, 7) * 70);
    p.px(x, y, hash(i, 3, 7) < 0.3 ? '#ffffff' : '#b8a8d8');
  }
  // Sonne tief über dem Meer mit Lichtkranz
  p.ellipse(150, 214, 40, 30, '#e88a4e');
  p.ellipse(150, 214, 30, 23, '#f4a860');
  p.ellipse(150, 212, 19, 19, '#ffd88a');
  p.ellipse(150, 211, 15, 15, '#fff0c0');

  // Der Olymp: hoher Berg rechts der Mitte, links vom Abendlicht angestrahlt
  const peakX = 430;
  const peakY = 36;
  for (let x = 0; x < 640; x++) {
    const d = Math.abs(x - peakX);
    const slope = x < peakX ? 0.95 : 0.85;
    let top = peakY + d * slope + (fbm(x * 0.05, 1, 3) - 0.5) * 18;
    top = Math.max(peakY, top);
    if (top >= 250) continue; // hier ist kein Berg mehr
    for (let y = Math.floor(top); y < 250; y++) {
      const lit = x < peakX - (y - peakY) * 0.15;
      let c = lit ? '#9a6a8a' : '#5a3a62';
      if (y < 95 + (fbm(x * 0.08, 2, 4) - 0.5) * 20) c = lit ? '#ffe0e0' : '#c8a8c8'; // Schnee
      if (!lit && (x + y) % 7 === 0 && y > 100) c = '#4a3052';
      p.px(x, y, c);
    }
  }
  // Goldener Tempel auf dem Gipfel, leuchtend
  p.ellipse(peakX, 30, 22, 12, 'rgba(255,220,120,0.35)');
  p.rect(peakX - 12, 30, 24, 2, '#e9c25a');
  for (let i = 0; i < 5; i++) p.rect(peakX - 11 + i * 5, 22, 2, 8, '#fff0b0');
  p.rect(peakX - 13, 19, 26, 3, '#e9c25a');
  for (let y = 0; y < 5; y++) p.rect(peakX - 12 + y * 2, 14 + y, 24 - y * 4, 1, '#f4d87a');

  // Wolkenbänder um den Berg
  cloud(p, 330, 120, 110, '#f0a0a8', '#a85a7a');
  cloud(p, 520, 110, 130, '#f0a0a8', '#a85a7a');
  cloud(p, 430, 150, 150, '#e88a90', '#8a4a6a');
  cloud(p, 90, 70, 90, '#c8708a', '#7a3a62');
  cloud(p, 250, 50, 70, '#a8587a', '#6a3058');

  // Meer links mit Glitzern der Sonne
  for (let y = 236; y < 290; y++) {
    for (let x = 0; x < 400; x++) {
      const t = (y - 236) / 54;
      let c = mix('#7a4a7a', '#2a2a5a', t);
      const glint = Math.abs(x - 150) < 30 - t * 10 && (x * 3 + y * 7) % 11 < 2;
      if (glint) c = '#ffd88a';
      else if ((x + y * 5) % 23 === 0) c = lighten(c, 0.15);
      p.px(x, y, c);
    }
  }
  // Ferne Hügel
  for (let x = 0; x < W; x++) {
    // links tiefer (dort liegt das Meer), sanfter Übergang
    const sea = Math.max(0, Math.min(1, (390 - x) / 90));
    const top = 238 + Math.sin(x * 0.02) * 6 + (fbm(x * 0.03, 5, 6) - 0.5) * 14 + sea * 20;
    for (let y = Math.floor(top); y < 270; y++) p.px(x, y, (x + y) % 9 === 0 ? '#3e2a52' : '#4a3460');
  }
  // Das Küstendorf: weisse Häuser im Abendlicht
  for (let i = 0; i < 9; i++) {
    const x = 210 + i * 13 + Math.floor(hash(i, 4, 7) * 6);
    const y = 254 + Math.floor(hash(i, 5, 7) * 8);
    p.rect(x, y, 8, 6, '#f4d8b8');
    p.rect(x + 6, y, 2, 6, '#c89a8a');
    p.rect(x - 1, y - 2, 10, 2, '#c0604a');
    p.px(x + 2, y + 2, '#ffd060'); // erleuchtetes Fenster
  }
  // Tal (Mittelgrund) mit Weg, auf dem die Armee marschiert
  for (let x = 0; x < W; x++) {
    const top = 262 + Math.sin(x * 0.013 + 1) * 5;
    for (let y = Math.floor(top); y < H; y++) {
      const n = fbm(x * 0.06, y * 0.06, 8);
      p.px(x, y, n > 0.55 ? '#3a4a2e' : '#33422a');
    }
  }
  // Weg: von rechts hinten nach links vorne
  for (let t = 0; t < 1; t += 0.002) {
    const x = 640 - t * 300;
    const y = 268 + t * 40 + Math.sin(t * 6) * 4;
    const w = 4 + t * 10;
    p.rect(x - w, y, w * 2, 2, t * 300 % 7 < 1 ? '#6a5040' : '#7a5a44');
  }
  // Vorderer Hügel, auf dem die Helden stehen (oben vom Abendlicht gesäumt)
  for (let x = 0; x < W; x++) {
    const d = (x - 250) / 330;
    if (Math.abs(d) >= 1) continue;
    const top = 400 - Math.sqrt(1 - d * d) * 98 + (fbm(x * 0.05, 9, 9) - 0.5) * 4;
    for (let y = Math.floor(top); y < H; y++) {
      let c = '#24321c';
      if (y - top < 2) c = '#7a8a3a';
      else if (y - top < 4) c = '#4a5a2a';
      else if ((x * 7 + y * 3) % 17 === 0) c = '#2e3e22';
      p.px(x, y, c);
    }
  }
  // Gras-Büschel auf dem Hügel
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(hash(i, 6, 7) * 560) + 20;
    const d = (x - 250) / 330;
    const top = 400 - Math.sqrt(1 - d * d) * 98;
    const y = Math.floor(top + 4 + hash(i, 7, 7) * 40);
    p.px(x, y, '#5a6a32');
    p.px(x + 1, y - 1, '#5a6a32');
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
  makeTexture(scene, 'bg-title', W, H, drawTitle);
  makeTexture(scene, 'bg-temple', W, H, drawTemple);
  makeTexture(scene, 'ui-tablet', 145, 285, drawTablet(145, 285)); // 290 × 570 Bildschirm-Pixel
}
