import { makeTexture, OUTLINE } from './pixel.js';

// Die neuen Gegner der Unterwelt (Karte 4), als feine Pixel-Kunst (1 Kunst-Pixel = 1 Bildschirm-Pixel).
// Ausgewählt vom Nutzer auf der Skizzenseite (08.12.): ST2 Seele mit Fährgeld, ER1 Furie mit Schlangenhaar,
// HH1 Flammenhund. Wie alle Figuren schauen sie nach rechts (nach links werden sie gespiegelt).
// Posen: (ohne Zusatz) stehen, -w1 / -w2 laufen (bei der Erinye: Flügel oben / unten),
// -a1 ausholen, -a2 zuschlagen (Erinye: schreien, Hund: zubeissen).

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

// gefülltes Dreieck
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

// ---------- Seele mit Fährgeld (Schatten der Toten) ----------
// Gebückte, grünlich-graue Gestalt in Lumpen, Münzen auf den Augen, streckt bittend die Hand aus.

const SOUL = { hi: '#b8c8b4', mid: '#8a9c88', lo: '#5e705e', dk: '#3a4a3c' };
const RAG = { hi: '#9a948a', mid: '#76706a', lo: '#54504a' };
const SOUL_W = 40;
const SOUL_H = 46;

function drawSoul(base, pose) {
  const s = pose.step;
  const p = base;
  // nackte, dünne Beine (schlurfen abwechselnd nach vorne)
  p.rect(14 - s, 33, 3, 9, SOUL.lo);
  p.rect(21 + s, 34, 3, 8, SOUL.mid);
  p.rect(13 - s, 41, 5, 2, SOUL.dk);
  p.rect(21 + s, 41, 5, 2, SOUL.lo);
  // Lumpengewand, vorne gebückt
  for (let y = 16; y <= 34; y++) {
    const off = Math.max(0, 22 - y) * 0.4;
    const w = 6 + (y - 16) * 0.2;
    p.rect(18 + off - w, y, w * 2, 1, RAG.mid);
    p.px(18 + off - w, y, RAG.lo);
    p.px(18 + off + w - 1, y, RAG.hi);
  }
  [
    [11, 3],
    [15, 1],
    [19, 4],
    [23, 2],
  ].forEach(([x, len], i) => p.rect(x, 35, 2, len + (i % 2 ? s : -s), RAG.lo));
  p.line(14, 20, 16, 33, RAG.lo);
  p.line(21, 22, 22, 33, RAG.lo);
  // Kopf vorne unten, kahl, eingefallen (nickt beim Schlurfen)
  const hy = s === 1 ? 1 : 0;
  p.ellipse(27, 14 + hy, 5, 6, SOUL.mid);
  p.ellipse(26, 13 + hy, 4, 4, SOUL.hi);
  p.rect(23, 18 + hy, 6, 2, SOUL.lo);
  p.ellipse(28, 13 + hy, 1.6, 1.6, '#f0c850'); // Münze auf dem Auge
  p.px(28, 12 + hy, '#fff0b0');
  p.px(31, 14 + hy, '#c89a30');
  p.rect(28, 17 + hy, 3, 1, SOUL.dk);
  // Arm streckt die Hand nach vorne (bittet um Einlass)
  const ay = pose.act === 'windup' ? -2 : 0;
  p.rect(25, 22 + ay, 8, 2, SOUL.mid);
  p.rect(33, 21 + ay, 3, 4, SOUL.hi);
  p.px(36, 23 + ay, SOUL.hi);
}

// ---------- Erinye (Furie mit Schlangenhaar) ----------
// Fledermausflügel, Schlangen statt Haare, schwarzes Gewand, Peitsche. Fliegt.

const SKIN = { hi: '#b0aebc', mid: '#8a8898', lo: '#5e5c6c' };
const ERINYS_W = 50;
const ERINYS_H = 50;

// Fledermausflügel: zwischen zwei Knochen ist die Haut nach innen gewölbt
function batWing(p, sx, sy, tips, mem, bone) {
  for (let i = 0; i < tips.length - 1; i++) {
    const [ax, ay] = tips[i];
    const [bx, by] = tips[i + 1];
    const mid = [sx + ((ax + bx) / 2 - sx) * 0.6, sy + ((ay + by) / 2 - sy) * 0.6];
    tri(p, [sx, sy], tips[i], mid, mem);
    tri(p, [sx, sy], mid, tips[i + 1], mem);
  }
  for (const t of tips) p.line(sx, sy, t[0], t[1], bone);
}

