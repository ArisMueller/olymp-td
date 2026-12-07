import { makeTexture, lighten, hash, fbm } from './pixel.js';

// Das Titelbild von «Yanndalf's Revenge» (640 × 360 Kunst-Pixel, 2-fach vergrössert)
// und eine grosse, eigens gezeichnete Yanndalf-Figur für den Startbildschirm.
// Licht kommt von der Abendsonne links.

const W = 640;
const H = 360;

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

// ---------- Himmel ----------

const SKY = ['#160f30', '#24163e', '#36204e', '#4c285a', '#68305e', '#8a3a5e', '#ac465a', '#c85a52', '#e0744c', '#f0944e', '#f8b45a', '#ffd27a'];

function drawSky(p) {
  for (let y = 0; y < 250; y++) {
    for (let x = 0; x < W; x++) {
      // etwas heller rund um die Sonne
      const glow = Math.max(0, 1 - Math.hypot(x - 150, (y - 214) * 1.6) / 260) * 0.18;
      p.px(x, y, ramp(SKY, y / 240 + glow, x, y));
    }
  }
  // Sterne (nur oben, wo es schon dunkel ist)
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(hash(i, 1, 7) * W);
    const y = Math.floor(hash(i, 2, 7) * 80);
    const big = hash(i, 3, 7) < 0.12;
    p.px(x, y, big ? '#ffffff' : '#a898c8');
    if (big) {
      p.px(x - 1, y, '#8878b0');
      p.px(x + 1, y, '#8878b0');
      p.px(x, y - 1, '#8878b0');
      p.px(x, y + 1, '#8878b0');
    }
  }
  // Sonne mit weichem Kranz
  for (let y = 170; y < 250; y++) {
    for (let x = 90; x < 210; x++) {
      const d = Math.hypot(x - 150, y - 214);
      if (d < 17) p.px(x, y, d < 13 ? '#fff6d8' : '#ffe6a0');
      else if (d < 34 && (34 - d) / 17 > dither(x, y)) p.px(x, y, d < 24 ? '#ffd27a' : '#f8b45a');
    }
  }
}

// ---------- Der Olymp ----------

// Drei Felskegel: [Spitze x, Spitze y, Breite pro Höhe, Schneetiefe]. Der erste ist der Olymp
// mit flachem Gipfel für den Tempel.
const PEAKS = [
  [440, 58, 0.95, 62],
  [548, 116, 0.9, 30],
  [326, 150, 1.05, 14],
];

// Grat (Mittellinie) eines Kegels auf Höhe y, leicht geschwungen
function ridgeX(i, y) {
  const [px, py] = PEAKS[i];
  return px + (fbm(y * 0.04, i * 3, 60) - 0.5) * Math.min(26, (y - py) * 0.35);
}

// Höhe des Bergs an der Stelle x (kleinerer y-Wert = höher)
function mountainTop(x) {
  let top = 999;
  for (const [px, py, sl] of PEAKS) {
    let h = py + Math.abs(x - px) / sl;
    if (px === 440) h = py + Math.max(0, Math.abs(x - px) - 15) / sl; // flacher Gipfel
    top = Math.min(top, h);
  }
  return top + (fbm(x * 0.06, 3, 31) - 0.5) * 8 * Math.min(1, Math.abs(x - 440) / 25);
}

const ROCK_LIT = ['#6a4470', '#86567c', '#a46a88', '#c08494', '#d8a0a4'];
const ROCK_SHADE = ['#2a1c3c', '#36264a', '#433058', '#523a64'];
const SNOW_LIT = ['#c8b0d0', '#e8d0e0', '#fff0ec'];
const SNOW_SHADE = ['#6e5e94', '#8676aa', '#9e8ec0'];

