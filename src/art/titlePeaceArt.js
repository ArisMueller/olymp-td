import { makeTexture, hash, fbm } from './pixel.js';
import { RIFT, HOUSES, hillTop, ramp, dither, seg, cypress } from './titleArt.js';

// Das Titelbild nach dem Sieg über Hades (Wahl «Extras: T1»): der Morgen danach.
// Gleiche Landschaft wie das Feuerbild, aber der Erdspalt ist zu (eine Narbe, erstes Gras wächst),
// der Himmel ist hell mit Morgenrot, das Dorf ist wieder aufgebaut. Statt Rauch fliegen Möwen
// (in der TitleScene), und die Helden stehen in Farbe auf dem Hügel.

const W = 640;
const H = 360;

// Die Sonne geht hinter den Bergen auf (über der Narbe, links von den Knöpfen)
export const SUN = { x: 455, y: 152, r: 15 };
const sunLight = (x, y) => Math.max(0, 1 - Math.hypot(x - SUN.x, (y - SUN.y) * 1.6) / 300);

// ---------- Himmel: oben blau, zum Horizont Morgenrot ----------

const SKY = ['#3e5c8e', '#4c6c9c', '#5e7eaa', '#7490b6', '#8ea2c0', '#aab2c6', '#c6b8c4', '#dcb8b8', '#eab4a4', '#f4bc98', '#fac894', '#fdd8a0', '#ffe8b8'];
const CLOUD = ['#8a86a8', '#a894ac', '#c8a0ac', '#e4b0a8', '#f6c8a8', '#ffe0b8'];

function drawSky(p) {
  for (let y = 0; y < 215; y++) {
    for (let x = 0; x < W; x++) {
      const sun = sunLight(x, y);
      let v = (y / 215) * 0.78 + sun * 0.3;
      let c = ramp(SKY, v, x, y);
      // flache Wolken, von unten rosa angestrahlt
      const n = fbm(x * 0.008 + y * 0.002, y * 0.045, 61);
      if (n > 0.6 && y < 170) {
        const below = fbm(x * 0.008 + (y + 3) * 0.002, (y + 3) * 0.045, 61);
        let lit = 0.35 + (y / 170) * 0.35 + sun * 0.4 + (fbm(x * 0.05, y * 0.05, 62) - 0.5) * 0.3;
        if (below <= 0.6) lit += 0.3; // heller Saum unten
        c = ramp(CLOUD, lit, x, y);
      }
      // Sonne mit weichem Hof
      const sd = Math.hypot(x - SUN.x, y - SUN.y);
      if (sd < SUN.r) c = sd < SUN.r - 3 ? '#fffbe8' : '#fff0c0';
      else if (sd < SUN.r + 9 && (SUN.r + 9 - sd) / 9 > dither(x, y)) c = '#ffeab8';
      p.px(x, y, c);
    }
  }
  // ein paar ferne Vögel
  for (const [x, y] of [[180, 60], [190, 66], [204, 58], [390, 44], [398, 49]]) {
    p.px(x - 1, y - 1, '#4a4e6a');
    p.px(x, y, '#4a4e6a');
    p.px(x + 1, y - 1, '#4a4e6a');
  }
}

// ---------- Kleine Helfer ----------

// Fels: grau, die Seite zur Sonne heller
function rock(p, x, y, w, h) {
  for (let yy = Math.floor(y - h); yy <= y; yy++) {
    for (let xx = Math.floor(x - w); xx <= x + w; xx++) {
      const nx = (xx + 0.5 - x) / w;
      const ny = (yy + 0.5 - y) / h;
      if (nx * nx + ny * ny > 1) continue;
      const facing = nx * 0.6 - ny * 0.6 + (hash(xx, yy, 71) - 0.5) * 0.3;
      p.px(xx, yy, ramp(['#3e3a36', '#5a5650', '#7a746c', '#a09888', '#c8bea8'], 0.4 + facing * 0.45, xx, yy));
    }
  }
}

const MARBLE = ['#6a6458', '#8e877a', '#b4ac9c', '#d8d0c0', '#f0eadc'];

