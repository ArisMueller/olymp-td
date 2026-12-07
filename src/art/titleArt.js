import { makeTexture, hash, fbm } from './pixel.js';

// Das Titelbild von «Yanndalf's Revenge» (640 × 360 Kunst-Pixel, 2-fach vergrössert):
// Die Unterwelt hat sich geöffnet. Aus einem glühenden Erdspalt strömen ihre Scharen,
// das Küstendorf brennt, der Himmel ist rot vor Rauch. Vorne auf dem Hügel stehen
// die Helden (werden in der TitleScene als schwarze Umrisse dazugesetzt).

const W = 640;
const H = 360;

// Wo der Erdspalt liegt und wo die Helden stehen (auch für die TitleScene)
export const RIFT = { x: 490, y: 222, rx: 96, ry: 11 };
export function hillTop(x) {
  const d = (x - 250) / 120;
  return 258 + d * d * 22 + (fbm(x * 0.08, 2, 90) - 0.5) * 4;
}

// 4 × 4-Raster für weiche Übergänge zwischen zwei Farben (klassische Pixel-Kunst-Technik)
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const dither = (x, y) => (BAYER[y & 3][x & 3] + 0.5) / 16;

// Wählt aus einer Farbreihe (dunkel → hell) die passende Farbe für den Wert v (0 … 1), gerastert
function ramp(colors, v, x, y) {
  const s = Math.max(0, Math.min(0.9999, v)) * (colors.length - 1);
  const i = Math.floor(s);
  return s - i > dither(x, y) ? colors[Math.min(i + 1, colors.length - 1)] : colors[i];
}

// Wie hell das Höllenglühen an der Stelle x/y ist (0 … 1)
function riftLight(x, y) {
  return Math.max(0, 1 - Math.hypot(x - RIFT.x, (y - RIFT.y) * 2.2) / 240);
}

// ---------- Himmel: rot vor Rauch und Feuer ----------

const SKY = ['#0c0305', '#16060a', '#22080c', '#320b0f', '#460f12', '#5e1614', '#781e16', '#942a18', '#b03c1a', '#ca561e', '#e07626', '#f09a34'];
const SMOKE = ['#0e0507', '#1a090b', '#2a0e0f', '#3e1412', '#5a1e14', '#7a2c18'];

const MOON = { x: 586, y: 46, r: 17 };
const smokeAt = (x, y) => fbm(x * 0.01 + y * 0.004, y * 0.03, 3);
function columnAt(x, y) {
  const colX = RIFT.x - (RIFT.y - y) * 0.55 + Math.sin(y * 0.05) * 6;
  const colW = 18 + (RIFT.y - y) * 0.45;
  return Math.abs(x - colX) / colW + (fbm(x * 0.03, y * 0.03, 4) - 0.5) * 0.9;
}

function drawSky(p) {
  for (let y = 0; y < 215; y++) {
    for (let x = 0; x < W; x++) {
      const glow = Math.max(0, 1 - Math.hypot(x - RIFT.x, (y - RIFT.y) * 1.4) / 330) * 0.45;
      let v = (y / 215) * 0.75 + glow;
      // Rauchschwaden quer über den Himmel, ihre Unterkante vom Feuer beleuchtet
      const n = smokeAt(x, y);
      const below = smokeAt(x, y + 3);
      v -= Math.max(0, n - 0.48) * 1.1;
      if (n > 0.55 && below <= 0.55) v += 0.08 + glow * 0.35;
      let c = ramp(SKY, v, x, y);
      // Blutmond, halb hinter dem Rauch
      const md = Math.hypot(x - MOON.x, y - MOON.y);
      if (md < MOON.r && n < 0.56) {
        const crater = fbm(x * 0.25, y * 0.25, 7) > 0.6;
        const edge = (x - MOON.x) / MOON.r; // links dunkler
        c = ramp(['#7a2418', '#b0401e', '#d8642a', '#f09048'], 0.75 + edge * 0.25 - (crater ? 0.3 : 0) - (md / MOON.r) * 0.2, x, y);
      } else if (md < MOON.r + 6 && n < 0.5 && (MOON.r + 6 - md) / 6 > dither(x, y) + 0.3) c = '#6a1e16';
      // Rauchsäule, die aus dem Spalt aufsteigt und nach links weht
      const inCol = columnAt(x, y);
      if (inCol < 0.8) {
        // von unten und von der Seite zum Spalt vom Feuer beleuchtet, oben dunkel
        let lit = (y / 215) * 0.7 + (fbm(x * 0.05, y * 0.05, 5) - 0.5) * 0.5 + glow * 0.6;
        if (inCol > 0.68) lit += 0.25; // heller Saum
        c = ramp(SMOKE, lit, x, y);
      }
      p.px(x, y, c);
    }
  }
  // Funken in der Luft
  for (let i = 0; i < 120; i++) {
    const x = Math.floor(RIFT.x - 220 + hash(i, 1, 9) * 440);
    const y = Math.floor(20 + hash(i, 2, 9) * 190);
    p.px(x, y, hash(i, 3, 9) < 0.3 ? '#ffe08a' : '#f07a2a');
  }
}

