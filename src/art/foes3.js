import { makeTexture, OUTLINE } from './pixel.js';

// Die neuen Gegner im Labyrinth (Karte 3), als feine Pixel-Kunst (1 Kunst-Pixel = 1 Bildschirm-Pixel).
// Ausgewählt vom Nutzer auf der Skizzenseite (07.12.): SK1 Stiermensch, SP2 bleiche Höhlenspinne,
// KA1 Bronze-Skarabäus. Wie alle Figuren schauen sie nach rechts (nach links werden sie gespiegelt).
// Posen: (ohne Zusatz) stehen, -w1 / -w2 laufen, -a1 ausholen, -a2 zuschlagen.

const FINE = { px: 1, outline: OUTLINE };

const POSES = {
  '': { step: 0, act: 'idle' },
  w1: { step: 1, act: 'idle' },
  w2: { step: -1, act: 'idle' },
  a1: { step: 0, act: 'windup' },
  a2: { step: 0, act: 'strike' },
};

// Pinsel, der alles um dx/dy verschoben zeichnet
function shift(p, dx, dy = 0) {
  return {
    ...p,
    px: (x, y, c) => p.px(x + dx, y + dy, c),
    rect: (x, y, w, h, c) => p.rect(x + dx, y + dy, w, h, c),
    ellipse: (cx, cy, rx, ry, c) => p.ellipse(cx + dx, cy + dy, rx, ry, c),
    line: (x0, y0, x1, y1, c) => p.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, c),
  };
}

const HORN = { hi: '#fbf4e2', mid: '#dccca6', lo: '#a8946c' };
const BRONZE = { hi: '#ffe0a0', mid: '#d09850', lo: '#9a6428', dk: '#5a3818' };
const RED = '#b8302a';
const RED_LO = '#7a1c18';
const GOLD = '#f0c850';
const WOOD = '#6a4026';
const WOOD_DK = '#4a2c18';

// ---------- Stiermensch (Stierkrieger) ----------
// Stierkopf mit Hörnern und Nasenring auf einem kräftigen Körper, roter Lendenschurz, Doppelaxt.

const FUR = { hi: '#8a5a3a', mid: '#6a4028', lo: '#45281a' };
const BULL_W = 52;
const BULL_H = 50;

// Doppelaxt mit senkrechtem Stiel: Stiel bei x (2 breit) von top bis bottom, Klingen oben
function labrysUp(p, x, top, bottom) {
  p.rect(x, top + 1, 2, bottom - top, WOOD);
  p.rect(x + 1, top + 1, 1, bottom - top, WOOD_DK);
  // Klingen wie ein Schmetterling: oben und unten breit, in der Mitte schmal
  for (let j = 0; j <= 10; j++) {
    const w = 2 + Math.round(Math.abs(j - 5) * 0.9);
    p.rect(x + 2, top + j, w, 1, BRONZE.mid);
    p.rect(x - w, top + j, w, 1, BRONZE.mid);
    p.px(x + 1 + w, top + j, BRONZE.hi);
    p.px(x - w, top + j, BRONZE.lo);
  }
}

// Doppelaxt waagrecht nach vorne (beim Zuschlagen): Stiel von x0 bis zur Klinge bei cx, Höhe y
function labrysForward(p, x0, cx, y) {
  p.rect(x0, y, cx - x0 + 2, 2, WOOD);
  p.rect(x0, y + 1, cx - x0 + 2, 1, WOOD_DK);
  for (let j = 0; j <= 10; j++) {
    const w = 2 + Math.round(Math.abs(j - 5) * 0.9);
    const x = cx - 5 + j;
    p.rect(x, y - w, 1, w, BRONZE.mid);
    p.rect(x, y + 2, 1, w, BRONZE.mid);
    p.px(x, y - w, BRONZE.hi);
    p.px(x, y + 1 + w, BRONZE.lo);
  }
}

// Bein mit Huf (x = linke Kante, y = Hüfte)
function bullLeg(p, x, y, len) {
  p.rect(x, y, 4, len, FUR.mid);
  p.rect(x, y, 1, len, FUR.hi);
  p.rect(x + 3, y, 1, len, FUR.lo);
  p.rect(x - 1, y + len, 6, 2, '#2a1a12');
}

