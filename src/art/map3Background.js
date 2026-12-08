import Phaser from 'phaser';
import { fbm, hash, rng, hexToRgb } from './pixel.js';
import { distToPath } from './map1Background.js';
import { createMap3Textures } from './map3Art.js';

// Die Landschaft von Karte 3: das Labyrinth des Minotaurus tief unter der Erde (Entscheide W3 O2 T1, Details D2 D3 D4 D7 D8).
// Fein gemalt wie Karte 1 und 2: jedes Bildschirm-Pixel einzeln.
//
//   - Die Gänge sind der Weg (zwei Eingänge links, sie treffen sich in der Mitte), alles andere sind
//     hohe Steinblöcke. Auf den Blöcken stehen die Türme.
//   - Licht gibt es nur von Fackeln an den Wänden, von glühenden Spalten im Fels,
//     rot aus den Eingängen (dort kommt die Unterwelt herauf) und hell vom Palast rechts (Tageslicht).
//   - An den Wänden alte Wandbilder mit Stierspringern, auf dem Boden Knochen und Waffen früherer Helden,
//     Nebel zieht durch die Gänge, ab und zu flattern Fledermäuse auf.

const W = 1280;
const H = 720;
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const P = (list) => list.map(hexToRgb);

// ---------- Farben (vor dem Licht) ----------

const TOP = P(['#2c2628', '#3a3233', '#4a403e', '#5a4e4a', '#6c5e56', '#806e64', '#948074']);
const FACE_C = P(['#221c1e', '#2e2628', '#3c3230', '#4a3e3a', '#5a4c46', '#6a5a52']);
const FLOOR = P(['#2a2424', '#36302e', '#443c38', '#544a44', '#665a52', '#786a60']);
const DUST = P(['#5a4e44', '#6c5e52', '#7e6e60', '#908070', '#a49280', '#b6a490']);
const PLASTER = P(['#8a6a44', '#a8844e', '#c49e5e', '#d8b472', '#e8c88a']);
const GYPSUM = P(['#8c8270', '#b0a690', '#cec4ac', '#e2d8c0', '#f2ead6']);
const STEPS = P(['#7a6a5a', '#988670', '#b4a088', '#ccb89e', '#e0d0b6']);
const LAVA = P(['#5a1006', '#9a240c', '#d84a14', '#f8862a', '#ffc070']);
const AMB_TOP = [0.5, 0.52, 0.7];
const AMB_FLOOR = [0.4, 0.42, 0.58];
const AMB_FACE = [0.34, 0.36, 0.5];

// ---------- Formen ----------

const R = 46; // halbe Breite eines Gangs (Boden)
const FACE = 20; // so hoch sind die Wände der Blöcke
const OFF = 10; // die Gänge sind etwas nach unten verschoben, damit der Weg ganz sichtbar bleibt
export const GATE_X = 1212; // Tor zum Palast
const GATE_Y = 300;

export const KIND = { BLOCK: 1, FACE: 2, FLOOR: 3, PATH: 4, PALACE: 5 };

// Fackeln an den Nordwänden der waagrechten Gänge (x, Mitte des Gangs y)
const TORCHES = [
  [110, 140],
  [310, 220],
  [530, 360],
  [700, 120],
  [820, 120],
  [980, 560],
  [1140, 300],
  [110, 580],
  [310, 500],
];
// Wandbilder (x, Mitte des Gangs y, welches Bild)
const FRESCOES = [
  [40, 140, 0],
  [380, 220, 1],
  [570, 360, 0],
  [760, 120, 1],
  [250, 500, 0],
];

// Alle Lichter: x, y, Reichweite, Stärke, Farbe
function lights() {
  const list = [];
  for (const [x, y] of TORCHES) list.push({ x, y: y - 22, r: 165, s: 1.25, c: [1, 0.62, 0.3] });
  list.push({ x: -10, y: 140, r: 190, s: 1.5, c: [1, 0.32, 0.18] }); // Eingang oben
  list.push({ x: -10, y: 580, r: 190, s: 1.5, c: [1, 0.32, 0.18] }); // Eingang unten
  list.push({ x: 1300, y: GATE_Y, r: 300, s: 1.7, c: [1, 0.94, 0.8] }); // Tageslicht vom Palast
  return list;
}