// ---------- Kleine Zeichen-Helfer für die Landschaft ----------

// Linie mit Dicke w
function seg(p, x0, y0, x1, y1, w, c) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    p.rect(x0 + (x1 - x0) * t - w / 2, y0 + (y1 - y0) * t, Math.max(1, w), 1, c);
  }
}

// Toter Baum als Umriss: Stamm mit verzweigten Ästen, rechts (zum Spalt) ein glühender Saum
function deadTree(p, x, y, h, seed, rim) {
  const grow = (bx, by, a, len, w, depth, k) => {
    const ex = bx + Math.cos(a) * len;
    const ey = by + Math.sin(a) * len;
    seg(p, bx + 0.6, by, ex + 0.6, ey, w, rim);
    seg(p, bx, by, ex, ey, w, '#0a0304');
    if (depth <= 0) return;
    const spread = 0.35 + hash(k, depth, seed) * 0.45;
    grow(ex, ey, a - spread, len * (0.62 + hash(k, 1, seed) * 0.15), w * 0.65, depth - 1, k * 2 + 1);
    grow(ex, ey, a + spread * 0.8, len * (0.55 + hash(k, 2, seed) * 0.15), w * 0.65, depth - 1, k * 2 + 2);
  };
  grow(x, y, -Math.PI / 2 + (hash(seed, 0, 70) - 0.5) * 0.3, h * 0.45, Math.max(1, h / 12), 4, 1);
}

// Fels: halbe Ellipse, dunkel, die Seite zum Spalt hin glühend beleuchtet
function rock(p, x, y, w, h, light) {
  const toRift = Math.sign(RIFT.x - x) || 1;
  for (let yy = Math.floor(y - h); yy <= y; yy++) {
    for (let xx = Math.floor(x - w); xx <= x + w; xx++) {
      const nx = (xx + 0.5 - x) / w;
      const ny = (yy + 0.5 - y) / h;
      if (nx * nx + ny * ny > 1) continue;
      const facing = nx * toRift * 0.7 - ny * 0.5 + (hash(xx, yy, 71) - 0.5) * 0.3;
      p.px(xx, yy, ramp(['#0e0405', '#1c0908', '#3a120c', '#7a2c14', '#c0541e'], 0.25 + facing * 0.55 * (0.3 + light), xx, yy));
    }
  }
}

// Säule (stehend, oben abgebrochen): x = linke Kante, base = Boden
function brokenColumn(p, x, base, w, h, light, seed) {
  for (let i = 0; i < w; i++) {
    const top = base - h + Math.floor(hash(i, seed, 72) * h * 0.25);
    const side = i / (w - 1); // 0 links, 1 rechts
    const lit = x < RIFT.x ? side : 1 - side;
    const groove = i % 2 === 1 && i < w - 1;
    p.rect(x + i, top, 1, base - top, ramp(['#1a0807', '#3a140e', '#6a2a18', '#a84e2a', '#d87a3e'], 0.15 + lit * 0.5 * (0.35 + Math.min(0.5, light)) - (groove ? 0.12 : 0), x + i, top));
  }
  p.rect(x - 1, base - 2, w + 2, 2, '#2a0e0a'); // Sockel
}

// Liegende Säulentrommel
function drum(p, x, y, w, h, light) {
  for (let i = 0; i < w; i++) p.rect(x + i, y - h, 1, h, i === w - 1 ? '#0e0405' : ramp(['#2a0e0a', '#5a2214', '#9a4626'], light * 1.4 - i / w * 0.3, x + i, y));
  p.rect(x + w - 1, y - h, 1, h, '#a84e2a');
}

// ---------- Ferne Berge, Meer, Ebene ----------

