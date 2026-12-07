import { fbm, hash, rng, hexToRgb } from './pixel.js';
import { createMap1Textures, HOUSE_SPECS } from './map1Art.js';

// Die Landschaft von Karte 1 (Küstendorf) im Mittagslicht (Entscheide T1 H1 M2 P1 L1 D1 D5 D12).
// Fein gemalt wie Karte 2: jedes Bildschirm-Pixel einzeln.
//
//   - sanfte Hügel, Felder mit Trockenmauern dazwischen, Olivenhaine in Reihen
//   - unten links Felsklippen mit Brandung statt Strand
//   - ein Sandweg mit Karrenspuren und Kieseln
//   - drei Bauernhöfe mit Garten und Hof, drei weisse Windmühlen
//   - rechts die Stadtmauer mit dem Tor, dahinter das Dorf (Kuppel, Glockenturm, Kamine mit Rauch)
//   - Schafe, Hühner und ein Esel mit Karren
// Die Sonne steht hoch oben links: kurze Schatten nach rechts unten.

const W = 1280;
const H = 720;

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const P = (list) => list.map(hexToRgb);

// ---------- Farben ----------

const GRASS = P(['#3a7428', '#468430', '#539436', '#61a23c', '#70b044', '#82bc4c', '#96c858', '#acd468']);
const DRY = P(['#76783a', '#8a8840', '#9e9848', '#b2aa54', '#c4bc62', '#d4cc76']);
const WHEAT = P(['#a08a3a', '#b49a42', '#c6ac4e', '#d6bc5e', '#e4cc70', '#f0dc8a']);
const SAND = P(['#a48256', '#b49262', '#c4a26e', '#d2b07a', '#dec088', '#e8ce98', '#f2dcaa']);
const SOIL = P(['#5a3e28', '#6c4c30', '#7e5a3a', '#906a44']);
const SEA = P(['#0e3a74', '#124a88', '#18599c', '#1f6cb0', '#2884c2', '#33a0d0', '#4cbad8', '#72d0e0']);
const FOAM = P(['#c8ecf2', '#e8f8fa', '#ffffff']);
const CLIFF = P(['#3e3630', '#54493e', '#6c5e4e', '#857462', '#9d8b76', '#b4a28a', '#cab9a0', '#ded0b8', '#eee4d0']);
const STONES = P(['#5e5a52', '#7a766c', '#959084', '#aea99c', '#c6c0b2', '#dad4c6']);
const PAVE = P(['#aeaa9e', '#bebaae', '#ccc8bc', '#dad6cc']);
const WALLC = P(['#8a7e6a', '#b0a48a', '#c8bc9e', '#dcd2b6', '#ece4cc', '#f8f2e0']);
const LIME = hexToRgb('#f8f6ee'); // weisse Kalkfugen im Dorf
const WHITE_HI = hexToRgb('#f6f4ec');
const WHITE_LO = hexToRgb('#c8c4b8');
const FENCE_POST = hexToRgb('#6a4a2a');
const FENCE_RAIL = hexToRgb('#a07a48');
const LEAF = P(['#2e6a2a', '#4e9a3e', '#7ac050', '#a8d870']);
const TOMATO = hexToRgb('#e04030');
const RIM = hexToRgb('#f6ecd2');
const ALGAE = hexToRgb('#3e5a3a');
const FLOWERS = P(['#e0403a', '#f6f2e6', '#f2d040', '#9a6ad0']);
const SHADOW_K = [0.5, 0.58, 0.74]; // Schatten am Mittag: dunkler und etwas bläulich

// ---------- Formen ----------

// Wie weit ein Punkt im Meer liegt: unter 1 = Wasser (unten links)
export function seaValue(x, y) {
  const wobble = (fbm(x / 90, y / 90, 21) - 0.5) * 0.25;
  return (x / 330) ** 2 + ((735 - y) / 330) ** 2 + wobble;
}

// Abstand zu einer Linie aus Punkten (z. B. dem Weg), in Bildpunkten
export function distToPath(path, x, y) {
  let best = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len2 = abx * abx + aby * aby;
    let t = ((x - a.x) * abx + (y - a.y) * aby) / len2;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(a.x + abx * t - x, a.y + aby * t - y);
    if (d < best) best = d;
  }
  return best;
}

// Stadtmauer: Zinnen ab WALL_X - 4, Wehrgang bis WALL_E; beim Tor offen
export const WALL_X = 1176;
const WALL_E = WALL_X + 14;
const GATE = { y: 560, half: 32 };

// Felsen im Meer
const SEA_ROCKS = [
  { x: 70, y: 560, r: 9 },
  { x: 176, y: 676, r: 7 },
  { x: 26, y: 474, r: 6 },
  { x: 94, y: 588, r: 4 },
];

// Bauernhöfe: Haus (Mitte unten), Hof davor, Garten daneben (Rechtecke x0, y0, x1, y1)
const FARMS = [
  { key: 'm1-farm', x: 470, y: 152, yard: [426, 152, 516, 190], garden: [346, 130, 414, 186], hens: 3 },
  { key: 'm1-farm', x: 722, y: 540, flip: true, yard: [676, 540, 770, 586], garden: [780, 508, 834, 588], hens: 5 },
  { key: 'm1-house-2', x: 128, y: 300, yard: [100, 300, 160, 328], garden: [22, 272, 88, 318], hens: 2 },
];
const houseRect = (f) => {
  const w = f.key === 'm1-farm' ? 66 : 40;
  const h = f.key === 'm1-farm' ? 44 : 37;
  return [f.x - w / 2, f.y - h, f.x + w / 2, f.y];
};
const inRect = (x, y, [x0, y0, x1, y1], pad = 0) => x >= x0 - pad && x < x1 + pad && y >= y0 - pad && y < y1 + pad;