// Flügelspitzen je nach Flügelschlag (up: 1 oben, 0 Mitte, -1 unten)
function wingTips(up, back) {
  const base = back
    ? [[12, 0], [4, 6], [2, 14], [8, 22], [16, 22]]
    : [[18, 0], [8, 4], [5, 12], [10, 19], [16, 20]];
  return base.map(([x, y]) => {
    const t = (22 - y) / 22; // Spitzen oben bewegen sich mehr
    return [x + up * t * 2, y - up * (4 + t * 6)];
  });
}

function drawErinys(base, pose) {
  const act = pose.act;
  const up = act === 'strike' ? 1 : pose.step;
  const p = act === 'strike' ? shift(base, 0, -1) : base;
  batWing(p, 24, 16, wingTips(up, true), '#3a2a30', '#1a0e12');
  batWing(p, 23, 17, wingTips(up, false), '#5a2a34', '#2a1016');
  // Gewand weht nach hinten in Fetzen
  tri(p, [22, 18], [32, 18], [18, 38], '#2a2230');
  tri(p, [32, 18], [30, 34], [18, 38], '#3a3044');
  p.line(14, 38 + pose.step, 19, 34, '#2a2230');
  p.line(22, 40 - pose.step, 24, 34, '#2a2230');
  p.rect(23, 18, 9, 4, '#3a3044');
  // Kopf: beim Schreien Mund weit offen, Kopf nach vorne gereckt
  const hx = act === 'strike' ? 1 : act === 'windup' ? -1 : 0;
  p.ellipse(29 + hx, 11, 5, 6, SKIN.mid);
  p.ellipse(28 + hx, 10, 4, 4, SKIN.hi);
  p.rect(31 + hx, 9, 2, 2, '#ff3020');
  if (act === 'strike') {
    p.rect(30 + hx, 12, 5, 4, '#2a0a0a');
    p.rect(31 + hx, 13, 3, 2, '#7a1010');
  } else p.rect(31 + hx, 13, 3, 2, '#2a0a0a');
  p.px(32 + hx, 11, '#8a0a0a'); // Blutträne
  // Schlangenhaar: beim Schreien stellen sich die Schlangen auf
  const SN = '#4a9a3a';
  const SND = '#2a5a22';
  const flare = act === 'strike' ? -3 : 0;
  for (const [x0, y0, x1, y1, x2, y2] of [
    [26, 5, 22, 2, 19, 4],
    [25, 8, 20, 8, 18, 11],
    [27, 4, 26, 0, 22, -1],
    [25, 12, 21, 14, 20, 17],
  ]) {
    p.line(x0 + hx, y0, x1 + hx, y1 + flare, SN);
    p.line(x1 + hx, y1 + flare, x2 + hx, y2 + flare * 1.5, SN);
    p.px(x2 + hx, y2 + flare * 1.5, SND);
    p.px(x2 + hx - 1, y2 + flare * 1.5, '#ff3020');
  }
  // Arm mit Peitsche (beim Ausholen hoch, beim Schreien weit ausgebreitet)
  if (act === 'windup') {
    p.rect(30, 12, 3, 7, SKIN.mid);
    p.rect(30, 9, 3, 3, SKIN.hi);
    p.line(31, 9, 26, 2, '#6a4026');
    p.line(26, 2, 20, 4, '#8a5a30');
  } else {
    p.rect(31, 18, 7, 3, SKIN.mid);
    p.rect(37, 17, 3, 4, SKIN.hi);
    p.line(39, 18, 44, 22, '#6a4026');
    p.line(44, 22, 46, 29, '#6a4026');
    p.line(46, 29, 43 + pose.step, 34, '#8a5a30');
    p.line(43 + pose.step, 34, 45, 38, '#8a5a30');
  }
}

// ---------- Flammenhund (Höllenhund) ----------
// Schwarzes Fell, Flammenmähne über Hals und Rücken, glühende Augen.

const HB = { hi: '#3e3434', mid: '#262020', lo: '#141010' };
const FLAME = ['#ff5a10', '#ff9a20', '#ffd850'];
const HOUND_W = 46;
const HOUND_H = 32;