function drawDistance(p) {
  const farTop = (x) => 178 - fbm(x * 0.012, 1, 20) * 40 - Math.max(0, 1 - Math.abs(x - 560) / 120) * 25;
  const nearTop = (x) => 196 - fbm(x * 0.02, 2, 21) * 26;
  for (let x = 0; x < W; x++) {
    const far = farTop(x);
    const near = nearTop(x);
    // Hänge, die zum Spalt zeigen, sind heller; dazu senkrechte Rinnen
    const farFace = Math.sign(RIFT.x - x) * (farTop(x - 1) - farTop(x + 1));
    const nearFace = Math.sign(RIFT.x - x) * (nearTop(x - 1) - nearTop(x + 1));
    for (let y = Math.floor(far); y < 215; y++) {
      let c;
      if (y < near) {
        const gully = fbm(x * 0.25, y * 0.04, 26) - 0.5;
        c = ramp(['#22090c', '#2e0c0f', '#3e1112', '#561a14'], 0.35 + farFace * 0.25 + gully * 0.5 + riftLight(x, y) * 0.5 - (y - far) * 0.004, x, y);
      } else {
        const gully = fbm(x * 0.3, y * 0.06, 27) - 0.5;
        c = ramp(['#12050a', '#1a0709', '#26090b', '#3e1210'], 0.35 + nearFace * 0.3 + gully * 0.4 + riftLight(x, y) * 0.6, x, y);
      }
      p.px(x, y, c);
    }
    // vom Glühen beleuchtete Kanten
    if (Math.abs(x - RIFT.x) < 230) p.px(x, Math.floor(near), riftLight(x, near) > 0.15 ? '#8a3018' : '#5a1e14');
    if (Math.abs(x - RIFT.x) < 160 && farFace > 0) p.px(x, Math.floor(far), '#4e1a14');
  }
  // Tempelruine auf der nahen Bergkette
  const rx = 300;
  const rb = Math.floor(nearTop(rx + 10)) + 2;
  p.rect(rx - 2, rb - 2, 28, 2, '#1a0709');
  for (const [cx, ch] of [[0, 14], [6, 14], [12, 9], [18, 14], [24, 5]]) {
    p.rect(rx + cx, rb - 2 - ch, 2, ch, '#1a0709');
    p.px(rx + cx + 1, rb - 2 - ch, '#6a2216');
  }
  p.rect(rx - 1, rb - 18, 22, 2, '#1a0709'); // Rest des Gebälks
  p.rect(rx + 30, rb - 3, 6, 2, '#1a0709'); // heruntergefallenes Stück

  // Meer links, spiegelt das Feuer
  for (let y = 206; y < 236; y++) {
    for (let x = 0; x < 230; x++) {
      const edge = 206 + Math.max(0, (x - 150) * 0.4);
      if (y < edge) continue;
      let c = ramp(['#12060a', '#1e0a0e', '#2e1012', '#441814'], 1 - (y - 206) / 30, x, y);
      // Wellen: kurze helle Striche, vorne länger
      const len = 3 + (y - 206) * 0.3;
      const wave = (x + Math.floor(hash(0, y, 21) * 40)) % Math.floor(12 + len) < len && y % 3 === 0;
      if (wave) c = '#4a1a16';
      const glint = (x + Math.floor(y * 3.1)) % 17 < 3 && hash(Math.floor(x / 5), y, 22) < 0.5;
      if (glint) c = x > 30 && x < 200 ? (y < 216 ? '#ffb040' : '#e06a26') : '#5a1e16'; // Spiegelung der brennenden Häuser
      p.px(x, y, c);
    }
  }
  p.rect(0, 206, 150, 1, '#3a1412'); // Horizont

  // Ebene: dunkle Erde, rund um den Spalt rot beleuchtet, mit verbrannten Flecken
  for (let y = 206; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const sea = y < 236 && x < 230 && y >= 206 + Math.max(0, (x - 150) * 0.4);
      if (sea) continue;
      const n = fbm(x * 0.04, y * 0.09, 23);
      const grain = (hash(x, y, 28) - 0.5) * 0.12;
      const burnt = fbm(x * 0.02, y * 0.05, 29) > 0.62 ? -0.15 : 0;
      p.px(x, y, ramp(['#120607', '#1e0a0a', '#30100d', '#4c1a10', '#702a12', '#94401a'], riftLight(x, y) * 1.05 + (n - 0.5) * 0.25 + grain + burnt, x, y));
    }
  }
  // Weg vom Dorf am Spalt vorbei nach rechts
  for (let t = 0; t <= 1; t += 0.002) {
    const x = 200 + t * 440;
    const y = 216 + Math.sin(t * Math.PI) * 28 + t * 10;
    const w = 2 + Math.sin(t * Math.PI) * 4;
    for (let dx = -w; dx <= w; dx++) {
      const yy = Math.floor(y + dx * 0.3);
      if (Math.abs(x - RIFT.x) < RIFT.rx + 4 && Math.abs(yy - RIFT.y) < RIFT.ry + 3) continue;
      p.px(x, yy, ramp(['#2a0e0a', '#4a1c10', '#7a3416', '#a8501e'], riftLight(x, yy) * 1.1 + 0.1 + (hash(Math.floor(x), yy, 30) - 0.5) * 0.2, Math.floor(x), yy));
    }
  }
  // glühende Risse, die vom Spalt aus durch die Erde laufen
  for (let k = 0; k < 12; k++) {
    let a = Math.PI * (0.15 + hash(k, 1, 24) * 0.7) * (hash(k, 2, 24) < 0.5 ? 1 : -1) + (k % 2 ? Math.PI : 0);
    let x = RIFT.x + Math.cos(a) * RIFT.rx * 0.9;
    let y = RIFT.y + Math.sin(a) * RIFT.ry * 0.9;
    const len = 30 + hash(k, 3, 24) * 70;
    for (let i = 0; i < len; i++) {
      a += (hash(k, i, 25) - 0.5) * 0.6;
      x += Math.cos(a);
      y += Math.sin(a) * 0.45;
      if (y < 207) break;
      const hot = 1 - i / len;
      p.px(x, y, hot > 0.6 ? '#ffd070' : hot > 0.3 ? '#ffa040' : '#d8561e');
      if (hot > 0.3) p.px(x, y + 1, '#7a2412');
      if (hot > 0.7) p.px(x, y - 1, '#a83a1a');
      // kleine Lavapfütze am Ende mancher Risse
      if (i === Math.floor(len) - 1 && hash(k, 4, 24) < 0.5) {
        p.ellipse(x, y, 3, 1.3, '#d8561e');
        p.ellipse(x, y, 1.8, 0.8, '#ffc050');
      }
    }
  }
  // Felsbrocken, Knochen und Trümmer auf der Ebene
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(hash(i, 1, 73) * W);
    const y = Math.floor(214 + hash(i, 2, 73) * 90);
    if (x < 230 && y < 236) continue; // nicht im Meer
    if (Math.abs(x - RIFT.x) < RIFT.rx + 6 && Math.abs(y - RIFT.y) < RIFT.ry + 5) continue;
    const s = 0.6 + (y - 214) / 50;
    if (hash(i, 3, 73) < 0.75) rock(p, x, y, (1.5 + hash(i, 4, 73) * 3) * s, (1 + hash(i, 5, 73) * 2) * s, riftLight(x, y));
    else {
      // Knochen (heller Strich) oder Schädel
      const c = riftLight(x, y) > 0.3 ? '#e8b890' : '#8a6050';
      if (hash(i, 6, 73) < 0.5) p.rect(x, y, Math.ceil(2 * s), 1, c);
      else {
        p.rect(x, y - 1, 2, 2, c);
        p.px(x, y, '#1a0808');
      }
    }
  }
  // Säulenreste eines alten Heiligtums beim Spalt
  brokenColumn(p, 382, 236, 4, 18, riftLight(382, 236), 1);
  brokenColumn(p, 394, 240, 4, 11, riftLight(394, 240), 2);
  drum(p, 402, 242, 6, 3, riftLight(402, 242));
  brokenColumn(p, 598, 238, 4, 15, riftLight(598, 238), 3);
  drum(p, 588, 241, 5, 3, riftLight(588, 241));
  brokenColumn(p, 560, 210, 2, 8, riftLight(560, 210), 4);
  brokenColumn(p, 568, 210, 2, 5, riftLight(568, 210), 5);
  // tote Bäume auf der Ebene (weiter vorne grösser)
  for (const [x, y, h, seed] of [
    [262, 226, 22, 1],
    [606, 224, 18, 2],
    [345, 214, 12, 3],
    [628, 262, 30, 4],
    [430, 268, 26, 5],
  ]) deadTree(p, x, y, h, seed, riftLight(x, y) > 0.2 ? '#a8401c' : '#4a160e');
}

