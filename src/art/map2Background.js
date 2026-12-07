import Phaser from 'phaser';
import { fbm, hash, rng, hexToRgb } from './pixel.js';
import { distToPath } from './map1Background.js';
import { createMap2Textures } from './map2Art.js';
import { stoneKey } from './stone.js';

// Die Landschaft von Karte 2 (Bergpass) im Abendrot (Entscheid S2).
// Feiner gemalt als Karte 1: jedes Bildschirm-Pixel einzeln (1 Kunst-Pixel = 1 Pixel).
//
// Aufbau von oben nach unten:
//   Himmel mit fernen Gipfeln und Sonne, dann eine Felswand mit dem Pass (oben rechts),
//   drei Terrassen mit kleinen Felsstufen dazwischen, rechts der Felsen mit Medusas Tempel,
//   links ein Bach, der in drei Wasserfällen hinunterstürzt, unten die Mauer mit dem Tor
//   und dahinter das Bergdorf.
// Die Sonne steht tief oben in der Mitte: Felswände, die zu uns schauen, liegen im Schatten
// und werfen lange violette Schatten nach unten.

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

const SKY_STOPS = [
  [0, '#24142e'],
  [11, '#3c1d40'],
  [20, '#62284a'],
  [28, '#9a3a4a'],
  [36, '#d06044'],
  [44, '#ee8c4e'],
  [52, '#fbbc6a'],
  [60, '#fde08e'],
].map(([y, c]) => [y, hexToRgb(c)]);
const FAR = P(['#4e2a4a', '#643654', '#7e4458', '#9c545c', '#c06c5e']);
const ROCK = P(['#22141e', '#33202b', '#482a33', '#603439', '#7c4642', '#9a5c4c', '#b8745a', '#d48e62', '#eaaa70', '#f6c682']);
const GRASS = P(['#363230', '#44422f', '#535234', '#626038', '#726c3c', '#847840', '#988646', '#b0964e']);
const SOIL = P(['#3e302e', '#4c3a34', '#5c463a', '#6c5240', '#7c5e46', '#8e6a4c', '#a27a54']);
const PATH_C = P(['#9a7e66', '#b0957a', '#c4aa8a', '#d4bc9a', '#e2cca8', '#eed9b6']);
const SLAB = P(['#b4a290', '#c6b4a0', '#d6c4ae', '#e4d4bc']);
const WATER = P(['#2a4068', '#38588a', '#5078aa', '#7ea4c8']);
const FALLS = P(['#4a74a8', '#8ab2d6', '#c8dcec', '#f4f0ea']);
const FLOOR = P(['#7e6e70', '#9c8c86', '#b8a898', '#d2c2ae']);
const WALL_C = P(['#6e5a58', '#a08a76', '#b49c84', '#c4ae94', '#dcc4a4', '#f2dcbc']);
const SHADOW_K = [0.42, 0.36, 0.58]; // Schatten: dunkler und violetter

const SUN = { x: 610, y: 52, r: 12 };

// ---------- Formen der Landschaft ----------

export const PASS_X = 1050; // dort kommt der Weg über den Pass
export const GATE = { x: 470, half: 32 };
export const WALL_TOP = 576; // Mauer unten: Wehrgang 576–584, Mauerfront 584–612
const WALL_WALK = 584;
const WALL_BOTTOM = 612;
export const TEMPLE = { x: 1190, y: 290 }; // Mitte der untersten Tempelstufe

// Der Bach links (Mittellinie), er fällt über die Felswand und beide Felsstufen
const STREAM = [
  { x: 72, y: 36 },
  { x: 72, y: 94 },
  { x: 84, y: 140 },
  { x: 70, y: 190 },
  { x: 80, y: 250 },
  { x: 82, y: 276 },
  { x: 96, y: 320 },
  { x: 82, y: 372 },
  { x: 88, y: 420 },
  { x: 90, y: 446 },
  { x: 104, y: 492 },
  { x: 94, y: 540 },
  { x: 96, y: 640 },
];

// Linien, die für jede Spalte (x) oder Zeile (y) einmal berechnet werden
function buildShape() {
  const s = {
    farTop: new Float32Array(W),
    sky: new Float32Array(W), // bis hier Himmel
    base: new Float32Array(W), // Fuss der grossen Felswand
    c1: new Float32Array(W), // obere Kante der ersten Felsstufe
    h1: new Float32Array(W), // ihre Höhe
    c2: new Float32Array(W),
    h2: new Float32Array(W),
    plBot: new Float32Array(W), // vordere Kante des Tempelfelsens
    plLeft: new Float32Array(H), // linke Kante des Tempelfelsens
  };
  for (let x = 0; x < W; x++) {
    s.farTop[x] = 36 + fbm(x / 95, 1, 37) * 18 - Math.abs(Math.sin(x / 61)) * 4;
    // Gipfel ragen bis unter die obere Leiste, dazwischen sieht man den Abendhimmel (bei der Sonne eine tiefe Kerbe)
    s.sky[x] = 44 + (fbm(x / 45, 2, 31) - 0.5) * 34 + (fbm(x / 11, 2, 38) - 0.5) * 8 + 16 * Math.exp(-(((x - SUN.x) / 60) ** 2));
    s.base[x] = 88 + (fbm(x / 50, 3, 32) - 0.5) * 10;
    s.c1[x] = 236 + (fbm(x / 45, 7.7, 35) - 0.5) * 16;
    s.h1[x] = 22 + fbm(x / 30, 1, 39) * 8;
    s.c2[x] = 406 + (fbm(x / 45, 8.8, 36) - 0.5) * 16;
    s.h2[x] = 22 + fbm(x / 30, 2, 39) * 8;
    s.plBot[x] = 336 + (fbm(x / 40, 4.4, 34) - 0.5) * 12;
  }
  for (let y = 0; y < H; y++) s.plLeft[y] = 1100 + (fbm(y / 40, 3.3, 33) - 0.5) * 16;
  // Becken unter den Wasserfällen
  s.pools = [
    { x: 74, y: s.base[72] + 9, rx: 15, ry: 8 },
    { x: 82, y: s.c1[81] + s.h1[81] + 7, rx: 14, ry: 7 },
    { x: 90, y: s.c2[89] + s.h2[89] + 7, rx: 15, ry: 8 },
  ];
  return s;
}

