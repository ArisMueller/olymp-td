import { makeTexture, OUTLINE } from './pixel.js';

// Hades, Herr der Unterwelt (Endboss in Welle 12 auf Karte 4) nach Skizze HL1 «Dunkler König»
// (Wahl des Nutzers, 08.12.): bleiche Haut, langes schwarzes Haar und Bart, blau leuchtende Augen,
// eine Krone aus blauen Flammen, schwarzes Gewand mit violettem Umhang und ein dunkler Zweizack.
// Am Gürtel hängt der Helm der Unsichtbarkeit. Grösse wie auf der Skizze (HX1).
// Schaut nach rechts, feine Pixel (1 Kunst-Pixel = 1 Bildschirm-Pixel).
//
// Posen: stehen, zwei Schritte (-w1, -w2), ausholen (-a1), zustossen (-a2) wie alle Gegner, dazu
//   -cast Zweizack hoch erhoben (Totenheer rufen), -sit auf dem Thron sitzend.
// Dazu der Thron am Styx (hades-throne) und der Helm, der bei seinem Ende zu Boden fällt (fx-hades-helm).

const FINE = { px: 1, outline: OUTLINE };
const OX = 16; // Rand links (die Figur steht so ungefähr in der Bildmitte)
const OY = 12; // Rand oben (für die Krone und den erhobenen Zweizack)
export const HADES_W = 100;
export const HADES_H = 112;

const SKIN = { hi: '#e0e0e8', mid: '#b8b8c4', lo: '#8a8a98' };
const ROBE = { hi: '#3a3444', mid: '#26222e', lo: '#18141e' };
const CAPE = '#1e1a24';
const CAPE_LO = '#141018';
const CAPE_IN = '#4a2a6a';
const TRIM = '#4a2a6a';
const BELT = '#6a4a8a';
const HAIR = '#18141a';
const BEARD_HI = '#2e2834';
const BOOT = '#0e0c12';
const EYE = '#5ab8ff';
const STAFF = { hi: '#6a6a7a', mid: '#3a3a46' };
const TIP = '#8ad8ff';
const FLAME = ['#2a5aff', '#5a9aff', '#bae4ff'];
const HELM = ['#5a5a68', '#2e2e3a', '#121218'];

function tri(p, [ax, ay], [bx, by], [cx, cy], c) {
  const minX = Math.floor(Math.min(ax, bx, cx));
  const maxX = Math.ceil(Math.max(ax, bx, cx));
  const minY = Math.floor(Math.min(ay, by, cy));
  const maxY = Math.ceil(Math.max(ay, by, cy));
  const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (!area) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area;
      const w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area;
      if (w0 >= 0 && w1 >= 0 && 1 - w0 - w1 >= 0) p.px(x, y, c);
    }
  }
}

// Dicke Linie (für Arme und den Stab)
function thick(p, x0, y0, x1, y1, w0, w1, c) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const w = w0 + (w1 - w0) * t;
    p.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, w / 2, c);
  }
}

function shift(p, dx, dy) {
  return {
    ...p,
    px: (x, y, c) => p.px(x + dx, y + dy, c),
    rect: (x, y, w, h, c) => p.rect(x + dx, y + dy, w, h, c),
    ellipse: (cx, cy, rx, ry, c) => p.ellipse(cx + dx, cy + dy, rx, ry, c),
    line: (x0, y0, x1, y1, c) => p.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, c),
  };
}

// Der Zweizack: Griff bei (hx, hy), ang = Richtung zu den Zinken (0 = gerade nach oben, im Uhrzeigersinn),
// up = so weit vom Griff liegt das Querstück, down = so weit ragt der Stab nach unten. glow: Zinken leuchten
function bident(p, hx, hy, ang, up, down, glow = false) {
  const a = (ang * Math.PI) / 180;
  const d = [Math.sin(a), -Math.cos(a)];
  const n = [Math.cos(a), Math.sin(a)];
  const at = (t, s) => [hx + d[0] * t + n[0] * s, hy + d[1] * t + n[1] * s];
  thick(p, ...at(-down, 0), ...at(up, 0), 2, 2, STAFF.mid);
  p.line(...at(-down + 2, -0.6), ...at(up - 1, -0.6), STAFF.hi);
  thick(p, ...at(up, -5), ...at(up, 5), 2, 2, STAFF.mid); // Querstück
  thick(p, ...at(up, -5), ...at(up + 9, -5), 2, 2, STAFF.mid); // zwei Zinken
  thick(p, ...at(up, 5), ...at(up + 9, 5), 2, 2, STAFF.mid);
  for (const s of [-5, 5]) {
    const [tx, ty] = at(up + 10, s);
    if (glow) p.ellipse(tx, ty, 2.5, 2.5, '#d8f4ff');
    else p.rect(Math.round(tx) - 1, Math.round(ty) - 1, 2, 2, TIP);
  }
}