const MILLS = [
  { x: 58, y: 374 },
  { x: 378, y: 112 },
  { x: 1062, y: 110 },
];

// Feldweg für den Eselskarren (vom unteren Hof nach links und rechts)
const TRACK = [
  { x: 592, y: 626 },
  { x: 852, y: 626 },
];
const LANE = [
  { x: 720, y: 586 },
  { x: 720, y: 626 },
];

// Olivenhaine: Bäume in Reihen
const GROVES = [
  { x0: 1000, y0: 166, x1: 1150, y1: 252, dx: 34, dy: 28 },
  { x0: 22, y0: 206, x1: 124, y1: 252, dx: 34, dy: 28 },
  { x0: 650, y0: 300, x1: 860, y1: 400, dx: 36, dy: 30 },
  { x0: 344, y0: 540, x1: 440, y1: 636, dx: 32, dy: 28 },
  { x0: 990, y0: 330, x1: 1150, y1: 450, dx: 36, dy: 30 },
];

// Das Dorf hinter der Mauer
const VILLAGE = [
  { key: 'm1-house-3', x: 1214, y: 76 },
  { key: 'm1-house-2', x: 1258, y: 88, smoke: true },
  { key: 'm1-house-0', x: 1222, y: 128, smoke: true },
  { key: 'm1-belltower', x: 1270, y: 160 },
  { key: 'm1-house-3', x: 1212, y: 182 },
  { key: 'm1-house-0', x: 1250, y: 200, flip: true },
  { key: 'm1-house-1', x: 1226, y: 252, smoke: true },
  { key: 'm1-house-3', x: 1268, y: 262 },
  { key: 'm1-dome', x: 1244, y: 330 },
  { key: 'm1-house-2', x: 1220, y: 382, flip: true, smoke: true },
  { key: 'm1-house-3', x: 1266, y: 390 },
  { key: 'm1-house-0', x: 1230, y: 442, smoke: true },
  { key: 'm1-house-3', x: 1270, y: 458 },
  { key: 'm1-house-3', x: 1212, y: 502 },
  { key: 'm1-house-2', x: 1254, y: 512, smoke: true },
  { key: 'm1-house-0', x: 1222, y: 640, smoke: true },
  { key: 'm1-house-3', x: 1266, y: 648 },
];
// Büsche und Zypressen zwischen den Häusern
const VILLAGE_GREEN = [
  { key: 'm1-bush', x: 1206, y: 300 },
  { key: 'm1-cypress', x: 1274, y: 300 },
  { key: 'm1-bush', x: 1272, y: 410 },
  { key: 'm1-bush', x: 1204, y: 458 },
  { key: 'm1-cypress', x: 1206, y: 232 },
  { key: 'm1-bush', x: 1244, y: 150 },
];

export const KIND = { LAND: 1, SEA: 2, CLIFF: 3, PATH: 4, WALL: 5, VILLAGE: 6, FIELDWALL: 7, FARM: 8, TRACK: 9 };

// Unregelmässige Steinplatten (wie auf Karte 2)
function flagstone(x, y, sx, sy, seed) {
  const gx = Math.floor(x / sx);
  const gy = Math.floor(y / sy);
  let d1 = Infinity;
  let d2 = Infinity;
  let id = 0;
  let px = 0;
  let py = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = gx + i;
      const cy = gy + j;
      const qx = (cx + 0.15 + hash(cx, cy, seed) * 0.7) * sx;
      const qy = (cy + 0.15 + hash(cx, cy, seed + 1) * 0.7) * sy;
      const d = Math.hypot(x - qx, (y - qy) * 1.15);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        id = cx * 7919 + cy * 104729;
        px = qx;
        py = qy;
      } else if (d < d2) d2 = d;
    }
  }
  return { id, px, py, edge: d2 - d1 };
}

// Felder: grosse unregelmässige Flächen. Gibt das Feld (a), das Nachbarfeld (b)
// und den Abstand zur Grenze zurück. (Ein Objekt für alles, damit es schnell bleibt.)
const FIELD = { ax: 0, ay: 0, bx: 0, by: 0, bpx: 0, bpy: 0, edge: 0 };
function fieldAt(x, y) {
  const sx = 150;
  const sy = 115;
  const gx = Math.floor(x / sx);
  const gy = Math.floor(y / sy);
  let d1 = Infinity;
  let d2 = Infinity;
  let apx = 0;
  let apy = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = gx + i;
      const cy = gy + j;
      const qx = (cx + 0.2 + hash(cx, cy, 92) * 0.6) * sx;
      const qy = (cy + 0.2 + hash(cx, cy, 93) * 0.6) * sy;
      const d = (x - qx) ** 2 + (y - qy) ** 2;
      if (d < d1) {
        d2 = d1;
        FIELD.bx = FIELD.ax;
        FIELD.by = FIELD.ay;
        FIELD.bpx = apx;
        FIELD.bpy = apy;
        d1 = d;
        FIELD.ax = cx;
        FIELD.ay = cy;
        apx = qx;
        apy = qy;
      } else if (d < d2) {
        d2 = d;
        FIELD.bx = cx;
        FIELD.by = cy;
        FIELD.bpx = qx;
        FIELD.bpy = qy;
      }
    }
  }
  // Abstand zur geraden Grenze zwischen den beiden Feldern
  FIELD.edge = (d2 - d1) / (2 * Math.hypot(apx - FIELD.bpx, apy - FIELD.bpy));
  return FIELD;
}