// Unregelmässige Steinplatten: welche Platte (id), wie nah an einer Fuge (edge), wo ihre Mitte ist
function flagstone(x, y, sx, sy, seed) {
  const gx = Math.floor(x / sx);
  const gy = Math.floor(y / sy);
  let d1 = Infinity;
  let d2 = Infinity;
  let best = null;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = gx + i;
      const cy = gy + j;
      const px = (cx + 0.15 + hash(cx, cy, seed) * 0.7) * sx;
      const py = (cy + 0.15 + hash(cx, cy, seed + 1) * 0.7) * sy;
      const d = Math.hypot(x - px, (y - py) * 1.15);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        best = { id: cx * 7919 + cy * 104729, px, py };
      } else if (d < d2) d2 = d;
    }
  }
  return { ...best, edge: d2 - d1 };
}

// Wie breit die Schlucht am Pass ist (halbe Breite)
const passHalf = (y) => 40 + Math.max(0, 95 - y) * 0.25;

// Was liegt an einem Punkt? (für das Malen und für das Verteilen von Bäumen und Ziegen)
export const KIND = { SKY: 1, BAND: 2, PASS: 3, PASSWALL: 4, PLATEAU: 5, PFACE: 6, CLIFF: 7, GROUND: 8, WALL: 9, VILLAGE: 10, WATER: 11, PATH: 12 };

// ---------- Malen ----------