// Unregelmässige Steinplatten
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
  const paths = map.paths || [map.path];

  // Abstand zum nächsten Weg, einmal für jedes Pixel (auch etwas über und unter dem Bild)
  const Y0 = -40;
  const DH = H + 80;
  const D = new Float32Array(W * DH);
  for (let y = 0; y < DH; y++) {
    for (let x = 0; x < W; x++) {
      let d = Infinity;
      for (const p of paths) d = Math.min(d, distToPath(p, x, y + Y0));
      D[y * W + x] = d;
    }
  }
  const dist = (x, y) => D[(Math.max(Y0, Math.min(H + 39, y)) - Y0) * W + Math.max(0, Math.min(W - 1, x))];
  const corridor = (x, y) => dist(x, y - OFF) < R; // Grundriss: hier ist ein Gang

  const LIGHTS = lights();
  const spots = map.buildSpots;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dither = (BAYER[y & 3][x & 3] + 0.5) / 16 - 0.5;
      let kind;
      let col;
      let amb;
      let glow = 0; // Licht aus den Spalten
      const palace = x >= GATE_X + 16;

      if (!corridor(x, y + FACE)) {
        // ---- Oberseite eines Steinblocks ----
        kind = palace ? KIND.PALACE : KIND.BLOCK;
        amb = AMB_TOP;
        const rim = corridor(x, y + FACE + 2) || corridor(x - 2, y + FACE) || corridor(x + 2, y + FACE);
        if (palace) {
          // Palasthof: grosse helle Gipsplatten, roter Rand an der Mauer
          const f = flagstone(x, y, 30, 22, 61);
          let v = 0.55 + hash(f.id, 2, 60) * 0.3 + (fbm(x / 9, y / 9, 61) - 0.5) * 0.2 + dither * 0.08;
          if (f.edge < 1.2) v = 0.12;
          else if (f.edge < 2.2) v += x - f.px + (y - f.py) < 0 ? 0.12 : -0.08;
          col = pick(GYPSUM, v);
          if (rim || x < GATE_X + 22) col = hexToRgb('#a8302a');
        } else {
          const n = fbm(x / 22, y / 18, 62);
          let v = 0.42 + (n - 0.5) * 0.7 + (hash(x >> 1, y >> 1, 63) - 0.5) * 0.12 + dither * 0.1;
          // grobe Felsplatten mit Rissen
          const f = flagstone(x, y, 34, 26, 64);
          if (f.edge < 1.4) v -= 0.3;
          else if (f.edge < 2.6) v += x - f.px + (y - f.py) < 0 ? 0.1 : -0.08;
          if (rim) v += 0.28; // obere Kante fängt Licht
          col = pick(TOP, v);
          // glühende Spalten im Fels (nicht bei den Bauplätzen)
          const mask = fbm(x / 160, y / 160, 65);
          if (mask > 0.56 && !rim) {
            let nearSpot = false;
            for (const s of spots) if (Math.hypot(s.x - x, (s.y - y) * 1.3) < 48) nearSpot = true;
            if (!nearSpot) {
              const c = Math.abs(fbm(x / 34, y / 30, 66) - 0.5);
              const k = (mask - 0.56) * 8;
              if (c < 0.011 * Math.min(1, k)) {
                col = pick(LAVA, 0.45 + (0.011 - c) * 30 + dither * 0.1);
                amb = [1, 1, 1];
              }
              glow = Math.max(0, 1 - c / 0.04) * Math.min(1, k) * 0.6;
            }
          }
        }
      } else if (!corridor(x, y)) {
        // ---- Wand eines Blocks (schaut nach Süden in den Gang) ----
        kind = palace ? KIND.PALACE : KIND.FACE;
        amb = AMB_FACE;
        let m = 0;
        while (m < FACE && !corridor(x, y + m)) m++;
        const t = 1 - m / FACE; // 0 oben, 1 unten
        if (palace) {
          col = pick(PLASTER, 0.75 - t * 0.5);
          if (t > 0.35 && t < 0.55) col = hexToRgb('#a8302a');
        } else {
          const row = Math.floor((y + 200) / 5);
          const off = (row % 2) * 6;
          const mortar = (y + 200) % 5 === 0 || (x + off) % 12 === 0;
          let v = 0.62 - t * 0.45 + (hash(Math.floor((x + off) / 12), row, 67) - 0.5) * 0.2 + dither * 0.08;
          if (mortar) v -= 0.25;
          if (t < 0.12) v += 0.2;
          col = pick(FACE_C, v);
        }
      } else {
        // ---- Boden des Gangs ----
        const d = dist(x, y);
        amb = AMB_FLOOR;
        if (palace) {
          // Treppe hinauf zum Palast
          kind = KIND.PALACE;
          const sx = (x - GATE_X - 16) % 7;
          col = pick(STEPS, (sx === 0 ? 0.15 : sx < 2 ? 0.8 : 0.5) + dither * 0.1 + (x - GATE_X) * 0.004);
        } else if (d < hw - 2 + (fbm(x / 9, y / 9, 68) - 0.5) * 6) {
          // der festgetretene Weg: heller Staub mit Fussspuren
          kind = KIND.PATH;
          let v = 0.42 + (fbm(x / 24, y / 24, 69) - 0.5) * 0.7 + dither * 0.14 - Math.max(0, d - (hw - 10)) * 0.02;
          const h = hash(x, y, 70);
          if (h < 0.03) v -= 0.25;
          else if (h < 0.05) v += 0.2;
          col = pick(DUST, v);
        } else {
          kind = KIND.FLOOR;
          const f = flagstone(x, y, 16, 12, 71);
          let v = 0.4 + hash(f.id, 1, 72) * 0.35 + dither * 0.1;
          if (f.edge < 1.3) v = 0.05;
          else if (f.edge < 2.4) v += x - f.px + (y - f.py) < 0 ? 0.15 : -0.1;
          col = pick(FLOOR, v);
        }
        // dunkler an den Wänden (Ecken bekommen wenig Licht)
        const wall = R - dist(x, y - OFF);
        if (wall < 10) col = col.map((c) => c * (0.6 + wall * 0.04));
        if (corridor(x, y) && !corridor(x, y - 6)) col = col.map((c) => c * 0.75); // unter der Wand
        // Eingänge links: der Gang wird schwarz, ganz hinten glüht es
        if (x < 40) col = col.map((c) => c * (0.35 + (x / 40) * 0.65));
      }

      // ---- Licht ----
      let lr = amb[0];
      let lg = amb[1];
      let lb = amb[2];
      for (const L of LIGHTS) {
        const dx = x - L.x;
        const dy = (y - L.y) * 1.25;
        const dd = dx * dx + dy * dy;
        if (dd > L.r * L.r) continue;
        const f = (1 - Math.sqrt(dd) / L.r) ** 2 * L.s;
        lr += f * L.c[0];
        lg += f * L.c[1];
        lb += f * L.c[2];
      }
      if (glow > 0) {
        lr += glow * 1.1;
        lg += glow * 0.32;
        lb += glow * 0.15;
      }
      if (palace) {
        lr = Math.max(lr, 1.05);
        lg = Math.max(lg, 1.0);
        lb = Math.max(lb, 0.9);
      }
      const i = (y * W + x) * 4;
      img.data[i] = col[0] * lr;
      img.data[i + 1] = col[1] * lg;
      img.data[i + 2] = col[2] * lb;
      img.data[i + 3] = 255;
      kinds[y * W + x] = kind;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, kinds };
}