// Säule (oben abgebrochen), Marmor in der Morgensonne
function brokenColumn(p, x, base, w, h, seed) {
  for (let i = 0; i < w; i++) {
    const top = base - h + Math.floor(hash(i, seed, 72) * h * 0.25);
    const side = i / (w - 1);
    const groove = i % 2 === 1 && i < w - 1;
    p.rect(x + i, top, 1, base - top, ramp(MARBLE, 0.3 + side * 0.6 - (groove ? 0.15 : 0), x + i, top));
  }
  p.rect(x - 1, base - 2, w + 2, 2, '#8e877a');
}

function drum(p, x, y, w, h) {
  for (let i = 0; i < w; i++) p.rect(x + i, y - h, 1, h, ramp(MARBLE, 0.3 + (i / w) * 0.6, x + i, y));
  p.rect(x + w - 1, y - h, 1, h, '#6a6458');
}

// Baum mit Blätterkrone (Olivenbaum): Stamm und mehrere grüne Ballen, rechts von der Sonne beleuchtet
function leafyTree(p, x, y, h, seed) {
  const trunk = Math.max(1, Math.round(h / 12));
  seg(p, x, y, x + (hash(seed, 1, 80) - 0.5) * h * 0.2, y - h * 0.55, trunk, '#4a3a2a');
  const cx = x;
  const cy = y - h * 0.62;
  const r = h * 0.32;
  for (let k = 0; k < 7; k++) {
    const bx = cx + (hash(seed, k, 81) - 0.5) * r * 1.6;
    const by = cy + (hash(seed, k, 82) - 0.5) * r * 0.9;
    const br = r * (0.45 + hash(seed, k, 83) * 0.35);
    for (let yy = Math.floor(by - br); yy <= by + br; yy++) {
      for (let xx = Math.floor(bx - br); xx <= bx + br; xx++) {
        const nx = (xx + 0.5 - bx) / br;
        const ny = (yy + 0.5 - by) / (br * 0.8);
        if (nx * nx + ny * ny > 1) continue;
        const lit = 0.35 + nx * 0.3 - ny * 0.3 + (hash(xx, yy, 84 + seed) - 0.5) * 0.35;
        p.px(xx, yy, ramp(['#22381e', '#2e4a26', '#3e5e2e', '#567a38', '#7a9a4a', '#9aba5a'], lit, xx, yy));
      }
    }
  }
}

// Blume: ein Pixel Farbe auf einem grünen Stiel
function flower(p, x, y, c) {
  p.px(x, y, '#3e5a2a');
  p.px(x, y - 1, c);
}
const FLOWERS = ['#d84a3a', '#f0eee0', '#f0d050', '#c87ad0'];

// ---------- Ferne Berge, Meer, Ebene ----------