function paintGround(map) {
  const s = buildShape();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const kinds = new Uint8Array(W * H);
  const hw = map.pathWidth / 2;

  // Rauschen für Bodenwellen (E) und Felsstruktur (R), einmal für das ganze Bild
  const E = new Float32Array((W + 4) * (H + 4));
  const R = new Float32Array((W + 4) * (H + 4));
  for (let y = -2; y < H + 2; y++) {
    for (let x = -2; x < W + 2; x++) {
      const i = (y + 2) * (W + 4) + (x + 2);
      E[i] = fbm(x / 38, y / 30, 3);
      R[i] = fbm(x / 14, y / 10, 50);
    }
  }
  const e = (x, y) => E[(y + 2) * (W + 4) + (x + 2)];
  const r = (x, y) => R[(y + 2) * (W + 4) + (x + 2)];

  const pick = (pal, v) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(v * pal.length)))];

  // Fels: senkrechte Rippen und Risse; Kanten, die nach links schauen, fangen etwas Licht
  const rock = (x, y, v, bias, dither) => {
    const lx = Math.max(-0.12, Math.min(0.12, (r(x - 1, y) - r(x + 1, y)) * 4));
    const ribs = fbm(x / 4, y / 26, 54) - 0.5; // senkrechte Rippen
    let t = 0.47 - v * 0.24 + bias + lx + ribs * 0.34 + dither * 0.1;
    if ((y + r(x, y) * 40) % 11 < 1 && hash(x >> 3, y, 53) < 0.6) t -= 0.07; // Gesteinsschichten
    const crack = hash(x, Math.floor((y + hash(x, 0, 52) * 14) / 14), 51);
    if (crack < 0.025) t -= 0.2; // Risse
    else if (crack < 0.03) t += 0.12;
    return pick(ROCK, t);
  };
  // Boden der Terrassen: trockenes Gras und steinige Erde
  const ground = (x, y, bias, dither) => {
    const slope = (e(x - 2, y - 2) - e(x + 2, y + 2)) * 7;
    const v = 0.52 + slope + (e(x, y) - 0.5) * 0.22 + (hash(x >> 1, y >> 1, 9) - 0.5) * 0.12 + bias + dither * 0.14;
    const soil = fbm(x / 70, y / 56, 40) + dither * 0.05 < 0.38;
    const h = hash(x, y, 1);
    if (soil) {
      // grössere Steine (einer pro Feld, nicht überall)
      const cx = Math.floor(x / 9);
      const cy = Math.floor(y / 7);
      if (hash(cx, cy, 60) < 0.2) {
        const sx = cx * 9 + 1 + hash(cx, cy, 61) * 7;
        const sy = cy * 7 + 1 + hash(cx, cy, 62) * 5;
        const d = Math.hypot(x - sx, (y - sy) * 1.3);
        if (d < 1.9) return pick(SOIL, x < sx || y < sy ? 0.9 : 0.4);
        if (d < 2.8 && y > sy && x >= sx) return SOIL[1]; // Schatten des Steins
      }
      if (h < 0.015) return pick(SOIL, v + 0.35); // Kiesel
      if (h < 0.03) return pick(SOIL, v - 0.25);
      return pick(SOIL, v);
    }
    let c = pick(GRASS, v);
    if (h < 0.03) c = pick(GRASS, v - 0.3); // Grasbüschel
    else if (h < 0.033) c = hexToRgb('#a070c0'); // Bergblumen
    else if (h < 0.036) c = hexToRgb('#f0cc50');
    else if (h < 0.0375) c = hexToRgb('#f4ece0');
    else if (h < 0.0385) c = hexToRgb('#e0604a');
    return c;
  };

  const skyColor = (x, y, dither) => {
    const ds = Math.hypot(x - SUN.x, (y - SUN.y) * 1.5);
    if (ds < SUN.r) return hexToRgb(ds < SUN.r - 2 ? '#fff6d0' : '#ffe08a');
    const yy = y + Math.max(0, 1 - ds / 110) * 18; // heller Schein um die Sonne
    // Wolkenstreifen, unten vom Abendlicht angestrahlt
    const cloud = fbm(x / 90, y / 4, 44);
    if (y > 6 && y < 36 && cloud > 0.64) return hexToRgb(cloud > 0.7 && fbm(x / 90, (y + 1) / 4, 44) < 0.64 ? '#f6a46a' : yy < 22 ? '#6a2e52' : '#b8565a');
    for (let i = 0; i < SKY_STOPS.length - 1; i++) {
      const [y0, c0] = SKY_STOPS[i];
      const [y1, c1] = SKY_STOPS[i + 1];
      if (yy < y1) return (yy - y0) / (y1 - y0) + dither * 0.9 > 0.5 ? c1 : c0;
    }
    return SKY_STOPS[SKY_STOPS.length - 1][1];
  };

  const farColor = (x, y, dither) => {
    const t = (y - s.farTop[x]) / 24;
    if (s.farTop[x] < 31 && t < 0.14) return hexToRgb(t < 0.05 ? '#ffe0c0' : '#e8a8a0'); // Schnee im Abendrot
    if (t < 0.04) return hexToRgb('#e49068');
    const v = 0.5 - t * 0.35 + (fbm(x / 16, y / 12, 45) - 0.5) * 0.7 + dither * 0.15;
    return pick(FAR, v);
  };

  for (let y = 0; y < H; y++) {
    const pl = s.plLeft[y];
    for (let x = 0; x < W; x++) {
      const dither = (BAYER[y & 3][x & 3] + 0.5) / 16 - 0.5;
      const sky = s.sky[x];
      const base = s.base[x];
      const c1 = s.c1[x];
      const c1b = c1 + s.h1[x];
      const c2 = s.c2[x];
      const c2b = c2 + s.h2[x];
      const plBot = s.plBot[x];
      const pass = Math.abs(x - PASS_X) - passHalf(y);
      let kind;
      let col;
      let shade = 0; // 0 = Sonne, 1 = voller Schatten
      let faceV = 0; // wie weit unten in einer Felswand (für die Rampen)

      if (y >= WALL_BOTTOM) {
        kind = KIND.VILLAGE;
      } else if (y >= WALL_TOP && Math.abs(x - GATE.x) >= GATE.half) {
        kind = KIND.WALL;
      } else if (pass < 0 && y < base + 4) {
        kind = KIND.PASS;
      } else if (pass < 9 && y < base) {
        kind = KIND.PASSWALL;
      } else if (y < sky) {
        kind = KIND.SKY;
      } else if (y < base) {
        kind = KIND.BAND;
      } else if (x >= pl && y < plBot) {
        kind = KIND.PLATEAU;
      } else if (x >= pl - 9 && y < plBot + 26) {
        kind = KIND.PFACE;
      } else if ((y >= c1 && y < c1b && x < pl - 9) || (y >= c2 && y < c2b)) {
        kind = KIND.CLIFF;
      } else {
        kind = KIND.GROUND;
      }

      // Farbe je nach Art
      switch (kind) {
        case KIND.SKY:
          col = y >= s.farTop[x] ? farColor(x, y, dither) : skyColor(x, y, dither);
          break;
        case KIND.BAND: {
          const v = (y - sky) / (base - sky);
          col = y - sky < 1.5 ? hexToRgb('#f6c682') : y - sky < 3 ? pick(ROCK, 0.85) : rock(x, y, v, 0.02, dither);
          break;
        }
        case KIND.PASS:
          col = ground(x, y, 0, dither);
          shade = 0.42;
          break;
        case KIND.PASSWALL: {
          // Seitenwände der Schlucht: rechts angeleuchtet, links im Schatten
          const lit = x > PASS_X;
          col = rock(x, y, 0.3 + pass / 30, lit ? 0.22 : -0.22, dither);
          break;
        }
        case KIND.PLATEAU: {
          const dt = Math.hypot((x - TEMPLE.x) / 84, (y - TEMPLE.y + 26) / 46);
          if (dt < 1 + dither * 0.08) {
            // Steinplatten vor dem Tempel
            const f = flagstone(x, y, 13, 10, 63);
            if (f.edge < 1.2 || hash(f.id, 0, 64) < 0.07) col = hexToRgb('#5e4a4e');
            else {
              let v = 0.35 + hash(f.id, 1, 63) * 0.45 + dither * 0.1;
              if (f.edge < 2.4) v += x - f.px + (y - f.py) < 0 ? 0.22 : -0.18;
              if (hash(x, y, 65) < 0.05) v -= 0.3;
              col = pick(FLOOR, v);
              if (hash(f.id, 2, 66) < 0.15 && hash(x, y, 67) < 0.4) col = hexToRgb('#6a7a40'); // Moos
            }
          } else {
            col = ground(x, y, 0.1, dither);
          }
          break;
        }
        case KIND.PFACE: {
          if (x < pl) {
            // linke Seite des Felsens: schaut zur Sonne
            col = x >= pl - 1.5 ? hexToRgb('#f6c682') : rock(x, y, 0.2, 0.25, dither);
          } else {
            faceV = (y - plBot) / 26;
            col = y - plBot < 1.5 ? hexToRgb('#e2c46c') : y - plBot < 3 ? hexToRgb('#eaaa70') : rock(x, y, faceV, -0.12, dither);
          }
          break;
        }
        case KIND.CLIFF: {
          const top = y < c1b ? c1 : c2;
          const bot = y < c1b ? c1b : c2b;
          faceV = (y - top) / (bot - top);
          col = y - top < 1.5 ? hexToRgb('#e2c46c') : y - top < 3 ? hexToRgb('#eaaa70') : rock(x, y, faceV, -0.14, dither);
          break;
        }
        case KIND.GROUND: {
          const level = y < c1 ? 0.04 : y < c2 ? 0 : -0.03; // höhere Terrassen etwas heller
          col = ground(x, y, level, dither);
          break;
        }
        case KIND.WALL: {
          if (y < WALL_WALK) {
            // Wehrgang (von oben)
            col = pick(WALL_C, (y === WALL_TOP ? 0.98 : 0.72) + dither * 0.1 + (hash(x >> 2, y, 68) - 0.5) * 0.15);
          } else {
            // Mauerfront mit Steinen
            const row = Math.floor((y - WALL_WALK) / 7);
            const off = (row % 2) * 8;
            const mortar = (y - WALL_WALK) % 7 === 0 || (x + off) % 16 === 0;
            const v = mortar ? 0.02 : 0.22 + hash(Math.floor((x + off) / 16), row, 69) * 0.3 - (y - WALL_WALK) * 0.006 + dither * 0.1;
            col = pick(WALL_C, y === WALL_WALK ? 0.99 : v);
            if (y > WALL_WALK) col = col.map((c, i) => c * [0.82, 0.76, 0.86][i]); // die Front schaut von der Sonne weg
            // Durchlass für den Bach
            const dc = Math.hypot((x - 96) / 10, (y - 600) / 10);
            if (dc < 1 || (y > 600 && Math.abs(x - 96) < 10)) col = hexToRgb(y > 606 ? '#38588a' : '#1e1420');
            else if (dc < 1.25 || (y > 600 && Math.abs(x - 96) < 12.5)) col = hexToRgb('#e4ceac');
          }
          break;
        }
        case KIND.VILLAGE: {
          // Dorfplatz hinter der Mauer, noch im Schatten der Mauer
          col = ground(x, y, -0.05, dither);
          shade = Math.max(0, 0.6 - (y - WALL_BOTTOM) / 40);
          break;
        }
        default:
          col = [255, 0, 255];
      }

      // Zinnen der Mauer (stehen auf der Seite zum Feind)
      if (y >= WALL_TOP - 6 && y < WALL_TOP && Math.abs(x - GATE.x) >= GATE.half && x % 16 < 9) {
        kind = KIND.WALL;
        const m = x % 16;
        col = y < WALL_TOP - 4 ? hexToRgb('#f6e2c4') : hexToRgb(m === 0 ? '#ead2b2' : m === 8 ? '#8a7462' : '#cdb596');
      }

      // Der Bach mit seinen Wasserfällen
      if (x < 180 && kind !== KIND.SKY && kind !== KIND.VILLAGE) {
        const ds = distToPath(STREAM, x, y);
        const falls = kind === KIND.BAND || kind === KIND.CLIFF;
        if (falls && ds < 6.5) {
          kind = KIND.WATER;
          const streak = hash(x, Math.floor((y + hash(x, 3, 77) * 40) / 5), 78);
          col = ds > 5.2 ? FALLS[0] : pick(FALLS, 0.25 + streak * 0.85 + dither * 0.1);
        } else if (kind !== KIND.WALL) {
          const sw = 4 + fbm(y / 30, 1, 46) * 3;
          let pool = 2;
          for (const p of s.pools) pool = Math.min(pool, Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry));
          if (ds < sw || pool < 1) {
            kind = KIND.WATER;
            const depth = pool < 1 ? 1 - pool : 1 - ds / sw;
            col = pick(WATER, 0.9 - depth * 0.7 + dither * 0.2);
            if (hash(Math.floor(x / 3), y, 79) < 0.06) col = hexToRgb(hash(x, y, 80) < 0.5 ? '#f0a070' : '#ffd8a0'); // Abendlicht auf dem Wasser
            if (pool < 1 && pool > 0.78 && hash(x, y, 81) < 0.5) col = FALLS[3]; // Schaum am Beckenrand
          } else if (ds < sw + 2 || pool < 1.2) {
            col = hexToRgb(hash(x, y, 82) < 0.3 ? '#5a4a3e' : '#3a2c2c'); // nasse Ufersteine
          }
        }
      }

      // Der Weg: Kies, an manchen Stellen alte Steinplatten, über die Felsstufen als Rampe mit Stufen
      const d = distToPath(map.path, x, y);
      if (d < hw + 6 && kind !== KIND.SKY && kind !== KIND.VILLAGE) {
        const ramp = kind === KIND.CLIFF || kind === KIND.PFACE || kind === KIND.BAND || kind === KIND.PASSWALL;
        if (d < hw) {
          const isWater = kind === KIND.WATER;
          kind = KIND.PATH;
          if (isWater) {
            // (der Weg kreuzt den Bach nicht, nur zur Sicherheit)
          } else if (d > hw - 2) {
            col = hexToRgb('#5e4636');
          } else if (d > hw - 4) {
            col = hexToRgb(hash(x >> 1, y >> 1, 83) < 0.5 ? '#c4ac94' : '#7a5c48'); // Randsteine
          } else {
            const paved = fbm(x / 120, y / 120, 41) + dither * 0.04 > 0.55;
            const f = paved ? flagstone(x, y, 16, 13, 84) : null;
            if (f && hash(f.id, 0, 86) > 0.2) {
              if (f.edge < 1.3) col = hexToRgb('#8a7060');
              else {
                let v = 0.1 + hash(f.id, 1, 85) * 0.6 + dither * 0.1;
                if (f.edge < 2.6) v += x - f.px + (y - f.py) < 0 ? 0.25 : -0.2;
                if (hash(x, y, 87) < 0.04) v -= 0.25;
                col = pick(SLAB, v);
              }
            } else {
              const n = fbm(x / 22, y / 22, 8);
              const h = hash(x, y, 12);
              col = pick(PATH_C, 0.45 + (n - 0.5) * 0.9 + dither * 0.18 + (h < 0.05 ? -0.3 : h < 0.08 ? 0.25 : 0));
            }
            if (ramp) {
              // Stufen in der Rampe
              const step = Math.floor(y) % 5;
              col = col.map((v) => v * (step === 0 ? 0.62 : step === 1 ? 1.08 : 0.86));
            }
          }
        } else if (ramp && kind !== KIND.WATER) {
          // Seitenwand, wo der Weg in die Felsstufe geschnitten ist
          col = pick(ROCK, 0.45 - faceV * 0.2 + dither * 0.1);
        }
      }

      // Lange Schatten unter den Felswänden
      if (kind !== KIND.SKY && kind !== KIND.BAND && kind !== KIND.WALL && kind !== KIND.VILLAGE) {
        const under = (dy, len, max) => (dy >= 0 && dy < len ? max * (1 - dy / len) : 0);
        shade = Math.max(shade, under(y - base, 22, 0.75));
        if (x < pl - 9) shade = Math.max(shade, under(y - c1b, 18, 0.7));
        shade = Math.max(shade, under(y - c2b, 18, 0.7));
        if (x >= pl - 9) shade = Math.max(shade, under(y - plBot - 26, 22, 0.7));
        if (kind === KIND.CLIFF || kind === KIND.PFACE) shade = 0;
      }
      // Der Wehrgang wirft Schatten auf die Mauerfront nicht; dafür liegt das Tor im Schatten
      if (y >= WALL_TOP && Math.abs(x - GATE.x) < GATE.half) shade = Math.max(shade, 0.55);
      if (shade > 0) {
        const a = Math.min(1, shade + dither * 0.12);
        col = col.map((v, i) => v * (1 - a * (1 - SHADOW_K[i])));
      }

      // Abendrot: helle Stellen werden orange, dunkle violett (oben näher bei der Sonne etwas stärker)
      const l = (col[0] + col[1] + col[2]) / 765;
      const warm = (kind === KIND.PATH ? 0.05 : 0.09) + 0.09 * (1 - y / H);
      const i = (y * W + x) * 4;
      img.data[i] = col[0] * (1 + warm * l * 1.4);
      img.data[i + 1] = col[1] * (1 - warm * 0.15);
      img.data[i + 2] = col[2] * (0.86 + 0.3 * (1 - l) * (1 - l));
      img.data[i + 3] = 255;
      kinds[y * W + x] = kind;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, kinds, shape: s };
}