// ---------- Malen ----------

function paintGround(map) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const kinds = new Uint8Array(W * H);
  const hw = map.pathWidth / 2;
  const pick = (pal, v) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(v * pal.length)))];

  // Höhe der Hügel (für Licht und Schatten)
  const PAD = 4;
  const EW = W + PAD * 2;
  const E = new Float32Array(EW * (H + PAD * 2));
  for (let y = -PAD; y < H + PAD; y++) for (let x = -PAD; x < W + PAD; x++) E[(y + PAD) * EW + x + PAD] = fbm(x / 120, y / 95, 3);
  const e = (x, y) => E[(y + PAD) * EW + x + PAD];

  // Meer nur unten links: einmal ausrechnen
  const SW = 470;
  const SY = 330;
  const SEA_V = new Float32Array(SW * (H - SY));
  for (let y = SY; y < H; y++) for (let x = 0; x < SW; x++) SEA_V[(y - SY) * SW + x] = seaValue(x, y);
  const seaAt = (x, y) => (x >= 0 && x < SW && y >= SY ? SEA_V[(y - SY) * SW + x] : 9);
  const FACE = new Float32Array(SW); // Höhe der Klippe
  for (let x = 0; x < SW; x++) FACE[x] = 30 + fbm(x / 36, 5, 23) * 14;

  const nearSpot = (x, y) => {
    for (const s of map.buildSpots) if (((x - s.x) / 46) ** 2 + ((y - s.y + 8) / 36) ** 2 < 1) return true;
    return false;
  };
  const farmZone = (x, y) => {
    for (const f of FARMS) if (inRect(x, y, f.yard, 10) || inRect(x, y, f.garden, 10) || inRect(x, y, houseRect(f), 10)) return true;
    for (const m of MILLS) if (Math.hypot(x - m.x, y - m.y + 12) < 28) return true;
    return false;
  };
  // Boden der Olivenhaine (mit unregelmässigem Rand)
  const inGrove = (x, y) => {
    for (const g of GROVES) {
      const dx = Math.max(g.x0 - 12 - x, 0, x - g.x1 - 12);
      const dy = Math.max(g.y0 - 26 - y, 0, y - g.y1 - 8);
      if (dx > 30 || dy > 30) continue;
      if (Math.hypot(dx, dy) < 4 + (fbm(x / 16, y / 16, 50) - 0.5) * 26) return true;
    }
    return false;
  };

  // Garten: Beete mit Salat, Kohl und Tomaten, rundherum ein Holzzaun
  const garden = (lx, ly, w, h, x, y) => {
    if (lx === 0 || ly === 0 || lx === w - 1 || ly === h - 1) return (lx + ly) % 4 === 0 ? FENCE_POST : FENCE_RAIL;
    if (ly < 3 || lx < 3 || lx > w - 4) return pick(SOIL, 0.3);
    const ry = (ly - 3) % 7;
    const crop = Math.floor((ly - 3) / 7) % 3;
    const px = (lx - 3) % 5;
    if (ry < 4) {
      if (ry >= 1 && ry <= 2 && px >= 1 && px <= 3) {
        if (crop === 1 && px === 2 && ry === 1) return TOMATO;
        return LEAF[crop === 0 ? 2 : crop === 1 ? 1 : 3 - (px === 2 ? 1 : 0)];
      }
      if (ry === 3 && px >= 1 && px <= 3) return LEAF[0];
      return pick(SOIL, 0.55 + hash(x, y, 34) * 0.4);
    }
    return pick(SOIL, 0.05);
  };
  // Hof: festgetretene Erde, rundherum eine niedrige weisse Mauer (vorne offen)
  const yard = (lx, ly, w, h, x, y, dither) => {
    const entrance = Math.abs(lx - w / 2) < 8 && ly >= h - 3;
    if (!entrance && (lx < 3 || lx >= w - 3 || ly >= h - 3)) return ly === h - 1 || lx === w - 1 ? WHITE_LO : WHITE_HI;
    if (hash(x >> 1, y >> 1, 35) < 0.08) return pick(GRASS, 0.3);
    return pick(SAND, 0.2 + fbm(x / 10, y / 10, 36) * 0.4 + dither * 0.12);
  };
  // Pflaster im Dorf: graue Platten mit weissen Kalkfugen
  const paving = (x, y, dither) => {
    const f = flagstone(x, y, 9, 7, 95);
    if (f.edge < 1.1) return LIME;
    let v = 0.25 + hash(f.id, 1, 96) * 0.5 + dither * 0.1;
    if (f.edge < 2.2) v += x - f.px + (y - f.py) < 0 ? 0.25 : -0.15;
    return pick(PAVE, v);
  };
  // Mauer von oben: Zinnen zur Feldseite, Wehrgang aus Platten
  const wallTop = (x, y, dither) => {
    const wx = x - (WALL_X - 4);
    if (wx < 6) {
      const m = y % 10;
      if (m < 6) return m === 0 ? WALLC[5] : m === 5 ? WALLC[1] : wx === 0 ? WALLC[3] : WALLC[4];
      return m === 6 ? WALLC[0] : WALLC[2];
    }
    if (wx >= 16) return wx === 17 ? WALLC[0] : WALLC[1];
    if (y % 8 === 0 || wx === 6) return WALLC[2];
    return pick(WALLC, 0.55 + hash(x >> 2, y >> 3, 97) * 0.25 + dither * 0.1);
  };

  for (let y = 0; y < H; y++) {
    const inGate = Math.abs(y - GATE.y) < GATE.half;
    for (let x = 0; x < W; x++) {
      const dither = (BAYER[y & 3][x & 3] + 0.5) / 16 - 0.5;
      const sv = seaAt(x, y);
      let kind = KIND.LAND;
      let col;
      let shade = 0;

      if (x >= WALL_E) {
        // Dorf hinter der Mauer, gleich hinter der Mauer liegt ihr Schatten
        kind = KIND.VILLAGE;
        col = paving(x, y, dither);
        if (x < WALL_E + 6 && !inGate) shade = 0.5;
      } else if (x >= WALL_X - 4 && !inGate) {
        kind = KIND.WALL;
        col = wallTop(x, y, dither);
      } else if (sv < 1) {
        // Meer mit Klippen: wie weit ist das Land oberhalb?
        const fh = FACE[x];
        const lim = fh + 24;
        let k = 1;
        while (k <= lim && seaAt(x, y - k) < 1) k++;
        let rockD = 9;
        let rock = null;
        for (const r of SEA_ROCKS) {
          const rd = Math.hypot((x - r.x) / r.r, (y - r.y) / (r.r * 0.75)) - (fbm(x / 3, y / 3, 52) - 0.5) * 0.6;
          if (rd < rockD) {
            rockD = rd;
            rock = r;
          }
        }
        if (k <= fh) {
          // Felswand der Klippe: Kalkstein mit Schichten und Rissen, unten nass
          kind = KIND.CLIFF;
          const t = k / fh;
          const over = 1 + Math.floor(hash(x >> 1, 0, 27) * 3); // Gras hängt über die Kante
          if (k <= over) col = k === over ? GRASS[1] : GRASS[3];
          else if (k <= over + 1) col = RIM;
          else {
            const layer = Math.floor((y + fbm(x / 40, 3, 24) * 10) / 5);
            let v = 0.82 - t * 0.55 + (hash(layer, x >> 4, 25) - 0.5) * 0.14 + dither * 0.1;
            // senkrechte Felsrippen: links hell, rechts dunkel
            const rib = (x + fbm(y / 14, x / 60, 22) * 9) % 8;
            if (rib < 1.2) v -= 0.24;
            else if (rib < 2.6) v += 0.12;
            const crack = hash(x, Math.floor((k + hash(x, 0, 28) * 8) / 9), 29);
            if (crack < 0.04) v -= 0.25;
            if ((y + Math.floor(fbm(x / 30, 1, 21) * 6)) % 9 === 0 && hash(x >> 2, y, 30) < 0.7) v -= 0.12; // Schichten
            if (t > 0.8) v -= 0.18; // nass am Fuss
            col = pick(CLIFF, v);
            if (t > 0.84 && hash(x, y, 31) < 0.35) col = ALGAE;
          }
        } else if (rockD < 1) {
          kind = KIND.CLIFF;
          const lit = (x - rock.x) / rock.r + (y - rock.y) / (rock.r * 0.75);
          col = pick(CLIFF, 0.62 - lit * 0.45 + dither * 0.1 - (y > rock.y + rock.r * 0.3 ? 0.25 : 0));
        } else {
          kind = KIND.SEA;
          const below = k - fh; // wie weit unter dem Fuss der Klippe
          const surf = (k <= lim && below < 2.5 + fbm(x / 6, y / 3, 26) * 4) || sv > 0.985 || (rockD < 1.1 + fbm(x / 4, y / 4, 37) * 0.6 && hash(x >> 1, y, 53) < 0.75);
          if (surf) col = pick(FOAM, 0.4 + hash(x, y, 38) * 0.6);
          else {
            let v = 0.12 + (sv - 0.3) * 0.75 + dither * 0.08;
            if (k <= lim) v += (1 - below / 24) * 0.4; // helles Türkis am Fuss der Klippe
            if (k <= lim && below < 7) v -= 0.12; // Schatten der Klippe im Wasser
            if (rockD < 2.4) v += (2.4 - rockD) * 0.15;
            const wl = (x + y * 0.3) % 11;
            const wh = hash(Math.floor((x + y * 0.3) / 11), y, 31);
            if (wh < 0.035 && wl < 6) v += 0.2; // kleine Wellen
            else if (hash(Math.floor((x + (y - 1) * 0.3) / 11), y - 1, 31) < 0.035 && wl < 6) v -= 0.1;
            col = pick(SEA, v);
          }
        }
      } else {
        // Wiese, Felder, Haine
        const f = fieldAt(x, y);
        const ft = hash(f.ax, f.ay, 94);
        let v = 0.5 + (e(x - 4, y - 4) - e(x + 4, y + 4)) * 5 + (e(x, y) - 0.5) * 0.4 + dither * 0.12 + (hash(x >> 1, y >> 1, 9) - 0.5) * 0.08;
        let pal = GRASS;
        let flowers = fbm(x / 30, y / 30, 47) > 0.64 ? 0.03 : 0.0012;
        if (inGrove(x, y)) {
          pal = DRY;
          v += 0.1;
          if ((y + 3) % 7 === 0 && hash(x >> 2, y, 39) < 0.6) v -= 0.18; // gepflügte Linien
        } else if (ft < 0.2) {
          // Stoppelfeld nach der Ernte, in Reihen
          pal = WHEAT;
          const a = hash(f.ax, f.ay, 98) * Math.PI;
          const s = (((x * Math.cos(a) + y * Math.sin(a)) % 6) + 6) % 6;
          if (s < 1.3) v -= 0.2;
          else if (s < 2.3) v += 0.08;
        } else if (ft < 0.36) v -= 0.12; // satte Weide
        else if (ft > 0.86) flowers *= 2; // Blumenwiese
        if (sv < 1.12 && hash(x, y, 2) < (1.12 - sv) * 8) pal = DRY; // trockenes Gras an der Klippe
        col = pick(pal, v);
        const h = hash(x, y, 1);
        if (h < 0.025) col = pick(pal, v - 0.25); // Grasbüschel
        else if (h < 0.035) col = pick(pal, v + 0.2);
        else if (pal === GRASS && h < 0.035 + flowers) col = FLOWERS[Math.floor(hash(x, y, 40) * 4)];

        // Höfe und Gärten
        for (const fa of FARMS) {
          if (inRect(x, y, fa.garden)) {
            kind = KIND.FARM;
            col = garden(x - fa.garden[0], y - fa.garden[1], fa.garden[2] - fa.garden[0], fa.garden[3] - fa.garden[1], x, y);
          } else if (inRect(x, y, fa.yard)) {
            kind = KIND.FARM;
            col = yard(x - fa.yard[0], y - fa.yard[1], fa.yard[2] - fa.yard[0], fa.yard[3] - fa.yard[1], x, y, dither);
          } else if (x >= fa.yard[0] && x < fa.yard[2] + 2 && y >= fa.yard[3] && y < fa.yard[3] + 2 && Math.abs(x - (fa.yard[0] + fa.yard[2]) / 2) >= 8) {
            shade = 0.4; // Schatten der Hofmauer
          } else if (x >= fa.yard[2] && x < fa.yard[2] + 2 && y >= fa.yard[1] && y < fa.yard[3] + 2) {
            shade = 0.4;
          }
        }

        // Feldweg für den Karren
        if (x > 580 && x < 866 && y > 580 && y < 640) {
          const dt = Math.min(distToPath(TRACK, x, y), distToPath(LANE, x, y));
          if (dt < 6 + (fbm(x / 7, y / 7, 33) - 0.5) * 3) {
            kind = KIND.TRACK;
            let tv = 0.32 + (fbm(x / 12, y / 12, 41) - 0.5) * 0.4 + dither * 0.12;
            if (Math.abs(dt - 3.5) < 0.9) tv -= 0.25;
            col = pick(SAND, tv);
          }
        }

        // Trockenmauern zwischen den Feldern (nicht überall, nicht am Weg und bei den Bauplätzen)
        if (kind === KIND.LAND && f.edge < 4.8 && x < WALL_X - 18 && y > 46 && sv > 1.16) {
          const pair = hash(Math.min(f.ax * 50 + f.ay, f.bx * 50 + f.by), Math.max(f.ax * 50 + f.ay, f.bx * 50 + f.by), 99);
          if (pair > 0.36 && distToPath(map.path, x, y) > hw + 9 && !nearSpot(x, y) && !farmZone(x, y)) {
            if (f.edge < 2.7) {
              // aufgeschichtete Feldsteine: oben hell, unten dunkle Fugen
              kind = KIND.FIELDWALL;
              const row = Math.floor(y / 3);
              const sx = x + (row % 2) * 3;
              const lx = sx % 5;
              const ly = y % 3;
              const hv = hash(Math.floor(sx / 5), row, 100);
              if (lx === 0 || ly === 2) col = STONES[0];
              else col = pick(STONES, 0.35 + hv * 0.45 + (ly === 0 ? 0.2 : 0) + dither * 0.08);
              if (hash(x, y, 102) < 0.04) col = GRASS[2]; // Gras zwischen den Steinen
            } else if (f.bpx - x + (f.bpy - y) < 0) {
              shade = Math.max(shade, 0.5); // Schatten der Mauer (Sonne links oben)
            }
          }
        }
      }

      // Der Weg: Sand mit Karrenspuren und Kieseln, weiche Ränder ins Gras; im Tor und im Dorf gepflastert
      if (kind !== KIND.SEA && kind !== KIND.CLIFF) {
        const d = distToPath(map.path, x, y);
        if (d < hw + 4) {
          if (x >= WALL_X - 12) {
            if (d < hw || x >= WALL_E) {
              kind = d < hw ? KIND.PATH : kind;
              col = paving(x, y, dither);
            }
          } else {
            const border = hw - 2 + (fbm(x / 8, y / 8, 14) - 0.5) * 6;
            if (d < border) {
              kind = KIND.PATH;
              const n = fbm(x / 26, y / 26, 8);
              let v = 0.5 + (n - 0.5) * 0.8 + dither * 0.15;
              const rd = Math.abs(d - 11 - (fbm(x / 30, y / 30, 48) - 0.5) * 3);
              const deep = fbm(x / 40, y / 40, 49) > 0.38 ? 1 : 0.4; // Spuren mal tiefer, mal kaum zu sehen
              if (rd < 1) v -= 0.24 * deep; // Karrenspuren
              else if (rd < 2) v -= 0.1 * deep;
              else if (d < 9) v += 0.05; // Mitte zwischen den Spuren etwas heller
              v -= Math.max(0, d - (hw - 9)) * 0.015;
              col = pick(SAND, v);
              // Kiesel
              const cx = Math.floor(x / 7);
              const cy = Math.floor(y / 6);
              if (hash(cx, cy, 42) < 0.14) {
                const qx = cx * 7 + 1.5 + hash(cx, cy, 43) * 4;
                const qy = cy * 6 + 1.5 + hash(cx, cy, 44) * 3;
                const pr = 0.8 + hash(cx, cy, 45) * 0.9;
                const pd = Math.hypot(x + 0.5 - qx, y + 0.5 - qy);
                if (pd < pr) col = pick(STONES, x < qx && y < qy ? 0.8 : 0.4 + hash(cx, cy, 46) * 0.3);
                else if (pd < pr + 1 && x >= qx && y >= qy) col = pick(SAND, v - 0.3);
              }
            } else if (d < border + 2) {
              col = col.map((c) => c * 0.78); // dichte Grasbüschel am Wegrand
            }
          }
        }
      }

      // Unter dem Torhaus ist es dunkel
      if (inGate && x >= WALL_X - 10 && x < WALL_E + 10) shade = Math.max(shade, 0.55);

      if (shade > 0) {
        const a = Math.min(1, shade + dither * 0.1);
        col = col.map((c, i) => c * (1 - a * (1 - SHADOW_K[i])));
      }
      const i = (y * W + x) * 4;
      img.data[i] = col[0];
      img.data[i + 1] = col[1];
      img.data[i + 2] = col[2];
      img.data[i + 3] = 255;
      kinds[y * W + x] = kind;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, kinds };
}

