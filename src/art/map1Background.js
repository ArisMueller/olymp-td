import { PX, fbm, hash, rng, makeTexture } from './pixel.js';

// Die Landschaft von Karte 1 (Küstendorf): grüne Hügel, Olivenbäume,
// Meer mit Strand unten links, weisse Häuser und die Stadtmauer mit dem Tor rechts.

const W = 1280 / PX;
const H = 720 / PX;

const GRASS = ['#4a7a30', '#5a8a36', '#699a3d', '#78a944', '#8cba50'];
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

// Wie weit ein Punkt im Meer liegt: unter 1 = Wasser, knapp darüber = Strand
export function seaValue(x, y) {
  const wobble = (fbm(x / 90, y / 90, 21) - 0.5) * 0.25;
  return (x / 330) ** 2 + ((735 - y) / 330) ** 2 + wobble;
}

// Abstand zum Weg (in Bildpunkten)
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

const hexRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

// Stadtmauer und Tor (in Bildpunkten)
const WALL_X = 1232;
const GATE_TOP = 504;
const GATE_BOTTOM = 616;

function paintGround(map) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const hw = map.pathWidth / 2;

  // Höhe der Hügel (für die Schattierung)
  const elev = new Float32Array((W + 2) * (H + 2));
  for (let y = -1; y <= H; y++) {
    for (let x = -1; x <= W; x++) {
      elev[(y + 1) * (W + 2) + (x + 1)] = fbm(x / 70, y / 55, 3);
    }
  }
  const e = (x, y) => elev[(y + 1) * (W + 2) + (x + 1)];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const sx = x * PX + 1;
      const sy = y * PX + 1;
      let col;
      const sea = seaValue(sx, sy);
      const dither = (BAYER[y % 4][x % 4] + 0.5) / 16 - 0.5;

      if (sea < 1) {
        // Meer: dunkler, je weiter draussen
        if (sea > 0.965) col = hash(x >> 1, y, 4) < 0.6 ? '#e8f6fb' : '#7cc6df';
        else if (sea > 0.9) col = '#5fb3d4';
        else if (sea + dither * 0.04 > 0.78) col = '#3a93c0';
        else if (sea + dither * 0.04 > 0.55) col = '#2a77a8';
        else col = '#1f5f8e';
        // kleine Wellen
        if (sea < 0.93 && hash(Math.floor(x / 7), y, 9) < 0.05 && x % 7 < 4) col = '#8fd0e8';
      } else if (sea < 1.2) {
        // Strand
        col = sea < 1.04 ? '#cdb47c' : hash(x, y, 5) < 0.08 ? '#d4bc84' : '#ead7a2';
        if (hash(x, y, 6) < 0.01) col = '#f4f1ea'; // Muscheln
      } else {
        // Wiese auf Hügeln: hell, wo das Licht von links oben hinfällt
        const slope = (e(x - 1, y - 1) - e(x + 1, y + 1)) * 14;
        const height = (e(x, y) - 0.5) * 0.7;
        const v = 0.55 + slope + height + dither * 0.22;
        const idx = Math.max(0, Math.min(GRASS.length - 1, Math.floor(v * GRASS.length)));
        col = GRASS[idx];
        const r = hash(x, y, 1);
        if (r < 0.025) col = GRASS[Math.max(0, idx - 2)]; // Grasbüschel
        else if (r < 0.028) col = '#d0403a'; // Mohnblumen
        else if (r < 0.031) col = '#f0ece0';
        else if (r < 0.033) col = '#f0d040';
        // Am Strand wird die Wiese etwas gelber
        if (sea < 1.32 && hash(x, y, 2) < (1.32 - sea) * 6) col = '#b8b070';
      }

      // Der Weg aus Erde mit Steinchen
      const d = distToPath(map.path, sx, sy);
      if (d < hw - 2) {
        const n = fbm(sx / 40, sy / 40, 8);
        col = n < 0.42 ? '#c4a066' : n < 0.58 ? '#cfae72' : '#d9bc80';
        const r = hash(x, y, 12);
        if (r < 0.03) col = '#a88a55';
        else if (r < 0.05) col = '#ead6a4';
      } else if (d < hw) {
        col = '#a8885a';
      } else if (d < hw + 3 && sea >= 1.2) {
        col = '#3a6228'; // Schatten am Wegrand
      }

      // Stadtmauer am rechten Rand (beim Tor offen)
      if (sx >= WALL_X - 8 && (sy < GATE_TOP || sy > GATE_BOTTOM)) {
        if (sx < WALL_X) col = '#34552a';
        else {
          const brick = (Math.floor(sy / 8) + (Math.floor(sx / 12) % 2)) % 2;
          col = sx < WALL_X + 6 ? '#e0d8c4' : brick ? '#b8ae98' : '#c4bba6';
          if (sy % 8 === 1 || sy % 8 === 0) col = '#8a806c';
          if (sx < WALL_X + 4 && Math.floor(sy / 6) % 2 === 0) col = '#f0e8d4'; // Zinnen
        }
      }
      // Schatten unter dem Torbogen
      if (sx >= WALL_X - 4 && sy >= GATE_TOP && sy <= GATE_BOTTOM && d < hw) {
        const c = hexRgb(col);
        col = `#${c.map((v) => Math.round(v * 0.55).toString(16).padStart(2, '0')).join('')}`;
      }

      const [r, g, b] = hexRgb(col);
      const i = (y * W + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Häuser (fest), Bäume und Büsche (verteilt, aber jedes Mal gleich)
const HOUSES = [
  { x: 1150, y: 405, v: 0 },
  { x: 1185, y: 255, v: 1 },
  { x: 1075, y: 125, v: 2 },
  { x: 95, y: 315, v: 2 },
  { x: 715, y: 605, v: 1 },
];

function placeDecorations(scene, map) {
  const hw = map.pathWidth / 2;
  const placed = [];
  // height = wie hoch das Bild nach oben reicht (Bäume dürfen den Weg und Bauplätze nicht verdecken)
  const free = (x, y, pathGap, spotGap, gap, height = 0) => {
    if (y < 70 || y > 635 || x < 12 || x > WALL_X - 20) return false;
    for (let up = 0; up <= height; up += 14) {
      if (distToPath(map.path, x, y - up) < hw + pathGap) return false;
    }
    if (seaValue(x, y) < 1.3) return false;
    for (const s of map.buildSpots) {
      if (Math.hypot(s.x - x, (s.y - y) * 1.3) < spotGap) return false;
      // Baumkrone über einem Bauplatz oder einem Turm darauf
      if (Math.abs(s.x - x) < 44 && y > s.y && y - height - 20 < s.y + 22) return false;    }
    for (const h of HOUSES) if (Math.hypot(h.x - x, h.y - y) < 48) return false;
    for (const p of placed) if (Math.hypot(p.x - x, p.y - y) < gap) return false;
    for (const p of [map.heroStart, map.heroRespawn]) if (Math.hypot(p.x - x, p.y - y) < 40) return false;
    return true;
  };

  for (const h of HOUSES) {
    scene.add.image(h.x, h.y, `deco-house-${h.v}`).setOrigin(0.5, 0.94).setDepth(3 + h.y / 1000); // weiter unten = weiter vorne
  }

  const rand = rng(1234);
  let trees = 0;
  for (let i = 0; i < 4000 && trees < 46; i++) {
    const x = 12 + rand() * (WALL_X - 30);
    const y = 70 + rand() * 565;
    if (!free(x, y, 18, 50, 34, 42)) continue;
    placed.push({ x, y });
    trees++;
    const r = rand();
    const key = r < 0.4 ? 'deco-olive-0' : r < 0.72 ? 'deco-olive-1' : 'deco-cypress';
    scene.add
      .image(Math.round(x), Math.round(y), key)
      .setOrigin(0.5, 0.95)
      .setDepth(3 + y / 1000) // weiter unten = weiter vorne
      .setFlipX(rand() < 0.5);
  }
  let small = 0;
  for (let i = 0; i < 3000 && small < 30; i++) {
    const x = 12 + rand() * (WALL_X - 30);
    const y = 70 + rand() * 565;
    if (!free(x, y, 12, 42, 22)) continue;
    placed.push({ x, y });
    small++;
    scene.add
      .image(Math.round(x), Math.round(y), rand() < 0.65 ? 'deco-bush' : 'deco-rock')
      .setOrigin(0.5, 0.8)
      .setDepth(2);
  }
}

// Glitzernde Wellen auf dem Meer
function addWaves(scene) {
  makeTexture(scene, 'sea-wave', 5, 1, (p) => p.rect(0, 0, 5, 1, '#e8f6fb'));
  const rand = rng(77);
  let n = 0;
  for (let i = 0; i < 400 && n < 16; i++) {
    const x = rand() * 330;
    const y = 420 + rand() * 300;
    if (seaValue(x, y) > 0.88) continue;
    n++;
    const wave = scene.add.image(x, y, 'sea-wave').setDepth(1).setAlpha(0);
    scene.tweens.add({
      targets: wave,
      alpha: 0.85,
      x: x + 8,
      duration: 1400 + rand() * 800,
      delay: rand() * 2500,
      yoyo: true,
      repeat: -1,
      repeatDelay: rand() * 1500,
    });
  }
}

export function createMap1Background(scene, map) {
  const key = 'bg-map1';
  if (!scene.textures.exists(key)) {
    const small = paintGround(map);
    const tex = scene.textures.createCanvas(key, 1280, 720);
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, 1280, 720);
    tex.refresh();
  }
  scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(0);
  addWaves(scene);
  placeDecorations(scene, map);

  // Stadttor: Turm nördlich vom Weg, Steinbogen über dem Weg (vor den Gegnern)
  scene.add.image(1250, GATE_TOP + 8, 'gate-tower').setOrigin(0.5, 0.92).setDepth(4);
  scene.add.image(1254, (GATE_TOP + GATE_BOTTOM) / 2, 'gate-arch').setDepth(20);
}