function drawMountain(p) {
  for (let x = 220; x < W; x++) {
    const top = mountainTop(x);
    for (let y = Math.max(0, Math.floor(top)); y < 252; y++) {
      // Zu welchem Kegel gehört das Pixel? u = Lage im Kegel (-1 linker Rand, 0 Grat, +1 rechter Rand)
      let best = 0;
      let u = 99;
      PEAKS.forEach(([px, py, sl], i) => {
        const half = Math.max(1, (y - py) * sl + (i === 0 ? 15 : 0));
        const ui = (x - ridgeX(i, y)) / half;
        if (y >= py - 2 && Math.abs(ui) < Math.abs(u)) {
          u = ui;
          best = i;
        }
      });
      const [, py, , snowDepth] = PEAKS[best];
      const depth = y - py;
      // Rinnen, die vom Grat schräg nach unten laufen
      const gully = fbm(u * 7 + fbm(x * 0.05, y * 0.05, 61) * 1.5, depth * 0.035, 62 + best);
      const lit = u < 0;
      let v = lit ? 0.55 + -u * 0.25 : 0.65 - u * 0.4;
      v += (gully - 0.5) * 1.1 - depth * 0.002;
      // Schnee: zackiger Rand, in den Rinnen weiter hinunter
      const snow = depth < snowDepth * (0.75 + gully * 0.6) + (fbm(x * 0.12, 7, 63) - 0.5) * 10;
      let c;
      if (snow) c = lit ? ramp(SNOW_LIT, v, x, y) : ramp(SNOW_SHADE, v, x, y);
      else c = lit ? ramp(ROCK_LIT, v, x, y) : ramp(ROCK_SHADE, v, x, y);
      // Grat als feine helle Kante, Bergrand oben vom Abendlicht gesäumt
      if (Math.abs(u) < 0.03 && depth > 4) c = snow ? '#fff6f0' : '#c08494';
      if (y - top < 1.2 && x < 452) c = '#ffd6c0';
      p.px(x, y, c);
    }
  }
}

// Tempel auf dem flachen Gipfel: Stufen, sechs Säulen, Gebälk und Giebel (Spitze oben)
function drawSummitTemple(p) {
  const cx = 440;
  const base = 58; // Höhe des Gipfelplateaus
  // goldener Lichtschein
  for (let y = base - 34; y < base + 6; y++) {
    for (let x = cx - 34; x < cx + 34; x++) {
      const d = Math.hypot(x - cx, (y - (base - 14)) * 1.3);
      if (d < 30 && (30 - d) / 30 > dither(x, y) + 0.35) p.px(x, y, '#ffe8a8');
    }
  }
  const lit = '#fff4dc';
  const mid = '#e8d4b4';
  const shade = '#b89a8a';
  const gold = '#f2c64e';
  // Stufen (breiter nach unten)
  p.rect(cx - 19, base - 2, 38, 2, shade);
  p.rect(cx - 19, base - 2, 30, 1, mid);
  p.rect(cx - 17, base - 4, 34, 2, mid);
  p.rect(cx - 17, base - 4, 26, 1, lit);
  // Säulen
  for (let i = 0; i < 6; i++) {
    const x = cx - 14 + i * 5.6;
    p.rect(x, base - 15, 2, 11, i < 4 ? lit : mid);
    p.rect(x + 2, base - 15, 1, 11, shade);
  }
  // dunkler Innenraum zwischen den Säulen hinten
  for (let i = 0; i < 5; i++) p.rect(cx - 11 + i * 5.6, base - 14, 2, 9, '#6a4a5a');
  // Gebälk
  p.rect(cx - 17, base - 18, 34, 3, mid);
  p.rect(cx - 17, base - 18, 34, 1, lit);
  p.rect(cx - 17, base - 16, 34, 1, gold);
  // Giebel: Dreieck mit der Spitze nach oben
  for (let r = 0; r < 8; r++) {
    const half = Math.round((r + 1) * 2.2);
    p.rect(cx - half, base - 26 + r, half * 2, 1, r === 7 ? shade : mid);
    p.px(cx - half, base - 26 + r, lit);
  }
  for (let r = 3; r < 7; r++) {
    const half = Math.round((r - 2) * 2.2);
    p.rect(cx - half, base - 26 + r, half * 2, 1, '#d8bc98'); // Giebelfeld
  }
  p.px(cx, base - 27, gold); // goldene Spitze
  p.px(cx - 18, base - 19, gold);
  p.px(cx + 17, base - 19, gold);
}

// ---------- Wolken ----------