// ---------- Dinge in der Landschaft ----------

const depthOf = (y) => 3 + y / 1000; // weiter unten = weiter vorne

function placeDecorations(scene, map, kinds) {
  const hw = map.pathWidth / 2;
  const kindAt = (x, y) => kinds[Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)))];
  const blocks = [...FARMS.flatMap((f) => [houseRect(f), f.yard, f.garden]), ...MILLS.map((m) => [m.x - 16, m.y - 50, m.x + 16, m.y + 6])];
  const placed = [];
  // Ist hier Platz (height = wie hoch das Bild nach oben reicht)?
  const free = (x, y, pathGap, spotGap, gap, height = 0) => {
    if (y < 58 || y > 640 || x < 8 || x > WALL_X - 22) return false;
    for (const [dx, dy] of [
      [0, 0],
      [-8, 0],
      [8, 0],
      [0, 5],
      [0, -height],
    ]) {
      const k = kindAt(x + dx, y + dy);
      if (k !== KIND.LAND && k !== KIND.FIELDWALL) return false;
    }
    if (seaValue(x, y) < 1.2) return false;
    for (let up = 0; up <= height; up += 12) if (distToPath(map.path, x, y - up) < hw + pathGap) return false;
    if (distToPath(TRACK, x, y) < 12 || distToPath(LANE, x, y) < 12) return false;
    for (const s of map.buildSpots) {
      if (Math.hypot(s.x - x, (s.y - y) * 1.3) < spotGap) return false;
      if (Math.abs(s.x - x) < 42 && y > s.y && y - height - 20 < s.y + 22) return false; // Krone über einem Turm
    }
    for (const b of blocks) if (inRect(x, y, b, 8)) return false;
    for (const p of placed) if (Math.hypot(p.x - x, p.y - y) < gap) return false;
    for (const p of [map.heroStart, map.heroRespawn]) if (Math.hypot(p.x - x, p.y - y) < 40) return false;
    return true;
  };
  const rand = rng(1234);
  const tree = (x, y, key) => {
    placed.push({ x, y });
    scene.add.image(Math.round(x) + 5, Math.round(y) + 1, 'm1-shadow').setScale(key === 'm1-cypress' ? 0.5 : 0.9, 1).setDepth(1.5);
    scene.add
      .image(Math.round(x), Math.round(y), key)
      .setOrigin(0.5, 0.96)
      .setDepth(depthOf(y))
      .setFlipX(rand() < 0.4);
  };

  // Olivenhaine in Reihen (jede zweite Reihe etwas versetzt)
  for (const g of GROVES) {
    let row = 0;
    for (let y = g.y0; y <= g.y1; y += g.dy, row++) {
      for (let x = g.x0 + (row % 2) * (g.dx / 2); x <= g.x1; x += g.dx) {
        const jx = x + (rand() - 0.5) * 4;
        const jy = y + (rand() - 0.5) * 3;
        if (!free(jx, jy, 14, 46, 20, 26)) continue;
        tree(jx, jy, `m1-olive-${Math.floor(rand() * 3)}`);
      }
    }
  }
  // Zypressen bei den Höfen und Mühlen
  for (const [x, y] of [
    [530, 150],
    [542, 172],
    [664, 530],
    [658, 556],
    [176, 300],
    [90, 360],
    [404, 104],
    [1090, 114],
    [1100, 132],
  ]) {
    if (free(x, y, 12, 44, 12, 38)) tree(x, y, 'm1-cypress');
  }
  // Einzelne Bäume
  let trees = 0;
  for (let i = 0; i < 4000 && trees < 16; i++) {
    const x = 12 + rand() * (WALL_X - 40);
    const y = 70 + rand() * 565;
    if (!free(x, y, 16, 50, 40, 38)) continue;
    trees++;
    tree(x, y, rand() < 0.6 ? `m1-olive-${Math.floor(rand() * 3)}` : 'm1-cypress');
  }
  // Büsche und Steine
  let small = 0;
  for (let i = 0; i < 3000 && small < 28; i++) {
    const x = 12 + rand() * (WALL_X - 40);
    const y = 70 + rand() * 565;
    if (!free(x, y, 10, 40, 22)) continue;
    placed.push({ x, y });
    small++;
    const r = rand();
    scene.add
      .image(Math.round(x), Math.round(y), r < 0.55 ? 'm1-bush' : r < 0.8 ? 'm1-rock-0' : 'm1-rock-1')
      .setOrigin(0.5, 0.85)
      .setDepth(2);
  }
  return { free, placed };
}

