import { makeTexture, OUTLINE } from './pixel.js';

// Kerberos (Boss in Welle 11 der Unterwelt) nach Skizze KL1 «Flammenriese» (Wahl des Nutzers, 08.12.):
// riesiger schwarzer Hund mit drei Köpfen, gelb glühenden Augen, einer Mähne aus Flammen über Rücken
// und Hals und einer grünen Schlange als Schwanz. Grösse wie auf der Skizze (KX1).
// Schaut nach rechts, feine Pixel (1 Kunst-Pixel = 1 Bildschirm-Pixel).
//
// Die drei Köpfe: oben (speit Feuer), vorne (beisst), unten. Posen:
//   stehen, zwei Schritte (-w1, -w2), ausholen (-a1), zubeissen (-a2) wie alle Gegner, dazu
//   -fire Feuer speien (oberer Kopf vorgestreckt), -howl heulen (alle Köpfe hoch, Mäuler offen),
//   -crouch ducken vor dem Sprung, -leap im Sprung, -sleep eingeschlafen (Leier des Orpheus).

const FINE = { px: 1, outline: OUTLINE };
const OX = 2; // Rand links
const OY = 18; // Rand oben (für Ohren und Flammen, auch beim Heulen und Springen)
export const KERB_W = 106;
export const KERB_H = 86;

const FUR = { hi: '#3e3434', mid: '#262020', lo: '#141010' };
const BACK = { hi: FUR.mid, mid: FUR.lo, lo: FUR.lo }; // Beine auf der anderen Seite (im Schatten)
const PAW = '#0a0808';
const CLAW = '#d8d0c0';
const EYE = '#ffb020';
const FLAME = ['#ff5a10', '#ff9a20', '#ffd850'];
const EMBER = ['#8a2a10', '#c8501a', '#ff8a30'];
const MOUTH = '#5a0a0a';
const TOOTH = '#f0e8d0';
const SNAKE = ['#2a5a22', '#4a9a3a', '#6aba52'];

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

// Dicke Linie (für Hälse und Schwanz)
function thick(p, x0, y0, x1, y1, w0, w1, c) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const w = w0 + (w1 - w0) * t;
    p.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, w / 2, c);
  }
}

// Alles um dx/dy verschieben
function shift(p, dx, dy) {
  return {
    ...p,
    px: (x, y, c) => p.px(x + dx, y + dy, c),
    rect: (x, y, w, h, c) => p.rect(x + dx, y + dy, w, h, c),
    ellipse: (cx, cy, rx, ry, c) => p.ellipse(cx + dx, cy + dy, rx, ry, c),
    line: (x0, y0, x1, y1, c) => p.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, c),
  };
}

// Ein Bein von der Hüfte (x, top) schräg zur Pfote (um dx verschoben, bei footY)
function leg(p, x, top, footY, w, c, dx = 0) {
  const len = Math.max(4, footY - top);
  for (let i = 0; i < len; i++) {
    const xx = Math.round(x + (dx * i) / len);
    p.rect(xx, top + i, w, 1, c.mid);
    p.px(xx, top + i, c.hi);
    p.px(xx + w - 1, top + i, c.lo);
  }
  const fx = Math.round(x + dx);
  p.rect(fx - 1, top + len, w + 3, 3, PAW);
  p.px(fx + w + 1, top + len + 1, CLAW);
  p.px(fx + w, top + len + 2, CLAW);
}

// Ein Hundekopf (Mitte des Schädels x/y), Schnauze nach rechts.
// open: Maul weit auf, sleep: Augen zu und Maul zu
function head(p, x, y, o = {}) {
  const c = FUR;
  tri(p, [x - 6, y - 4], [x - 4, y - 14], [x + 1, y - 5], c.lo); // Ohr
  tri(p, [x - 5, y - 5], [x - 4, y - 11], [x - 1, y - 5], c.mid);
  p.ellipse(x, y, 8, 7, c.mid);
  p.ellipse(x - 1, y - 2, 6, 4, c.hi);
  p.rect(x + 4, y - 1, 11, 5, c.mid); // Schnauze
  p.rect(x + 4, y - 1, 11, 1, c.hi);
  p.rect(x + 13, y - 1, 2, 2, '#0a0808'); // Nase
  const gap = o.open ? 4 : o.sleep ? 0 : 1;
  if (gap) {
    p.rect(x + 5, y + 4, 9, gap, MOUTH);
    for (let i = 0; i < 4; i++) p.px(x + 6 + i * 2, y + 4, TOOTH);
    if (o.open) {
      for (let i = 0; i < 3; i++) p.px(x + 7 + i * 2, y + 3 + gap, TOOTH);
      p.rect(x + 6, y + 5, 3, 2, '#c84a4a'); // Zunge
    }
  }
  p.rect(x + 4, y + 4 + gap, 9, 2, c.lo); // Unterkiefer
  if (o.sleep) {
    p.rect(x + 1, y - 2, 4, 1, '#0a0808'); // Auge zu
  } else {
    p.rect(x + 2, y - 3, 3, 2, EYE);
    p.px(x + 3, y - 3, '#fff8c0');
    p.line(x + 1, y - 5, x + 5, y - 4, c.lo); // böse Braue
  }
}