// Haufenwolke aus Kreisen; Licht von links oben, flacher dunkler Boden.
// tones: [Schatten unten, Mitte dunkel, Mitte hell, Licht]
function cumulus(p, cx, cy, size, seed, tones) {
  const balls = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    const r = size * (0.32 + 0.22 * (1 - Math.abs(t) * 1.8)) * (0.85 + hash(i, seed, 40) * 0.3);
    balls.push([cx + t * size * 1.9, cy - r * 0.35 + hash(i, seed, 41) * 3, r]);
  }
  const bottom = cy + size * 0.22;
  for (let y = Math.floor(cy - size); y <= bottom; y++) {
    for (let x = Math.floor(cx - size * 1.6); x <= cx + size * 1.6; x++) {
      let best = null;
      for (const [bx, by, r] of balls) {
        const d = Math.hypot(x - bx, y - by) / r;
        if (d <= 1 && (!best || d < best.d)) best = { d, nx: (x - bx) / r, ny: (y - by) / r };
      }
      if (!best) continue;
      // Licht von links oben, zum Boden hin dunkler
      let v = 0.55 - best.ny * 0.45 - best.nx * 0.3 - Math.max(0, (y - (bottom - size * 0.25)) / (size * 0.25)) * 0.5;
      if (best.d > 0.88) v -= 0.12; // Rand etwas dunkler
      p.px(x, y, ramp(tones, v, x, y));
    }
  }
}

const CLOUD_PINK = ['#7a3a64', '#a8587a', '#d88090', '#f4b0a8', '#ffd8c4'];
const CLOUD_DARK = ['#4a2a52', '#6a3a62', '#8a4a70', '#b06a84'];

// ---------- Landschaft unten ----------

function drawLowlands(p) {
  // Meer links mit Glitzerstreifen der Sonne
  for (let y = 236; y < 292; y++) {
    for (let x = 0; x < 420; x++) {
      const t = (y - 236) / 56;
      let c = ramp(['#28285a', '#3a3268', '#5a3e72', '#7a4a78'], 1 - t, x, y);
      const wave = (x + Math.floor(y * 2.7)) % 19 < 4 && hash(Math.floor(x / 6), y, 50) < 0.5;
      if (wave) c = lighten(c, 0.12);
      const sun = Math.abs(x - 150) < 26 - t * 12 && hash(Math.floor(x / 3), y, 51) < 0.55 && y % 2 === 0;
      if (sun) c = y < 250 ? '#fff0c0' : '#f8c070';
      p.px(x, y, c);
    }
  }
  // Ferne Hügel
  for (let x = 0; x < W; x++) {
    const sea = Math.max(0, Math.min(1, (400 - x) / 90));
    const top = 240 + Math.sin(x * 0.02) * 6 + (fbm(x * 0.03, 5, 6) - 0.5) * 14 + sea * 22;
    for (let y = Math.floor(top); y < 272; y++) p.px(x, y, ramp(['#2e2244', '#3a2a50', '#4a345e'], 1 - (y - top) / 20, x, y));
  }
  // Das Küstendorf: weisse Häuser im Abendlicht mit erleuchteten Fenstern
  for (let i = 0; i < 10; i++) {
    const x = 206 + i * 13 + Math.floor(hash(i, 4, 7) * 6);
    const y = 254 + Math.floor(hash(i, 5, 7) * 7);
    p.rect(x, y, 8, 6, '#f4d0b0');
    p.rect(x + 6, y, 2, 6, '#b88a8a');
    p.rect(x - 1, y - 2, 10, 2, '#b0503e');
    p.px(x + 2, y + 2, '#ffd060');
  }
  // Tal mit Wiesen
  for (let x = 0; x < W; x++) {
    const top = 262 + Math.sin(x * 0.013 + 1) * 5;
    for (let y = Math.floor(top); y < H; y++) {
      const n = fbm(x * 0.05, y * 0.07, 8);
      p.px(x, y, ramp(['#26341e', '#2e3e24', '#36482a', '#40522e'], n * 0.9 + (y < top + 2 ? 0.4 : 0), x, y));
    }
  }
  // Weg durch das Tal
  for (let t = 0; t < 1; t += 0.0015) {
    const x = 640 - t * 300;
    const y = 268 + t * 40 + Math.sin(t * 6) * 4;
    const w = 3 + t * 9;
    for (let dx = -w; dx < w; dx++) p.px(x + dx, y, ramp(['#4a3a34', '#5e4a3e', '#76584a'], 0.5 - dx / (w * 3), x + dx, y));
    p.px(x - w, y + 1, '#3a2e2a');
  }
  // Vorderer Hügel (oben vom Abendlicht gesäumt)
  for (let x = 0; x < W; x++) {
    const d = (x - 250) / 330;
    if (Math.abs(d) >= 1) continue;
    const top = 400 - Math.sqrt(1 - d * d) * 98 + (fbm(x * 0.05, 9, 9) - 0.5) * 4;
    for (let y = Math.floor(top); y < H; y++) {
      const depth = y - top;
      let c;
      if (depth < 1.5) c = '#a8a048';
      else if (depth < 3) c = '#6a7a34';
      else c = ramp(['#18220f', '#1e2a14', '#26341a', '#2e3e20'], 0.8 - depth / 60 + (fbm(x * 0.08, y * 0.1, 12) - 0.5) * 0.5, x, y);
      p.px(x, y, c);
    }
  }
  // Grashalme auf dem Hügel
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(hash(i, 6, 7) * 560) + 20;
    const d = (x - 250) / 330;
    const top = 400 - Math.sqrt(1 - d * d) * 98;
    const y = Math.floor(top + 5 + hash(i, 7, 7) * 45);
    p.px(x, y, '#4a5a2a');
    p.px(x + 1, y - 1, '#5a6a32');
    p.px(x - 1, y - 1, '#3e4e24');
  }
}