// Rauchfahnen über den brennenden Häusern, nach links geweht
function drawPlumes(p) {
  for (const [hx, hy, w, burning] of HOUSES) {
    if (!burning) continue;
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const x = hx + w / 2 - t * 60 + Math.sin(t * 9 + hx) * 3;
      const y = hy - 14 - t * 90;
      const r = 3 + t * 12;
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const px = Math.floor(x + dx);
          const py = Math.floor(y + dy);
          if (dx * dx + dy * dy <= r * r && fbm(px * 0.12, py * 0.12, 8) > 0.3 + t * 0.3) p.px(px, py, ramp(SMOKE, 0.55 - t * 0.45 - (dy / r) * 0.15 + (hx % 3) * 0.04, px, py));
        }
    }
  }
}

// ---------- Der Erdspalt ----------

function drawRift(p) {
  const { x: cx, y: cy, rx, ry } = RIFT;
  for (let y = cy - ry - 4; y < cy + ry + 4; y++) {
    for (let x = cx - rx - 6; x < cx + rx + 6; x++) {
      const jag = (fbm(x * 0.15, y * 0.3, 30) - 0.5) * 0.35;
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + jag;
      if (d > 1) continue;
      const heat = 1 - d;
      // innen weissgelb, zum Rand hin orange und rot
      let c = ramp(['#8a1e12', '#c8341a', '#ec6a1e', '#ffa434', '#ffd870', '#fff4c0'], heat * 1.25, x, y);
      if (y < cy - 1 && d > 0.45) {
        // hintere Felswand mit Gesteinsschichten, von unten angestrahlt
        const layer = (y + Math.floor(fbm(x * 0.08, 1, 32) * 4)) % 3 === 0;
        c = ramp(['#2a0a08', '#5a1a10', '#9a3416', '#d8601e', '#ffa040'], heat * 1.6 + (layer ? -0.25 : 0) + (hash(x, y, 33) - 0.5) * 0.15, x, y);
      }
      // die vordere (untere) Kante ist dunkler Fels mit glühender Oberkante
      if (y > cy && d > 0.86) c = '#1a0607';
      else if (y > cy && d > 0.78) c = '#4a120c';
      else if (y > cy && d > 0.72) c = '#ff9a3a';
      p.px(x, y, c);
    }
  }
  // Felsnadeln, die aus dem Spalt ragen
  for (const [x, h, w] of [
    [cx - 58, 12, 4],
    [cx - 20, 7, 3],
    [cx + 34, 15, 5],
    [cx + 70, 8, 3],
  ]) {
    for (let r = 0; r < h; r++) {
      const half = (w * (1 - r / h)) / 1;
      const y = cy + 4 - r;
      p.rect(x - half, y, half * 2, 1, '#1e0807');
      p.px(x + half - 1, y, '#e0682a'); // Glutkante
      p.px(x - half, y, '#5a1a10');
    }
  }
  // Felszacken am Rand
  for (let i = 0; i < 34; i++) {
    const a = hash(i, 1, 31) * Math.PI * 2;
    const x = cx + Math.cos(a) * rx * 0.97;
    const y = cy + Math.sin(a) * ry * 0.97;
    const h = 2 + Math.floor(hash(i, 2, 31) * 4);
    p.rect(x, y - h, 2, h, Math.sin(a) < 0 ? '#3a100c' : '#1a0708');
    p.px(x + (x < cx ? 1 : 0), y - h, '#c8501e');
  }
}