function drawBullman(base, pose) {
  const s = pose.step;
  const act = pose.act;
  // Beim Ausholen lehnt er sich zurück, beim Zuschlagen nach vorne
  const p = act === 'windup' ? shift(base, -1) : act === 'strike' ? shift(base, 1, 1) : base;

  // Beine: beim Laufen hebt sich abwechselnd eines und schiebt sich nach vorne
  const legA = s === 1 ? { dx: 2, lift: 1 } : s === -1 ? { dx: -1, lift: 0 } : { dx: 0, lift: 0 };
  const legB = s === 1 ? { dx: -1, lift: 0 } : s === -1 ? { dx: 2, lift: 1 } : { dx: 0, lift: 0 };
  bullLeg(base, 13 + legA.dx, 33 - legA.lift, 9);
  bullLeg(base, 21 + legB.dx, 33 - legB.lift, 9);

  // Lendenschurz: rot mit goldenem Band
  p.rect(11, 29, 16, 6, RED);
  p.rect(11, 29, 16, 1, GOLD);
  p.rect(11, 34, 16, 1, RED_LO);
  for (let i = 2; i < 16; i += 4) p.px(11 + i, 32, GOLD);

  // Oberkörper (breit, muskulös)
  p.rect(10, 15, 18, 14, FUR.mid);
  p.rect(10, 15, 18, 2, FUR.hi);
  p.rect(26, 17, 2, 12, FUR.lo);
  p.line(18, 19, 18, 27, FUR.lo);
  p.rect(12, 21, 5, 1, FUR.lo);
  p.rect(20, 21, 5, 1, FUR.lo);
  // hinterer Arm (schwingt beim Laufen gegen das vordere Bein)
  p.rect(6 - s, 16, 4, 11, FUR.lo);

  // Ausholen: die Axt hoch über dem Kopf (liegt hinter dem Kopf)
  if (act === 'windup') labrysUp(p, 29, -5, 18);

  // Stierkopf
  p.rect(14, 5, 12, 11, FUR.mid);
  p.rect(14, 5, 12, 2, FUR.hi);
  p.rect(22, 10, 7, 6, '#a8785a'); // Schnauze
  p.px(27, 12, '#2a1a10');
  p.px(24, 12, '#2a1a10');
  p.rect(23, 15, 5, 1, '#d0c050'); // Nasenring
  p.rect(20, 8, 2, 2, '#ff3a1a');
  if (act === 'strike') p.rect(22, 15, 6, 1, '#2a1a10'); // brüllt
  // Hörner, nach vorne geschwungen
  p.line(14, 6, 9, 3, HORN.mid);
  p.line(9, 3, 9, 0, HORN.hi);
  p.line(24, 5, 29, 2, HORN.mid);
  p.line(29, 2, 30, 0, HORN.hi);
  p.rect(12, 9, 2, 3, FUR.lo); // Ohr

  // vorderer Arm mit der Doppelaxt
  if (act === 'idle') {
    p.rect(28, 17, 4, 5, FUR.mid);
    p.rect(30, 19, 6, 4, FUR.mid);
    labrysUp(p, 36, 2, 34);
    p.rect(34, 20, 4, 3, FUR.hi); // Faust
  } else if (act === 'windup') {
    p.rect(28, 12, 4, 8, FUR.mid);
    p.rect(28, 12, 1, 8, FUR.hi);
    p.rect(28, 9, 4, 3, FUR.hi); // Faust am Stiel
  } else {
    p.rect(28, 17, 4, 5, FUR.mid);
    p.rect(31, 21, 4, 4, FUR.mid);
    labrysForward(p, 33, 44, 22);
    p.rect(33, 21, 3, 4, FUR.hi);
  }
}

// ---------- Bleiche Höhlenspinne ----------
// Fast weiss und blind, milchige Augen, lange dünne Beine.

const SP = { hi: '#fbf8ee', mid: '#d4cebe', lo: '#9a9484' };
const SPIDER_W = 46;
const SPIDER_H = 28;

// Acht Beine (vier pro Seite), hinten dunkler. step: beim Laufen setzen sich die Beine abwechselnd vor
function spiderLegs(p, cx, cy, step, raise) {
  const span = 1.25;
  const knees = [
    [-7, -7, -12, 6],
    [-3, -8, -6, 6],
    [2, -8, 4, 6],
    [6, -7, 11, 6],
  ];
  for (let side = 0; side < 2; side++) {
    const c = side === 0 ? SP.lo : SP.mid;
    const o = side === 0 ? 0 : 2;
    knees.forEach(([kx, ky, fx, fy], i) => {
      // abwechselnd vor und zurück (die andere Seite gegengleich)
      const sw = ((i + side) % 2 === 0 ? 1 : -1) * step * 2;
      let footY = cy + fy + o;
      let kneeY = cy + ky + o;
      // vorderstes Bein gehoben (zum Zuschlagen bereit)
      if (raise && i === 3) {
        footY -= 9;
        kneeY -= 3;
      }
      p.line(cx + o * 0.5, cy + o * 0.5, cx + kx * span + o, kneeY, c);
      p.line(cx + kx * span + o, kneeY, cx + fx * span + o + sw, footY, c);
    });
  }
}