// Schultern, Haar, Kopf, Bart, Augen und die Flammenkrone. seed: anderes Flackern der Krone in jeder Pose
function upper(p, o = {}) {
  p.ellipse(33, 31, 13, 6, ROBE.mid); // breite Schultern
  p.ellipse(31, 29, 8, 3, ROBE.hi);
  // langes Haar hinter dem Kopf
  p.ellipse(31, 19, 8, 10, HAIR);
  p.rect(25, 20, 6, 13, HAIR);
  // Kopf
  p.ellipse(35, 19, 7, 9, SKIN.mid);
  p.ellipse(34, 17, 5, 5, SKIN.hi);
  p.rect(41, 20, 2, 3, SKIN.lo); // Nase
  // Bart unter dem Mund (open: der Mund steht offen, wenn er ruft)
  p.rect(35, 25, 7, 2, HAIR);
  tri(p, [28, 24], [42, 26], [35, 39], HAIR);
  p.line(34, 28, 35, 36, BEARD_HI);
  if (o.open) p.rect(37, 26, 4, 2, '#5a0a1a');
  // Brauen und Augen (leuchten heller, wenn er zaubert)
  p.rect(36, 15, 6, 1, '#1a1418');
  p.rect(37, 17, 4, 2, o.glow ? '#bae4ff' : EYE);
  p.px(39, 17, '#ffffff');
  // Krone aus blauen Flammen
  const seed = o.seed || 0;
  [27, 30, 33, 36, 39].forEach((x, i) => {
    const h = [5, 8, 10, 8, 6][i] + ((i * 3 + seed) % 3) - 1;
    p.rect(x + 1, 11 - h, 3, h, FLAME[0]);
    p.rect(x + 2, 12 - h, 1, h - 2, FLAME[1]);
    p.px(x + 2, 11 - h, FLAME[2]);
  });
  p.rect(28, 10, 14, 2, '#3a3a46');
}

// Der Helm der Unsichtbarkeit, wie er am Gürtel hängt (x, y = Mitte)
function beltHelm(p, x, y) {
  p.ellipse(x, y, 4, 4, HELM[1]);
  p.ellipse(x - 1, y - 2, 2, 1.5, HELM[0]);
  p.rect(x - 3, y, 7, 1, HELM[2]); // Sehschlitz
  p.rect(x - 4, y + 3, 9, 1, HELM[2]);
}

// Posen: up = Verschiebung des Oberkörpers, hem = Saum schwingt, feet = Füsse vor/zurück,
// hand = wo die vordere Hand den Stab hält, ang/su/sd = Winkel und Längen des Zweizacks, glow = Zinken leuchten
const POSES = {
  '': { hand: [49, 46], ang: 0, su: 42, sd: 50 },
  w1: { hand: [49, 45], ang: 0, su: 42, sd: 49, hem: -2, feet: [-2, 3] },
  w2: { hand: [49, 47], ang: 0, su: 42, sd: 49, hem: 2, feet: [2, -3] },
  a1: { up: [-1, 0], hand: [44, 38], ang: -30, su: 40, sd: 44 },
  a2: { up: [2, 1], hand: [56, 42], ang: 75, su: 16, sd: 30, feet: [0, 3] },
  cast: { up: [0, -1], hand: [52, 22], ang: 0, su: 22, sd: 44, glow: true, open: true },
  sit: { sit: true },
};
export const HADES_POSES = Object.keys(POSES);