// ---------- Das brennende Küstendorf ----------

function flame(p, x, y, h) {
  for (let r = 0; r < h; r++) {
    const half = Math.max(0, Math.round((1 - r / h) * h * 0.35 + (hash(x, r, 40) - 0.5) * 1.5));
    const c = r < h * 0.35 ? '#ffe080' : r < h * 0.7 ? '#ff9a2a' : '#d8401a';
    p.rect(x - half, y - r, half * 2 + 1, 1, c);
  }
}

// Häuser: [x, Boden y, Breite, brennt?] (auch für die Flammen-Effekte in der TitleScene)
export const HOUSES = [
  [36, 210, 12, true],
  [54, 206, 10, false],
  [70, 204, 14, true],
  [110, 204, 13, false],
  [130, 205, 10, true],
  [148, 207, 12, true],
  [168, 209, 10, false],
  [186, 211, 12, true],
];

function cypress(p, x, y, h) {
  for (let r = 0; r < h; r++) {
    const half = Math.round(Math.sin((r / h) * Math.PI) * 2 + 0.4);
    p.rect(x - half, y - r, half * 2 + 1, 1, '#120506');
    p.px(x + half, y - r, '#4a160e');
  }
}

function drawVillage(p) {
  // Küstenstreifen, auf dem das Dorf steht, mit Mauer
  for (let x = 20; x < 230; x++) {
    const top = 212 - Math.sin(((x - 20) / 210) * Math.PI) * 6;
    const bottom = x < 210 ? 217 : 232;
    for (let y = Math.floor(top); y < bottom; y++) p.px(x, y, y < top + 1 ? '#5a1e14' : ramp(['#140607', '#1e0a0a', '#2a0e0c'], 0.4 + (hash(x, y, 42) - 0.5) * 0.4, x, y));
    if (x % 6 === 0) p.px(x, Math.floor(top) + 4, '#3a120e'); // Mauerfugen
  }
  // Steg und Boote im Meer
  p.rect(14, 213, 20, 1, '#3a140e');
  for (let i = 0; i < 4; i++) p.rect(15 + i * 6, 214, 1, 3, '#1e0a0a');
  const boat = (x, y, burning) => {
    p.rect(x, y, 12, 2, '#1e0a0a');
    p.rect(x, y, 12, 1, '#6a2414'); // Glanz vom Feuer
    p.rect(x + 1, y + 2, 10, 1, '#14060a');
    p.px(x - 1, y - 1, '#1e0a0a');
    p.px(x + 12, y - 1, '#1e0a0a');
    p.rect(x + 6, y - 10, 1, 10, '#1e0a0a'); // Mast
    if (burning) flame(p, x + 5, y - 1, 9);
    else for (let r = 0; r < 7; r++) p.rect(x + 7, y - 9 + r, Math.ceil(r * 0.7), 1, '#3a140e'); // Segel
  };
  boat(40, 226, false);
  boat(120, 231, true);
  // Zypressen zwischen den Häusern
  for (const [x, y, h] of [[50, 207, 14], [88, 205, 16], [126, 206, 12], [182, 210, 13]]) cypress(p, x, y, h);
  // Kleiner Tempel auf der Anhöhe des Dorfes (brennt)
  const tx = 92;
  const ty = 203;
  p.rect(tx - 1, ty - 2, 18, 2, '#4a1a12');
  for (let i = 0; i < 5; i++) {
    p.rect(tx + i * 4, ty - 12, 2, 10, '#6a2a18');
    p.px(tx + i * 4 + 1, ty - 12, '#a8501e');
  }
  p.rect(tx - 1, ty - 14, 18, 2, '#5a2214');
  for (let r = 0; r < 5; r++) p.rect(tx + r * 1.6, ty - 15 - r, 16 - r * 3.2, 1, '#4a1a12');
  flame(p, tx + 12, ty - 15, 10);
  // Häuser: weisse Wände im Feuerschein, Ziegeldächer, Türen, Fenster
  for (const [x, y, w, burning] of HOUSES) {
    const h = 7 + (w % 3);
    for (let i = 0; i < w; i++) p.rect(x + i, y - h, 1, h, ramp(['#2a0e0c', '#4a1c14', '#8a3e22', '#c86a3a'], 0.2 + (i / w) * 0.75, x + i, y));
    p.rect(x - 1, y - h - 2, w + 2, 2, '#5a1a10'); // Dach
    for (let i = 0; i < w + 2; i += 2) p.px(x - 1 + i, y - h - 1, '#3a100c'); // Ziegel
    p.rect(x + Math.floor(w / 2), y - 3, 2, 3, '#120506'); // Tür
    p.rect(x + 2, y - h + 2, 2, 2, burning ? '#ffd060' : '#ff9a3a'); // Fenster
    if (w > 11) p.rect(x + w - 4, y - h + 2, 2, 2, burning ? '#ffe080' : '#c86a3a');
    if (burning) {
      flame(p, x + 3, y - h - 2, 6 + Math.floor(hash(x, 1, 41) * 6));
      flame(p, x + w - 4, y - h - 2, 4 + Math.floor(hash(x, 2, 41) * 5));
      p.rect(x + w - 6, y - h - 2, 3, 1, '#120506'); // eingestürztes Dach
    }
  }
}

