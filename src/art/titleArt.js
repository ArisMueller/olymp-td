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

function drawSky(p) {
  for (let y = 0; y < 215; y++) {
    for (let x = 0; x < W; x++) {
      const glow = Math.max(0, 1 - Math.hypot(x - RIFT.x, (y - RIFT.y) * 1.4) / 330) * 0.45;
      let v = (y / 215) * 0.75 + glow;
      // Rauchschwaden quer über den Himmel
      const n = fbm(x * 0.01 + y * 0.004, y * 0.03, 3);
      v -= Math.max(0, n - 0.48) * 1.1;
      let c = ramp(SKY, v, x, y);
      // Rauchsäule, die aus dem Spalt aufsteigt und nach links weht
      const colX = RIFT.x - (RIFT.y - y) * 0.55 + Math.sin(y * 0.05) * 6;
      const colW = 18 + (RIFT.y - y) * 0.45;
      const inCol = Math.abs(x - colX) / colW + (fbm(x * 0.03, y * 0.03, 4) - 0.5) * 0.9;
      if (inCol < 0.8) {
        // von unten vom Feuer beleuchtet, oben dunkel
        const lit = (y / 215) * 0.7 + (fbm(x * 0.05, y * 0.05, 5) - 0.5) * 0.5 + glow * 0.6;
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

// ---------- Ferne Berge, Meer, Ebene ----------

function drawDistance(p) {
  // zwei Bergketten als dunkle Umrisse, die hintere vom Rauch verschleiert
  for (let x = 0; x < W; x++) {
    const far = 178 - fbm(x * 0.012, 1, 20) * 40 - Math.max(0, 1 - Math.abs(x - 560) / 120) * 25;
    const near = 196 - fbm(x * 0.02, 2, 21) * 26;
    for (let y = Math.floor(far); y < 215; y++) p.px(x, y, y < near ? ramp(['#2a0b0e', '#3a1012', '#4e1614'], riftLight(x, y) + 0.2, x, y) : '#1a0709');
    // vom Glühen beleuchtete Kante der nahen Kette
    if (Math.abs(x - RIFT.x) < 200) p.px(x, Math.floor(near), '#6a2216');
  }
  // Meer links, spiegelt das Feuer
  for (let y = 206; y < 236; y++) {
    for (let x = 0; x < 230; x++) {
      const edge = 206 + Math.max(0, (x - 150) * 0.4);
      if (y < edge) continue;
      let c = ramp(['#12060a', '#1e0a0e', '#2e1012', '#441814'], 1 - (y - 206) / 30, x, y);
      const glint = (x + Math.floor(y * 3.1)) % 17 < 3 && hash(Math.floor(x / 5), y, 22) < 0.5;
      if (glint) c = x > 40 && x < 170 ? '#e06a26' : '#5a1e16'; // Spiegelung der brennenden Häuser
      p.px(x, y, c);
    }
  }
  // Ebene: dunkle Erde, rund um den Spalt rot beleuchtet
  for (let y = 206; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const sea = y < 236 && x < 230 && y >= 206 + Math.max(0, (x - 150) * 0.4);
      if (sea) continue;
      const n = fbm(x * 0.04, y * 0.09, 23);
      p.px(x, y, ramp(['#120607', '#1e0a0a', '#30100d', '#4c1a10', '#702a12', '#94401a'], riftLight(x, y) * 1.05 + (n - 0.5) * 0.25, x, y));
    }
  }
  // glühende Risse, die vom Spalt aus durch die Erde laufen
  for (let k = 0; k < 9; k++) {
    let a = Math.PI * (0.15 + hash(k, 1, 24) * 0.7) * (hash(k, 2, 24) < 0.5 ? 1 : -1) + (k % 2 ? Math.PI : 0);
    let x = RIFT.x + Math.cos(a) * RIFT.rx * 0.9;
    let y = RIFT.y + Math.sin(a) * RIFT.ry * 0.9;
    const len = 30 + hash(k, 3, 24) * 60;
    for (let i = 0; i < len; i++) {
      a += (hash(k, i, 25) - 0.5) * 0.6;
      x += Math.cos(a);
      y += Math.sin(a) * 0.45;
      if (y < 207) break;
      const hot = 1 - i / len;
      p.px(x, y, hot > 0.5 ? '#ffb040' : '#d8561e');
      if (hot > 0.3) p.px(x, y + 1, '#7a2412');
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
      // innen weissgelb, zum Rand hin orange und rot
      const heat = 1 - d;
      let c = ramp(['#8a1e12', '#c8341a', '#ec6a1e', '#ffa434', '#ffd870', '#fff4c0'], heat * 1.25, x, y);
      // die vordere (untere) Kante ist dunkler Fels
      if (y > cy && d > 0.82) c = '#24090a';
      else if (y > cy && d > 0.7) c = '#5a1610';
      p.px(x, y, c);
    }
  }
  // Felszacken am Rand
  for (let i = 0; i < 26; i++) {
    const a = hash(i, 1, 31) * Math.PI * 2;
    const x = cx + Math.cos(a) * rx * 0.97;
    const y = cy + Math.sin(a) * ry * 0.97;
    const h = 2 + Math.floor(hash(i, 2, 31) * 4);
    p.rect(x, y - h, 2, h, Math.sin(a) < 0 ? '#3a100c' : '#1a0708');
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
  [92, 203, 11, true],
  [110, 204, 13, false],
  [130, 205, 10, true],
  [148, 207, 12, true],
  [168, 209, 10, false],
  [186, 211, 12, true],
];

function drawVillage(p) {
  // Küstenstreifen, auf dem das Dorf steht
  for (let x = 20; x < 230; x++) {
    const top = 212 - Math.sin(((x - 20) / 210) * Math.PI) * 6;
    for (let y = Math.floor(top); y < 230; y++) p.px(x, y, y < top + 1 ? '#4a1812' : '#1e0a0a');
  }
  for (const [x, y, w, burning] of HOUSES) {
    const h = 7 + (w % 3);
    p.rect(x, y - h, w, h, '#2a0e0c');
    p.rect(x + w - 3, y - h, 3, h, '#5a2214'); // vom Feuer beleuchtete Seite (rechts, zum Spalt)
    p.rect(x - 1, y - h - 2, w + 2, 2, '#3e120e'); // Dach
    p.px(x + 2, y - h + 3, burning ? '#ffd060' : '#ff9a3a'); // Fenster
    p.px(x + 3, y - h + 3, burning ? '#ffd060' : '#ff9a3a');
    if (burning) {
      flame(p, x + 3, y - h - 2, 6 + Math.floor(hash(x, 1, 41) * 6));
      flame(p, x + w - 4, y - h - 2, 4 + Math.floor(hash(x, 2, 41) * 5));
    }
  }
}

// ---------- Der Hügel vorne, auf dem die Helden stehen ----------

function drawHill(p) {
  for (let x = 0; x < W; x++) {
    const top = hillTop(x);
    if (top >= H) continue;
    for (let y = Math.floor(top); y < H; y++) {
      const depth = y - top;
      let c = ramp(['#070203', '#0c0405', '#140607'], 0.6 - depth / 80 + (fbm(x * 0.06, y * 0.08, 50) - 0.5) * 0.4, x, y);
      // vom Glühen hinten gesäumter Rand
      if (depth < 1) c = x > 200 ? '#e0682a' : '#a8401c';
      else if (depth < 2.2) c = '#4a160e';
      p.px(x, y, c);
    }
  }
  // dürre Grashalme als Umrisse auf dem Kamm
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(hash(i, 1, 51) * 400);
    const y = Math.floor(hillTop(x));
    const h = 2 + Math.floor(hash(i, 2, 51) * 3);
    p.rect(x, y - h, 1, h, '#0c0405');
  }
  // Felsen rechts unten als Rahmen
  for (let x = 470; x < W; x++) {
    const top = 338 - Math.max(0, (x - 470) * 0.25) + (fbm(x * 0.1, 3, 52) - 0.5) * 6;
    for (let y = Math.floor(top); y < H; y++) p.px(x, y, y - top < 1 ? '#6a2414' : '#090304');
  }
}

function drawTitle(p) {
  drawSky(p);
  drawDistance(p);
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