function drawSpider(base, pose) {
  const act = pose.act;
  const p = act === 'windup' ? shift(base, -1, -1) : act === 'strike' ? shift(base, 2) : base;
  spiderLegs(p, 22, 12, pose.step, act === 'windup');
  // Hinterleib
  p.ellipse(12, 12, 8, 6, SP.mid);
  p.ellipse(11, 10, 5, 3, SP.hi);
  p.line(7, 13, 16, 13, SP.lo);
  p.line(9, 15, 15, 15, SP.lo);
  // Vorderkörper mit milchigen Augen
  p.ellipse(23, 13, 4, 3, SP.mid);
  p.rect(24, 11, 3, 2, '#b8d8f0');
  p.px(25, 11, '#ffffff');
  // Giftklauen: beim Zuschlagen weit nach vorne
  if (act === 'strike') {
    p.line(26, 15, 29, 17, SP.lo);
    p.line(25, 16, 27, 18, SP.lo);
  } else {
    p.rect(26, 15, 1, 2, SP.lo);
    p.rect(24, 15, 1, 2, SP.lo);
  }
}

// ---------- Bronze-Skarabäus (Bronzekäfer des Daidalos) ----------
// Runder glänzender Panzer mit Nieten, ein blau leuchtendes Auge.

const BEETLE_W = 30;
const BEETLE_H = 18;

function drawBeetle(base, pose) {
  const act = pose.act;
  const p = act === 'windup' ? shift(base, -1) : act === 'strike' ? shift(base, 2) : base;
  // Beine: drei sichtbar, beim Laufen trippeln sie abwechselnd
  [7, 12, 17].forEach((x, i) => {
    const sw = (i % 2 === 0 ? 1 : -1) * pose.step * 2;
    base.line(x, 10, x - 2 + sw, 14, BRONZE.dk);
    base.px(x - 3 + sw, 14, BRONZE.dk);
  });
  p.ellipse(11, 8, 9, 6, BRONZE.mid);
  p.ellipse(9, 6, 5, 2, BRONZE.hi);
  p.line(11, 3, 11, 13, BRONZE.dk);
  for (const [x, y] of [[6, 9], [9, 11], [14, 11], [16, 8]]) p.px(x, y, BRONZE.hi);
  // Kopf mit blauem Auge (leuchtet beim Zuschlagen heller), Fühler
  p.rect(19, 6, 4, 5, BRONZE.lo);
  p.px(21, 7, act === 'strike' ? '#ffffff' : '#6ae0ff');
  if (act === 'strike') p.px(22, 7, '#6ae0ff');
  p.line(22, 6, 25, act === 'windup' ? 2 : 4, BRONZE.lo);
}

// ---------- Spinnennetz (auf einem eingesponnenen Turm) und Netzkugel ----------

const WEB_W = 48;
const WEB_H = 56;

function drawWeb(p) {
  const cx = 24;
  const cy = 26;
  p.ctx.globalAlpha = 0.85;
  const spokes = 9;
  const ends = [];
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + 0.2;
    const r = 22 + ((i * 5) % 4);
    const end = { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 1.15 };
    ends.push(end);
    p.line(cx, cy + 1, end.x, end.y + 1, '#2a2638'); // Schatten, damit das Netz auf hellen Türmen auffällt
    p.line(cx, cy, end.x, end.y, '#ffffff');
  }
  // Ringe zwischen den Speichen (etwas durchhängend)
  for (const f of [0.3, 0.55, 0.8]) {
    for (let i = 0; i < spokes; i++) {
      const a = ends[i];
      const b = ends[(i + 1) % spokes];
      const ax = cx + (a.x - cx) * f;
      const ay = cy + (a.y - cy) * f;
      const bx = cx + (b.x - cx) * f;
      const by = cy + (b.y - cy) * f + 1;
      p.line(ax, ay + 1, bx, by + 1, '#2a2638');
      p.line(ax, ay, bx, by, '#f4f4fa');
    }
  }
  p.ctx.globalAlpha = 1;
}

function drawWebBall(p) {
  p.ellipse(4, 4, 3.5, 3.5, '#e6e6f0');
  p.px(3, 3, '#ffffff');
  p.line(0, 4, 8, 4, '#c8c8d8');
  p.line(4, 0, 4, 8, '#c8c8d8');
}

// Bildnamen der neuen Gegner (für die Testansicht ?gallery=foes3)
export const FOES3_KEYS = ['enemy-bullman', 'enemy-spider', 'enemy-beetle'];

export function createFoes3Textures(scene) {
  for (const [name, pose] of Object.entries(POSES)) {
    const suffix = name ? `-${name}` : '';
    makeTexture(scene, `enemy-bullman${suffix}`, BULL_W, BULL_H, (p) => drawBullman(shift(p, 0, 6), pose), FINE);
    makeTexture(scene, `enemy-spider${suffix}`, SPIDER_W, SPIDER_H, (p) => drawSpider(shift(p, 8, 4), pose), FINE);
    makeTexture(scene, `enemy-beetle${suffix}`, BEETLE_W, BEETLE_H, (p) => drawBeetle(shift(p, 2, 2), pose), FINE);
  }
  makeTexture(scene, 'fx-web', WEB_W, WEB_H, drawWeb, { px: 1 });
  makeTexture(scene, 'fx-webball', 9, 9, drawWebBall, FINE);
}