function drawHades(p, pose, seed) {
  if (pose.sit) return drawSitting(p, seed);
  const [ux, uy] = pose.up || [0, 0];
  const up = shift(p, ux, uy);
  const hem = pose.hem || 0;
  const [f0, f1] = pose.feet || [0, 0];

  // Umhang hinter dem Körper, weht nach links
  tri(p, [26 + ux, 26 + uy], [44 + ux, 28 + uy], [4 - hem, 94], CAPE);
  tri(p, [26 + ux, 26 + uy], [4 - hem, 94], [30, 94], CAPE_LO);
  tri(p, [22 + ux, 40 + uy], [10 - hem, 92], [26, 92], CAPE_IN);
  // hinterer Arm
  up.rect(20, 31, 6, 19, ROBE.lo);
  up.rect(20, 50, 6, 4, SKIN.mid);
  // Füsse unter dem Saum
  p.rect(24 + f0, 93, 7, 3, BOOT);
  p.rect(36 + f1, 93, 8, 3, BOOT);
  // Gewand bis zum Boden
  tri(p, [24 + ux, 30 + uy], [42 + ux, 30 + uy], [18 + hem, 94], ROBE.mid);
  tri(p, [42 + ux, 30 + uy], [48 + hem, 94], [18 + hem, 94], ROBE.mid);
  tri(p, [36 + ux, 32 + uy], [42 + ux, 32 + uy], [46 + hem, 94], ROBE.lo);
  up.rect(24, 30, 4, 24, ROBE.hi);
  p.line(29 + ux, 56, 24 + hem, 92, ROBE.lo); // Falten
  p.line(39 + ux, 56, 42 + hem, 92, ROBE.lo);
  p.rect(17 + hem, 92, 32, 2, TRIM);
  p.line(33 + ux, 34 + uy, 33 + hem, 92, TRIM);
  up.rect(24, 50, 19, 3, BELT);
  beltHelm(up, 27, 57);

  upper(up, { seed, open: pose.open, glow: pose.glow });

  // vorderer Arm: heller Ärmel von der Schulter zur Hand, dann der Zweizack, dann die Faust
  const [hx, hy] = pose.hand;
  const handX = hx - ux;
  const handY = hy - uy;
  const ex = (40 + handX) / 2 + 2;
  const ey = (30 + handY) / 2 + (handY < 30 ? -2 : 3);
  thick(up, 40, 30, ex, ey, 8, 7, ROBE.hi);
  thick(up, ex, ey, handX, handY, 7, 6, ROBE.hi);
  up.line(ex - 1, ey + 2, handX - 1, handY + 1, ROBE.lo);
  bident(up, handX, handY, pose.ang, pose.su, pose.sd, pose.glow);
  up.rect(handX - 3, handY - 3, 7, 6, SKIN.mid);
  up.rect(handX - 3, handY - 3, 7, 2, SKIN.hi);
}

// Auf dem Thron: der Oberkörper sitzt tiefer, die Beine gehen nach vorne, der Zweizack steht neben ihm
function drawSitting(p, seed) {
  const up = shift(p, 0, 14);
  tri(p, [26, 40], [44, 42], [12, 78], CAPE); // der Umhang fällt über den Sitz
  tri(p, [26, 40], [12, 78], [30, 78], CAPE_LO);
  // hinterer Arm liegt auf der Armlehne
  up.rect(18, 31, 6, 18, ROBE.lo);
  up.rect(17, 48, 7, 4, SKIN.mid);
  // Oberkörper
  tri(up, [24, 30], [42, 30], [22, 54], ROBE.mid);
  tri(up, [42, 30], [44, 54], [22, 54], ROBE.mid);
  up.rect(24, 30, 4, 22, ROBE.hi);
  up.rect(24, 49, 19, 3, BELT);
  // Oberschenkel nach vorne, Unterschenkel hinunter
  p.rect(22, 66, 32, 10, ROBE.mid);
  p.rect(22, 66, 32, 2, ROBE.hi);
  p.rect(44, 74, 10, 19, ROBE.lo);
  p.rect(44, 74, 2, 19, ROBE.mid);
  p.rect(43, 91, 12, 2, TRIM);
  p.rect(44, 93, 12, 3, BOOT);
  beltHelm(p, 24, 70);
  upper(up, { seed });
  // vorderer Arm hält den Zweizack, der neben ihm steht
  thick(up, 40, 30, 46, 40, 8, 7, ROBE.hi);
  thick(up, 46, 40, 55, 44, 7, 6, ROBE.hi);
  bident(p, 58, 58, 0, 44, 38);
  p.rect(55, 55, 7, 6, SKIN.mid);
  p.rect(55, 55, 7, 2, SKIN.hi);
}

