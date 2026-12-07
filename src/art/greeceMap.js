import { makeTexture, fbm, hash, lighten, darken, mix } from './pixel.js';

// Die Landkarte von Griechenland (MapScene, zwischen den Karten), als Pixel-Kunst:
// 1 Kunst-Pixel = 2 Bildschirm-Pixel, also 640 × 360 Kunst-Pixel.
// Festland im Norden, die Peloponnes im Südwesten (an ihrer Südspitze der Eingang zur Unterwelt),
// Kreta im Süden (das Labyrinth) und Inseln in der Ägäis. Licht kommt von links oben.

const W = 640;
const H = 360;
const S = 2; // Bildschirm-Pixel pro Kunst-Pixel

// Landformen: Ellipsen [Mitte x, Mitte y, Halbachse x, Halbachse y, Drehung]
const SHAPES = [
  [250, 30, 290, 95, 0], // Festland im Norden (geht über den oberen Rand hinaus)
  [370, 140, 105, 40, -0.45], // Festland nach Südosten (dort liegt das Küstendorf)
  [190, 150, 75, 42, 0.35], // Westküste
  [268, 196, 42, 18, 0.5], // Landenge zur Peloponnes
  [222, 245, 72, 46, 0.15], // Peloponnes
  [196, 292, 20, 30, 0.25], // Finger im Westen (Kap der Unterwelt)
  [242, 294, 15, 30, -0.1], // Finger in der Mitte
  [280, 278, 14, 26, -0.45], // Finger im Osten
  [400, 306, 104, 14, -0.07], // Kreta
  [470, 205, 15, 9, 0.3], // Inseln der Ägäis
  [512, 246, 11, 8, 0],
  [548, 168, 13, 9, -0.4],
  [452, 258, 9, 6, 0],
  [540, 292, 8, 6, 0],
  [596, 232, 16, 11, 0.5],
  [425, 230, 7, 5, 0],
  [640, 120, 70, 120, 0], // Küste rechts (Kleinasien)
];

// Gebirgszüge: [x0, y0, x1, y1, Breite, Höhe]
const RIDGES = [
  [110, 30, 230, 75, 26, 0.55],
  [230, 75, 300, 100, 22, 0.75], // um den Bergpass herum am höchsten
  [300, 100, 420, 55, 24, 0.5],
  [200, 225, 240, 260, 20, 0.35], // Berge der Peloponnes
  [330, 304, 460, 300, 9, 0.3], // Kreta
  [590, 60, 640, 180, 30, 0.4],
];

function segDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - x0 - t * dx, py - y0 - t * dy);
}

// Land: > 0, Meer: < 0 (je weiter weg von der Küste, desto kleiner)
function landValue(x, y) {
  let h = -1;
  for (const [cx, cy, rx, ry, rot] of SHAPES) {
    const c = Math.cos(-rot);
    const s = Math.sin(-rot);
    const u = (x - cx) * c - (y - cy) * s;
    const v = (x - cx) * s + (y - cy) * c;
    h = Math.max(h, 1 - Math.hypot(u / rx, v / ry));
  }
  return h + (fbm(x / 26, y / 26, 7) - 0.5) * 0.5 + (fbm(x / 8, y / 8, 8) - 0.5) * 0.12;
}

// Höhe über dem Meer (nur auf dem Land sinnvoll)
function elevation(x, y, h) {
  let e = Math.min(0.3, h * 0.6);
  for (const [x0, y0, x1, y1, w, amp] of RIDGES) {
    const d = segDist(x, y, x0, y0, x1, y1);
    e += amp * Math.exp(-(d * d) / (w * w));
  }
  return e + (fbm(x / 11, y / 11, 9) - 0.5) * 0.35 * Math.min(1, e * 2);
}

const GRASS = ['#6f9a42', '#7fa84a', '#8cb252'];
const FOREST = '#3f6a30';
const HILL = '#a89a5c';
const ROCK = '#8e7c68';
const ROCK_HI = '#b8a68c';
const SNOW = '#eeeae2';
const SAND = '#e4d09a';