// Rauch aus einem Kamin
function addSmoke(scene, x, y) {
  scene.add
    .particles(x, y, 'fx-smoke', {
      speedY: { min: -18, max: -10 },
      speedX: { min: 3, max: 9 },
      lifespan: 2400,
      scale: { start: 0.5, end: 1.8 },
      alpha: { start: 0.45, end: 0 },
      tint: 0xe4e2dc,
      frequency: 380,
    })
    .setDepth(4.9);
}

function chimneyOf(b) {
  const spec = HOUSE_SPECS[b.key];
  if (!spec?.chimney) return null;
  return { x: b.x + (b.flip ? -spec.chimney.x : spec.chimney.x), y: b.y + spec.chimney.y };
}

// Höfe, Windmühlen, Mauer mit Türmen und Tor, Dorf
function addBuildings(scene) {
  for (const f of FARMS) {
    scene.add.image(f.x + 6, f.y + 2, 'm1-shadow-big').setScale(f.key === 'm1-farm' ? 1 : 0.65, 0.8).setDepth(1.5);
    scene.add.image(f.x, f.y, f.key).setOrigin(0.5, 1).setFlipX(!!f.flip).setDepth(depthOf(f.y));
    const c = chimneyOf(f);
    if (c) addSmoke(scene, c.x, c.y);
  }

  // Windmühlen: die Flügel drehen sich (8 Bilder für eine Viertelumdrehung)
  MILLS.forEach((m, i) => {
    scene.add.image(m.x + 5, m.y + 1, 'm1-shadow').setScale(1, 1).setDepth(1.5);
    scene.add.image(m.x, m.y, 'm1-mill').setOrigin(0.5, 1).setDepth(depthOf(m.y));
    const sails = scene.add.image(m.x, m.y - 37, 'm1-sails-0').setDepth(depthOf(m.y) + 0.0005);
    let f = i * 3;
    scene.time.addEvent({
      delay: 150 + i * 25,
      loop: true,
      callback: () => {
        f = (f + 1) % 8;
        sails.setTexture(`m1-sails-${f}`);
      },
    });
  });

  // Dorf hinter der Mauer
  for (const g of VILLAGE_GREEN) scene.add.image(g.x, g.y, g.key).setOrigin(0.5, 1).setDepth(depthOf(g.y));
  for (const b of VILLAGE) {
    scene.add.image(b.x, b.y, b.key).setOrigin(0.5, 1).setFlipX(!!b.flip).setDepth(depthOf(b.y));
    const c = b.smoke && chimneyOf(b);
    if (c) addSmoke(scene, c.x, c.y);
  }

  // Mauertürme mit wehenden Bannern, Torhaus über dem Weg (vor den Gegnern)
  const towers = [150, 340, GATE.y - GATE.half, 662].map((y) => scene.add.image(WALL_X + 5, y, 'm1-tower-0').setOrigin(0.5, 1).setDepth(depthOf(y)));
  let f = 0;
  scene.time.addEvent({
    delay: 450,
    loop: true,
    callback: () => {
      f = 1 - f;
      towers.forEach((t, i) => t.setTexture(`m1-tower-${(f + i) % 2}`));
    },
  });
  scene.add.image(WALL_X + 6, GATE.y + GATE.half + 4, 'm1-gate').setOrigin(0.5, 1).setDepth(20);
}