// Wo die Zinken des Zweizacks in jeder Pose sind, gemessen ab der Bildmitte (für Zauber im Spiel)
export const HADES_TIP = {};
for (const [name, pose] of Object.entries(POSES)) {
  let x;
  let y;
  if (pose.sit) {
    x = 58;
    y = 58 - 44 - 10;
  } else {
    const a = (pose.ang * Math.PI) / 180;
    x = pose.hand[0] + Math.sin(a) * (pose.su + 10);
    y = pose.hand[1] - Math.cos(a) * (pose.su + 10);
  }
  HADES_TIP[name] = { dx: x + OX + 1 - (HADES_W + 2) / 2, dy: y + OY + 1 - (HADES_H + 2) / 2 };
}
// Wo der Helm am Gürtel hängt (stehend), ab der Bildmitte
export const HADES_HELM = { dx: 27 + OX + 1 - (HADES_W + 2) / 2, dy: 57 + OY + 1 - (HADES_H + 2) / 2 };

// Der Thron am Styx: hohe schwarze Lehne mit Totenkopf, violettes Polster, zwei Pfosten mit blauen Feuerschalen
export const THRONE_W = 70;
export const THRONE_H = 92;
function drawThrone(p) {
  const S = ['#4a4656', '#2e2a36', '#1c1922', '#0e0c12'];
  // Pfosten mit Feuerschalen
  for (const x of [4, 56]) {
    p.rect(x + 2, 22, 8, 62, S[1]);
    p.rect(x + 2, 22, 2, 62, S[0]);
    p.rect(x + 8, 22, 2, 62, S[2]);
    p.rect(x, 16, 12, 6, S[0]);
    p.rect(x, 20, 12, 2, S[2]);
    p.rect(x + 2, 10, 8, 6, FLAME[0]);
    p.rect(x + 3, 6, 5, 5, FLAME[0]);
    p.rect(x + 4, 8, 3, 7, FLAME[1]);
    p.px(x + 5, 5, FLAME[2]);
    p.px(x + 5, 12, FLAME[2]);
  }
  // hohe Rückenlehne mit spitzem Abschluss
  tri(p, [16, 16], [54, 16], [35, 1], S[1]);
  p.rect(16, 16, 38, 56, S[1]);
  p.rect(16, 16, 3, 56, S[0]);
  p.rect(51, 16, 3, 56, S[2]);
  // violettes Polster
  p.rect(21, 24, 28, 42, '#3a2050');
  p.rect(21, 24, 28, 2, '#5a3a7a');
  for (let y = 32; y < 64; y += 8) p.rect(23, y, 24, 1, '#2a1640');
  // Totenkopf oben in der Spitze
  p.ellipse(35, 10, 5, 4.5, '#d8d4c8');
  p.rect(32, 9, 2, 2, '#1a1418');
  p.rect(37, 9, 2, 2, '#1a1418');
  p.rect(33, 13, 5, 2, '#d8d4c8');
  p.px(34, 14, '#1a1418');
  p.px(36, 14, '#1a1418');
  // Sitz und Armlehnen
  p.rect(10, 64, 50, 10, S[1]);
  p.rect(10, 64, 50, 2, S[0]);
  p.rect(10, 56, 8, 10, S[1]);
  p.rect(10, 56, 8, 2, S[0]);
  p.rect(52, 56, 8, 10, S[1]);
  p.rect(52, 56, 8, 2, S[0]);
  // zwei Stufen
  p.rect(2, 74, 66, 8, S[2]);
  p.rect(2, 74, 66, 2, S[1]);
  p.rect(0, 82, 70, 9, S[3]);
  p.rect(0, 82, 70, 2, S[2]);
}

// Der Helm, der bei seinem Ende zu Boden fällt
function drawHelm(p) {
  p.ellipse(7, 7, 6, 6, HELM[1]);
  p.ellipse(5, 4, 3, 2, HELM[0]);
  p.rect(2, 7, 10, 2, HELM[2]); // Sehschlitz
  p.rect(6, 9, 2, 4, HELM[2]); // Nasenschutz
  for (let i = 0; i < 6; i++) p.rect(1 + i * 2, Math.round(-Math.abs(i - 2.5) * 0.4), 2, 3, i % 2 ? '#1a1a22' : '#2a2a34'); // schwarzer Kamm
}

export function createHadesTextures(scene) {
  Object.entries(POSES).forEach(([name, pose], i) => {
    const key = name ? `enemy-hades-${name}` : 'enemy-hades';
    makeTexture(scene, key, HADES_W, HADES_H, (p) => drawHades(shift(p, OX, OY), pose, i), FINE);
  });
  makeTexture(scene, 'hades-throne', THRONE_W, THRONE_H, drawThrone, FINE);
  makeTexture(scene, 'fx-hades-helm', 14, 14, (p) => drawHelm(shift(p, 0, 1)), FINE);
}
