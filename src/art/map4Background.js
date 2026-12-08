import Phaser from 'phaser';
import { fbm, hash, rng, hexToRgb } from './pixel.js';
import { distToPath } from './map1Background.js';
import { createMap4Textures } from './map4Art.js';

// Die Landschaft von Karte 4: die Unterwelt am Totenfluss Styx (Entscheide W1 O1 T1, Details D1 D2 D3 D6 D8).
// Fein gemalt wie die anderen Karten: jedes Bildschirm-Pixel einzeln.
//
//   - Fahle, grünblaue Asphodelwiesen mit blassen Blumen, darauf staubige Wege aus Asche.
//   - Links eine dunkle Felswand mit drei Höhlen (wie die drei Köpfe von Kerberos), grünes Geisterlicht.
//   - Oben rechts fliesst der Styx und leuchtet türkis; Charon rudert mit seiner Fähre hin und her.
//   - Blaue Feuerschalen am Weg, Seelenlichter schweben herum, Ketten und leere Käfige bei den Höhlen.
//   - Rechts unten rollt Sisyphos seinen Stein den Hang hinauf (und er rollt immer wieder hinunter).
//   - Rechts das Tor zur Oberwelt: eine Treppe hinauf ins Tageslicht.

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

const MEADOW = P(['#2c3634', '#36423e', '#404e48', '#4c5a52', '#58665c', '#667466', '#768270']);
const ASH = P(['#56544e', '#64625a', '#747066', '#847e72', '#948e80', '#a49e8e']);
const ROCK = P(['#1c1c22', '#26262e', '#30303a', '#3c3c46', '#4a4a54', '#5a5a64']);
const WATER = P(['#0a2a2e', '#0e3c40', '#125250', '#1a6a64', '#2a8a7e', '#4ab4a0', '#8ae8d0']);
const STEPS = P(['#6a6458', '#8a8270', '#a89e88', '#c8bca2', '#e0d4b8']);
// Eine Asphodelblume (5 x 8 Pixel): w Blüte, y Mitte, g Stängel und Blätter
const FLOWER_PX = [
  '..w..',
  '.wyw.',
  '..w..',
  '.wgw.',
  '..g..',
  'g.g.g',
  '.ggg.',
  '..g..',
].map((row) => [...row].map((ch) => ({ w: hexToRgb('#dcd8c4'), y: hexToRgb('#d8b860'), g: hexToRgb('#62806a') })[ch]));
const AMB = [0.62, 0.74, 0.78];

// ---------- Formen ----------

export const GATE_X = 1212; // Tor zur Oberwelt
const GATE_Y = 400;
const CAVES = [120, 350, 580]; // die drei Höhlen links (Mitte des Eingangs)
const RIVER = { x0: 560, y: 78, half: 18 }; // der Styx oben rechts (beginnt bei x0 als Quelle aus dem Fels)
const SLOPE = { x: 1110, y: 596, rx: 86, ry: 40 }; // Hang des Sisyphos rechts unten
const HILL = P(['#3a3630', '#4a443a', '#5a5246', '#6a6052', '#7c705e', '#8e806a']);
// Blaue Feuerschalen am Weg (fallen weg, wo ein Bauplatz ist)
const BOWLS = [
  [200, 82],
  [182, 172],
  [566, 250],
  [566, 452],
  [182, 532],
  [200, 618],
  [744, 306],
  [660, 604],
  [900, 604],
  [980, 128],
  [1160, 132],
  [1080, 444],
  [1162, 446],
];
// Ketten und leere Käfige des Tartaros (bei den Höhlen und am Rand)
const POSTS = [
  [66, 188],
  [70, 512],
  [560, 124],
  [1252, 252],
];
const CAGES = [
  [62, 290],
  [60, 420],
  [600, 630],
];

function riverCenter(x) {
  return RIVER.y + Math.sin(x / 70) * 5 + (fbm(x / 40, 3.3, 91) - 0.5) * 6;
}
// Abstand zum Ufer (negativ = im Wasser)
function riverEdge(x, y) {
  const c = riverCenter(Math.max(x, RIVER.x0));
  const dx = Math.max(0, RIVER.x0 - x);
  return Math.hypot(dx, y - c) - RIVER.half;
}
// Rand der Felswand links: bei jeder Höhle wölbt sich der Fels nach vorne (dort ist der Eingang)
function cliffX(y) {
  let bulge = 0;
  for (const cy of CAVES) bulge = Math.max(bulge, 34 * Math.exp(-(((y - cy) / 52) ** 2)));
  return 30 + bulge + (fbm(0.5, y / 28, 92) - 0.5) * 16;
}
// Höhleneingang: eine runde Öffnung in der Felswand (< 1 = drinnen)
function caveAt(x, y) {
  for (const cy of CAVES) {
    const v = (x / 62) ** 2 + ((y - cy) / 31) ** 2 + (fbm(x / 7, y / 7, 98) - 0.5) * 0.25;
    if (v < 1) return { cy, v };
    // heller Felsrand oben und unten (vorne bleibt die Öffnung frei für den Weg)
    if (v < 1.4 && (Math.abs(y - cy) > 22 || x < 40)) return { cy, v };
  }
  return null;
}