// ---------- Dinge in der Landschaft ----------

// Opferstatuen am Weg: Krieger, die Medusa angeschaut haben
const STATUES = [
  { x: 1136, y: 320, key: 'unit-hoplite-1-a1', flip: false },
  { x: 1246, y: 322, key: 'unit-hoplite-2-a2', flip: true },
  { x: 700, y: 99, key: 'unit-hoplite-0-a1', flip: true },
  { x: 182, y: 330, key: 'enemy-satyr-w1', flip: false },
  { x: 1098, y: 500, key: 'unit-hoplite-1-w1', flip: true },
  { x: 416, y: 556, key: 'unit-hoplite-0-a2', flip: false },
  { x: 1012, y: 98, key: 'enemy-soldier-a1', flip: true },
];

// Ruinen und umgefallene Säulen
const RUINS = [
  { x: 1180, y: 528, key: 'm2-fallen' },
  { x: 1128, y: 486, key: 'm2-stump-0' },
  { x: 1244, y: 474, key: 'm2-stump-1' },
  { x: 1220, y: 560, key: 'm2-capital' },
  { x: 1150, y: 566, key: 'm2-wallruin' },
  { x: 32, y: 338, key: 'm2-stump-0' },
  { x: 150, y: 474, key: 'm2-fallen' },
  { x: 30, y: 528, key: 'm2-wallruin' },
  { x: 1124, y: 238, key: 'm2-stump-1' },
  { x: 1262, y: 200, key: 'm2-capital' },
];

