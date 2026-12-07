import { makeTexture, OUTLINE } from './pixel.js';

// Der Minotaurus (Boss auf Karte 3) nach Skizze M1 (Wahl des Nutzers, 07.12.):
// schwarzer Riese mit dunkel grau-violettem Fell, rot glühendem Auge, gesprengten Ketten,
// goldenem Nasenring, silberner Doppelaxt und rotem Lendenschurz. Etwa doppelt so gross wie Brahm.
// Schaut nach rechts, feine Pixel (1 Kunst-Pixel = 1 Bildschirm-Pixel).
//
// Posen: stehen, zwei Schritte (-w1, -w2), ausholen (-a1), zuschlagen (-a2) wie alle Gegner,
// dazu eigene Bilder für seine Fähigkeiten:
//   -paw1/-paw2 scharren (vor dem Ansturm und dem Packen), -charge Ansturm (Hörner gesenkt),
//   -grab Packen (Arm nach vorne), -lift hochheben und werfen (Arm über dem Kopf),
//   -roar Brüllen (Kopf hoch, Maul offen), -tired erschöpft (gebückt, Axt am Boden).

const FINE = { px: 1, outline: OUTLINE };
const OX = 4; // Rand links (für die Axt hinter dem Rücken)
const OY = 12; // Rand oben (für die erhobene Axt und die Hörner)
export const MINO_W = 94;
export const MINO_H = 88;

const FUR = ['#7a6e7a', '#544856', '#342a36'];
const MUZZLE = '#8a7a82';
const HORN = ['#fbf4e2', '#dccca6', '#a8946c'];
const EYE = '#ff3a1a';
const CLOTH = ['#7a2a1a', '#4a1810'];
const BLADE = ['#e8e8f0', '#a8a8b8', '#6a6a7a'];
const WOOD = ['#6a4026', '#4a2c18'];
const CHAIN = ['#8a8a96', '#c8c8d4', '#6a6a76'];

// Gefülltes Vieleck (Punkte in Kunst-Pixeln)
function poly(p, pts, c) {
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
      if (b > a) p.rect(a, y, b - a, 1, c);
    }
  }
}

// Dicke Linie (für Hörner, Arme, Axtstiel)
function thick(p, x0, y0, x1, y1, w0, w1, c) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const w = w0 + (w1 - w0) * t;
    p.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, w / 2, c);
  }
}

// Alles um dx/dy verschieben (für Oberkörper und Kopf, die sich in manchen Posen neigen)
function shift(p, dx, dy) {
  return {
    ...p,
    px: (x, y, c) => p.px(x + dx, y + dy, c),
    rect: (x, y, w, h, c) => p.rect(x + dx, y + dy, w, h, c),
    ellipse: (cx, cy, rx, ry, c) => p.ellipse(cx + dx, cy + dy, rx, ry, c),
    line: (x0, y0, x1, y1, c) => p.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, c),
  };
}

// Die Doppelaxt: Griff bei (gx, gy), ang = Richtung zum Axtkopf (0 = gerade nach oben, im Uhrzeigersinn),
// reach = so weit vom Griff liegt die Mitte der Klingen, tail = so weit ragt der Stiel nach hinten
function axe(p, gx, gy, ang, reach = 25, tail = 34) {
  const a = (ang * Math.PI) / 180;
  const d = [Math.sin(a), -Math.cos(a)]; // entlang des Stiels zum Kopf
  const n = [Math.cos(a), Math.sin(a)]; // quer dazu (zu den Klingen)
  const at = (t, s) => [gx + d[0] * t + n[0] * s, gy + d[1] * t + n[1] * s];
  // Stiel
  const [x0, y0] = at(-tail, 0);
  const [x1, y1] = at(reach + 10, 0);
  thick(p, x0, y0, x1, y1, 3, 3, WOOD[0]);
  const [x2, y2] = at(-tail, 1);
  const [x3, y3] = at(reach + 10, 1);
  p.line(x2, y2, x3, y3, WOOD[1]);
  // zwei mondförmige Klingen, an den Spitzen breiter
  for (const side of [1, -1]) {
    const pts = [
      at(reach - 7, side * 1.5),
      at(reach - 10, side * 8),
      at(reach - 9, side * 11),
      at(reach - 4, side * 10),
      at(reach, side * 9.5),
      at(reach + 4, side * 10),
      at(reach + 9, side * 11),
      at(reach + 10, side * 8),
      at(reach + 7, side * 1.5),
    ];
    poly(p, pts, BLADE[1]);
    // heller Schliff an der Schneide, innen ein dunkler Streifen
    const edge = side === 1 ? BLADE[0] : BLADE[2];
    p.line(...at(reach - 9, side * 10.5), ...at(reach, side * 9), edge);
    p.line(...at(reach, side * 9), ...at(reach + 9, side * 10.5), edge);
    p.line(...at(reach - 5, side * 4), ...at(reach + 5, side * 4), BLADE[2]);
  }
  const [cx, cy] = at(reach, 0);
  p.ellipse(cx, cy, 2.5, 2.5, BLADE[2]); // Klingenmitte
  p.px(cx - 1, cy - 1, BLADE[0]);
}