function drawDistance(p) {
  const farTop = (x) => 178 - fbm(x * 0.012, 1, 20) * 40 - Math.max(0, 1 - Math.abs(x - 560) / 120) * 25;
  const nearTop = (x) => 196 - fbm(x * 0.02, 2, 21) * 26;
  for (let x = 0; x < W; x++) {
    const far = farTop(x);
    const near = nearTop(x);
    // Hänge zur Sonne (rechts) sind heller
    const farFace = farTop(x - 1) - farTop(x + 1);
    const nearFace = nearTop(x - 1) - nearTop(x + 1);
    for (let y = Math.floor(far); y < 215; y++) {
      let c;
      if (y < near) {
        const gully = fbm(x * 0.25, y * 0.04, 26) - 0.5;
        c = ramp(['#6a6c8c', '#7c7c98', '#9490a8', '#b0a4b4', '#ccb4b4'], 0.4 - farFace * 0.3 + gully * 0.18 + sunLight(x, y) * 0.3 - (y - far) * 0.004, x, y);
      } else {
        const gully = fbm(x * 0.3, y * 0.06, 27) - 0.5;
        c = ramp(['#3e5444', '#4a6248', '#5a7250', '#6e8458', '#86965e'], 0.4 - nearFace * 0.3 + gully * 0.4 + sunLight(x, y) * 0.3, x, y);
      }
      p.px(x, y, c);
    }
    // Morgenlicht auf den Kämmen
    p.px(x, Math.floor(near), sunLight(x, near) > 0.3 ? '#c8c088' : '#9aa070');
    p.px(x, Math.floor(far), sunLight(x, far) > 0.4 ? '#f0c8a8' : '#b8a8b8');
  }
  // Tempelruine auf der nahen Bergkette
  const rx = 300;
  const rb = Math.floor(nearTop(rx + 10)) + 2;
  p.rect(rx - 2, rb - 2, 28, 2, '#a8a090');
  for (const [cx, ch] of [[0, 14], [6, 14], [12, 9], [18, 14], [24, 5]]) {
    p.rect(rx + cx, rb - 2 - ch, 2, ch, '#b8b0a0');
    p.rect(rx + cx + 1, rb - 2 - ch, 1, ch, '#e8e0d0');
  }
  p.rect(rx - 1, rb - 18, 22, 2, '#c8c0b0');
  p.rect(rx + 30, rb - 3, 6, 2, '#a8a090');

  // Meer links, glitzert im Morgenlicht
  for (let y = 206; y < 236; y++) {
    for (let x = 0; x < 230; x++) {
      const edge = 206 + Math.max(0, (x - 150) * 0.4);
      if (y < edge) continue;
      let c = ramp(['#2a5274', '#33628a', '#40749a', '#5a8eae', '#7aa6c0'], 0.85 - (y - 206) / 36, x, y);
      const len = 3 + (y - 206) * 0.3;
      const wave = (x + Math.floor(hash(0, y, 21) * 40)) % Math.floor(12 + len) < len && y % 3 === 0;
      if (wave) c = '#8ab8cc';
      const glint = (x + Math.floor(y * 3.1)) % 17 < 3 && hash(Math.floor(x / 5), y, 22) < 0.35;
      if (glint) c = y < 214 ? '#fff0c8' : '#d8e8f0';
      p.px(x, y, c);
    }
  }
  p.rect(0, 206, 150, 1, '#b8c8d0'); // Horizont

  // Ebene: Wiese, hinten im Dunst heller
  for (let y = 206; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const sea = y < 236 && x < 230 && y >= 206 + Math.max(0, (x - 150) * 0.4);
      if (sea) continue;
      const n = fbm(x * 0.04, y * 0.09, 23);
      const grain = (hash(x, y, 28) - 0.5) * 0.14;
      const haze = Math.max(0, 1 - (y - 206) / 40) * 0.25;
      p.px(x, y, ramp(['#3a5626', '#46642c', '#547432', '#64843a', '#7a9444', '#94a654'], 0.45 + (n - 0.5) * 0.35 + grain + haze + sunLight(x, y) * 0.15, x, y));
    }
  }
  // Weg vom Dorf nach rechts (heller Sand)
  for (let t = 0; t <= 1; t += 0.002) {
    const x = 200 + t * 440;
    const y = 216 + Math.sin(t * Math.PI) * 28 + t * 10;
    const w = 2 + Math.sin(t * Math.PI) * 4;
    for (let dx = -w; dx <= w; dx++) {
      const yy = Math.floor(y + dx * 0.3);
      p.px(x, yy, ramp(['#9a8460', '#ae9670', '#c2aa80', '#d6be92'], 0.5 + (hash(Math.floor(x), yy, 30) - 0.5) * 0.4, Math.floor(x), yy));
    }
  }
  // Steine und Blumen auf der Wiese
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(hash(i, 1, 73) * W);
    const y = Math.floor(214 + hash(i, 2, 73) * 90);
    if (x < 230 && y < 236) continue;
    if (Math.abs(x - RIFT.x) < RIFT.rx + 6 && Math.abs(y - RIFT.y) < RIFT.ry + 5) continue;
    const s = 0.6 + (y - 214) / 50;
    if (hash(i, 3, 73) < 0.6) rock(p, x, y, (1.5 + hash(i, 4, 73) * 3) * s, (1 + hash(i, 5, 73) * 2) * s);
  }
  for (let i = 0; i < 220; i++) {
    const x = Math.floor(hash(i, 1, 74) * W);
    const y = Math.floor(222 + hash(i, 2, 74) * 120);
    if (x < 230 && y < 236) continue;
    if (Math.abs(x - RIFT.x) < RIFT.rx && Math.abs(y - RIFT.y) < RIFT.ry + 2) continue;
    flower(p, x, y, FLOWERS[Math.floor(hash(i, 3, 74) * FLOWERS.length)]);
  }
  // Säulen des alten Heiligtums, in der Morgensonne
  brokenColumn(p, 382, 236, 4, 18, 1);
  brokenColumn(p, 394, 240, 4, 11, 2);
  drum(p, 402, 242, 6, 3);
  brokenColumn(p, 598, 238, 4, 15, 3);
  drum(p, 588, 241, 5, 3);
  brokenColumn(p, 560, 210, 2, 8, 4);
  brokenColumn(p, 568, 210, 2, 5, 5);
  // Olivenbäume auf der Ebene (wo vorher tote Bäume standen)
  for (const [x, y, h, seed] of [
    [262, 226, 20, 1],
    [606, 224, 16, 2],
    [345, 214, 11, 3],
    [628, 262, 28, 4],
    [430, 268, 24, 5],
  ]) leafyTree(p, x, y, h, seed);
}