function houndLeg(p, x, top, len, c, swing) {
  p.line(x + 1, top, x + 1 + swing, top + len, c);
  p.line(x + 2, top, x + 2 + swing, top + len, c);
  p.line(x, top, x + swing, top + len - 1, c);
  p.rect(x - 1 + swing, top + len, 4, 2, '#0a0808');
}

function drawHound(base, pose) {
  const s = pose.step;
  const act = pose.act;
  // Ausholen: duckt sich, Zubeissen: springt nach vorne
  const p = act === 'windup' ? shift(base, -1, 1) : act === 'strike' ? shift(base, 2, -1) : base;
  // Galopp: Vorder- und Hinterbeine schwingen gegeneinander
  houndLeg(base, 8, 18, 9, HB.lo, s * 2);
  houndLeg(base, 13, 18, 9, HB.lo, -s);
  // Schwanz mit Flammenspitze
  p.line(5, 14, 1, 7 + s, HB.mid);
  p.px(1, 6 + s, FLAME[0]);
  p.px(0, 5 + s, FLAME[2]);
  // Körper
  p.ellipse(17, 15, 12, 6, HB.mid);
  p.rect(9, 10, 16, 2, HB.hi);
  p.line(12, 17, 22, 17, HB.lo);
  houndLeg(base, 23, 18, 9, HB.mid, act === 'strike' ? 3 : -s * 2);
  houndLeg(base, 28, 18, 9, HB.mid, act === 'strike' ? 3 : s);
  // Hals und Kopf
  tri(p, [24, 10], [31, 6], [30, 18], HB.mid);
  p.ellipse(33, 9, 5, 4, HB.mid);
  if (act === 'strike') {
    // Maul weit offen
    p.rect(35, 7, 8, 3, HB.mid);
    p.rect(35, 7, 8, 1, HB.hi);
    p.rect(36, 13, 6, 2, HB.mid);
    p.rect(36, 10, 7, 3, '#5a0a0a');
    p.rect(37, 10, 5, 1, '#f0e0c0');
    p.rect(37, 12, 5, 1, '#f0e0c0');
  } else {
    p.rect(35, 9, 7, 4, HB.mid);
    p.rect(35, 9, 7, 1, HB.hi);
    p.rect(36, 12, 6, 1, '#f0e0c0');
  }
  p.px(41, act === 'strike' ? 7 : 9, '#0a0808');
  p.rect(33, 7, 2, 2, '#ffb020');
  p.px(34, 7, '#fff080');
  tri(p, [29, 6], [31, act === 'windup' ? 2 : 0], [33, 6], HB.mid); // Ohr (beim Ducken angelegt)
  // Flammenmähne, flackert mit jedem Schritt anders
  [
    [28, 4, 4],
    [25, 6, 5],
    [22, 8, 4],
    [19, 9, 3],
    [16, 9, 3],
    [13, 10, 2],
  ].forEach(([x, y, h], i) => {
    const hh = h + ((i + (s === 1 ? 1 : 0)) % 2) + (act === 'strike' ? 1 : 0);
    p.rect(x, y - hh + 1, 2, hh, FLAME[0]);
    p.rect(x, y - hh + 2, 1, hh - 2, FLAME[1]);
    p.px(x + (s === -1 ? 1 : 0), y - hh + 1, FLAME[2 - (i % 2)]);
  });
}

// Bildnamen der neuen Gegner (für die Testansicht ?gallery=foes4)
export const FOES4_KEYS = ['enemy-soul', 'enemy-erinys', 'enemy-hound'];

export function createFoes4Textures(scene) {
  for (const [name, pose] of Object.entries(POSES)) {
    const suffix = name ? `-${name}` : '';
    makeTexture(scene, `enemy-soul${suffix}`, SOUL_W, SOUL_H, (p) => drawSoul(shift(p, 0, 2), pose), FINE);
    makeTexture(scene, `enemy-erinys${suffix}`, ERINYS_W, ERINYS_H, (p) => drawErinys(shift(p, 0, 10), pose), FINE);
    makeTexture(scene, `enemy-hound${suffix}`, HOUND_W, HOUND_H, (p) => drawHound(shift(p, 1, 2), pose), FINE);
  }
}
