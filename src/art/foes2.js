import { makeTexture, OUTLINE } from './pixel.js';

// Die neuen Gegner vom Bergpass (Karte 2), als feine Pixel-Kunst (1 Kunst-Pixel = 1 Bildschirm-Pixel).
// Ausgewählt vom Nutzer auf der Skizzenseite: ST3 Steinwächter, VO1 Bronze-Kranich, GE1 Schatten-Hoplit.
// Wie alle Figuren schauen sie nach rechts (nach links werden sie im Spiel gespiegelt).
// Posen: (ohne Zusatz) stehen, -w1 / -w2 laufen (Vögel: Flügel oben / unten), -a1 ausholen, -a2 zuschlagen.

const FINE = { px: 1, outline: OUTLINE };
const GLOW = '#9dff5a'; // grünes Leuchten von Medusas Zauber

// Die Posen wie in art/units.js: step = welcher Schritt, act = was der Waffenarm tut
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

// Pinsel, der alles links-rechts gespiegelt zeichnet (W = Bildbreite)
function mirror(p, W) {
  return {
    ...p,
    px: (x, y, c) => p.px(W - 1 - x, y, c),
    rect: (x, y, w, h, c) => p.rect(W - x - w, y, w, h, c),
    ellipse: (cx, cy, rx, ry, c) => p.ellipse(W - cx, cy, rx, ry, c),
    line: (x0, y0, x1, y1, c) => p.line(W - 1 - x0, y0, W - 1 - x1, y1, c),
  };
}

// ---------- Steinwächter (lebende Statue) ----------
// Grober Kerl aus aufgestapelten Steinblöcken, Moos, grün leuchtende Risse, Steinkeule.

const ST = { hi: '#c8b8a0', mid: '#9a8a72', lo: '#6e604e', dk: '#4a4034', moss: '#5a8a34', mossDk: '#2e5a26' };
const GOLEM_W = 50;
const GOLEM_H = 43;

// Ein Steinblock: oben und links hell, rechts und unten dunkel
function block(p, x, y, w, h, c = ST.mid) {
  p.rect(x, y, w, h, c);
  p.rect(x, y, w, 1, ST.hi);
  p.rect(x, y, 1, h, ST.hi);
  p.rect(x + w - 1, y + 1, 1, h - 1, ST.lo);
  p.rect(x + 1, y + h - 1, w - 1, 1, ST.lo);
}

// Steinkeule: Stiel von der Hand (hx/hy) zum Keulenkopf (Mitte ex/ey)
function stoneClub(p, hx, hy, ex, ey) {
  for (let t = 0; t < 3; t++) p.line(hx + t - 1, hy, ex + t - 1, ey, t === 2 ? ST.dk : ST.lo);
  block(p, ex - 3, ey - 4, 7, 8);
  p.px(ex - 2, ey - 4, ST.moss);
  p.px(ex - 1, ey - 4, ST.mossDk);
  p.line(ex - 1, ey - 1, ex + 1, ey + 2, ST.dk); // Riss im Keulenkopf
}