// Glitzern auf dem Meer und Schaum, der an die Klippen schlägt
function addSea(scene, kinds) {
  const rand = rng(77);
  let n = 0;
  for (let i = 0; i < 600 && n < 22; i++) {
    const x = rand() * 340;
    const y = 420 + rand() * 300;
    if (seaValue(x, y) > 0.86 || kinds[Math.round(y) * W + Math.round(x)] !== KIND.SEA) continue;
    n++;
    const g = scene.add.image(x, y, 'm1-glint').setDepth(1).setAlpha(0);
    scene.tweens.add({ targets: g, alpha: 1, duration: 500 + rand() * 400, delay: rand() * 4000, yoyo: true, repeat: -1, repeatDelay: 1500 + rand() * 3000 });
  }
  // Schaum am Fuss der Klippen: dort, wo die Felswand ins Wasser übergeht
  for (let x = 4; x < 330; x += 16) {
    let foot = -1;
    for (let y = 380; y < H - 2; y++) {
      if (kinds[y * W + x] === KIND.CLIFF && kinds[(y + 1) * W + x] === KIND.SEA) {
        foot = y + 2;
        break;
      }
    }
    if (foot < 0) continue;
    const s = scene.add.image(x, foot, 'm1-foam').setDepth(1.1).setAlpha(0);
    scene.tweens.add({
      targets: s,
      alpha: { from: 0, to: 0.9 },
      y: foot + 3,
      scaleX: 1.3,
      duration: 1100 + rand() * 500,
      delay: rand() * 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
  for (const r of SEA_ROCKS) {
    const s = scene.add.image(r.x, r.y + r.r * 0.75 + 1, 'm1-foam').setDepth(1.1).setAlpha(0);
    scene.tweens.add({ targets: s, alpha: 0.8, scaleX: 1.4, duration: 1300, delay: rand() * 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}

// Schafe: grasen, schauen herum, gehen ein paar Schritte
function addSheep(scene, free, placed) {
  const rand = rng(515);
  const flocks = [
    { x: 500, y: 596, n: 5 },
    { x: 760, y: 432, n: 3 },
    { x: 1080, y: 400, n: 3 },
    { x: 180, y: 380, n: 2 },
  ];
  const sheep = [];
  for (const fl of flocks) {
    for (let k = 0; k < fl.n; k++) {
      let spot = null;
      for (let i = 0; i < 200 && !spot; i++) {
        const x = fl.x + (rand() - 0.5) * 90;
        const y = fl.y + (rand() - 0.5) * 50;
        if (free(x, y, 10, 36, 16)) spot = { x, y };
      }
      if (!spot) continue;
      placed.push(spot);
      const img = scene.add
        .image(Math.round(spot.x), Math.round(spot.y), 'm1-sheep-0')
        .setOrigin(0.5, 1)
        .setDepth(depthOf(spot.y))
        .setFlipX(rand() < 0.5);
      sheep.push({ img, home: spot, graze: false });
    }
  }
  for (const s of sheep) {
    scene.time.addEvent({
      delay: 1000 + rand() * 1800,
      loop: true,
      callback: () => {
        const r = Math.random();
        if (r < 0.45) {
          s.graze = !s.graze;
          s.img.setTexture(s.graze ? 'm1-sheep-1' : 'm1-sheep-0');
        } else if (r < 0.6) {
          s.img.setFlipX(!s.img.flipX);
        } else if (r < 0.8 && !s.graze) {
          // ein paar Schritte (die Schafe schauen nach links, gespiegelt nach rechts)
          const dir = s.img.flipX ? 1 : -1;
          let nx = s.img.x + dir * 6;
          if (Math.abs(nx - s.home.x) > 14) nx = s.img.x - dir * 6;
          scene.tweens.add({ targets: s.img, x: Math.round(nx), duration: 900 });
          scene.tweens.add({ targets: s.img, y: s.home.y - 1, duration: 150, yoyo: true, repeat: 2 });
        }
      },
    });
  }
}

// Hühner auf den Höfen: picken, drehen sich, rennen ein Stück
function addHens(scene) {
  const rand = rng(616);
  for (const f of FARMS) {
    const [x0, y0, x1, y1] = f.yard;
    for (let k = 0; k < f.hens; k++) {
      const x = x0 + 8 + rand() * (x1 - x0 - 16);
      const y = y0 + 10 + rand() * (y1 - y0 - 16);
      const brown = rand() < 0.5 ? 1 : 0;
      const hen = scene.add
        .image(Math.round(x), Math.round(y), `m1-hen-${brown}-0`)
        .setOrigin(0.5, 1)
        .setDepth(depthOf(y))
        .setFlipX(rand() < 0.5);
      let peck = false;
      scene.time.addEvent({
        delay: 400 + rand() * 700,
        loop: true,
        callback: () => {
          const r = Math.random();
          if (r < 0.5) {
            peck = !peck;
            hen.setTexture(`m1-hen-${brown}-${peck ? 1 : 0}`);
          } else if (r < 0.65) {
            hen.setFlipX(!hen.flipX);
          } else if (r < 0.8) {
            peck = false;
            hen.setTexture(`m1-hen-${brown}-0`);
            const nx = Math.max(x0 + 6, Math.min(x1 - 6, hen.x + (Math.random() - 0.5) * 20));
            const ny = Math.max(y0 + 8, Math.min(y1 - 5, hen.y + (Math.random() - 0.5) * 10));
            hen.setFlipX(nx > hen.x);
            scene.tweens.add({ targets: hen, x: Math.round(nx), y: Math.round(ny), duration: 350, onComplete: () => hen.setDepth(depthOf(hen.y)) });
          }
        },
      });
    }
  }
}

// Esel mit Karren fährt auf dem Feldweg hin und her
function addCart(scene) {
  const y = TRACK[0].y + 2;
  const ends = [TRACK[0].x + 24, TRACK[1].x - 24];
  const cart = scene.add.image(ends[0], y, 'm1-cart-0').setOrigin(0.5, 1).setDepth(depthOf(y));
  let frame = 0;
  let moving = false;
  scene.time.addEvent({
    delay: 220,
    loop: true,
    callback: () => {
      if (!moving) return;
      frame = 1 - frame;
      cart.setTexture(`m1-cart-${frame}`);
    },
  });
  let target = 1;
  const go = () => {
    const to = ends[target];
    cart.setFlipX(to < cart.x); // der Esel zieht nach rechts, gespiegelt nach links
    moving = true;
    scene.tweens.add({
      targets: cart,
      x: to,
      duration: (Math.abs(to - cart.x) / 20) * 1000,
      onComplete: () => {
        moving = false;
        target = 1 - target;
        scene.time.delayedCall(2500 + Math.random() * 3500, go);
      },
    });
  };
  scene.time.delayedCall(1500, go);
}

export function createMap1Background(scene, map) {
  createMap1Textures(scene);
  const key = 'bg-map1';
  let painted = scene.registry.get('map1-painted');
  if (!scene.textures.exists(key) || !painted) {
    painted = paintGround(map);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, painted.canvas);
    scene.registry.set('map1-painted', painted);
  }
  scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(0);
  const { free, placed } = placeDecorations(scene, map, painted.kinds);
  addBuildings(scene);
  addSea(scene, painted.kinds);
  addSheep(scene, free, placed);
  addHens(scene);
  addCart(scene);
}