// ---------- Dinge in der Landschaft ----------

function placeDecorations(scene, map, kinds) {
  const kindAt = (x, y) => kinds[Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)))];
  const paths = map.paths || [map.path];
  const pathDist = (x, y) => Math.min(...paths.map((p) => distToPath(p, x, y)));
  const hw = map.pathWidth / 2;
  const rand = rng(3131);
  const placed = [];
  const okSpot = (x, y, gap) => {
    for (const s of map.buildSpots) if (Math.hypot(s.x - x, (s.y - y) * 1.3) < 44) return false;
    for (const p of placed) if (Math.hypot(p.x - x, p.y - y) < gap) return false;
    return true;
  };

  // Wandbilder und Fackeln
  for (const [x, y, v] of FRESCOES) scene.add.image(x, y + OFF - R - FACE / 2, `m3-fresco-${v}`).setDepth(1.1);
  for (const [x, y] of TORCHES) {
    const ty = y + OFF - R - 2;
    const torch = scene.add.image(x, ty, 'm3-torch-0').setOrigin(0.5, 1).setDepth(1.2);
    const glow = scene.add
      .image(x, ty - 14, 'm3-glow')
      .setTint(0xff9a40)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.1)
      .setAlpha(0.35)
      .setDepth(1.3);
    // Die Flamme wechselt ruhig ihr Bild, das Licht pulsiert sanft (kein Blinken)
    let f = Math.floor(rand() * 3);
    scene.time.addEvent({
      delay: 240 + rand() * 80,
      loop: true,
      callback: () => {
        f = (f + 1) % 3;
        torch.setTexture(`m3-torch-${f}`);
      },
    });
    scene.tweens.add({
      targets: glow,
      alpha: 0.4,
      scale: 1.16,
      duration: 1100 + rand() * 600,
      delay: rand() * 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // Spuren früherer Helden: am Rand der Gänge und auf den Blöcken
  const LOOT = ['m3-skull', 'm3-bones', 'm3-shield', 'm3-helmet', 'm3-sword', 'm3-bones'];
  let n = 0;
  for (let i = 0; i < 5000 && n < 34; i++) {
    const x = 10 + rand() * 1190;
    const y = 60 + rand() * 580;
    const k = kindAt(x, y);
    const d = pathDist(x, y);
    const onFloor = k === KIND.FLOOR && d > hw + 3;
    const onBlock = k === KIND.BLOCK && kindAt(x, y + 8) === KIND.BLOCK && rand() < 0.35;
    if (!onFloor && !onBlock) continue;
    if (!okSpot(x, y, 34)) continue;
    placed.push({ x, y });
    n++;
    const key = onBlock && rand() < 0.5 ? 'm3-rock' : LOOT[Math.floor(rand() * LOOT.length)];
    scene.add
      .image(Math.round(x), Math.round(y), key)
      .setDepth(onFloor ? 1.4 : 2)
      .setFlipX(rand() < 0.5)
      .setAlpha(onFloor ? 0.95 : 1);
  }
}

// Das Tor zum Palast mit Säulen und Tageslicht
function addPalace(scene) {
  for (const [x, y] of [
    [1246, 244],
    [1274, 244],
    [1246, 362],
    [1274, 362],
  ]) {
    scene.add.image(x, y, 'm3-column').setOrigin(0.5, 1).setDepth(3 + y / 1000);
  }
  scene.add.image(GATE_X, GATE_Y + 54, 'm3-gate').setOrigin(0.5, 1).setDepth(20);
  // Sonnenstrahlen, die von oben rechts die Treppe hinunterfallen
  if (!scene.textures.exists('m3-ray')) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255,240,200,0.9)');
    grad.addColorStop(1, 'rgba(255,230,180,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 256);
    const im = g.getImageData(0, 0, 64, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) im.data[(y * 64 + x) * 4 + 3] *= (1 - Math.abs(x - 31.5) / 32) ** 2;
    g.putImageData(im, 0, 0);
    scene.textures.addCanvas('m3-ray', c);
  }
  for (const r of [
    { x: 1300, a: 0.16, s: 1.4 },
    { x: 1270, a: 0.1, s: 0.8 },
  ]) {
    const ray = scene.add.image(r.x, 150, 'm3-ray').setOrigin(0.5, 0).setScale(r.s, 1.2).setAngle(28).setAlpha(r.a).setDepth(27).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({ targets: ray, alpha: r.a * 0.4, duration: 4000 + Math.random() * 3000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}

// Die Eingänge links: rotes Glühen und Funken aus der Tiefe
function addEntrances(scene, map) {
  for (const p of map.paths || [map.path]) {
    const y = p[0].y;
    const glow = scene.add.image(0, y, 'm3-glow').setTint(0xff4020).setBlendMode(Phaser.BlendModes.ADD).setScale(1.6, 1.3).setAlpha(0.35).setDepth(1.5);
    scene.tweens.add({ targets: glow, alpha: 0.18, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.add
      .particles(2, y, 'fx-spark', {
        y: { min: -30, max: 30 },
        speedX: { min: 10, max: 40 },
        speedY: { min: -20, max: 5 },
        lifespan: 1800,
        scale: { start: 0.7, end: 0 },
        alpha: { start: 0.9, end: 0 },
        tint: [0xff6a20, 0xffb040, 0xff3010],
        frequency: 220,
        blendMode: 'ADD',
      })
      .setDepth(2.5);
  }
}

// Nebel, der langsam durch die Gänge zieht
function addFog(scene, map) {
  const seen = new Set();
  const segs = [];
  for (const p of map.paths || [map.path]) {
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i];
      const b = p[i + 1];
      const key = `${a.x},${a.y},${b.x},${b.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const x0 = Math.max(0, Math.min(a.x, b.x));
      const x1 = Math.min(GATE_X - 20, Math.max(a.x, b.x));
      if (x1 <= x0) continue;
      segs.push({ x0, x1, y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) });
    }
  }
  // wenige grosse, weiche Nebelschwaden, die langsam auftauchen, treiben und wieder vergehen
  const total = segs.reduce((n, s) => n + (s.x1 - s.x0) + (s.y1 - s.y0), 0);
  const place = () => {
    let r = Math.random() * total;
    for (const s of segs) {
      const len = s.x1 - s.x0 + (s.y1 - s.y0);
      if (r <= len) {
        const t = r / Math.max(1, len);
        return { x: s.x0 + (s.x1 - s.x0) * t, y: s.y0 + (s.y1 - s.y0) * t + OFF * 0.5 };
      }
      r -= len;
    }
    return { x: 400, y: 360 };
  };
  const wisp = (delay) => {
    const at = place();
    const img = scene.add
      .image(at.x, at.y, 'm3-fog')
      .setTint(0x9aa0b8)
      .setAlpha(0)
      .setScale(1.6 + Math.random() * 0.8, 0.8 + Math.random() * 0.3)
      .setDepth(9.5);
    const life = 14000 + Math.random() * 8000;
    scene.tweens.add({ targets: img, x: at.x + (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 40), duration: life, delay });
    scene.tweens.add({
      targets: img,
      alpha: 0.16 + Math.random() * 0.06,
      duration: life / 2,
      delay,
      yoyo: true,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        img.destroy();
        wisp(0);
      },
    });
  };
  const n = Math.round(total / 110);
  for (let i = 0; i < n; i++) wisp(Math.random() * 12000);
}

// Fledermäuse: ab und zu flattert ein Schwarm aus einem Mauerloch über das Labyrinth
function addBats(scene) {
  const holes = [
    { x: 760, y: 60 },
    { x: 300, y: 380 },
    { x: 1000, y: 640 },
  ];
  const fly = () => {
    const h = holes[Math.floor(Math.random() * holes.length)];
    const dir = Math.random() < 0.5 ? -1 : 1;
    for (let i = 0; i < 7; i++) {
      const bat = scene.add.image(h.x, h.y, 'm3-bat-0').setDepth(26).setScale(1.2);
      const ex = h.x + dir * (700 + Math.random() * 400);
      const ey = h.y + (Math.random() - 0.5) * 500;
      const state = { t: 0 };
      const wob = Math.random() * 6;
      scene.tweens.add({
        targets: state,
        t: 1,
        delay: i * 140,
        duration: 3500 + Math.random() * 1200,
        onUpdate: () => {
          const t = state.t;
          bat.setPosition(h.x + (ex - h.x) * t, h.y + (ey - h.y) * t + Math.sin(t * 14 + wob) * 18);
          bat.setTexture(Math.floor(scene.time.now / 90 + i) % 2 ? 'm3-bat-1' : 'm3-bat-0');
          bat.setFlipX(dir < 0);
        },
        onComplete: () => bat.destroy(),
      });
    }
    scene.time.delayedCall(18000 + Math.random() * 14000, fly);
  };
  scene.time.delayedCall(6000 + Math.random() * 6000, fly);
}

// Kann hier ein Bauplatz hin? (für das Bauplatz-Werkzeug) Die Mitte muss oben auf einem Steinblock liegen,
// der Platz darf nicht auf den Weg, in den Palast, auf eine Fackel oder ein Wandbild ragen.
// Den Abstand zum Weg prüft das Werkzeug selbst.
export function spotGround(scene, x, y) {
  const painted = scene.registry.get('map3-painted');
  if (!painted) return false;
  const kindAt = (px, py) => painted.kinds[Math.round(py) * W + Math.round(px)];
  if (x < 34 || x > GATE_X - 44 || y < 0 || y >= H) return false;
  if (kindAt(x, y) !== KIND.BLOCK) return false;
  for (const [dx, dy] of [
    [-26, 0],
    [26, 0],
    [0, -16],
    [0, 16],
    [-20, -12],
    [20, -12],
    [-20, 12],
    [20, 12],
  ]) {
    const px = x + dx;
    const py = y + dy;
    if (px < 0 || px >= W || py < 0 || py >= H) return false;
    const k = kindAt(px, py);
    if (k === KIND.PATH || k === KIND.PALACE) return false;
  }
  for (const [tx, ty] of TORCHES) if (Math.hypot(tx - x, ty + OFF - R - 16 - y) < 34) return false;
  for (const [fx, fy] of FRESCOES) if (Math.hypot(fx - x, fy + OFF - R - FACE / 2 - y) < 34) return false;
  return true;
}

export function createMap3Background(scene, map) {
  createMap3Textures(scene);
  const key = 'bg-map3';
  let painted = scene.registry.get('map3-painted');
  if (!scene.textures.exists(key) || !painted) {
    painted = paintGround(map);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, painted.canvas);
    scene.registry.set('map3-painted', painted);
  }
  scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(0);
  placeDecorations(scene, map, painted.kinds);
  addPalace(scene);
  addEntrances(scene, map);
  addFog(scene, map);
  addBats(scene);
}