function paintLand(x, y, h) {
  const e = elevation(x, y, h);
  // Licht von links oben: Hänge zum Licht hin heller, abgewandte dunkler
  const eNW = elevation(x - 1.5, y - 1.5, landValue(x - 1.5, y - 1.5));
  const slope = Math.max(-1, Math.min(1, (e - eNW) * 9));
  let c;
  if (h < 0.035) c = SAND;
  else if (e > 0.95) c = SNOW;
  else if (e > 0.52) c = mix(ROCK, ROCK_HI, fbm(x / 5, y / 5, 12) * 0.6);
  else if (e > 0.34) c = mix(HILL, ROCK, (e - 0.34) / 0.18);
  else {
    const n = fbm(x / 9, y / 9, 10);
    c = GRASS[Math.min(2, Math.floor(n * 3))];
    if (fbm(x / 16, y / 16, 11) > 0.6 && e < 0.3) c = hash(x, y, 13) < 0.5 ? FOREST : darken(FOREST, 0.15); // Wälder
    c = mix(c, HILL, Math.max(0, (e - 0.22) / 0.12) * 0.7);
  }
  if (h >= 0.035) c = slope > 0 ? lighten(c, slope * 0.25) : darken(c, -slope * 0.3);
  return c;
}

function paintSea(x, y, h) {
  const depth = -h;
  if (depth < 0.018) return '#c4e8ee'; // Gischt an der Küste
  if (depth < 0.07) return '#58aec8';
  const n = fbm(x / 20, y / 14, 21) * 0.12;
  if (depth < 0.22) return mix('#3c8cb8', '#2f78a8', n * 4);
  return mix('#2a6c9e', '#22598a', n * 4);
}

// Malt die ganze Karte in ein Canvas (1280 × 720)
function paintMap() {
  const small = document.createElement('canvas');
  small.width = W;
  small.height = H;
  const ctx = small.getContext('2d');
  const img = ctx.createImageData(W, H);
  const put = (x, y, hex) => {
    const n = parseInt(hex.slice(1), 16);
    const i = (y * W + x) * 4;
    img.data[i] = (n >> 16) & 255;
    img.data[i + 1] = (n >> 8) & 255;
    img.data[i + 2] = n & 255;
    img.data[i + 3] = 255;
  };
  const land = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) land[y * W + x] = landValue(x, y);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const h = land[y * W + x];
      let c = h > 0 ? paintLand(x, y, h) : paintSea(x, y, h);
      // dunkle Küstenlinie (Land neben Meer)
      if (h > 0 && h < 0.06) {
        const sea = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const xx = x + dx;
          const yy = y + dy;
          return xx >= 0 && yy >= 0 && xx < W && yy < H && land[yy * W + xx] <= 0;
        });
        if (sea) c = '#7a5a34';
      }
      // Rand der Karte etwas dunkler (wie altes Papier im Schatten)
      const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
      if (edge < 24) c = darken(c, ((24 - edge) / 24) * 0.35);
      put(x, y, c);
    }
  }
  ctx.putImageData(img, 0, 0);

  // Wellen im tiefen Wasser: kleine helle Bögen
  ctx.fillStyle = '#7cc4e0';
  for (let y = 8; y < H - 8; y += 9) {
    for (let x = 8; x < W - 8; x += 13) {
      const ox = x + Math.floor(hash(x, y, 31) * 9);
      const oy = y + Math.floor(hash(x, y, 32) * 5);
      if (land[oy * W + ox] > -0.16 || hash(x, y, 33) < 0.45) continue;
      ctx.fillRect(ox, oy, 1, 1);
      ctx.fillRect(ox + 1, oy - 1, 2, 1);
      ctx.fillRect(ox + 3, oy, 1, 1);
    }
  }

  // Kleine Bäume in den Wäldern und Gipfel-Dreiecke im Gebirge
  for (let y = 4; y < H - 4; y += 5) {
    for (let x = 4; x < W - 4; x += 6) {
      const ox = x + Math.floor(hash(x, y, 41) * 4);
      const oy = y + Math.floor(hash(x, y, 42) * 3);
      const h = land[oy * W + ox];
      if (h < 0.06) continue;
      const e = elevation(ox, oy, h);
      if (e > 0.56 && hash(x, y, 43) < 0.5) {
        // Berggipfel: helle linke, dunkle rechte Seite
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = '#d8ccb8';
          ctx.fillRect(ox - i, oy - 3 + i, i + 1, 1);
          ctx.fillStyle = '#5e5044';
          ctx.fillRect(ox + 1, oy - 3 + i, i, 1);
        }
        if (e > 0.9) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ox, oy - 3, 1, 2);
        }
      } else if (e < 0.3 && fbm(ox / 16, oy / 16, 11) > 0.6 && hash(x, y, 44) < 0.7) {
        ctx.fillStyle = '#2c4e22';
        ctx.fillRect(ox, oy - 2, 1, 3);
        ctx.fillRect(ox - 1, oy - 1, 3, 1);
        ctx.fillStyle = '#5a8a3a';
        ctx.fillRect(ox, oy - 2, 1, 1);
      }
    }
  }

  // Windrose unten links im Meer
  const rx = 60;
  const ry = 318;
  ctx.fillStyle = '#e9c25a';
  for (let i = -9; i <= 9; i++) {
    const w = Math.max(0, 2 - Math.floor(Math.abs(i) / 4));
    ctx.fillRect(rx - w, ry + i, w * 2 + 1, 1);
    ctx.fillRect(rx + i, ry - w, 1, w * 2 + 1);
  }
  ctx.fillStyle = '#8a5a1a';
  ctx.fillRect(rx, ry - 9, 1, 9);
  ctx.fillRect(rx, ry, 9, 1);
  ctx.fillStyle = '#f4e9dc';
  ctx.fillRect(rx - 1, ry - 13, 3, 1); // N
  ctx.fillRect(rx - 1, ry - 16, 1, 3);
  ctx.fillRect(rx + 1, ry - 16, 1, 3);
  ctx.fillRect(rx, ry - 15, 1, 1);

  // Goldener Rahmen
  ctx.fillStyle = '#3a2412';
  ctx.fillRect(0, 0, W, 3);
  ctx.fillRect(0, H - 3, W, 3);
  ctx.fillRect(0, 0, 3, H);
  ctx.fillRect(W - 3, 0, 3, H);
  ctx.fillStyle = '#c89a3a';
  ctx.fillRect(3, 3, W - 6, 1);
  ctx.fillRect(3, H - 4, W - 6, 1);
  ctx.fillRect(3, 3, 1, H - 6);
  ctx.fillRect(W - 4, 3, 1, H - 6);
  return small;
}