const NEST = { x: 1240, y: 112 };

function placeDecorations(scene, map, kinds) {
  const hw = map.pathWidth / 2;
  const kindAt = (x, y) => kinds[Math.round(y) * W + Math.round(x)];
  const fixed = [...STATUES, ...RUINS, NEST, { x: TEMPLE.x, y: TEMPLE.y - 40 }, { x: TEMPLE.x - 50, y: TEMPLE.y }, { x: TEMPLE.x + 50, y: TEMPLE.y }];
  const placed = [];
  // Ist hier Platz für einen Baum (height = wie hoch das Bild nach oben reicht)?
  const free = (x, y, pathGap, spotGap, gap, height = 0) => {
    if (y < 92 || y > 566 || x < 10 || x > 1270) return false;
    // nur auf Boden, mit etwas Abstand zu Felskanten und Wasser
    for (const [dx, dy] of [
      [0, 0],
      [-8, 0],
      [8, 0],
      [0, 6],
      [0, -height],
    ]) {
      const k = kindAt(Math.max(0, Math.min(W - 1, x + dx)), Math.max(0, y + dy));
      if (k !== KIND.GROUND && k !== KIND.PLATEAU && k !== KIND.PASS) return false;
    }
    for (let up = 0; up <= height; up += 12) if (distToPath(map.path, x, y - up) < hw + pathGap) return false;
    if (distToPath(STREAM, x, y) < 14) return false;
    for (const s of map.buildSpots) {
      if (Math.hypot(s.x - x, (s.y - y) * 1.3) < spotGap) return false;
      if (Math.abs(s.x - x) < 40 && y > s.y && y - height - 20 < s.y + 22) return false; // Krone über einem Turm
    }
    for (const f of fixed) if (Math.hypot(f.x - x, f.y - y) < 34) return false;
    if (Math.hypot(TEMPLE.x - x, TEMPLE.y - 40 - y) < 90) return false;
    for (const p of placed) if (Math.hypot(p.x - x, p.y - y) < gap) return false;
    for (const p of [map.heroStart, map.heroRespawn]) if (Math.hypot(p.x - x, p.y - y) < 40) return false;
    return true;
  };
  const depth = (y) => 3 + y / 1000; // weiter unten = weiter vorne

  // Tempel mit Feuerschalen
  scene.add.image(TEMPLE.x, TEMPLE.y, 'm2-temple').setOrigin(0.5, 1).setDepth(depth(TEMPLE.y));
  scene.add.image(TEMPLE.x + 6, TEMPLE.y + 8, 'm2-shadow-big').setDepth(1.5).setAlpha(0.8);

  for (const s of STATUES) {
    scene.add.image(s.x + 7, s.y + 2, 'm2-shadow').setScale(0.6, 0.8).setDepth(1.5);
    scene.add.image(s.x, s.y, stoneKey(scene, s.key)).setOrigin(0.5, 0.92).setFlipX(s.flip).setDepth(depth(s.y));
  }
  for (const ru of RUINS) {
    scene.add.image(ru.x, ru.y, ru.key).setOrigin(0.5, 1).setDepth(depth(ru.y));
  }

  // Kiefern (verteilt, aber jedes Mal gleich)
  const rand = rng(4321);
  let trees = 0;
  for (let i = 0; i < 6000 && trees < 44; i++) {
    const x = 10 + rand() * 1260;
    const y = 92 + rand() * 474;
    if (!free(x, y, 16, 50, 26, 40)) continue;
    placed.push({ x, y });
    trees++;
    const t = rand();
    const key = t < 0.4 ? 'm2-pine-0' : t < 0.75 ? 'm2-pine-1' : 'm2-pine-2';
    scene.add.image(Math.round(x) + 14, Math.round(y) + 2, 'm2-shadow').setDepth(1.5);
    scene.add
      .image(Math.round(x), Math.round(y), key)
      .setOrigin(0.5, 0.97)
      .setDepth(depth(y))
      .setFlipX(rand() < 0.3);
  }
  // Felsbrocken und Büsche
  let small = 0;
  for (let i = 0; i < 5000 && small < 48; i++) {
    const x = 10 + rand() * 1260;
    const y = 92 + rand() * 474;
    if (!free(x, y, 10, 40, 20)) continue;
    placed.push({ x, y });
    small++;
    const t = rand();
    const key = t < 0.35 ? 'm2-shrub' : t < 0.6 ? 'm2-rock-1' : t < 0.85 ? 'm2-rock-0' : 'm2-rock-2';
    scene.add.image(Math.round(x), Math.round(y), key).setOrigin(0.5, 0.85).setDepth(2);
  }
  return { free, placed };
}