function drawGolem(base, pose) {
  const s = pose.step;
  const act = pose.act;
  // Beim Ausholen lehnt er sich zurück, beim Zuschlagen nach vorne
  const p = act === 'windup' ? shift(base, -1) : act === 'strike' ? shift(base, 1, 1) : base;

  // Ausholen: die Keule ist hoch hinter dem Kopf (wird zuerst gezeichnet, liegt also dahinter)
  if (act === 'windup') stoneClub(p, 30, 9, 23, 3);

  // Beine: zwei Steinsäulen, beim Laufen hebt sich abwechselnd eine und schiebt sich nach vorne
  const legA = s === 1 ? { dx: 2, lift: 1 } : s === -1 ? { dx: -1, lift: 0 } : { dx: 0, lift: 0 };
  const legB = s === 1 ? { dx: -1, lift: 0 } : s === -1 ? { dx: 2, lift: 1 } : { dx: 0, lift: 0 };
  block(base, 10 + legA.dx, 28 - legA.lift, 6, 6);
  block(base, 9 + legA.dx, 34 - legA.lift, 8, 5);
  block(base, 20 + legB.dx, 28 - legB.lift, 6, 6);
  block(base, 19 + legB.dx, 34 - legB.lift, 8, 5);

  // Rumpf: grosse Blöcke
  block(p, 8, 14, 20, 8);
  block(p, 10, 21, 16, 8);

  // hinterer Arm (schwingt beim Laufen gegen das vordere Bein)
  block(p, 3 - s, 15, 5, 6);
  block(p, 3 - s, 21, 5, 6);

  // Kopf: ein Block mit leuchtenden Augen; beim Zuschlagen brüllt er (Mund offen, leuchtet)
  block(p, 13, 5, 10, 9);
  p.rect(15, 8, 2, 2, GLOW);
  p.rect(19, 8, 2, 2, GLOW);
  if (act === 'strike') {
    p.rect(15, 11, 6, 2, ST.dk);
    p.rect(16, 11, 4, 1, GLOW);
  } else {
    p.rect(15, 11, 6, 1, ST.dk);
  }

  // grün leuchtende Risse über die Brust
  p.line(12, 16, 16, 19, GLOW);
  p.line(16, 19, 14, 24, GLOW);
  p.line(16, 19, 22, 18, GLOW);
  p.px(23, 17, GLOW);

  // Moos auf Schultern und Kopf
  for (const [x, y] of [[9, 14], [10, 14], [11, 13], [24, 14], [25, 14], [14, 5], [15, 4], [16, 5], [4 - s, 15]]) p.px(x, y, ST.moss);
  p.px(10, 13, ST.mossDk);

  // vorderer Arm mit der Keule
  if (act === 'idle') {
    block(p, 28, 15, 5, 6);
    block(p, 28, 21, 5, 5);
    p.rect(30, 6, 3, 16, ST.lo);
    p.rect(32, 6, 1, 16, ST.dk);
    block(p, 28, 0, 7, 8);
    p.px(29, 0, ST.moss);
  } else if (act === 'windup') {
    // Arm hoch, Faust über der Schulter
    block(p, 28, 12, 5, 6);
    block(p, 28, 7, 5, 5);
  } else {
    // Arm nach vorne unten, die Keule kracht vor ihm auf den Boden
    block(p, 28, 15, 5, 6);
    block(p, 31, 20, 6, 5);
    stoneClub(p, 35, 23, 39, 30);
  }
}

// ---------- Bronze-Kranich (Stymphalischer Vogel) ----------
// Langer Hals, lange Beine nach hinten, Flügel aus Bronze. Gezeichnet schaut er nach links,
// das Bild wird dann gespiegelt (wie alle Figuren schaut er im Spiel nach rechts).

const BR = { hi: '#ffe0a0', mid: '#d09850', lo: '#9a6428', dk: '#5a3818', tip: '#fff4d0' };
const CRANE_W = 32;
const CRANE_H = 28;

// Ein ausgebreiteter Flügel als spitzes Dreieck: a = Ansatz vorne, b = Flügelspitze, c = Ansatz hinten.
// Vorderkante hell, hinten gezackte Federn. cols = [hell, mittel, dunkel]
function wing(p, a, b, c, cols, tipColor) {
  const [hi, mid, lo] = cols;
  const minX = Math.floor(Math.min(a.x, b.x, c.x));
  const maxX = Math.ceil(Math.max(a.x, b.x, c.x));
  const minY = Math.floor(Math.min(a.y, b.y, c.y));
  const maxY = Math.ceil(Math.max(a.y, b.y, c.y));
  const side = (p1, p2, x, y) => (p2.x - p1.x) * (y - p1.y) - (p2.y - p1.y) * (x - p1.x);
  const lineDist = (p1, p2, x, y) => Math.abs(side(p1, p2, x, y)) / Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const area = side(a, b, c.x, c.y);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      if (side(a, b, px, py) * area < 0 || side(b, c, px, py) * area < 0 || side(c, a, px, py) * area < 0) continue;
      const dTrail = lineDist(b, c, px, py);
      if (dTrail < 1.6 && (x + y) % 3 === 0) continue; // Kerben zwischen den Federn
      let col = mid;
      if (lineDist(a, b, px, py) < 1.4) col = hi;
      else if (dTrail < 2.2) col = lo;
      p.px(x, y, col);
    }
  }
  p.px(Math.round(b.x), Math.round(b.y), tipColor);
}