// ---------- Die Narbe, wo der Erdspalt war ----------

function drawScar(p) {
  const { x: cx, y: cy, rx, ry } = RIFT;
  for (let y = cy - ry - 2; y < cy + ry + 3; y++) {
    for (let x = cx - rx - 6; x < cx + rx + 6; x++) {
      const jag = (fbm(x * 0.15, y * 0.3, 30) - 0.5) * 0.35;
      const d = Math.hypot((x - cx) / rx, (y - cy) / (ry * 0.6)) + jag;
      if (d > 1) continue;
      // frisch aufgeworfene Erde, am Rand mischt sich schon Gras hinein
      const grassy = d > 0.7 && (d - 0.7) / 0.3 > dither(x, y);
      if (grassy) continue;
      p.px(x, y, ramp(['#5a4030', '#6e5038', '#86643e', '#9a7848'], 0.4 + (fbm(x * 0.2, y * 0.4, 33) - 0.5) * 0.6 + (y < cy ? 0.15 : -0.1), x, y));
    }
  }
  // dunkle, gezackte Linie, wo die Erde zusammengewachsen ist
  let y = cy;
  for (let x = cx - rx + 10; x < cx + rx - 10; x++) {
    y += (hash(x, 1, 34) - 0.5) * 1.2;
    y = Math.max(cy - 3, Math.min(cy + 3, y));
    p.px(x, Math.floor(y), '#3a2a20');
    if (hash(x, 2, 34) < 0.3) p.px(x, Math.floor(y) + 1, '#4a3626');
  }
  // erste Grasbüschel in der Narbe
  for (let i = 0; i < 34; i++) {
    const x = Math.floor(cx - rx * 0.85 + hash(i, 1, 35) * rx * 1.7);
    const yy = Math.floor(cy - ry * 0.4 + hash(i, 2, 35) * ry * 0.8);
    const c = hash(i, 3, 35) < 0.5 ? '#6a9a3a' : '#8aba4a';
    p.px(x, yy, c);
    p.px(x - 1, yy - 1, c);
    p.px(x + 1, yy - 1, c);
    if (hash(i, 4, 35) < 0.4) p.px(x, yy - 2, '#a8d060');
  }
  // die Felsnadeln sind zu grauen Steinen geworden
  rock(p, cx - 58, cy + 3, 4, 3);
  rock(p, cx + 34, cy + 4, 5, 4);
}

// ---------- Das wieder aufgebaute Küstendorf ----------