// ---------- Was sich bewegt ----------

// Wasserfälle: helle Streifen rauschen hinunter, unten sprüht Gischt
function addWaterfalls(scene, shape) {
  const falls = [
    { x: 72, top: shape.sky[72] + 2, bottom: shape.base[72] + 2 },
    { x: 81, top: shape.c1[81], bottom: shape.c1[81] + shape.h1[81] + 2 },
    { x: 89, top: shape.c2[89], bottom: shape.c2[89] + shape.h2[89] + 2 },
  ];
  const rand = rng(55);
  for (const f of falls) {
    for (let i = 0; i < 7; i++) {
      const x = f.x - 4 + rand() * 8;
      const s = scene.add.image(x, f.top, 'm2-streak').setDepth(1.2).setAlpha(0);
      scene.tweens.add({
        targets: s,
        y: f.bottom - 4,
        alpha: { from: 0.95, to: 0.2 },
        duration: (f.bottom - f.top) * 16,
        delay: rand() * 900,
        repeat: -1,
      });
    }
  }
  for (const p of shape.pools) {
    scene.add
      .particles(p.x, p.y - 4, 'fx-smoke', {
        x: { min: -7, max: 7 },
        speedY: { min: -16, max: -4 },
        speedX: { min: -8, max: 8 },
        lifespan: 800,
        scale: { start: 0.45, end: 1.1 },
        alpha: { start: 0.5, end: 0 },
        tint: 0xf4f0ea,
        frequency: 130,
      })
      .setDepth(2.5);
  }
}