// ---------- Der Hügel vorne, auf dem die Helden stehen ----------

function drawHill(p) {
  for (let x = 0; x < W; x++) {
    const top = hillTop(x);
    if (top >= H) continue;
    const slope = hillTop(x + 1) - hillTop(x - 1); // > 0: fällt nach rechts ab, zeigt zum Spalt
    for (let y = Math.floor(top); y < H; y++) {
      const depth = y - top;
      const strata = fbm(x * 0.03 + y * 0.05, y * 0.12, 53) - 0.5;
      let c = ramp(['#060203', '#0c0405', '#140607', '#1e0908'], 0.55 - depth / 90 + (fbm(x * 0.06, y * 0.08, 50) - 0.5) * 0.4 + strata * 0.3 + Math.max(0, slope) * 0.15 * Math.max(0, 1 - depth / 30), x, y);
      // vom Glühen hinten gesäumter Rand
      if (depth < 1) c = x > 200 ? '#e0682a' : '#a8401c';
      else if (depth < 2.2) c = '#4a160e';
      else if (depth < 4 && slope > 0.1) c = '#2a0c0a';
      p.px(x, y, c);
    }
  }
  // Felsbrocken im Hang, oben vom Feuerschein gestreift
  for (const [x, dy, w, h] of [[60, 14, 9, 5], [150, 22, 12, 6], [330, 8, 7, 4], [400, 6, 6, 3], [210, 40, 10, 5], [30, 50, 14, 7]]) {
    const y = Math.floor(hillTop(x)) + dy;
    for (let yy = y - h; yy <= y; yy++)
      for (let xx = x - w; xx <= x + w; xx++) {
        const nx = (xx + 0.5 - x) / w;
        const ny = (yy + 0.5 - y) / h;
        if (nx * nx + ny * ny > 1) continue;
        const rim = ny < -0.55 && nx > -0.3;
        p.px(xx, yy, rim ? '#5a1e10' : ramp(['#080304', '#100506', '#1a0807'], 0.5 - ny * 0.4 + nx * 0.2, xx, yy));
      }
  }
  // dürre Grashalme als Umrisse auf dem Kamm
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(hash(i, 1, 51) * 430);
    const y = Math.floor(hillTop(x));
    const h = 2 + Math.floor(hash(i, 2, 51) * 4);
    const lean = hash(i, 3, 51) < 0.5 ? 0 : 1;
    p.rect(x, y - h, 1, h, '#0c0405');
    p.px(x + lean, y - h - 1, '#0c0405');
  }
  // Spuren früherer Kämpfe: ein Speer im Boden, ein umgestürzter Schild, eine gebrochene Säule
  const sx = 140;
  const sy = Math.floor(hillTop(sx));
  seg(p, sx, sy + 1, sx + 5, sy - 16, 1, '#0a0304');
  p.px(sx + 5, sy - 17, '#c8501e');
  p.px(sx + 5, sy - 18, '#c8501e');
  const shx = 186;
  const shy = Math.floor(hillTop(shx));
  p.ellipse(shx, shy - 2, 4, 2.4, '#0a0304');
  p.rect(shx - 2, shy - 4, 5, 1, '#6a2414');
  brokenColumn(p, 352, Math.floor(hillTop(354)) + 2, 5, 12, 0.15, 6);
  drum(p, 362, Math.floor(hillTop(366)) + 1, 6, 4, 0.12);
  // toter Baum links auf dem Hügel, gross und dramatisch
  deadTree(p, 92, Math.floor(hillTop(92)) + 2, 46, 9, '#7a2a14');
  // Felsen rechts unten als Rahmen
  for (let x = 470; x < W; x++) {
    const top = 338 - Math.max(0, (x - 470) * 0.25) + (fbm(x * 0.1, 3, 52) - 0.5) * 6;
    for (let y = Math.floor(top); y < H; y++) {
      const crack = Math.abs(fbm(x * 0.08, y * 0.2, 54) - 0.5) < 0.03;
      p.px(x, y, y - top < 1 ? '#8a3018' : y - top < 2 ? '#3a120c' : crack ? '#1e0807' : '#090304');
    }
  }
}