function drawVillage(p) {
  // Küstenstreifen mit Mauer
  for (let x = 20; x < 230; x++) {
    const top = 212 - Math.sin(((x - 20) / 210) * Math.PI) * 6;
    const bottom = x < 210 ? 217 : 232;
    for (let y = Math.floor(top); y < bottom; y++) p.px(x, y, y < top + 1 ? '#c8b894' : ramp(['#7a6a52', '#8e7c60', '#a2906e'], 0.5 + (hash(x, y, 42) - 0.5) * 0.4, x, y));
    if (x % 6 === 0) p.px(x, Math.floor(top) + 4, '#6a5a44');
  }
  // Steg und Boote mit weissen Segeln
  p.rect(14, 213, 20, 1, '#8a6a48');
  for (let i = 0; i < 4; i++) p.rect(15 + i * 6, 214, 1, 3, '#5a4430');
  const boat = (x, y) => {
    p.rect(x, y, 12, 2, '#6a4a30');
    p.rect(x, y, 12, 1, '#a07a50');
    p.rect(x + 1, y + 2, 10, 1, '#4a3420');
    p.px(x - 1, y - 1, '#6a4a30');
    p.px(x + 12, y - 1, '#6a4a30');
    p.rect(x + 6, y - 10, 1, 10, '#5a4430');
    for (let r = 0; r < 7; r++) p.rect(x + 7, y - 9 + r, Math.ceil(r * 0.7), 1, r < 2 ? '#fbf8f0' : '#e8e2d4');
  };
  boat(40, 226);
  boat(120, 231);
  for (const [x, y, h] of [[50, 207, 14], [88, 205, 16], [126, 206, 12], [182, 210, 13]]) cypress(p, x, y, h, '#2a4a2a', '#4e7a3a');
  // Tempel auf der Anhöhe, wieder ganz
  const tx = 92;
  const ty = 203;
  p.rect(tx - 1, ty - 2, 18, 2, '#c8c0b0');
  for (let i = 0; i < 5; i++) {
    p.rect(tx + i * 4, ty - 12, 2, 10, '#d8d0c0');
    p.px(tx + i * 4 + 1, ty - 12, '#fbf8f0');
    p.rect(tx + i * 4 + 1, ty - 11, 1, 9, '#f0eadc');
  }
  p.rect(tx - 1, ty - 14, 18, 2, '#e8e2d4');
  for (let r = 0; r < 5; r++) p.rect(tx + r * 1.6, ty - 15 - r, 16 - r * 3.2, 1, r === 0 ? '#c8a050' : '#e8e2d4');
  // Häuser: weisse Wände, Ziegeldächer, blaue Türen und Fensterläden
  for (const [x, y, w] of HOUSES) {
    const h = 7 + (w % 3);
    for (let i = 0; i < w; i++) p.rect(x + i, y - h, 1, h, ramp(['#b8b0a0', '#d0c8b8', '#e8e2d4', '#fbf8f0'], 0.25 + (i / w) * 0.75, x + i, y));
    p.rect(x - 1, y - h - 2, w + 2, 2, '#b85a34');
    for (let i = 0; i < w + 2; i += 2) p.px(x - 1 + i, y - h - 1, '#8a3e24');
    p.rect(x + Math.floor(w / 2), y - 3, 2, 3, '#3a5a8a');
    p.rect(x + 2, y - h + 2, 2, 2, '#3a5a8a');
    if (w > 11) p.rect(x + w - 4, y - h + 2, 2, 2, '#3a5a8a');
  }
}

// ---------- Der Hügel vorne, grün und mit Blumen ----------

function drawHill(p) {
  for (let x = 0; x < W; x++) {
    const top = hillTop(x);
    if (top >= H) continue;
    const slope = hillTop(x + 1) - hillTop(x - 1);
    for (let y = Math.floor(top); y < H; y++) {
      const depth = y - top;
      let c = ramp(['#1e2e18', '#26381e', '#2e4424', '#3a522a', '#4a6430', '#5e7a38'], 0.75 - depth / 110 + (fbm(x * 0.06, y * 0.08, 50) - 0.5) * 0.4 + Math.max(0, slope) * 0.25 * Math.max(0, 1 - depth / 30), x, y);
      if (depth < 1) c = '#a8c860'; // Sonnensaum auf dem Kamm
      else if (depth < 2.2) c = '#7a9a48';
      p.px(x, y, c);
    }
  }
  // Felsbrocken im Hang
  for (const [x, dy, w, h] of [[60, 14, 9, 5], [150, 22, 12, 6], [330, 8, 7, 4], [400, 6, 6, 3], [210, 40, 10, 5], [30, 50, 14, 7]]) {
    rock(p, x, Math.floor(hillTop(x)) + dy, w, h);
  }
  // Grashalme und Blumen auf dem Kamm
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(hash(i, 1, 51) * 470);
    const y = Math.floor(hillTop(x));
    const h = 2 + Math.floor(hash(i, 2, 51) * 4);
    const lean = hash(i, 3, 51) < 0.5 ? 0 : 1;
    p.rect(x, y - h, 1, h, '#4a6a2e');
    p.px(x + lean, y - h - 1, '#8aaa4a');
  }
  for (let i = 0; i < 80; i++) {
    const x = Math.floor(hash(i, 1, 52) * 470);
    const y = Math.floor(hillTop(x) + 4 + hash(i, 2, 52) * 80);
    if (y >= H - 1) continue;
    flower(p, x, y, FLOWERS[Math.floor(hash(i, 3, 52) * FLOWERS.length)]);
  }
  // Die gebrochene Säule bleibt als Erinnerung
  brokenColumn(p, 352, Math.floor(hillTop(354)) + 2, 5, 12, 6);
  drum(p, 362, Math.floor(hillTop(366)) + 1, 6, 4);
  // grosser Olivenbaum links auf dem Hügel
  leafyTree(p, 92, Math.floor(hillTop(92)) + 2, 50, 9);
  // Felsen rechts unten als Rahmen
  for (let x = 470; x < W; x++) {
    const top = 338 - Math.max(0, (x - 470) * 0.25) + (fbm(x * 0.1, 3, 52) - 0.5) * 6;
    for (let y = Math.floor(top); y < H; y++) {
      const crack = Math.abs(fbm(x * 0.08, y * 0.2, 54) - 0.5) < 0.03;
      p.px(x, y, y - top < 1 ? '#a09888' : y - top < 2 ? '#6a645c' : crack ? '#2e2a26' : '#46423c');
    }
  }
}