// Flügelspitzen je Flügelschlag: Mitte, oben, unten
const CRANE_WINGS = {
  mid: { back: { x: 27, y: 1 }, front: { x: 21, y: 0 } },
  up: { back: { x: 25, y: -3 }, front: { x: 18, y: -4 } },
  down: { back: { x: 26, y: 20 }, front: { x: 19, y: 22 } },
};

function drawCrane(p, flap) {
  const w = CRANE_WINGS[flap];
  // hinterer Flügel (dunkler), dann Körper, dann vorderer Flügel
  wing(p, { x: 15, y: 11 }, w.back, { x: 22, y: 12 }, [BR.mid, BR.lo, BR.dk], BR.lo);
  p.ellipse(15, 12, 6, 2.6, BR.mid);
  p.ellipse(14, 11.4, 3.5, 1.2, BR.hi);
  wing(p, { x: 10, y: 12 }, w.front, { x: 19, y: 13 }, [BR.hi, BR.mid, BR.lo], BR.tip);
  // langer Hals nach vorne, kleiner Kopf mit rotem Fleck, langer Schnabel
  p.line(9, 12, 3, 10, BR.mid);
  p.line(9, 13, 3, 11, BR.lo);
  p.ellipse(3, 10, 1.8, 1.5, BR.mid);
  p.px(3, 9, '#c0392b');
  p.line(1, 11, -1, 12, BR.dk);
  p.px(0, 11, BR.hi);
  // lange Beine nach hinten
  p.line(20, 13, 31, 15, BR.dk);
  p.line(20, 14, 30, 17, BR.dk);
  // Schwanzfedern
  p.line(20, 11, 25, 10, BR.lo);
}

// ---------- Schatten-Hoplit (Schattengeist) ----------
// Der Geist eines gefallenen Kriegers, halb durchsichtig, mit Helmbusch, Schild und Speer.
// Kein dunkler Rand, damit er durchsichtig wirkt.

const SH = (a) => `rgba(52, 30, 78, ${a})`;
const SH2 = (a) => `rgba(88, 60, 128, ${a})`;
const EYE = '#7af0ff';
const SHADE_W = 38;
const SHADE_H = 36;

// Wehende Fetzen unten statt Beinen; wave verschiebt das Wehen (für die Laufbilder)
function wisps(p, cx, top, w, wave = 0) {
  for (let i = 0; i < w; i++) {
    const x = cx - w / 2 + i;
    const len = 5 + ((i * 7) % 5) + (i % 3 === 0 ? 3 : 0);
    for (let j = 0; j < len; j++) {
      p.ctx.globalAlpha = 0.75 * (1 - j / len);
      p.px(x + Math.round(Math.sin((j + i) * 0.7 + wave) * 0.8 + (j / len) * -wave * 0.8), top + j, '#341e4e');
    }
  }
  p.ctx.globalAlpha = 1;
}

// Speer: Spitze bei tx/ty, Schaft nach hinten (len lang, in Richtung dx/dy)
function ghostSpear(p, tx, ty, dx, dy, len) {
  p.line(tx - dx * len, ty - dy * len, tx, ty, SH2(0.75));
  p.rect(tx - 1, ty - 1, 3, 3, 'rgba(122,240,255,0.65)');
  p.px(tx + Math.sign(dx), ty, 'rgba(200,250,255,0.8)');
}