// ---------- Ortsbilder (je Karte ein kleines Bild auf der Landkarte) ----------

const INK = '#1c130d';

// Küstendorf: weisse Häuser mit roten und blauen Dächern, ein Boot am Ufer
function drawVillage(p) {
  const house = (x, y, w, h, roof) => {
    p.rect(x, y, w, h, '#f4f1ea');
    p.rect(x + w - 1, y, 1, h, '#c8c2b4');
    p.rect(x - 1, y - 2, w + 2, 2, roof);
    p.rect(x - 1, y - 2, w + 2, 1, lighten(roof, 0.3));
    p.rect(x + 1, y + h - 3, 2, 3, '#5a3a1e');
    p.px(x + w - 3, y + 1, '#3a6a9a');
  };
  house(2, 7, 7, 6, '#c0502a');
  house(11, 4, 8, 9, '#3a6aaa');
  house(8, 10, 6, 5, '#c0502a');
  p.rect(0, 15, 22, 2, '#e4d09a'); // Strand
  // Boot
  p.rect(16, 17, 6, 2, '#7a4a26');
  p.rect(17, 19, 4, 1, '#5a3418');
  p.rect(19, 12, 1, 5, '#5a3418');
  p.rect(20, 13, 2, 3, '#f4f1ea');
}

