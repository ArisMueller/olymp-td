import { makeTexture, OUTLINE, lighten, darken } from './pixel.js';

// Nur Skizzen zum Auswählen (?gallery=kaserne): drei Ideen für eine flachere Kaserne.
// Gleiche Grösse wie die Türme (36 × 46, Boden bei y 40), aber viel niedriger.

const WOOD = { light: '#b07a44', mid: '#8a5a2e', dark: '#5e3c1e' };
const RED = '#c0392b';

function shadow(p) {
  p.ellipse(18, 40, 17, 4, 'rgba(0,0,0,0.25)');
}

function flag(p, x, top, c = RED) {
  p.rect(x, top, 1, 40 - top - 6, WOOD.dark);
  p.rect(x + 1, top + 1, 6, 4, c);
  p.rect(x + 1, top + 5, 4, 1, c);
  p.rect(x + 1, top + 1, 6, 1, lighten(c, 0.3));
}

function shield(p, x, y) {
  p.ellipse(x, y, 2.5, 2.5, '#c9a227');
  p.px(x - 1, y - 1, '#f0d77a');
  p.px(x, y, '#8a1a24');
}

// A: Übungsplatz mit Palisade, Unterstand, Waffenständer und Strohpuppe
function sketchYard(p) {
  shadow(p);
  // Sandplatz
  p.ellipse(18, 33, 16, 7, '#d9c08a');
  p.ellipse(18, 32, 14, 5, '#e6d2a0');
  // Palisade hinten (spitze Pfähle)
  for (let x = 2; x < 34; x += 2) {
    const y = 25 + Math.round(Math.abs(x - 18) / 4);
    p.rect(x, y, 2, 7, x % 4 ? WOOD.mid : WOOD.light);
    p.px(x, y - 1, WOOD.mid);
    p.rect(x + 1, y, 1, 7, WOOD.dark);
  }
  p.rect(2, 29, 32, 1, WOOD.dark); // Querbalken
  // Unterstand links: Schrägdach auf zwei Pfosten
  p.rect(4, 26, 1, 9, WOOD.dark);
  p.rect(12, 28, 1, 7, WOOD.dark);
  for (let i = 0; i < 4; i++) p.rect(3 + i, 24 + i, 11, 1, i % 2 ? '#a8432e' : RED);
  p.rect(5, 30, 7, 5, '#4a3424');
  shield(p, 8, 32);
  // Waffenständer mit Speeren
  p.rect(16, 31, 8, 1, WOOD.dark);
  for (let x = 17; x < 24; x += 2) {
    p.rect(x, 22, 1, 13, WOOD.mid);
    p.rect(x, 20, 1, 2, '#cfd4dc');
  }
  // Strohpuppe zum Üben
  p.rect(29, 28, 1, 8, WOOD.dark);
  p.rect(26, 29, 7, 1, WOOD.mid);
  p.ellipse(29.5, 26, 2.5, 2.5, '#e2c35a');
  p.ellipse(29.5, 31, 2, 3, '#d4b24a');
  p.px(29, 31, RED);
  flag(p, 33, 14);
}

// B: kleine Festung: niedriges dunkles Steinhaus mit Zinnen statt Dach
function sketchFort(p) {
  shadow(p);
  const stone = '#9a917c';
  const light = '#b8ae98';
  const dark = '#6e6656';
  // Dach (flach, von oben sichtbar) und rechte Seite
  for (let i = 1; i <= 4; i++) {
    p.rect(4 + Math.floor(i / 2), 26 - i, 26, 1, '#857c68');
    p.rect(29 + Math.floor(i / 2), 26 - i + 1, 1, 14, dark);
  }
  // Vorderwand mit Steinfugen
  p.rect(4, 26, 26, 13, stone);
  p.rect(4, 26, 2, 13, light);
  for (let y = 28; y < 39; y += 3) {
    p.rect(4, y, 26, 1, dark);
    for (let x = 6 + ((y / 3) % 2) * 3; x < 30; x += 6) p.rect(x, y - 2, 1, 2, dark);
  }
  // Zinnen vorne und hinten
  for (let x = 4; x < 30; x += 4) {
    p.rect(x, 23, 2, 3, light);
    p.rect(x + 2, 19, 2, 2, stone);
  }
  // Tor mit Bronzebeschlag
  p.rect(14, 30, 7, 9, '#3a2416');
  p.rect(15, 29, 5, 1, '#3a2416');
  p.rect(14, 33, 7, 1, '#b08a3a');
  // Schilde an der Wand
  shield(p, 9, 32);
  shield(p, 25, 32);
  // rotes Banner
  p.rect(16, 26, 3, 3, RED);
  flag(p, 31, 8);
}

// C: Lager aus roten Kriegszelten mit Lagerfeuer
function tent(p, cx, base, w, h) {
  for (let y = 0; y < h; y++) {
    const half = Math.round(((y + 1) / h) * w);
    p.rect(cx - half, base - h + y, half, 1, y % 3 === 0 ? '#e05a46' : RED);
    p.rect(cx, base - h + y, half, 1, y % 3 === 0 ? '#a8432e' : '#8e2a1e');
  }
  // weisse Streifen und Eingang
  p.line(cx - Math.round(w / 2), base - 1, cx, base - h, '#f4f1ea');
  p.rect(cx - 1, base - 5, 3, 5, '#2a1a10');
  p.rect(cx, base - h - 3, 1, 3, WOOD.dark);
  p.rect(cx + 1, base - h - 3, 3, 2, '#e9c25a');
}

function sketchCamp(p) {
  shadow(p);
  p.ellipse(18, 35, 16, 5, '#b8a074');
  tent(p, 10, 34, 8, 11);
  tent(p, 25, 36, 9, 13);
  // Lagerfeuer vorne
  p.rect(15, 37, 6, 1, WOOD.dark);
  p.line(15, 38, 20, 36, WOOD.mid);
  p.ellipse(18, 35, 2, 2.5, '#f39c12');
  p.ellipse(18, 35.5, 1, 1.5, '#ffe08a');
  // Speere angelehnt
  p.line(3, 37, 6, 24, WOOD.mid);
  p.px(6, 23, '#cfd4dc');
  shield(p, 4, 34);
}

export function createBarracksSketches(scene) {
  const opts = { outline: OUTLINE };
  makeTexture(scene, 'sketch-yard', 36, 46, sketchYard, opts);
  makeTexture(scene, 'sketch-fort', 36, 46, sketchFort, opts);
  makeTexture(scene, 'sketch-camp', 36, 46, sketchCamp, opts);
}