// Ein Bein mit Huf. x = linke Kante oben, back = hinteres Bein (dunkler), lift = Huf angehoben, reach = Huf vor/zurück
function leg(p, x, back, lift = 0, reach = 0) {
  const [hi, mid, lo] = FUR;
  const fx = x + reach;
  const fy = 68 - lift;
  poly(p, [[x, 46], [x + 10, 46], [fx + 9, fy - 8], [fx + 8, fy], [fx + 1, fy], [fx, fy - 8]], back ? lo : mid);
  p.line(x + 2, 48, fx + 2, fy - 9, back ? mid : hi);
  p.line(x + 3, 48, fx + 2, fy - 7, back ? mid : hi);
  p.rect(fx - 1, fy, 11, 4, '#2a1a12');
  p.rect(fx + 4, fy, 1, 4, '#120a06'); // gespaltener Huf
}

// Arm von der Schulter zur Hand, mit Ellbogen dazwischen (bend schiebt ihn nach unten)
function arm(p, sx, sy, hx, hy, c, bend = 4) {
  const mx = (sx + hx) / 2;
  const my = (sy + hy) / 2 + bend;
  thick(p, sx, sy, mx, my, 8, 7, c);
  thick(p, mx, my, hx, hy, 7, 6, c);
  return [mx, my];
}

// Kettenglieder entlang einer Linie
function chain(p, pts) {
  for (const [x, y] of pts) {
    p.rect(x, y, 3, 2, CHAIN[0]);
    p.px(x + 1, y, CHAIN[1]);
  }
}

function head(p, open) {
  const [hi, mid, lo] = FUR;
  poly(p, [[28, 4], [48, 4], [53, 10], [59, 13], [62, 21], [58, 27], [46, 27], [34, 25], [27, 17]], mid);
  poly(p, [[30, 4], [48, 4], [51, 8], [32, 9]], hi);
  poly(p, [[40, 20], [50, 22], [46, 27], [36, 25]], lo); // Kinn im Schatten
  // dunkle Kante zwischen Kopf und Nackenbuckel, damit der Kopf sich abhebt
  p.line(28, 5, 26, 16, lo);
  p.line(26, 16, 34, 26, lo);
  p.line(27, 6, 25, 16, lo);
  // Schnauze
  poly(p, [[50, 15], [58, 15], [61, 21], [57, 26], [49, 25]], MUZZLE);
  p.rect(56, 18, 2, 2, '#1a1010');
  p.rect(53, 18, 1, 2, '#1a1010');
  if (open) {
    // Maul weit offen: Unterkiefer klappt herunter, Zunge
    poly(p, [[49, 23], [59, 23], [57, 30], [50, 29]], '#3a0a0e');
    p.rect(51, 27, 4, 2, '#c84a4a');
    poly(p, [[48, 28], [57, 30], [55, 33], [47, 31]], MUZZLE);
  }
  // Nasenring
  p.ellipse(56, open ? 22 : 25, 3, 2.5, '#e9c25a');
  p.ellipse(56, open ? 21.5 : 24.5, 1.6, 1.2, MUZZLE);
  // Auge (glüht rot) und böse Braue
  p.rect(43, 11, 4, 2, EYE);
  p.px(46, 11, '#ffffff');
  p.line(41, 10, 47, 9, lo);
  // Ohr
  poly(p, [[30, 10], [26, 12], [28, 15], [32, 13]], lo);
  // Hörner: gross, erst zur Seite, dann nach vorne-oben
  thick(p, 34, 7, 26, 3, 5, 4, HORN[2]); // hinteres Horn
  thick(p, 26, 3, 24, -3, 4, 2, HORN[1]);
  thick(p, 44, 6, 54, 2, 6, 4, HORN[1]); // vorderes Horn
  thick(p, 54, 2, 60, -4, 4, 2, HORN[0]);
  p.line(46, 5, 55, 1, HORN[0]);
}