// Flammen entlang einer Linie von Punkt a nach b (seed: anderes Flackern in jeder Pose)
function flames(p, pts, seed, small = false) {
  const F = small ? EMBER : FLAME;
  pts.forEach(([fx, fy], i) => {
    const x = Math.round(fx);
    const y = Math.round(fy);
    if (small) {
      const h = 2 + ((i + seed) % 2);
      p.rect(x, y - h, 3, h, F[0]);
      p.px(x + 1, y - h, F[2]);
      return;
    }
    // spitze Flamme, die oben leicht nach hinten weht
    const h = 4 + ((i * 7 + seed * 3) % 5);
    p.rect(x, y - h + 3, 3, h - 3, F[0]);
    p.rect(x - 1, y - h + 1, 2, 2, F[0]);
    p.px(x - 2, y - h, F[1]);
    p.rect(x + 1, y - h + 3, 1, h - 4, F[1]);
    p.px(x, y - h + 2, F[2]);
    p.px(x + 1, y - 2, F[2]);
  });
}

// Grundstellung der Köpfe (Mitte des Schädels)
const HEADS = { top: [60, 6], bot: [64, 38], front: [76, 22] };

// Posen: legs = Pfoten-Verschiebung [hinten fern, vorne fern, hinten nah, vorne nah], b = Verschiebung des Rumpfs,
// air = Pfoten so hoch über dem Boden, h = zusätzliche Verschiebung einzelner Köpfe, open = Mäuler offen, tail = Schwanz
const POSES = {
  '': { legs: [0, 0, 0, 0] },
  w1: { legs: [4, -4, -4, 4], b: [0, -1], tail: 1 },
  w2: { legs: [-4, 4, 4, -4], b: [0, -1], tail: -1 },
  a1: { legs: [0, 0, 0, 0], b: [-1, 0], h: { front: [-3, -1] }, open: { front: 1 } },
  a2: { legs: [-2, 2, -2, 2], b: [2, 0], h: { front: [6, 2] }, open: { front: 1 } },
  fire: { legs: [0, 1, 0, 1], b: [1, 0], h: { top: [5, 4] }, open: { top: 1 } },
  howl: { legs: [0, 0, 0, 0], b: [0, -1], h: { top: [-1, -4], front: [-1, -5], bot: [0, -3] }, open: { top: 1, front: 1, bot: 1 }, tail: 2 },
  crouch: { legs: [-1, 1, -1, 1], b: [0, 5], h: { top: [0, 4], front: [0, 5], bot: [0, 3] } },
  leap: { legs: [-7, 7, -7, 7], b: [0, -6], air: 8, h: { top: [2, -5], front: [3, -6], bot: [3, -6] }, open: { front: 1 }, tail: -2 },
  sleep: { sleep: true },
};
export const KERB_POSES = Object.keys(POSES);

function headPos(pose, name) {
  const [bx, by] = pose.b || [0, 0];
  const [hx, hy] = (pose.h && pose.h[name]) || [0, 0];
  return [HEADS[name][0] + bx + hx, HEADS[name][1] + by + hy];
}

function snakeTail(p, x, y, sway) {
  thick(p, x, y, x - 6, y - 8, 4, 3, SNAKE[0]);
  thick(p, x - 6, y - 8, x - 4 + sway, y - 17, 3, 3, SNAKE[1]);
  p.line(x - 5, y - 8, x - 3 + sway, y - 16, SNAKE[2]);
  p.ellipse(x - 2 + sway, y - 19, 3, 2, SNAKE[1]);
  p.px(x - 1 + sway, y - 20, '#ff3020'); // Auge
  p.px(x + 1 + sway, y - 18, '#ff6a6a'); // Zunge
}