function drawPeace(p) {
  drawSky(p);
  drawDistance(p);
  drawScar(p);
  drawVillage(p);
  drawHill(p);
}

// Möwe im Flug (zwei Bilder: Flügel oben und unten)
function drawGull(p, up) {
  const wing = up ? [[0, 0], [1, 1], [2, 2], [3, 2]] : [[0, 3], [1, 3], [2, 2], [3, 2]];
  for (const [x, y] of wing) {
    p.px(x, y, '#f4f4f0');
    p.px(10 - x, y, '#f4f4f0');
  }
  p.px(0, up ? 0 : 3, '#5a5a60'); // dunkle Flügelspitzen
  p.px(10, up ? 0 : 3, '#5a5a60');
  p.rect(4, 2, 3, 2, '#ffffff'); // Körper
  p.px(7, 2, '#f0b040'); // Schnabel
}

// Goldener Lorbeerzweig (Wahl «Extras: D2»): ein Bogen mit Blättern, der den Titel links umfasst.
// Rechts wird er gespiegelt.
function drawLaurel(p) {
  const cx = 46;
  const cy = 48;
  const R = 32;
  const DARK = '#6a3a0a';
  const GOLD = ['#a8641a', '#d08e26', '#f0b838', '#ffdf80'];
  // Stiel: vom unteren Ende (rechts unten) um die linke Seite herum nach oben
  const a0 = Math.PI * 0.42;
  const a1 = Math.PI * 1.5;
  for (let a = a0; a <= a1; a += 0.01) p.px(cx + Math.cos(a) * R, cy + Math.sin(a) * R, DARK);
  // Blätter: paarweise, nach aussen und nach innen, zur Spitze hin kleiner
  const leaf = (x, y, ang, len, wid) => {
    for (let t = 0; t <= 1; t += 0.04) {
      const half = Math.sin(Math.PI * t) * wid;
      const lx = x + Math.cos(ang) * len * t;
      const ly = y + Math.sin(ang) * len * t;
      for (let s = -half; s <= half; s += 0.5) {
        const px = lx - Math.sin(ang) * s;
        const py = ly + Math.cos(ang) * s;
        const edge = Math.abs(s) > half - 0.7;
        p.px(px, py, edge ? DARK : ramp(GOLD, 0.35 + (s / (half || 1)) * 0.3 + t * 0.3, Math.floor(px), Math.floor(py)));
      }
    }
  };
  const steps = 11;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const a = a0 + (a1 - a0) * (0.04 + t * 0.92);
    const x = cx + Math.cos(a) * R;
    const y = cy + Math.sin(a) * R;
    const along = a + Math.PI / 2; // Richtung des Stiels (zur Spitze)
    const size = 1 - t * 0.3;
    leaf(x, y, along - 0.9, 12 * size, 3.2 * size); // nach aussen
    leaf(x, y, along + 0.75, 10 * size, 2.8 * size); // nach innen
  }
  // Spitze oben
  leaf(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R, a1 + Math.PI / 2, 10, 2.6);
  // Beeren
  for (const t of [0.2, 0.5, 0.8]) {
    const a = a0 + (a1 - a0) * t;
    p.px(cx + Math.cos(a) * (R - 3) + 0.5, cy + Math.sin(a) * (R - 3), '#fff0a0');
  }
}

export function createPeaceTextures(scene) {
  makeTexture(scene, 'bg-title-peace', W, H, drawPeace);
  makeTexture(scene, 'title-gull-0', 11, 4, (p) => drawGull(p, true));
  makeTexture(scene, 'title-gull-1', 11, 4, (p) => drawGull(p, false));
  makeTexture(scene, 'title-laurel', 84, 98, drawLaurel);
}