// Wo das Auge in der Kopf-Zeichnung liegt (für das Leuchten im Spiel)
const EYE_AT = { x: 45, y: 12 };

// Posen: legs = [Huf-Verschiebung hinten, vorne], paw = vorderer Huf angehoben,
// up = Verschiebung des Oberkörpers, hd = zusätzliche Verschiebung des Kopfs, open = Maul offen,
// hand = wo die vordere Hand ist, axe = Winkel der Axt in der Hand (oder 'back' = auf dem Rücken), grip = offene Hand
const POSES = {
  '': { legs: [0, 0], hand: [65, 36], axe: 0 },
  w1: { legs: [-3, 3], hand: [65, 35], axe: 0 },
  w2: { legs: [3, -3], hand: [65, 37], axe: 0 },
  a1: { legs: [0, 0], up: [-1, 0], hand: [54, 16], axe: -62, reach: 24 },
  a2: { legs: [-2, 3], up: [2, 2], hd: [1, 1], hand: [66, 40], axe: 158, reach: 20 },
  paw1: { legs: [0, -4], paw: 5, up: [1, 2], hd: [2, 3], hand: [65, 37], axe: 0 },
  paw2: { legs: [0, -8], paw: 0, up: [1, 2], hd: [2, 3], hand: [65, 37], axe: 0 },
  charge: { legs: [-4, 6], up: [4, 5], hd: [4, 6], hand: [54, 42], axe: 'back' },
  grab: { legs: [-2, 3], up: [2, 1], hand: [78, 30], axe: 'back', open: false, claw: true },
  lift: { legs: [0, 0], up: [-1, -1], hd: [0, -1], hand: [52, -2], axe: 'back', open: true, claw: true },
  roar: { legs: [0, 0], up: [0, -1], hd: [-1, -4], hand: [64, 28], axe: 0, open: true },
  tired: { legs: [0, 0], up: [2, 4], hd: [3, 4], hand: [68, 44], axe: 180, reach: 20, tail: 30, open: true },
};
export const MINO_POSES = Object.keys(POSES);