function drawTitle(p) {
  drawSky(p);
  drawDistance(p);
  drawPlumes(p);
  drawRift(p);
  drawVillage(p);
  drawHill(p);
}

// Weiches Glühen (für den pulsierenden Schein über dem Spalt)
function drawGlow(p) {
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 120; x++) {
      const d = Math.hypot((x - 59.5) / 60, (y - 19.5) / 20);
      if (d < 1) p.px(x, y, `rgba(255, ${Math.round(110 + (1 - d) * 80)}, 50, ${((1 - d) ** 2).toFixed(3)})`);
    }
  }
}

// ---------- Helden-Silhouetten (schlank und heldenhaft, Blick nach rechts zu den Scharen) ----------

const INK = '#ffffff'; // wird in der TitleScene schwarz bzw. glühend eingefärbt
const OY = 10; // Platz oben für Ball, Helmbusch und Speer

// Gefülltes Vieleck (Punkte in Kunst-Pixeln)
function poly(p, pts, c = INK) {
  const ys = pts.map((q) => q[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      const yc = y + 0.5;
      if ((y0 <= yc && y1 > yc) || (y1 <= yc && y0 > yc)) xs.push(x0 + ((yc - y0) / (y1 - y0)) * (x1 - x0));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.round(xs[i]);
      const b = Math.round(xs[i + 1]);
      if (b > a) p.rect(a, y + OY, b - a, 1, c);
    }
  }
}
// Dicke Linie von (x0, y0) nach (x1, y1); w0/w1 = Dicke am Anfang/Ende
function thick(p, x0, y0, x1, y1, w0, w1 = w0) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const w = w0 + (w1 - w0) * t;
    p.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + OY, w / 2, w / 2, INK);
  }
}
const blob = (p, x, y, rx, ry) => p.ellipse(x, y + OY, rx, ry, INK);