export const KIND = { GROUND: 1, PATH: 2, ROCK: 3, WATER: 4, GATE: 5, CAVE: 6 };

// Alle Lichter: x, y, Reichweite, Stärke, Farbe
function lights() {
  const list = [];
  for (const [x, y] of BOWLS) list.push({ x, y: y - 8, r: 120, s: 0.95, c: [0.45, 0.68, 1.35] });
  for (let x = RIVER.x0; x <= W; x += 60) list.push({ x, y: riverCenter(x), r: 95, s: 0.55, c: [0.3, 0.95, 0.85] });
  for (const y of CAVES) list.push({ x: -10, y, r: 160, s: 1.25, c: [0.35, 1.0, 0.7] });
  list.push({ x: 1310, y: GATE_Y, r: 300, s: 1.7, c: [1, 0.95, 0.8] }); // Tageslicht aus der Oberwelt
  return list;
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
  const LIGHTS = lights();

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dither = (BAYER[y & 3][x & 3] + 0.5) / 16 - 0.5;
      let d = Infinity;
      for (const p of paths) d = Math.min(d, distToPath(p, x, y));
      let kind;
      let col;
      let amb = AMB;
      let self = 0; // leuchtet selbst (Wasser)

      const edge = riverEdge(x, y);
      const cx = cliffX(y);
      const slope = ((x - SLOPE.x) / SLOPE.rx) ** 2 + ((y - SLOPE.y) / SLOPE.ry) ** 2;

      if (x >= GATE_X + 16) {
        // ---- Treppe hinauf in die Oberwelt, links und rechts hohe Felsen ----
        if (Math.abs(y - GATE_Y) < hw + 14) {
          kind = KIND.GATE;
          const sx = (x - GATE_X - 16) % 8;
          const side = Math.abs(y - GATE_Y) > hw + 8; // Mäuerchen links und rechts der Treppe
          if (side) col = pick(STEPS, 0.3 + dither * 0.1);
          else col = pick(STEPS, (sx === 0 ? 0.0 : sx < 3 ? 0.75 : 0.45) + dither * 0.1 + (x - GATE_X - 16) * 0.006);
        } else {
          kind = KIND.ROCK;
          const top = Math.abs(y - GATE_Y) < hw + 20;
          col = pick(ROCK, (top ? 0.75 : 0.3) + (fbm(x / 10, y / 10, 97) - 0.5) * 0.4 + dither * 0.1);
        }
      } else if (x < cx || (x < 90 && caveAt(x, y))) {
        // ---- Felswand links mit den drei Höhlen ----
        // Höhleneingang: innen fast schwarz, tief drinnen grünes Geisterlicht, rundherum ein heller Felsrand
        const cave = caveAt(x, y);
        if (cave && cave.v < 1) {
          kind = KIND.CAVE;
          const deep = Math.max(0, 1 - Math.hypot(x / 30, (y - cave.cy) / 20));
          col = [6 + deep * 30, 12 + deep * 90, 12 + deep * 64];
          if (cave.v > 0.8) col = [col[0] * 0.5, col[1] * 0.5, col[2] * 0.5]; // Schatten am Rand der Öffnung
          self = -1; // nicht vom Licht aufgehellt
        } else if (cave) {
          kind = KIND.ROCK;
          const top = y < cave.cy; // oben fällt Licht auf den Rand, unten Schatten
          col = pick(ROCK, (top ? 0.78 : 0.55) + (fbm(x / 5, y / 5, 93) - 0.5) * 0.3 + dither * 0.1);
        } else {
          kind = KIND.ROCK;
          const n = fbm(x / 9, y / 12, 99);
          let v = 0.35 + (n - 0.5) * 0.6 + dither * 0.1;
          if (x > cx - 3) v += 0.3; // Kante fängt Licht
          col = pick(ROCK, v);
        }
      } else if (edge < 0) {
        // ---- der Styx ----
        kind = KIND.WATER;
        const depth = Math.min(1, -edge / RIVER.half);
        const ripple = Math.abs(fbm(x / 26, y / 5, 96) - 0.5);
        let v = 0.25 + depth * 0.25 + dither * 0.08;
        if (ripple < 0.03) v += 0.35; // leuchtende Strömungslinien
        col = pick(WATER, v);
        self = 0.55;
      } else if (edge < 4) {
        // nasses, dunkles Ufer
        kind = KIND.ROCK;
        col = pick(ROCK, 0.35 + edge * 0.06 + dither * 0.1);
      } else if (d < hw - 2 + (fbm(x / 9, y / 9, 100) - 0.5) * 6) {
        // ---- Weg aus grauer Asche mit Fussspuren ----
        kind = KIND.PATH;
        let v = 0.42 + (fbm(x / 24, y / 24, 101) - 0.5) * 0.5 + dither * 0.14;
        if (d > hw - 6) v -= 0.22; // dunkler Rand, damit der Weg klar abgegrenzt ist
        const h = hash(x, y, 102);
        if (h < 0.03) v -= 0.25;
        else if (h < 0.05) v += 0.2;
        col = pick(ASH, v);
      } else if (slope + (fbm(x / 20, y / 20, 111) - 0.5) * 0.5 < 1) {
        // ---- Hügel des Sisyphos: kahle Erde mit Höhenlinien, oben links vom Licht getroffen ----
        kind = KIND.ROCK;
        const h = 1 - Math.min(1, slope); // 1 = Gipfel
        const lit = -((x - SLOPE.x) / SLOPE.rx + (y - SLOPE.y) / SLOPE.ry) * Math.sqrt(1 - h) * 0.45; // Licht von oben links
        let v = 0.45 + h * 0.2 + lit + (fbm(x / 7, y / 7, 103) - 0.5) * 0.25 + dither * 0.1;
        if (hash(x >> 1, y >> 1, 113) < 0.04) v -= 0.3; // Steinchen
        col = pick(HILL, v);
      } else if (d > 80 && fbm(x / 46, y / 46, 104) > 0.75) {
        // ---- Felsbrocken in der Wiese: oben vom Licht getroffen, unten im Schatten ----
        kind = KIND.ROCK;
        const h = fbm(x / 46, y / 46, 104);
        const below = fbm(x / 46, (y + 4) / 46, 104);
        const above = fbm(x / 46, (y - 4) / 46, 104);
        let v = 0.55 + (fbm(x / 6, y / 6, 105) - 0.5) * 0.4 + dither * 0.1;
        if (above < 0.75) v += 0.3; // obere Kante
        else if (below < 0.75) v -= 0.3; // untere Kante
        else if (h - below > 0.004) v += 0.1;
        col = pick(ROCK, v);
      } else {
        // ---- Asphodelwiese ----
        kind = KIND.GROUND;
        let v = 0.42 + (fbm(x / 26, y / 22, 106) - 0.5) * 0.6 + dither * 0.12;
        if (hash(x, y, 107) < 0.07) v += 0.16; // Grashalme
        if (d < hw + 6) v -= 0.1; // am Wegrand niedergetreten
        if (slope < 1.5 && y > SLOPE.y) v -= 0.18; // Schatten unter dem Hügel
        col = pick(MEADOW, v);
        // Asphodelblumen: Stängel mit blassen Blüten oben, in Büscheln auf der Wiese
        // (jede Zelle 11 x 14 Pixel hat höchstens eine Blume, zufällig verschoben, damit kein Muster entsteht)
        const gx = Math.floor(x / 11);
        const gy = Math.floor(y / 14);
        const patch = fbm(gx / 6, gy / 5, 109) > 0.56;
        if (d > hw + 10 && hash(gx, gy, 108) < (patch ? 0.6 : 0.05)) {
          const ox = Math.floor(hash(gx, gy, 110) * 6);
          const oy = Math.floor(hash(gx, gy, 112) * 6);
          const lx = x - gx * 11 - ox;
          const ly = y - gy * 14 - oy;
          const c = FLOWER_PX[ly] && FLOWER_PX[ly][lx];
          if (c) col = c;
        }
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
      if (self > 0) {
        lr = Math.max(lr, 1);
        lg = Math.max(lg, 1);
        lb = Math.max(lb, 1);
      } else if (self < 0) {
        lr = lg = lb = 1;
      }
      if (kind === KIND.GATE) {
        // Tageslicht, aber nicht so hell, dass die Stufen verschwinden
        lr = 1.05;
        lg = 1.0;
        lb = 0.9;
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

// Liegt (x, y) nah an einem Bauplatz? Dann kommt dort keine Verzierung hin.
function nearSpot(map, x, y, gap = 40) {
  return map.buildSpots.some((s) => Math.hypot(s.x - x, (s.y - y) * 1.3) < gap);
}

function addBowls(scene, map) {
  const rand = rng(4141);
  for (const [x, y] of BOWLS) {
    if (nearSpot(map, x, y, 36)) continue;
    scene.add.image(x, y, 'm4-bowl').setOrigin(0.5, 1).setDepth(2 + y / 1000);
    const flame = scene.add.image(x, y - 9, 'm4-bflame-0').setOrigin(0.5, 1).setDepth(2.001 + y / 1000);
    const glow = scene.add
      .image(x, y - 14, 'm4-glow')
      .setTint(0x5a8aff)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.9)
      .setAlpha(0.35)
      .setDepth(2.002 + y / 1000);
    let f = Math.floor(rand() * 3);
    scene.time.addEvent({
      delay: 260 + rand() * 80,
      loop: true,
      callback: () => {
        f = (f + 1) % 3;
        flame.setTexture(`m4-bflame-${f}`);
      },
    });
    scene.tweens.add({ targets: glow, alpha: 0.45, scale: 1.05, duration: 1200 + rand() * 600, delay: rand() * 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}

function addChains(scene, map) {
  for (const [x, y] of POSTS) if (!nearSpot(map, x, y, 34)) scene.add.image(x, y, 'm4-post').setOrigin(0.5, 1).setDepth(2 + y / 1000);
  for (const [x, y] of CAGES) if (!nearSpot(map, x, y, 34)) scene.add.image(x, y, 'm4-cage').setOrigin(0.5, 1).setDepth(2 + y / 1000);
}

// Die Höhlen links: grünes Geisterlicht und Funken aus der Tiefe
function addCaves(scene) {
  for (const y of CAVES) {
    const glow = scene.add.image(4, y, 'm4-glow').setTint(0x40ffb0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.8, 0.6).setAlpha(0.25).setDepth(1.5);
    scene.tweens.add({ targets: glow, alpha: 0.1, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.add
      .particles(4, y, 'fx-spark', {
        y: { min: -26, max: 26 },
        speedX: { min: 8, max: 30 },
        speedY: { min: -12, max: 6 },
        lifespan: 2000,
        scale: { start: 0.6, end: 0 },
        alpha: { start: 0.8, end: 0 },
        tint: [0x5affc0, 0x9affd8, 0x3ad8a0],
        frequency: 260,
        blendMode: 'ADD',
      })
      .setDepth(2.5);
  }
}

// Charon rudert mit seiner Fähre langsam den Styx entlang, hin und her
function addFerry(scene) {
  const ferry = scene.add.image(700, riverCenter(700) + 4, 'm4-ferry').setOrigin(0.5, 0.8).setDepth(1.8);
  const lamp = scene.add.image(0, 0, 'm4-glow').setTint(0x9affd8).setBlendMode(Phaser.BlendModes.ADD).setScale(0.5).setAlpha(0.5).setDepth(1.81);
  const state = { x: 700 };
  const place = () => {
    const y = riverCenter(state.x) + 4 + Math.sin(scene.time.now / 600) * 1;
    ferry.setPosition(state.x, y);
    lamp.setPosition(state.x + (ferry.flipX ? -19 : 19), y - 10);
  };
  const go = (to) => {
    ferry.setFlipX(to < state.x);
    scene.tweens.add({
      targets: state,
      x: to,
      duration: Math.abs(to - state.x) * 40,
      ease: 'Sine.easeInOut',
      onUpdate: place,
      onComplete: () => scene.time.delayedCall(2500, () => go(to > 900 ? 640 : 1230)),
    });
  };
  place();
  go(1230);
}

// Sisyphos schiebt seinen Stein den Hang hinauf, oben rollt er wieder hinunter
function addSisyphus(scene) {
  const bottom = { x: SLOPE.x - 72, y: SLOPE.y + 18 };
  const top = { x: SLOPE.x, y: SLOPE.y };
  const man = scene.add.image(bottom.x - 16, bottom.y, 'm4-sisy-0').setOrigin(0.5, 1).setScale(1.5).setDepth(2.7);
  const stone = scene.add.image(bottom.x, bottom.y - 10, 'm4-stone').setScale(1.5).setDepth(2.71);
  const up = () => {
    const s = { t: 0 };
    scene.tweens.add({
      targets: s,
      t: 1,
      duration: 9000,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const x = bottom.x + (top.x - bottom.x) * s.t;
        const y = bottom.y + (top.y - bottom.y) * s.t;
        stone.setPosition(x, y - 10).setAngle(s.t * 540);
        man.setPosition(x - 16, y + 2).setTexture(Math.floor(s.t * 24) % 2 ? 'm4-sisy-1' : 'm4-sisy-0');
      },
      onComplete: () => {
        // oben angekommen: der Stein rollt davon, Sisyphos schaut hinterher und trottet hinunter
        scene.tweens.add({ targets: stone, x: bottom.x, y: bottom.y - 10, angle: -360, duration: 900, ease: 'Quad.easeIn' });
        scene.time.delayedCall(1200, () => {
          man.setFlipX(true);
          scene.tweens.add({
            targets: man,
            x: bottom.x - 16,
            y: bottom.y,
            duration: 3500,
            onComplete: () => {
              man.setFlipX(false);
              scene.time.delayedCall(800, up);
            },
          });
        });
      },
    });
  };
  up();
}

// Seelenlichter schweben langsam über Wiesen und Fluss, tauchen auf und verblassen
function addSouls(scene) {
  const wisp = (delay) => {
    const x = 80 + Math.random() * 1100;
    const y = 70 + Math.random() * 540;
    const soul = scene.add.image(x, y, 'm4-soul').setAlpha(0).setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
    const glow = scene.add.image(x, y, 'm4-glow').setTint(0x5affc0).setAlpha(0).setScale(0.35).setDepth(9).setBlendMode(Phaser.BlendModes.ADD);
    const life = 9000 + Math.random() * 6000;
    const dx = (Math.random() - 0.5) * 120;
    const dy = -20 - Math.random() * 40;
    scene.tweens.add({ targets: [soul, glow], x: x + dx, y: y + dy, duration: life, delay });
    scene.tweens.add({
      targets: soul,
      alpha: 0.75,
      duration: life / 2,
      delay,
      yoyo: true,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        soul.destroy();
        glow.destroy();
        wisp(Math.random() * 3000);
      },
    });
    scene.tweens.add({ targets: glow, alpha: 0.3, duration: life / 2, delay, yoyo: true, ease: 'Sine.easeInOut' });
  };
  for (let i = 0; i < 9; i++) wisp(Math.random() * 8000);
}

// Das Tor zur Oberwelt mit Sonnenstrahlen von oben
function addGate(scene) {
  scene.add.image(GATE_X, GATE_Y + 60, 'm4-gate').setOrigin(0.5, 1).setDepth(20);
  const light = scene.add.image(1280, GATE_Y, 'm4-glow').setTint(0xfff0c8).setBlendMode(Phaser.BlendModes.ADD).setScale(2.2, 1.6).setAlpha(0.45).setDepth(19);
  scene.tweens.add({ targets: light, alpha: 0.3, duration: 3000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

// Kann hier ein Bauplatz hin? (für das Bauplatz-Werkzeug) Nur auf der Wiese, nicht auf Weg, Fels,
// Wasser, in den Höhlen oder beim Tor. Den Abstand zum Weg prüft das Werkzeug selbst.
export function spotGround(scene, x, y) {
  const painted = scene.registry.get('map4-painted');
  if (!painted) return false;
  if (x > GATE_X - 40) return false;
  for (const [dx, dy] of [
    [0, 0],
    [-26, 0],
    [26, 0],
    [0, -16],
    [0, 16],
    [-20, -12],
    [20, -12],
    [-20, 12],
    [20, 12],
  ]) {
    const px = Math.round(x + dx);
    const py = Math.round(y + dy);
    if (px < 0 || px >= W || py < 0 || py >= H) return false;
    const k = painted.kinds[py * W + px];
    if (k !== KIND.GROUND && k !== KIND.PATH) return false;
  }
  return painted.kinds[Math.round(y) * W + Math.round(x)] === KIND.GROUND;
}

export function createMap4Background(scene, map) {
  createMap4Textures(scene);
  const key = 'bg-map4';
  let painted = scene.registry.get('map4-painted');
  if (!scene.textures.exists(key) || !painted) {
    painted = paintGround(map);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, painted.canvas);
    scene.registry.set('map4-painted', painted);
  }
  scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(0);
  addBowls(scene, map);
  addChains(scene, map);
  addCaves(scene);
  addFerry(scene);
  addSisyphus(scene);
  addSouls(scene);
  addGate(scene);
}