// Feuerschalen vor dem Tempel, leuchtende Augen im Giebel, grüner Nebel
function addTempleLife(scene) {
  const top = TEMPLE.y - 103; // oberer Rand des Tempelbilds
  const left = TEMPLE.x - 65;
  for (const dx of [-70, 70]) {
    const x = TEMPLE.x + dx;
    const y = TEMPLE.y + 4;
    scene.add.image(x, y, 'm2-brazier').setOrigin(0.5, 1).setDepth(3 + y / 1000);
    const flame = scene.add.image(x, y - 13, 'm2-gflame-0').setOrigin(0.5, 1).setDepth(3.01 + y / 1000);
    const glow = scene.add.circle(x, y - 18, 14, 0x9dff5a, 0.16).setDepth(3.02 + y / 1000).setBlendMode(Phaser.BlendModes.ADD);
    let f = 0;
    scene.time.addEvent({
      delay: 140,
      loop: true,
      callback: () => {
        f = 1 - f;
        flame.setTexture(`m2-gflame-${f}`).setScale(1, 0.9 + Math.random() * 0.25);
        glow.setAlpha(0.12 + Math.random() * 0.08);
      },
    });
  }
  // Augen des Gorgonenhaupts im Giebel
  for (const ex of [62, 67]) {
    const eye = scene.add.circle(left + ex, top + 17, 2, 0xd8ff5a, 0.5).setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({ targets: eye, alpha: 0.1, scale: 0.7, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  // Leuchten vom Altar im Innern
  const altar = scene.add.circle(TEMPLE.x, top + 67, 16, 0x7ad040, 0.15).setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
  scene.tweens.add({ targets: altar, alpha: 0.05, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  // grüner Nebel, der um die Stufen kriecht
  scene.add
    .particles(TEMPLE.x, TEMPLE.y - 4, 'fx-smoke', {
      x: { min: -70, max: 70 },
      speedX: { min: -10, max: 10 },
      speedY: { min: -4, max: 2 },
      lifespan: 3000,
      scale: { start: 1.2, end: 3 },
      alpha: { start: 0.12, end: 0 },
      tint: 0x6ad040,
      frequency: 260,
    })
    .setDepth(3.4);
}

// Ziegen: grasen, schauen herum, hüpfen ein Stück
function addGoats(scene, map, free, placed) {
  const rand = rng(909);
  const goats = [];
  // ein paar feste Plätze (auf Felskanten und beim Tor), dazu zufällige
  const wanted = [
    { x: 40, y: 236 },
    { x: 1210, y: 420 },
    { x: 300, y: 560 },
    { x: 980, y: 560 },
    { x: 160, y: 120 },
    { x: 620, y: 95 },
    { x: 1150, y: 140 },
  ];
  for (const w of wanted) {
    let spot = null;
    for (let i = 0; i < 200 && !spot; i++) {
      const x = w.x + (rand() - 0.5) * 80;
      const y = w.y + (rand() - 0.5) * 50;
      if (free(x, y, 14, 40, 16)) spot = { x, y };
    }
    if (!spot) continue;
    placed.push(spot);
    const coat = goats.length % 3;
    const img = scene.add
      .image(Math.round(spot.x), Math.round(spot.y), `m2-goat-${coat}`)
      .setOrigin(0.5, 1)
      .setDepth(3 + spot.y / 1000)
      .setFlipX(rand() < 0.5);
    goats.push({ img, coat, home: spot, graze: false });
  }
  for (const g of goats) {
    scene.time.addEvent({
      delay: 900 + rand() * 1600,
      loop: true,
      callback: () => {
        const r = Math.random();
        if (r < 0.45) {
          g.graze = !g.graze;
          g.img.setTexture(g.graze ? `m2-goat-${g.coat}-graze` : `m2-goat-${g.coat}`);
        } else if (r < 0.6) {
          g.img.setFlipX(!g.img.flipX);
        } else if (r < 0.75 && !g.graze) {
          // kleiner Hüpfer, aber nicht zu weit weg
          const dir = g.img.flipX ? 1 : -1;
          let nx = g.img.x + dir * 7;
          if (Math.abs(nx - g.home.x) > 16) nx = g.img.x - dir * 7;
          scene.tweens.add({ targets: g.img, x: nx, duration: 300 });
          scene.tweens.add({ targets: g.img, y: g.home.y - 5, duration: 150, yoyo: true, ease: 'Sine.easeOut' });
        }
      },
    });
  }
}

// Der Adler sitzt im Horst und dreht ab und zu eine grosse Runde über dem Pass
function addEagle(scene) {
  scene.add.image(NEST.x, NEST.y, 'm2-nest').setOrigin(0.5, 1).setDepth(3 + NEST.y / 1000);
  const sitY = NEST.y - 22;
  const sit = scene.add.image(NEST.x + 1, sitY, 'm2-eagle-sit').setOrigin(0.5, 1).setDepth(3.01 + NEST.y / 1000);
  const bird = scene.add.image(NEST.x, sitY, 'fx-eagle-0').setDepth(27).setScale(0.75).setVisible(false);
  const shadow = scene.add.ellipse(0, 0, 22, 7, 0x1e0f2a, 0.22).setDepth(1.8).setVisible(false);
  const fly = () => {
    sit.setVisible(false);
    bird.setVisible(true);
    shadow.setVisible(true);
    const cx = 560 + Math.random() * 200;
    const cy = 300;
    const rx = 420;
    const ry = 190;
    const a0 = Math.atan2((sitY - cy) / ry, (NEST.x - cx) / rx);
    const state = { t: 0 };
    let lastX = NEST.x;
    scene.tweens.add({
      targets: state,
      t: 1,
      duration: 12000,
      onUpdate: () => {
        const t = state.t;
        const a = a0 - t * Math.PI * 2; // gegen den Uhrzeiger
        const w = Math.min(1, t / 0.1, (1 - t) / 0.1); // Start und Landung
        const x = NEST.x + (cx + Math.cos(a) * rx - NEST.x) * w;
        const y = sitY + (cy + Math.sin(a) * ry - sitY) * w;
        bird.setPosition(x, y);
        bird.setTexture(Math.floor(scene.time.now / 160) % 2 && w > 0.3 && Math.sin(t * 40) > -0.2 ? 'fx-eagle-1' : 'fx-eagle-0');
        bird.setFlipX(x < lastX);
        lastX = x;
        shadow.setPosition(x + 24 * w, y + 70 * w).setAlpha(w);
      },
      onComplete: () => {
        bird.setVisible(false);
        shadow.setVisible(false);
        sit.setVisible(true);
        scene.time.delayedCall(16000 + Math.random() * 14000, fly);
      },
    });
  };
  scene.time.delayedCall(9000 + Math.random() * 8000, fly);
}

// Tor mit zwei Türmen (Banner wehen), Bogen über dem Weg, das Dorf dahinter mit rauchenden Kaminen
function addGateAndVillage(scene) {
  const towers = [GATE.x - 62, GATE.x + 62].map((x) => scene.add.image(x, WALL_BOTTOM + 2, 'm2-gate-tower-0').setOrigin(0.5, 1).setDepth(4.6));
  let f = 0;
  scene.time.addEvent({
    delay: 420,
    loop: true,
    callback: () => {
      f = 1 - f;
      towers.forEach((t, i) => t.setTexture(`m2-gate-tower-${(f + i) % 2}`));
    },
  });
  scene.add.image(GATE.x, WALL_BOTTOM + 2, 'm2-gate-arch').setOrigin(0.5, 1).setDepth(20);

  const huts = [
    { x: 40, v: 1 },
    { x: 170, v: 0, smoke: true },
    { x: 290, v: 1 },
    { x: 650, v: 1, smoke: true },
    { x: 770, v: 0 },
    { x: 900, v: 1, smoke: true },
    { x: 1030, v: 0 },
    { x: 1160, v: 1, smoke: true },
    { x: 1260, v: 0 },
  ];
  for (const h of huts) {
    const y = 652;
    scene.add.image(h.x, y, `m2-hut-${h.v}`).setOrigin(0.5, 1).setDepth(3 + y / 1000);
    if (!h.smoke) continue;
    scene.add
      .particles(h.x + 9, y - 26, 'fx-smoke', {
        speedY: { min: -16, max: -9 },
        speedX: { min: 2, max: 8 },
        lifespan: 2600,
        scale: { start: 0.6, end: 2 },
        alpha: { start: 0.35, end: 0 },
        tint: 0xa896a0,
        frequency: 420,
      })
      .setDepth(3.9);
  }
}

// Breite Sonnenstrahlen, die schräg von oben über den Pass fallen
function addLightRays(scene) {
  if (!scene.textures.exists('m2-ray')) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 512;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, 'rgba(255,190,110,0.9)');
    grad.addColorStop(0.5, 'rgba(255,170,100,0.35)');
    grad.addColorStop(1, 'rgba(255,150,90,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 512);
    // weiche Ränder links und rechts
    const img = g.getImageData(0, 0, 64, 512);
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 64; x++) {
        const k = 1 - Math.abs(x - 31.5) / 32;
        img.data[(y * 64 + x) * 4 + 3] *= k * k;
      }
    }
    g.putImageData(img, 0, 0);
    scene.textures.addCanvas('m2-ray', c);
  }
  const rays = [
    { x: 520, w: 2.2, a: 0.11 },
    { x: 700, w: 1.2, a: 0.09 },
    { x: 860, w: 2.8, a: 0.08 },
    { x: 330, w: 1.5, a: 0.08 },
  ];
  for (const r of rays) {
    const ray = scene.add.image(r.x, 40, 'm2-ray').setOrigin(0.5, 0).setScale(r.w, 1.5).setAngle(24).setAlpha(r.a).setDepth(27).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({ targets: ray, alpha: r.a * 0.35, duration: 5000 + Math.random() * 4000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}

// Staubkörnchen, die im Abendlicht glitzern
function addMotes(scene) {
  const rand = rng(31);
  for (let i = 0; i < 18; i++) {
    const x = rand() * 1280;
    const y = 90 + rand() * 480;
    const m = scene.add.image(x, y, 'fx-spark').setTint(0xffc070).setAlpha(0).setScale(0.6).setDepth(28).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({
      targets: m,
      x: x + 30 + rand() * 40,
      y: y - 10 - rand() * 20,
      alpha: { from: 0, to: 0.55 },
      duration: 3000 + rand() * 3000,
      delay: rand() * 5000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}

// Kann hier ein Bauplatz hin? (für das Bauplatz-Werkzeug) Nur auf Boden, nicht auf Felskanten,
// Wasser, Mauer, Tempel, Statuen oder Ruinen. Den Abstand zum Weg prüft das Werkzeug selbst.
export function spotGround(scene, x, y) {
  const painted = scene.registry.get('map2-painted');
  if (!painted) return false;
  const ok = [KIND.GROUND, KIND.PLATEAU, KIND.PASS];
  for (const [dx, dy] of [
    [0, 0],
    [-30, 0],
    [30, 0],
    [0, -16],
    [0, 20],
    [-22, -12],
    [22, -12],
    [-22, 16],
    [22, 16],
  ]) {
    const px = Math.round(x + dx);
    const py = Math.round(y + dy);
    if (px < 0 || px >= W || py < 0 || py >= H) return false;
    if (!ok.includes(painted.kinds[py * W + px])) return false;
  }
  if (distToPath(STREAM, x, y) < 40) return false;
  for (const o of [...STATUES, ...RUINS, NEST]) if (Math.hypot(o.x - x, o.y - y) < 38) return false;
  if (Math.abs(x - TEMPLE.x) < 100 && y > TEMPLE.y - 120 && y < TEMPLE.y + 34) return false;
  return true;
}

export function createMap2Background(scene, map) {
  createMap2Textures(scene);
  const key = 'bg-map2';
  let painted = scene.registry.get('map2-painted');
  if (!scene.textures.exists(key) || !painted) {
    painted = paintGround(map);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, painted.canvas);
    scene.registry.set('map2-painted', painted);
  }
  scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(0);
  const { free, placed } = placeDecorations(scene, map, painted.kinds);
  addWaterfalls(scene, painted.shape);
  addTempleLife(scene);
  addGoats(scene, map, free, placed);
  addEagle(scene);
  addGateAndVillage(scene);
  addLightRays(scene);
  addMotes(scene);
}