function drawHerkulesSil(p) {
  poly(p, [[9, 10], [11, 10], [7, 30], [2, 33], [5, 22]]); // Löwenfell als Umhang
  blob(p, 13, 7, 3, 3.3); // Kopf
  blob(p, 15.5, 9.5, 1.8, 1.5); // Bart
  blob(p, 12, 4.4, 3.8, 2.4); // Löwenkopf über dem Kopf
  p.rect(9, 1 + OY, 2, 2, INK); // Ohren
  p.rect(14, 1 + OY, 2, 2, INK);
  poly(p, [[6, 11], [20, 11], [17.5, 23], [9, 23]]); // breiter Oberkörper
  poly(p, [[9, 22], [18, 22], [19, 26], [8, 26]]); // Fellschurz
  thick(p, 11, 25, 8.5, 40, 3.4, 2.6); // hinteres Bein
  thick(p, 15.5, 25, 18.5, 40, 3.6, 2.8); // vorderes Bein
  p.rect(6, 40 + OY, 5, 2, INK);
  p.rect(17, 40 + OY, 5, 2, INK);
  thick(p, 8, 12.5, 6.5, 22, 3.4, 2.6); // hinterer Arm
  thick(p, 18.5, 12.5, 22, 20, 3.4, 2.8); // vorderer Arm zur Keule
  thick(p, 21.5, 17, 25.5, 41, 2, 5); // Keule, aufgestützt
}

function drawYanndalfSil(p) {
  blob(p, 13.5, 7, 2.9, 3.3); // Kopf
  for (const [x, y] of [[11, 3], [13, 2.4], [15, 3], [16.5, 4.4]]) blob(p, x, y, 1.3, 1.3); // struppige Haare
  poly(p, [[8.5, 11], [18, 11], [16.5, 22], [10, 22]]); // Trikot
  poly(p, [[9.5, 21], [17, 21], [18.5, 27], [8.5, 27]]); // Hose
  thick(p, 11, 26, 8.5, 40, 3, 2.4); // Beine
  thick(p, 16, 26, 18.5, 40, 3, 2.4);
  p.rect(6.5, 40 + OY, 4, 2, INK);
  p.rect(17, 40 + OY, 5, 2, INK);
  thick(p, 9.5, 12.5, 7.5, 21.5, 2.8, 2.2); // hinterer Arm
  thick(p, 17, 12.5, 20.5, 6, 2.8, 2.4); // Oberarm hoch
  thick(p, 20.5, 6, 21.5, -1, 2.4, 2.2); // Unterarm
  blob(p, 22, -3.5, 3, 3); // Handball über dem Kopf
}

function drawAtheneSil(p) {
  thick(p, 6, -5, 6, 42, 1.3); // Speer
  poly(p, [[6, -9], [7.6, -4.5], [6, -3.5], [4.4, -4.5]]); // Speerspitze
  poly(p, [[11, 10], [13, 10], [8, 33], [4.5, 33]]); // Umhang
  blob(p, 14.5, 7.5, 2.8, 3.2); // Kopf mit Helm
  p.rect(16, 8 + OY, 2, 3, INK); // Wangenschutz
  blob(p, 13, 2.6, 4.4, 1.5); // Helmbusch
  blob(p, 9.6, 4.6, 1.8, 2.6); // Busch hinten
  poly(p, [[10.5, 11], [18.5, 11], [17, 20], [12, 20]]); // Oberkörper
  poly(p, [[12, 19.5], [17, 19.5], [20.5, 40], [8.5, 40]]); // langes Gewand
  p.rect(9, 40 + OY, 4, 2, INK);
  p.rect(16, 40 + OY, 5, 2, INK);
  thick(p, 11.5, 12.5, 7, 19, 2.6, 2.2); // Arm zum Speer
  blob(p, 20.5, 19.5, 5.2, 6.4); // runder Schild vorne
}

export function createTitleTextures(scene) {
  makeTexture(scene, 'title-sil-herkules', 30, 54, drawHerkulesSil, { px: 1 });
  makeTexture(scene, 'title-sil-yannick', 30, 54, drawYanndalfSil, { px: 1 });
  makeTexture(scene, 'title-sil-athene', 30, 54, drawAtheneSil, { px: 1 });
  makeTexture(scene, 'bg-title', W, H, drawTitle);
  makeTexture(scene, 'fx-ember', 1, 1, (p) => p.px(0, 0, '#ffffff'));
  makeTexture(scene, 'fx-glow', 120, 40, drawGlow);
}