function drawTitle(p) {
  drawSky(p);
  // Wolken hinter dem Berg
  cumulus(p, 560, 70, 30, 1, CLOUD_DARK);
  cumulus(p, 110, 64, 26, 2, CLOUD_DARK);
  drawMountain(p);
  drawSummitTemple(p);
  // Wolkenbänder vor dem Berg
  cumulus(p, 350, 128, 34, 3, CLOUD_PINK);
  cumulus(p, 530, 150, 40, 4, CLOUD_PINK);
  cumulus(p, 260, 186, 22, 5, CLOUD_PINK);
  drawLowlands(p);
}

// ---------- Grosse Yanndalf-Figur für den Startbildschirm (60 × 82 Kunst-Pixel) ----------

// Schattierte Ellipse in drei Tönen (Licht von links oben)
function shadedEllipse(p, cx, cy, rx, ry, [dark, mid, light]) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x + 0.5 - cx) / rx;
      const ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny > 1) continue;
      const v = 0.5 - nx * 0.45 - ny * 0.35;
      p.px(x, y, v > 0.62 ? light : v > 0.22 ? mid : dark);
    }
  }
}

// Schattiertes Viereck (Licht links, Schatten rechts)
function shadedRect(p, x, y, w, h, [dark, mid, light]) {
  p.rect(x, y, w, h, mid);
  p.rect(x, y, Math.max(1, Math.round(w * 0.25)), h, light);
  p.rect(x + w - Math.max(1, Math.round(w * 0.25)), y, Math.max(1, Math.round(w * 0.25)), h, dark);
}

// Dicke Linie (für Arme und Beine)
function limb(p, x0, y0, x1, y1, width, [dark, mid, light]) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    for (let k = 0; k < width; k++) {
      const c = k === 0 ? light : k === width - 1 ? dark : mid;
      p.px(Math.round(x - width / 2 + k), Math.round(y), c);
    }
  }
}

const SKIN = ['#b07448', '#dca070', '#f0c090'];
const RED = ['#8a1a14', '#c8302a', '#e85a44'];
const WHITE = ['#b8b2a8', '#e8e4dc', '#ffffff'];
const HAIR = ['#24160a', '#3a2614', '#5e3e22'];