// Bergpass: ein Felsgipfel mit einem kleinen weissen Tempel, grünes Leuchten (Medusa)
function drawPass(p) {
  for (let y = 0; y < 14; y++) {
    const half = 3 + y * 0.9;
    p.rect(12 - half, 6 + y, half, 1, '#a8967c');
    p.rect(12, 6 + y, half, 1, '#6e604e');
  }
  p.rect(5, 2, 14, 1, '#f4f1ea'); // Dach
  p.rect(6, 1, 12, 1, '#f4f1ea');
  p.rect(8, 0, 8, 1, '#e0dcd2');
  for (const x of [6, 9, 12, 15, 17]) p.rect(x, 3, 1, 4, x < 12 ? '#f4f1ea' : '#c8c2b4');
  p.rect(5, 7, 14, 1, '#d8d2c4');
  p.px(11, 5, '#9dff5a');
  p.px(12, 5, '#9dff5a');
  p.px(3, 14, '#3f6a30'); // Kiefern am Hang
  p.rect(2, 15, 3, 2, '#3f6a30');
  p.rect(19, 15, 3, 2, '#3f6a30');
}

// Labyrinth: Mauern im Quadrat, oben die Hörner des Minotaurus
function drawMaze(p) {
  p.rect(0, 4, 20, 16, '#a89070');
  const wall = '#e0d0b0';
  p.rect(0, 4, 20, 1, wall);
  p.rect(0, 19, 20, 1, darken(wall, 0.3));
  p.rect(0, 4, 1, 16, wall);
  p.rect(19, 4, 1, 16, darken(wall, 0.3));
  p.rect(3, 7, 14, 1, wall);
  p.rect(3, 7, 1, 10, wall);
  p.rect(3, 16, 11, 1, wall);
  p.rect(16, 7, 1, 7, wall);
  p.rect(6, 10, 8, 1, wall);
  p.rect(13, 10, 1, 4, wall);
  p.rect(6, 10, 1, 4, wall);
  p.rect(6, 13, 5, 1, wall);
  p.rect(9, 1, 2, 3, '#5a3418'); // Stierkopf mit Hörnern
  p.rect(7, 2, 6, 2, '#5a3418');
  p.px(5, 0, '#efe6d0');
  p.px(6, 1, '#efe6d0');
  p.px(14, 0, '#efe6d0');
  p.px(13, 1, '#efe6d0');
  p.px(9, 2, '#ff5a3a');
  p.px(10, 2, '#ff5a3a');
}

// Eingang zur Unterwelt: Höhle im Fels, darin glüht es rot
function drawRift(p) {
  for (let y = 0; y < 14; y++) {
    const half = 4 + y * 0.8;
    p.rect(11 - half, 3 + y, half, 1, '#7a6a5a');
    p.rect(11, 3 + y, half, 1, '#4a3e34');
  }
  p.ellipse(11, 13, 5, 5, '#1a0806');
  p.ellipse(11, 15, 3.5, 3, '#a8301a');
  p.ellipse(11, 16, 2, 2, '#ff8a3a');
  p.px(11, 17, '#ffe0a0');
  p.px(7, 9, '#ff5a2a');
  p.px(15, 7, '#ff5a2a');
}

export function createGreeceMapTextures(scene) {
  if (!scene.textures.exists('bg-greece')) {
    const small = paintMap();
    const tex = scene.textures.createCanvas('bg-greece', W * S, H * S);
    const big = tex.getContext();
    big.imageSmoothingEnabled = false;
    big.drawImage(small, 0, 0, W * S, H * S);
    tex.refresh();
  }
  const FINE = { px: S, outline: INK };
  makeTexture(scene, 'gm-map1', 22, 20, drawVillage, FINE);
  makeTexture(scene, 'gm-map2', 24, 20, drawPass, FINE);
  makeTexture(scene, 'gm-map3', 20, 20, drawMaze, FINE);
  makeTexture(scene, 'gm-map4', 22, 18, drawRift, FINE);
  // Segelschiff, das auf dem Meer schaukelt
  makeTexture(
    scene,
    'gm-ship',
    14,
    12,
    (p) => {
      p.rect(2, 8, 10, 2, '#7a4a26');
      p.rect(3, 10, 8, 1, '#5a3418');
      p.rect(7, 1, 1, 7, '#5a3418');
      p.rect(3, 2, 4, 5, '#f4f1ea');
      p.rect(8, 2, 3, 4, '#d8d2c4');
      p.rect(3, 4, 4, 1, '#c0502a');
    },
    FINE
  );
}

// Dem Landwert entsprechend: liegt der Punkt (Bildschirm-Pixel) auf dem Land?
export function isLand(x, y) {
  return landValue(x / S, y / S) > 0;
}