function drawKerberos(p, pose, name) {
  if (pose.sleep) return drawSleeping(p);
  const c = FUR;
  const [bx, by] = pose.b || [0, 0];
  const air = pose.air || 0;
  const bp = shift(p, bx, by);
  const [l0, l1, l2, l3] = pose.legs;

  snakeTail(bp, 10, 32, pose.tail || 0);
  // Beine auf der anderen Seite (dunkler, dahinter)
  leg(p, 14 + bx, 40 + by, 58 - air, 7, BACK, l0);
  leg(p, 44 + bx, 40 + by, 58 - air, 7, BACK, l1);
  // Rumpf
  bp.ellipse(34, 36, 26, 14, c.mid);
  bp.ellipse(32, 30, 22, 6, c.hi);
  bp.line(16, 44, 48, 46, c.lo);
  bp.ellipse(16, 38, 9, 10, c.mid); // Hinterteil
  bp.line(26, 34, 28, 42, c.lo); // Rippen
  bp.line(32, 35, 33, 43, c.lo);
  // Beine auf dieser Seite
  leg(p, 20 + bx, 42 + by, 59 - air, 8, c, l2);
  leg(p, 50 + bx, 42 + by, 59 - air, 8, c, l3);

  // drei Hälse zu den Köpfen
  const top = headPos(pose, 'top');
  const front = headPos(pose, 'front');
  const bot = headPos(pose, 'bot');
  thick(p, 46 + bx, 26 + by, top[0] - 2, top[1] + 3, 13, 10, c.lo);
  thick(p, 50 + bx, 40 + by, bot[0] - 2, bot[1], 12, 10, c.lo);
  thick(p, 50 + bx, 32 + by, front[0] - 3, front[1] + 1, 15, 11, c.mid);

  // Flammenmähne über den Rücken und den oberen Hals
  const seed = KERB_POSES.indexOf(name) + 1;
  const pts = [];
  for (let i = 0; i < 7; i++) pts.push([20 + i * 3.4 + bx, 24 + by]);
  const n0 = [44 + bx, 22 + by];
  const n1 = [top[0] - 6, top[1] - 4];
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    pts.push([n0[0] + (n1[0] - n0[0]) * t, n0[1] + (n1[1] - n0[1]) * t]);
  }
  flames(p, pts, seed);

  const open = pose.open || {};
  head(p, top[0], top[1], { open: open.top });
  head(p, bot[0], bot[1], { open: open.bot });
  head(p, front[0], front[1], { open: open.front });
}

// Eingeschlafen: liegt flach, die Köpfe ruhen am Boden, die Flammen sind nur noch Glut
function drawSleeping(p) {
  const c = FUR;
  // Schwanz liegt eingerollt, die Schlange schläft auch
  thick(p, 10, 50, 2, 54, 4, 3, SNAKE[0]);
  thick(p, 2, 54, 6, 59, 3, 3, SNAKE[1]);
  p.ellipse(10, 59, 3, 2, SNAKE[1]);
  p.px(11, 58, '#0a0808');
  // Rumpf flach am Boden
  p.ellipse(34, 50, 27, 11, c.mid);
  p.ellipse(32, 45, 22, 5, c.hi);
  p.ellipse(15, 51, 9, 8, c.mid);
  p.line(18, 57, 48, 58, c.lo);
  // eingeknickte Hinterbeine und ausgestreckte Vorderpfoten
  p.ellipse(18, 57, 7, 4, c.lo);
  p.rect(12, 59, 12, 3, PAW);
  p.rect(48, 58, 30, 3, c.lo);
  p.rect(56, 59, 28, 3, PAW);
  p.px(84, 60, CLAW);
  // Hälse
  thick(p, 48, 46, 58, 44, 12, 10, c.lo);
  thick(p, 50, 50, 68, 54, 12, 10, c.lo);
  thick(p, 50, 48, 80, 51, 13, 11, c.mid);
  flames(p, [[20, 41], [24, 40], [28, 40], [32, 40], [36, 40], [40, 41], [44, 41], [50, 39]], 0, true);
  head(p, 60, 42, { sleep: true });
  head(p, 68, 54, { sleep: true });
  head(p, 82, 52, { sleep: true });
}

// Wo die Mäuler der Köpfe in jeder Pose sind, gemessen ab der Bildmitte (für Feuer und Heulen im Spiel)
export const KERB_MOUTH = {};
for (const [name, pose] of Object.entries(POSES)) {
  const m = {};
  for (const h of ['top', 'front', 'bot']) {
    const [x, y] = pose.sleep ? { top: [60, 42], bot: [68, 54], front: [82, 52] }[h] : headPos(pose, h);
    m[h] = { dx: x + 14 + OX + 1 - (KERB_W + 2) / 2, dy: y + 4 + OY + 1 - (KERB_H + 2) / 2 };
  }
  KERB_MOUTH[name] = m;
}

export function createKerberosTextures(scene) {
  for (const [name, pose] of Object.entries(POSES)) {
    const key = name ? `enemy-kerberos-${name}` : 'enemy-kerberos';
    makeTexture(scene, key, KERB_W, KERB_H, (p) => drawKerberos(shift(p, OX, OY), pose, name), FINE);
  }
}