function drawShade(base, pose) {
  const act = pose.act;
  const p = act === 'windup' ? shift(base, -1) : act === 'strike' ? shift(base, 1) : base;
  // Die Fetzen wehen beim Schweben hin und her
  wisps(base, 15, 25, 14, pose.step);
  // Körper
  p.ellipse(15, 19, 7, 8, SH(0.78));
  p.ellipse(13, 17, 4, 5, SH2(0.6));
  // Helm mit Busch
  p.ellipse(15, 8, 4.5, 4.5, SH(0.85));
  p.rect(11, 9, 9, 3, SH(0.9));
  for (let i = 0; i < 9; i++) p.rect(11 + i, 1 + Math.abs(i - 4) * 0.4, 1, 3, SH2(0.7));
  // Augen; beim Zuschlagen leuchten sie heller
  p.px(13, 9, EYE);
  p.px(17, 9, EYE);
  if (act === 'strike') {
    p.px(14, 9, EYE);
    p.px(18, 9, EYE);
  }
  // Schild (nur ein Umriss)
  p.ellipse(6, 19, 4.5, 6, SH2(0.55));
  p.ellipse(6, 19, 2.5, 4, SH(0.6));
  // Speer: aufrecht, zurückgezogen oder nach vorne gestossen
  if (act === 'idle') {
    p.rect(24, 4, 1, 24, SH2(0.7));
    p.rect(23, 2, 3, 3, 'rgba(122,240,255,0.6)');
    p.ellipse(23.5, 19, 1.6, 1.6, SH2(0.85)); // Hand
  } else if (act === 'windup') {
    ghostSpear(p, 27, 13, 0.94, -0.34, 17);
    p.ellipse(18.5, 17, 1.6, 1.6, SH2(0.85));
  } else {
    ghostSpear(p, 33, 16, 1, 0, 18);
    p.ellipse(22.5, 16.5, 1.6, 1.6, SH2(0.85));
  }
  // blaues Leuchten um den Helm
  p.ellipse(15, 9, 7, 3, 'rgba(122,240,255,0.12)');
}

// ---------- Geschoss: Bronzefeder (zeigt nach rechts) ----------

function drawBronzeFeather(p) {
  p.line(0, 3, 7, 1, BR.lo);
  p.line(1, 2, 7, 0, BR.mid);
  p.rect(7, 0, 2, 2, BR.hi);
  p.px(9, 1, BR.tip);
  p.px(0, 2, BR.dk);
}

// Bildnamen der neuen Gegner (für die Testansicht ?gallery=foes2)
export const FOES2_KEYS = ['enemy-golem', 'enemy-crane', 'enemy-shade'];

export function createFoes2Textures(scene) {
  for (const [name, pose] of Object.entries(POSES)) {
    const suffix = name ? `-${name}` : '';
    makeTexture(scene, `enemy-golem${suffix}`, GOLEM_W, GOLEM_H, (p) => drawGolem(shift(p, 7, 3), pose), FINE);
    makeTexture(scene, `enemy-shade${suffix}`, SHADE_W, SHADE_H, (p) => drawShade(shift(p, 3), pose), { px: 1 });
  }
  // Kranich: Flügel in der Mitte, oben (-w1) und unten (-w2); beim Federwurf (-a2) schlägt er nach oben
  const crane = (key, flap) =>
    makeTexture(scene, key, CRANE_W, CRANE_H, (p) => drawCrane(mirror(shift(p, 0, 4), CRANE_W), flap), FINE);
  crane('enemy-crane', 'mid');
  crane('enemy-crane-w1', 'up');
  crane('enemy-crane-w2', 'down');
  crane('enemy-crane-a2', 'up');
  makeTexture(scene, 'fx-bronze-feather', 10, 4, drawBronzeFeather, FINE);
}