function drawMinotaur(p0, pose) {
  const [hi, mid, lo] = FUR;
  const [ux, uy] = pose.up || [0, 0];
  const [hdx, hdy] = pose.hd || [0, 0];
  const p = p0;
  const up = shift(p0, ux, uy);
  const hp = shift(p0, ux + hdx, uy + hdy);

  // Axt auf dem Rücken (beim Ansturm, Packen und Werfen braucht er die Hände und Hörner)
  if (pose.axe === 'back') axe(up, 34, 40, -35, 36, 8);

  // hinterer Arm mit gesprengter Kette
  thick(up, 16, 26, 11, 40, 8, 7, lo);
  thick(up, 11, 40, 13, 50, 7, 6, lo);
  up.ellipse(13, 51, 4, 3.5, mid);
  up.rect(8, 44, 9, 3, CHAIN[2]);
  chain(up, [[9, 47], [12, 49], [10, 52], [13, 55], [11, 58]]);

  // Beine mit Hufen
  const [bk, fr] = pose.legs;
  leg(p, 22, true, 0, bk);
  leg(p, 36, false, pose.paw || 0, fr);

  // Rumpf: breite runde Schultern, schmalere Hüfte, mächtiger Nackenbuckel
  // (die Hüfte bleibt bei den Beinen, die Schultern neigen sich mit dem Oberkörper)
  poly(p, [[10 + ux, 27 + uy], [54 + ux, 27 + uy], [49 + ux / 2, 40 + uy / 2], [44, 48], [20, 48], [15 + ux / 2, 40 + uy / 2]], mid);
  up.ellipse(15, 28, 7, 6, mid);
  up.ellipse(50, 28, 7, 6, mid);
  poly(up, [[12, 27], [27, 9], [45, 10], [53, 27]], mid);
  up.ellipse(14, 25, 4, 2, hi);
  up.ellipse(50, 25, 4, 2, hi);
  up.line(16, 22, 27, 11, hi);
  up.line(17, 22, 28, 11, hi);
  // Muskeln
  up.line(32, 27, 32, 40, lo);
  up.line(20, 32, 30, 33, lo);
  up.line(34, 33, 44, 32, lo);
  up.line(24, 38, 30, 38, lo);
  up.line(34, 38, 40, 38, lo);
  up.line(48, 26, 45, 40, lo);

  // Lendenschurz mit Gürtel
  poly(p, [[19, 44], [45, 44], [47, 54], [17, 54]], CLOTH[0]);
  p.rect(19, 44, 26, 2, '#6a4026');
  p.rect(30, 44, 4, 3, '#e9c25a'); // Schnalle
  for (let x = 20; x < 46; x += 5) p.line(x, 47, x, 53, CLOTH[1]);

  // Kopf mit Hörnern
  head(hp, pose.open);

  // vorderer Arm, Axt in der Hand (oder offene Pranke)
  const [hx, hy] = pose.hand;
  const handX = hx - ux;
  const handY = hy - uy;
  const axeInHand = typeof pose.axe === 'number';
  if (axeInHand && (pose.axe < -20 || pose.axe > 120)) axe(up, handX, handY, pose.axe, pose.reach, pose.tail); // Axt hinter dem Arm
  const [ex, ey] = arm(up, 50, 26, handX, handY, mid, pose.hand[1] < 10 ? -2 : 4);
  chain(up, [[Math.round(ex + (handX - ex) * 0.4) - 1, Math.round(ey + (handY - ey) * 0.4) + 3]]);
  up.rect(Math.round(ex + (handX - ex) * 0.5) - 1, Math.round(ey + (handY - ey) * 0.5) - 3, 3, 6, CHAIN[2]); // Eisenschelle
  if (axeInHand && !(pose.axe < -20 || pose.axe > 120)) axe(up, handX, handY, pose.axe, pose.reach, pose.tail);
  if (pose.claw) {
    // offene Pranke mit Fingern
    up.ellipse(handX, handY, 4, 3.5, hi);
    const dir = pose.hand[1] < 10 ? [0, -1] : [1, 0];
    for (let i = -1; i <= 1; i++) {
      const bx = handX + dir[0] * 3 + dir[1] * i * 2;
      const by = handY + dir[1] * 3 + dir[0] * i * 2;
      up.line(bx, by, bx + dir[0] * 3, by + dir[1] * 3, hi);
    }
  } else {
    up.ellipse(handX, handY, 4, 4, hi); // Faust am Stiel
  }
}

// Wo sein Auge in jeder Pose ist, gemessen ab der Bildmitte (für das rote Glühen in der Wut)
export const MINO_EYES = {};
for (const [name, pose] of Object.entries(POSES)) {
  const [ux, uy] = pose.up || [0, 0];
  const [hdx, hdy] = pose.hd || [0, 0];
  MINO_EYES[name] = { dx: EYE_AT.x + ux + hdx + OX + 1 - (MINO_W + 2) / 2, dy: EYE_AT.y + uy + hdy + OY + 1 - (MINO_H + 2) / 2 };
}
// Wo die Nasenlöcher sind (für den Dampf), ebenfalls ab der Bildmitte
export const MINO_NOSE = {};
for (const [name, pose] of Object.entries(POSES)) {
  const [ux, uy] = pose.up || [0, 0];
  const [hdx, hdy] = pose.hd || [0, 0];
  MINO_NOSE[name] = { dx: 58 + ux + hdx + OX + 1 - (MINO_W + 2) / 2, dy: 19 + uy + hdy + OY + 1 - (MINO_H + 2) / 2 };
}

// Wo seine vordere Hand ist (zum Tragen von Gepackten und Felsbrocken), ebenfalls ab der Bildmitte
export const MINO_HAND = {};
for (const [name, pose] of Object.entries(POSES)) {
  MINO_HAND[name] = { dx: pose.hand[0] + OX + 1 - (MINO_W + 2) / 2, dy: pose.hand[1] + OY + 1 - (MINO_H + 2) / 2 };
}

export function createMinotaurTextures(scene) {
  for (const [name, pose] of Object.entries(POSES)) {
    const key = name ? `enemy-minotaur-${name}` : 'enemy-minotaur';
    makeTexture(scene, key, MINO_W, MINO_H, (p) => drawMinotaur(shift(p, OX, OY), pose), FINE);
  }
}