function drawBigYanndalf(p) {
  // hinterer Arm (locker herunter, Faust)
  limb(p, 17, 30, 14, 46, 6, [SKIN[0], SKIN[0], SKIN[1]]);
  shadedEllipse(p, 14, 48, 3.5, 3.5, [SKIN[0], SKIN[0], SKIN[1]]);
  shadedRect(p, 14, 27, 7, 7, [RED[0], RED[0], RED[1]]); // Ärmel hinten
  // Beine: Haut, rote Socken, weisse Hallenschuhe mit roten Streifen
  for (const [x, back] of [
    [21, true],
    [32, false],
  ]) {
    const sk = back ? [SKIN[0], SKIN[0], SKIN[1]] : SKIN;
    shadedRect(p, x, 58, 7, 8, sk);
    shadedRect(p, x, 65, 7, 8, back ? [RED[0], RED[0], RED[1]] : RED);
    p.rect(x, 65, 7, 1, '#f4f1ea'); // weisser Sockenrand
    shadedRect(p, x - 1, 73, 10, 5, back ? [WHITE[0], WHITE[0], WHITE[1]] : WHITE);
    p.rect(x - 1, 77, 10, 1, '#5a5048'); // Sohle
    p.rect(x + 1, 75, 6, 1, '#d83a2a'); // roter Streifen
  }
  // Hose (weiss) mit Falte zwischen den Beinen
  shadedRect(p, 19, 49, 22, 10, WHITE);
  p.rect(29, 53, 2, 6, WHITE[0]);
  p.rect(19, 49, 22, 1, '#d4cfc4');
  // Trikot: rot mit zwei weissen Streifen, Kragen, Falten
  for (let y = 25; y < 50; y++) {
    const half = 13 - Math.max(0, (y - 32) * 0.18); // zur Hüfte schmaler
    for (let x = Math.floor(30 - half); x < 30 + half; x++) {
      const nx = (x - 30) / half;
      let tone = nx < -0.55 ? 2 : nx > 0.55 ? 0 : 1;
      const stripe = (y >= 34 && y <= 36) || (y >= 41 && y <= 43);
      const fold = (x === 26 && y > 44) || (x === 34 && y > 38 && y < 46);
      let c = stripe ? WHITE[tone] : RED[tone];
      if (fold) c = stripe ? WHITE[0] : RED[0];
      p.px(x, y, c);
    }
  }
  // V-Kragen
  for (let i = 0; i < 4; i++) {
    p.px(27 + i, 25 + i, '#f4f1ea');
    p.px(34 - i, 25 + i, '#f4f1ea');
  }
  p.rect(28, 25, 5, 2, SKIN[1]);
  p.rect(29, 27, 3, 1, SKIN[0]);
  // Hals
  shadedRect(p, 26, 20, 9, 6, SKIN);
  p.rect(26, 24, 9, 1, SKIN[0]);
  // Kopf
  shadedEllipse(p, 30.5, 13, 8.5, 9.5, SKIN);
  // Ohr
  shadedEllipse(p, 23.5, 15, 2, 2.5, SKIN);
  p.px(23, 15, SKIN[0]);
  // Haare: kurz, struppig, mit Licht oben links
  shadedEllipse(p, 29.5, 6, 9, 5, HAIR);
  for (const [x, y] of [
    [22, 4],
    [25, 1],
    [29, 0],
    [33, 1],
    [36, 3],
    [38, 6],
  ])
    p.rect(x, y, 2, 3, HAIR[1]);
  p.rect(22, 6, 3, 6, HAIR[1]); // Koteletten/Hinterkopf
  p.rect(22, 6, 1, 6, HAIR[2]);
  p.px(26, 3, HAIR[2]);
  p.px(30, 2, HAIR[2]);
  p.rect(28, 9, 9, 1, HAIR[1]); // Stirnhaar
  p.px(37, 10, HAIR[1]);
  // Gesicht (schaut nach rechts vorne)
  for (const ex of [29, 35]) {
    p.rect(ex - 1, 12, 3, 1, HAIR[1]); // Augenbraue
    p.rect(ex - 1, 14, 3, 2, '#ffffff'); // Augenweiss
    p.rect(ex, 14, 2, 2, '#3a5a8a'); // Iris
    p.px(ex + 1, 14, '#1c130d'); // Pupille
  }
  p.rect(37, 16, 2, 2, SKIN[0]); // Nase
  p.px(38, 18, SKIN[0]);
  // selbstsicheres Grinsen
  p.px(31, 19, '#7a3a2a'); // Mundwinkel hoch
  p.px(37, 19, '#7a3a2a');
  p.rect(32, 20, 5, 1, '#7a3a2a');
  p.rect(32, 19, 5, 1, '#ffffff'); // Zähne
  p.rect(33, 21, 3, 1, '#c8806a'); // Unterlippe
  // vorderer Arm, hoch erhoben mit dem Handball (bereit zum Wurf)
  shadedRect(p, 39, 26, 7, 7, RED); // Ärmel
  limb(p, 44, 30, 50, 22, 6, SKIN); // Oberarm
  limb(p, 50, 22, 50, 11, 6, SKIN); // Unterarm
  p.rect(47, 14, 7, 2, '#ffffff'); // weisses Schweissband
  p.rect(47, 15, 7, 1, WHITE[0]);
  shadedEllipse(p, 50, 10, 4, 3, SKIN); // Hand
  // Handball mit Nähten
  shadedEllipse(p, 51, 5.5, 6, 5.5, ['#c8901a', '#f2c230', '#ffe27a']);
  p.line(45, 5, 57, 6, '#2f6fd8');
  p.line(51, 0, 50, 11, '#2f6fd8');
  p.rect(48, 9, 3, 2, SKIN[1]); // Finger vor dem Ball
}

export function createTitleTextures(scene) {
  makeTexture(scene, 'bg-title', W, H, drawTitle);
  makeTexture(scene, 'title-yanndalf', 60, 82, drawBigYanndalf, { px: 1, outline: '#1c130d' });
}
