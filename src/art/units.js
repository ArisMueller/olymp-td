import { makeTexture, OUTLINE, lighten, darken } from './pixel.js';
import { createMedusaTextures } from './medusa.js';
import { createMinotaurTextures } from './minotaur.js';
import { createKerberosTextures } from './kerberos.js';
import { createHadesTextures } from './hades.js';
import { createFoes2Textures } from './foes2.js';
import { createFoes3Textures } from './foes3.js';
import { createFoes4Textures } from './foes4.js';

// Alle Figuren als feine Pixel-Kunst (1 Kunst-Pixel = 1 Bildschirm-Pixel).
// Sie werden aus schattierten Formen zusammengesetzt: Licht kommt von links oben.
// Alle Figuren schauen nach rechts (nach links werden sie im Spiel gespiegelt).
//
// Jede Figur gibt es in mehreren Bildern (Posen), die das Spiel abwechselnd zeigt:
//   (ohne Zusatz) stehen, -w1 / -w2 zwei Schritte beim Laufen,
//   -a1 ausholen, -a2 zuschlagen. Dazu ein paar Bilder für Niederlagen.

const FINE = { px: 1, outline: OUTLINE };
const INK = '#1c130d';

// Menschen-Figuren sind 28 breit gezeichnet. Das Bild ist breiter (Platz für Waffen beim Zuschlagen),
// die Figur steht in der Mitte.
const FW = 40;
const FX = 6;

// Die Posen: step = welcher Schritt beim Laufen, act = was der Waffenarm tut
const IDLE = { step: 0, act: 'idle' };
const POSES = {
  '': IDLE,
  w1: { step: 1, act: 'idle' },
  w2: { step: -1, act: 'idle' },
  a1: { step: 0, act: 'windup' },
  a2: { step: 0, act: 'strike' },
};

// Wo die vordere Hand beim Ausholen und Zuschlagen ist, je nach Waffe
const HANDS = {
  spear: { windup: { x: 13, y: 19 }, strike: { x: 24, y: 18 } }, // Speer: zurückziehen, zustossen
  club: { windup: { x: 14, y: 8 }, strike: { x: 24, y: 21 } }, // Keule: hoch über die Schulter, nach vorne unten
  throw: { windup: { x: 11, y: 9 }, strike: { x: 25, y: 13 } }, // Wurf: hinter den Kopf, nach vorne
};

// ---------- Hilfen ----------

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

// Beim Ausholen lehnt sich die Figur ein wenig zurück, beim Zuschlagen nach vorne
function lean(p, pose) {
  if (pose.act === 'windup') return shift(p, -1, 0);
  if (pose.act === 'strike') return shift(p, 1, 0);
  return p;
}

// Wie weit die beiden Füsse beim Schritt verschoben sind (und welcher Fuss angehoben ist)
function stepDx(pose) {
  if (pose.step === 1) return { d1: -3, d2: 3, l1: 1, l2: 0 };
  if (pose.step === -1) return { d1: 3, d2: -3, l1: 0, l2: 1 };
  return { d1: 0, d2: 0, l1: 0, l2: 0 };
}

// Schattierte Ellipse: dunkler Rand unten rechts, Glanz oben links
function blob(p, cx, cy, rx, ry, c, shine = 0.25) {
  p.ellipse(cx, cy, rx, ry, darken(c, 0.3));
  p.ellipse(cx - 0.5, cy - 0.5, rx - 0.7, ry - 0.7, c);
  if (shine) p.ellipse(cx - rx * 0.35, cy - ry * 0.35, Math.max(1, rx * 0.4), Math.max(1, ry * 0.35), lighten(c, shine));
}

// Schattiertes Rechteck: links hell, rechts und unten dunkel
function slab(p, x, y, w, h, c) {
  p.rect(x, y, w, h, c);
  p.rect(x, y, 1, h, lighten(c, 0.2));
  p.rect(x + w - 1, y, 1, h, darken(c, 0.3));
  p.rect(x, y + h - 1, w, 1, darken(c, 0.3));
}

// Speer senkrecht in der vorderen Hand
function spear(p, x = 22, wood = '#7a5230', steel = '#cfd4dc') {
  p.rect(x, 4, 1, 30, wood);
  p.rect(x + 1, 4, 1, 30, darken(wood, 0.3));
  p.rect(x - 1, 2, 4, 2, steel);
  p.rect(x, 0, 2, 2, lighten(steel, 0.4));
  p.rect(x, 4, 2, 1, darken(steel, 0.3));
}

// Speer schräg oder waagrecht, Spitze bei x1/y1 (zeigt nach rechts)
function pole(p, x0, y0, x1, y1, wood, steel) {
  p.line(x0, y0, x1, y1, wood);
  p.line(x0, y0 + 1, x1, y1 + 1, darken(wood, 0.3));
  p.rect(x1, y1 - 1, 2, 3, steel);
  p.px(x1 + 2, y1, lighten(steel, 0.4));
  p.px(x1 + 2, y1 + 1, steel);
}

// Speer-Waffe für alle Posen: senkrecht tragen, zurückziehen, zustossen
function spearWeapon(wood, steel, x = 22) {
  return (p, act, h) => {
    if (act === 'idle') spear(p, x, wood, steel);
    else if (act === 'windup') pole(p, h.x - 9, h.y + 2, h.x + 9, h.y - 2, wood, steel);
    else pole(p, h.x - 11, h.y, h.x + 5, h.y, wood, steel);
  };
}

// Keule für alle Posen: idle = eigenes Bild, sonst über die Schulter geholt oder nach vorne geschlagen
function clubWeapon(idle, { wood, head, thick = 2, r = 2.5, reach = 7 }) {
  return (p, act, h) => {
    if (act === 'idle') return idle(p);
    const [ex, ey] = act === 'windup' ? [h.x - 8, h.y - 5] : [h.x + reach - 2, h.y + 6];
    for (let t = 0; t < thick; t++) p.line(h.x + t, h.y, ex + t, ey, t === thick - 1 ? darken(wood, 0.3) : wood);
    blob(p, ex + 0.5, ey, r, r + 1, head, 0.2);
  };
}

// Arm von der Schulter zur Hand (für Ausholen und Zuschlagen)
function armTo(p, hx, hy, arm, skin) {
  for (const [ox, oy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ])
    p.line(19 + ox, 15 + oy, hx + ox - 1, hy + oy - 1, oy ? arm : lighten(arm, 0.15));
  p.rect(hx - 1, hy - 1, 3, 3, skin);
  p.px(hx + 1, hy + 1, darken(skin, 0.25));
}

// Runder Schild (vor dem Körper)
function roundShield(p, cx, cy, r, c, emblem) {
  blob(p, cx, cy, r, r + 0.5, c, 0.3);
  p.ellipse(cx - 0.5, cy - 0.5, r - 2, r - 1.5, darken(c, 0.12));
  p.ellipse(cx - 1.5, cy - 1.5, r - 4, r - 3.5, c);
  if (emblem) emblem(cx, cy);
}

// Korinthischer Helm mit Helmbusch
function helmet(p, c, crest, { closed = false, glow = null } = {}) {
  blob(p, 14, 6.5, 5.2, 4.5, c, 0.35);
  p.rect(9, 6, 3, 6, c); // Nackenschutz
  p.rect(9, 6, 1, 6, lighten(c, 0.2));
  if (closed) {
    p.rect(15, 7, 4, 5, c); // Wangenschutz
    p.rect(18, 7, 1, 5, darken(c, 0.3));
    p.rect(15, 8, 4, 1, INK); // Sehschlitz
    p.rect(16, 8, 1, 4, INK);
    if (glow) {
      p.px(15, 8, glow);
      p.px(18, 8, glow);
    }
  }
  if (crest) {
    for (let x = 8; x <= 19; x++) {
      const top = Math.round(Math.abs(x - 13.5) / 3);
      p.rect(x, top, 1, 3, crest);
      p.px(x, top, lighten(crest, 0.3));
    }
    p.rect(8, 3, 1, 3, darken(crest, 0.3));
  }
}

// Ein Bein: Hüfte bleibt, Knie und Fuss pendeln beim Laufen (lift = Fuss angehoben)
function leg(p, x, dx, lift, c, greaves, boots) {
  if (dx === 0 && !lift) {
    slab(p, x, 23, 3, 8, c);
    if (greaves) {
      p.rect(x, 26, 3, 4, greaves);
      p.px(x, 26, lighten(greaves, 0.4));
    }
    p.rect(x - 1, 31, 5, 2, boots);
    return;
  }
  const k = Math.round(dx / 2);
  slab(p, x + k, 23, 3, 4, c);
  slab(p, x + dx, 26 - lift, 3, 5, c);
  if (greaves) {
    p.rect(x + dx, 26 - lift, 3, 4, greaves);
    p.px(x + dx, 26 - lift, lighten(greaves, 0.4));
  }
  p.rect(x - 1 + dx, 31 - lift, 5, 2, boots);
}

// Ein Mensch, aus Teilen zusammengesetzt. o enthält Farben und Zusätze, o.pose die Pose.
function humanoid(base, o) {
  const pose = o.pose || IDLE;
  const st = stepDx(pose);
  const p = lean(base, pose); // Oberkörper lehnt sich beim Angriff
  const skin = o.skin;
  const arm = o.arm || skin;
  const hand = pose.act === 'idle' ? { x: 21, y: 21 } : HANDS[o.grip || 'spear'][pose.act];
  // hinterer Arm (schwingt beim Laufen gegen das vordere Bein)
  const swing = pose.step;
  slab(p, 7 + swing, 15, 3, 7, darken(arm, 0.15));
  p.rect(7 + swing, 21, 3, 2, darken(skin, 0.2));
  if (o.behind) o.behind(p, pose);
  // Beine und Schuhe (stehen fest am Boden, lehnen nicht mit)
  if (o.legs !== false) {
    const c = o.legs || skin;
    const b = o.boots || '#5a3a1e';
    leg(base, 10, st.d1, st.l1, c, o.greaves, b);
    leg(base, 15, st.d2, st.l2, darken(c, 0.12), o.greaves && darken(o.greaves, 0.12), darken(b, 0.15));
  }
  if (o.lower) o.lower(base, st);
  // Rock (Tunika oder Lederstreifen)
  if (o.skirt) {
    for (let i = 0; i < (o.longSkirt ? 11 : 6); i++) {
      const ext = Math.min(2, Math.floor(i / 2));
      p.rect(9 - ext, 20 + i, 10 + ext * 2, 1, o.skirt);
      p.px(9 - ext, 20 + i, lighten(o.skirt, 0.2));
      p.px(18 + ext, 20 + i, darken(o.skirt, 0.3));
    }
    if (o.pteruges) for (let x = 8; x < 20; x += 2) p.rect(x, 22, 1, 4, darken(o.skirt, 0.35));
  }
  // Oberkörper
  slab(p, 9, 14, 10, 8, o.torso);
  if (o.chest) o.chest(p);
  if (o.belt) {
    p.rect(9, 20, 10, 2, o.belt);
    p.rect(9, 20, 10, 1, lighten(o.belt, 0.25));
  }
  // Hals und Kopf
  p.rect(12, 12, 4, 3, darken(skin, 0.15));
  blob(p, 14, 8, 4.6, 5, skin, 0.15);
  // Gesicht (schaut nach rechts)
  const eye = o.eye || INK;
  p.rect(13, 7, 1, 2, eye);
  p.rect(16, 7, 1, 2, eye);
  p.px(19, 9, darken(skin, 0.25)); // Nase
  // Mund: beim Zuschlagen offen (Kampfschrei)
  if (pose.act === 'strike') p.rect(15, 10, 2, 2, darken(skin, 0.5));
  else p.rect(15, 11, 2, 1, darken(skin, 0.4));
  if (o.head) o.head(p, pose);
  if (o.overBody) o.overBody(p, pose);
  if (o.weapon) o.weapon(p, pose.act, hand);
  // vorderer Arm und Hand
  if (pose.act === 'idle') {
    slab(p, 18, 15, 3, 6, arm);
    p.rect(19, 20, 4, 3, skin);
    p.rect(19, 22, 4, 1, darken(skin, 0.25));
  } else {
    armTo(p, hand.x, hand.y, arm, skin);
  }
  if (o.overHand) o.overHand(p, pose.act, hand);
}

// ---------- Gegner ----------

function drawSoldier(p, pose) {
  humanoid(p, {
    pose,
    skin: '#a89cb4',
    eye: '#ff4a3a',
    arm: '#5a2a6e',
    torso: '#5a2a6e',
    chest: (p) => {
      p.rect(11, 15, 6, 4, '#7d4396');
      p.rect(11, 15, 6, 1, lighten('#7d4396', 0.3));
      p.rect(13, 16, 2, 2, '#b08a3a');
    },
    belt: '#b08a3a',
    skirt: '#3b2350',
    pteruges: true,
    legs: '#2b2233',
    greaves: '#4a3a5a',
    boots: '#1c1420',
    behind: (p) => roundShield(p, 7, 18, 4, '#6a4a2a', (x, y) => p.px(x - 1, y - 1, '#a3263a')),
    head: (p) => {
      helmet(p, '#3b2350', '#a3263a');
      p.rect(12, 10, 5, 1, '#d8d0c0'); // Totenkopf-Zähne
      p.px(13, 10, INK);
      p.px(15, 10, INK);
    },
    weapon: spearWeapon('#5a3e24', '#b8bcc4'),
  });
}

function drawSatyr(p, pose) {
  const fur = '#7a5230';
  humanoid(p, {
    pose,
    grip: 'club',
    skin: '#d9a066',
    torso: '#d9a066',
    chest: (p) => {
      p.rect(11, 16, 3, 1, darken('#d9a066', 0.2)); // Brustmuskeln
      p.rect(15, 16, 3, 1, darken('#d9a066', 0.2));
      p.px(14, 19, darken('#d9a066', 0.25));
    },
    legs: false,
    lower: (p, st) => {
      // Ziegenbeine mit Knick nach hinten und Hufen
      for (const [x, d, dx, lift] of [
        [10, 0, st.d1, st.l1],
        [15, 0.12, st.d2, st.l2],
      ]) {
        const c = darken(fur, d);
        const k = Math.round(dx / 2);
        p.rect(x - 1 + k, 21, 4, 5, c);
        p.rect(x + 1 + dx, 26 - lift, 3, 3, c);
        p.rect(x + dx, 29 - lift, 2, 2, c);
        p.rect(x - 1 + dx, 31 - lift, 4, 2, INK);
        p.px(x + dx, 31 - lift, '#4a3a30');
        for (let y = 22; y < 26; y += 2) p.px(x + k + (y % 4 ? 0 : 2), y, lighten(c, 0.2));
      }
      // Fell um die Hüfte mit zottigem Rand
      p.rect(8, 20, 12, 4, fur);
      for (let x = 8; x < 20; x += 2) p.px(x, 24, fur);
      p.rect(8, 20, 12, 1, lighten(fur, 0.2));
    },
    head: (p) => {
      // lockiges Haar, spitze Ohren, Hörner, Bart
      p.ellipse(13, 4, 5, 2.5, '#4a2e16');
      for (let x = 9; x < 18; x += 2) p.px(x, 3, '#6a4426');
      p.rect(9, 4, 3, 5, '#4a2e16');
      p.rect(10, 7, 2, 3, '#e0b080'); // Ohr
      p.px(9, 6, '#e0b080');
      p.line(11, 2, 9, 0, '#efe3c4'); // Hörner
      p.line(12, 2, 10, 0, '#cfc0a0');
      p.line(16, 2, 19, 0, '#efe3c4');
      p.line(16, 3, 19, 1, '#cfc0a0');
      p.rect(14, 11, 5, 3, '#4a2e16'); // Bart
      p.rect(15, 14, 3, 1, '#4a2e16');
      p.rect(15, 11, 2, 1, '#8a3a2a');
    },
    // Keule in der Hand
    weapon: clubWeapon(
      (p) => {
        p.line(21, 22, 25, 8, '#6a4426');
        p.line(22, 22, 26, 8, '#4a2e16');
        blob(p, 25.5, 7, 2.5, 3.5, '#8a5a2a', 0.2);
      },
      { wood: '#6a4426', head: '#8a5a2a' }
    ),
  });
}

// Rostiges Schwert: Griff bei x0/y0, Spitze bei x1/y1
function rustySword(p, x0, y0, x1, y1) {
  p.line(x0, y0, x1, y1, '#b8b0a4');
  p.line(x0 + 1, y0, x1 + 1, y1, '#8a7a6a');
  p.px(Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2), '#9a6a3a');
  p.rect(x0 - 1, y0 - 1, 3, 3, '#6a4a2a'); // Parierstange
  p.px(x0, y0, '#5a3a1e');
}

function drawSkeleton(base, pose = IDLE) {
  const bone = '#ebe3cc';
  const boneD = '#a89e88';
  const st = stepDx(pose);
  const p = lean(base, pose);
  // Holzschild hinten
  roundShield(p, 7, 18, 4.5, '#6a4a2a', (x, y) => {
    p.line(x - 2, y - 3, x + 1, y + 3, '#3a2a1a'); // Riss
  });
  // Beine aus Knochen (pendeln beim Laufen)
  for (const [x, c, dx, lift] of [
    [11, bone, st.d1, st.l1],
    [16, boneD, st.d2, st.l2],
  ]) {
    const k = Math.round(dx / 2);
    base.rect(x + k, 23, 2, 4, c);
    base.rect(x + dx, 27 - lift, 2, 4, c);
    base.rect(x - 1 + Math.round((k + dx) / 2), 27 - lift, 4, 1, c); // Knie
    base.rect(x - 1 + dx, 31 - lift, 4, 2, c);
  }
  // Becken und zerrissener Lendenschurz
  p.rect(10, 21, 8, 2, bone);
  p.rect(9, 22, 10, 3, '#7a3a2a');
  p.px(10, 25, '#7a3a2a');
  p.px(13, 25, '#7a3a2a');
  p.px(17, 25, '#7a3a2a');
  // Wirbelsäule und Rippen
  p.rect(13, 13, 2, 9, boneD);
  for (let y = 14; y < 20; y += 2) {
    p.rect(10, y, 8, 1, bone);
    p.px(10, y + 1, boneD);
    p.px(17, y + 1, boneD);
  }
  // hinterer Arm
  p.rect(8 + pose.step, 14, 2, 7, boneD);
  // Schädel
  blob(p, 14, 7, 4.8, 5, bone, 0.15);
  p.rect(14, 6, 2, 3, INK);
  p.rect(17, 6, 2, 3, INK);
  p.px(15, 7, '#ff6a3a'); // glühende Augen
  p.px(18, 7, '#ff6a3a');
  p.px(17, 9, INK);
  // Kiefer: beim Zuschlagen klappt er auf
  if (pose.act === 'strike') {
    p.rect(14, 12, 5, 1, boneD);
    p.rect(15, 11, 3, 1, INK);
  } else {
    p.rect(14, 11, 5, 1, boneD);
    p.px(15, 11, INK);
    p.px(17, 11, INK);
  }
  // vorderer Arm mit rostigem Schwert
  if (pose.act === 'idle') {
    p.rect(18, 14, 2, 6, bone);
    p.rect(19, 19, 3, 3, bone);
    p.rect(22, 4, 2, 14, '#b8b0a4');
    p.rect(23, 4, 1, 14, '#8a7a6a');
    p.px(22, 8, '#9a6a3a');
    p.px(23, 12, '#9a6a3a');
    p.rect(20, 18, 6, 1, '#6a4a2a');
    p.rect(22, 19, 2, 3, '#5a3a1e');
  } else if (pose.act === 'windup') {
    // Schwert hoch über die Schulter
    p.line(19, 14, 15, 9, bone);
    p.line(20, 14, 16, 9, bone);
    rustySword(p, 15, 8, 6, 1);
  } else {
    // Hieb nach vorne
    p.line(19, 15, 24, 18, bone);
    p.line(19, 16, 24, 19, bone);
    rustySword(p, 25, 18, 33, 22);
  }
}

// Knochenhaufen: ein besiegtes Skelett zerfällt
function drawBones(p) {
  const bone = '#ebe3cc';
  const boneD = '#a89e88';
  p.ellipse(7, 31, 5, 2, '#6a4a2a'); // Schild flach am Boden
  p.ellipse(6.5, 30.5, 3, 1, '#7a5a3a');
  p.line(9, 32, 17, 30, bone); // lange Knochen
  p.line(11, 29, 18, 32, boneD);
  p.px(9, 31, bone);
  p.px(17, 29, bone);
  for (let i = 0; i < 3; i++) p.rect(12 + i * 2, 31, 1, 2, bone); // Rippen
  p.line(19, 33, 30, 32, '#b8b0a4'); // Schwert
  p.rect(18, 32, 2, 2, '#6a4a2a');
  blob(p, 22, 28.5, 3.8, 3.5, bone, 0.15); // Schädel
  p.rect(21, 28, 2, 2, INK);
  p.rect(24, 28, 1, 2, INK);
  p.px(21, 28, '#ff6a3a');
}

function drawEnemyHoplite(p, pose) {
  humanoid(p, {
    pose,
    skin: '#8a8a94',
    arm: '#4a4f5a',
    torso: '#4a4f5a',
    chest: (p) => {
      p.rect(10, 15, 8, 2, '#6c7380');
      p.px(12, 17, '#2c2a30');
      p.px(15, 17, '#2c2a30');
    },
    belt: '#7a6a4a',
    skirt: '#2c2a30',
    pteruges: true,
    legs: '#2c2a30',
    greaves: '#6c7380',
    boots: '#1c1a20',
    head: (p) => helmet(p, '#5a606c', '#7a1020', { closed: true, glow: '#ff5a3a' }),
    overBody: (p) =>
      roundShield(p, 9, 20, 7, '#3c3a36', (x, y) => {
        p.ellipse(x - 1, y - 1, 2.5, 2.5, '#8a1a24');
        p.ellipse(x - 1, y - 1, 1, 1, '#3c3a36');
      }),
    weapon: spearWeapon('#4a3420', '#c9ccd2'),
  });
}

// Harpyie; wing: Flügelschlag (-1 oben, 0 Mitte, 1 unten)
function drawHarpy(p, wing = 0) {
  const c = '#6a2c8a';
  const wy = wing * 3;
  // Flügel (links und rechts ausgebreitet)
  for (const side of [-1, 1]) {
    const cx = 16 + side * 9;
    const ry = wing ? 5 : 6;
    p.ellipse(cx, 8 + wy, 9, ry, darken(c, 0.25));
    p.ellipse(cx - side, 7 + wy, 8, ry - 1, c);
    p.ellipse(cx - side * 2, 6 + wy, 6, ry - 3, lighten(c, 0.25));
    // Federspitzen
    for (let i = 0; i < 4; i++) {
      const fx = 16 + side * (10 + i * 2);
      p.rect(fx, 12 + wy + (i % 2), 1, 3, darken(c, 0.3));
    }
    for (let i = 0; i < 3; i++) p.line(16 + side * 4, 9 + i, 16 + side * (12 + i * 2), 4 + i * 2 + wy, darken(c, 0.15));
  }
  // Körper mit Federn
  blob(p, 16, 15, 4, 5, '#8e44ad', 0.3);
  for (let y = 13; y < 19; y += 2) p.rect(14, y, 4, 1, darken('#8e44ad', 0.25));
  // Kopf mit wildem Haar
  p.ellipse(16, 7, 5, 4, '#2a1a2e');
  for (let x = 11; x < 22; x += 2) p.px(x, 3 + (x % 4 ? 0 : 1), '#2a1a2e');
  blob(p, 17, 8, 3, 3.5, '#b8d0a8', 0.15);
  p.px(16, 8, '#ff3a3a');
  p.px(18, 8, '#ff3a3a');
  p.rect(16, 10, 2, 1, darken('#b8d0a8', 0.45));
  // Krallen
  for (const x of [14, 18]) {
    p.rect(x, 20, 1, 3, '#e9c25a');
    p.px(x - 1, 23, '#e9c25a');
    p.px(x + 1, 23, '#e9c25a');
  }
}

function drawCentaur(p, pose = IDLE) {
  const horse = '#7a4a26';
  const skin = '#c98a56';
  const s = pose.step;
  // Schweif (wippt beim Galopp)
  p.line(4, 15, 1 + s, 22, '#2a1a10');
  p.line(5, 15, 2 + s, 23, '#3a2414');
  p.line(4, 16, 3 + s, 24, '#2a1a10');
  // Beine (hinten dunkler); beim Galopp greifen Vorder- und Hinterbeine abwechselnd aus
  for (const [x, d, dx] of [
    [7, 0.25, -2 * s],
    [11, 0, 2 * s],
    [22, 0.25, 2 * s],
    [26, 0, -2 * s],
  ]) {
    const c = darken(horse, d);
    const lift = dx < 0 ? 1 : 0;
    p.rect(x + Math.round(dx / 2), 24, 3, 3, c);
    p.rect(x + dx, 27 - lift, 3, 3, c);
    p.rect(x + dx, 27 - lift, 1, 2, lighten(c, 0.15));
    p.rect(x + dx, 30 - lift, 3, 1, c);
    p.rect(x + dx, 31 - lift, 3, 2, '#2a1a10');
  }
  // Pferdekörper
  blob(p, 16, 20, 12, 6, horse, 0.2);
  p.rect(9, 24, 16, 1, darken(horse, 0.35));
  // Menschlicher Oberkörper vorne
  slab(p, 23, 8, 7, 10, skin);
  p.rect(23, 11, 7, 2, '#5b9bd8'); // blauer Gurt (Magie-Schutz)
  p.rect(23, 11, 7, 1, lighten('#5b9bd8', 0.3));
  p.rect(25, 6, 3, 3, darken(skin, 0.15));
  blob(p, 26.5, 3.5, 3.8, 4, skin, 0.15);
  p.ellipse(25.5, 1.5, 4, 2, '#2a1a10'); // Haar
  p.rect(22, 1, 3, 5, '#2a1a10');
  p.px(28, 3, INK);
  p.rect(27, 6, 3, 2, '#3a2414'); // Bart
  // hinterer Arm
  p.rect(22, 9, 2, 6, darken(skin, 0.2));
  if (pose.act === 'windup') {
    // weit zurück geholt
    p.line(28, 9, 25, 4, skin);
    p.line(29, 9, 26, 4, skin);
    p.line(17, 9, 31, 1, '#6b4a2a');
    p.rect(31, 0, 2, 2, '#c9ccd2');
  } else if (pose.act === 'strike') {
    // geworfen: Arm zeigt nach vorne, der Speer ist weg
    p.line(29, 9, 34, 8, skin);
    p.line(29, 10, 34, 9, skin);
    p.rect(34, 8, 2, 2, darken(skin, 0.2));
  } else {
    // Speerwurf-Arm mit Speer
    p.line(29, 9, 32, 4, skin);
    p.line(30, 9, 33, 4, skin);
    p.line(24, 12, 35, -1, '#6b4a2a');
    p.rect(33, 0, 2, 2, '#c9ccd2');
  }
}

function drawCow(p, pose = IDLE) {
  const white = '#f4f1ea';
  const spot = '#2a2420';
  const s = pose.step;
  // Beine (trotten abwechselnd)
  [5, 9, 18, 22].forEach((x, i) => {
    const dx = (i % 3 === 0 ? -1 : 1) * s;
    p.rect(x + dx, 15, 2, 5, x % 2 ? white : '#d8d4cc');
    p.rect(x + dx, 19, 2, 1, spot);
  });
  // Körper mit Flecken
  blob(p, 14, 11, 10, 5.5, white, 0.15);
  p.ellipse(10, 9, 3, 2, spot);
  p.ellipse(17, 12, 2.5, 2, spot);
  p.ellipse(7, 13, 1.5, 1.5, spot);
  p.ellipse(16, 16, 2, 1, '#e89aa0'); // Euter
  // Schwanz
  p.line(4, 9, 2 - s, 15, spot);
  p.px(2 - s, 16, spot);
  // Kopf (nickt beim Gehen)
  const ny = s ? 1 : 0;
  blob(p, 25, 8 + ny, 3.5, 3.5, white, 0.1);
  p.ellipse(27, 10 + ny, 2.5, 1.8, '#e89aa0');
  p.px(26, 10 + ny, '#b06a70');
  p.px(28, 10 + ny, '#b06a70');
  p.px(25, 7 + ny, INK);
  p.line(23, 5 + ny, 22, 3 + ny, '#e0d6c0'); // Hörner
  p.line(27, 5 + ny, 28, 3 + ny, '#e0d6c0');
  p.rect(21, 6 + ny, 2, 2, '#d8d4cc'); // Ohr
}

// Der Riesenkrebs (Boss), in doppelter Auflösung
function drawCrab(p, pose = IDLE) {
  const red = '#c0392b';
  const light = '#e8664a';
  const dark = '#7e1f17';
  // Beine (je 3 pro Seite, mit Gelenken); beim Laufen trippeln sie abwechselnd
  for (let i = 0; i < 3; i++) {
    const y = 30 + i * 6;
    for (const side of [-1, 1]) {
      const w = pose.step * (i % 2 ? 2 : -2) * side;
      const x0 = 40 + side * 18;
      const x1 = 40 + side * 30 + w;
      const x2 = 40 + side * 34 + w * 1.5;
      const lift = w > 0 ? 2 : 0;
      for (let t = 0; t < 3; t++) {
        p.line(x0, y + t - 1, x1, y + 6 + t - 1 - lift, t === 1 ? red : dark);
        p.line(x1, y + 6 + t - 1 - lift, x2, y + 14 - lift, t === 1 ? red : dark);
      }
      p.ellipse(x1, y + 6 - lift, 1.5, 1.5, light);
    }
  }
  // Panzer mit Muster
  blob(p, 40, 33, 26, 14, red, 0);
  p.ellipse(39, 31, 23, 11, red);
  p.ellipse(34, 27, 14, 5, light);
  p.ellipse(31, 25, 6, 2, lighten(light, 0.3));
  for (let i = 0; i < 7; i++) {
    const x = 22 + i * 6;
    p.ellipse(x, 40 - Math.abs(i - 3), 1.5, 1, dark);
  }
  for (const [x, y] of [
    [28, 32],
    [36, 35],
    [46, 31],
    [52, 36],
    [42, 26],
  ]) {
    p.ellipse(x, y, 2, 1.5, '#d9503a');
    p.px(x - 1, y - 1, lighten(light, 0.3));
  }
  p.line(16, 38, 64, 38, dark); // Rand des Panzers
  // Scheren: beim Ausholen hoch und weit offen, beim Zuschlagen nach unten zusammen
  const cdy = pose.act === 'windup' ? -6 : pose.act === 'strike' ? 5 : 0;
  const open = pose.act === 'windup' ? 2 : pose.act === 'strike' ? -1 : 0;
  for (const side of [-1, 1]) {
    const cdx = pose.act === 'strike' ? -side * 3 : pose.act === 'windup' ? side * 2 : 0;
    const cx = 40 + side * 30 + cdx;
    const cy = 11 + cdy;
    // Arm
    for (let t = -1; t <= 1; t++) p.line(40 + side * 16, 24 + t, cx, cy + 5 + t, t ? dark : red);
    p.ellipse(40 + side * 23 + cdx / 2, 20 + cdy / 2, 3, 2.5, red);
    // Schere: zwei Hälften mit Zähnen
    blob(p, cx, cy, 9, 7, red, 0.3);
    p.line(cx - side * 1, cy - 2, cx + side * 9, cy - 6 - open, dark);
    p.line(cx - side * 1, cy - 1, cx + side * 9, cy - 5 + open, '#2a0a08');
    if (open > 0) p.line(cx, cy - 1, cx + side * 8, cy - 4, '#2a0a08');
    for (let k = 0; k < 4; k++) p.px(cx + side * (2 + k * 2), cy - 3 - Math.floor(k / 2) - (open > 0 ? 1 : 0), '#f4e0d0');
  }
  // Augen auf Stielen
  for (const x of [34, 46]) {
    p.rect(x, 12, 2, 10, dark);
    p.rect(x, 12, 1, 10, red);
    blob(p, x + 1, 10, 3, 3, '#f4f1ea', 0.1);
    p.rect(x + 1, 9, 2, 2, INK);
  }
  // Mund mit Bläschen
  p.rect(37, 24, 6, pose.act === 'strike' ? 3 : 2, '#2a0a08');
  p.ellipse(44, 22, 1.5, 1.5, '#cfeaf5');
}

// ---------- Helden ----------

// Brahm (Yannicks Freund): gross, kurzes blondes Haar, grünes Gewand mit grünem Umhang, Keule
function drawBrahm(p, pose) {
  const green = '#2e8b4a';
  const greenDark = '#1d6434';
  const blond = '#e8c860';
  const blondLight = '#fbeba0';
  const blondDark = '#b8943a';
  const skin = '#ebb88c';
  humanoid(p, {
    pose,
    grip: 'club',
    skin,
    torso: green,
    chest: (p) => {
      p.rect(9, 14, 10, 1, lighten(green, 0.3)); // Saum am Hals
      p.line(10, 15, 16, 21, greenDark); // Falte quer über die Brust
      p.px(10, 15, '#e9c25a'); // goldene Spange
    },
    belt: '#7a4a24',
    skirt: green,
    legs: skin,
    boots: '#6a4424',
    behind: (p, pose) => {
      // grüner Umhang (weht beim Laufen ein wenig)
      const f = pose.step ? -1 : 0;
      p.rect(5 + f, 13, 5, 14, greenDark);
      p.rect(5 + f, 13, 1, 14, lighten(greenDark, 0.25));
      for (let x = 0; x < 5; x += 2) p.px(5 + f + x, 27, greenDark);
    },
    head: (p) => {
      // kurzes, zerzaustes blondes Haar
      p.ellipse(13.5, 4, 5.2, 3, blond);
      p.rect(9, 4, 3, 5, blond);
      p.rect(9, 5, 1, 4, blondDark);
      for (const [x, y] of [
        [10, 1],
        [13, 0],
        [16, 1],
        [18, 3],
      ])
        p.px(x, y, blond);
      p.px(12, 2, blondLight);
      p.px(15, 2, blondLight);
      p.px(11, 3, blondLight);
      p.rect(13, 5, 5, 1, blondDark); // Stirnhaar
    },
    // grosse Keule auf der Schulter
    weapon: clubWeapon(
      (p) => {
        for (let t = 0; t < 3; t++) p.line(20 + t, 22, 23 + t, 4, t === 2 ? '#5a3a1e' : '#8a5a2a');
        blob(p, 24.5, 4, 3.5, 4, '#8a5a2a', 0.25);
        p.px(22, 2, '#5a3a1e');
        p.px(26, 5, '#5a3a1e');
        p.px(23, 10, '#5a3a1e');
        p.px(25, 1, '#5a3a1e');
      },
      { wood: '#8a5a2a', head: '#8a5a2a', thick: 3, r: 3.5, reach: 6 }
    ),
  });
}

// Arisienne: blaue Tunika mit silbernem Brustpanzer, Helm mit blauem Busch, Speer und Hagges-Schild
function drawArisienne(p, pose) {
  const blue = '#2c62c8';
  const blueDark = '#1c3f8a';
  const silver = '#c9d2de';
  const skin = '#f0c8a0';
  humanoid(p, {
    pose,
    grip: 'throw',
    skin,
    eye: '#2a3a7a',
    torso: blue,
    chest: (p) => {
      p.rect(10, 15, 8, 4, silver); // Brustpanzer
      p.rect(10, 15, 8, 1, lighten(silver, 0.45));
      p.rect(17, 15, 1, 4, darken(silver, 0.25));
      p.rect(13, 16, 2, 2, darken(silver, 0.15));
    },
    belt: '#e9c25a',
    skirt: blue,
    legs: skin,
    boots: '#7a5a3a',
    behind: (p, pose) => {
      // kurzer blauer Umhang
      const f = pose.step ? -1 : 0;
      p.rect(6 + f, 13, 4, 11, blueDark);
      p.rect(6 + f, 13, 1, 11, lighten(blueDark, 0.25));
    },
    head: (p) => {
      // silberner Helm nach hinten geschoben, Gesicht frei, blauer Busch
      blob(p, 13.5, 3.5, 5, 3, silver, 0.35);
      p.rect(9, 3, 3, 5, silver);
      p.rect(17, 4, 2, 2, darken(silver, 0.25));
      for (let x = 7; x <= 17; x++) {
        const top = Math.round(Math.abs(x - 12) / 3);
        p.rect(x, top, 1, 2, '#3d8bfd');
        p.px(x, top, '#8fc0ff');
      }
      p.rect(12, 6, 6, 1, '#4a3020'); // Stirnhaar
    },
    // Hagges-Schild: blauer Schild mit silbernem H
    overBody: (p) =>
      roundShield(p, 8, 20, 6.5, blue, (x, y) => {
        p.rect(x - 3, y - 3, 1, 5, silver);
        p.rect(x, y - 3, 1, 5, silver);
        p.rect(x - 2, y - 1, 2, 1, silver);
      }),
    // Speer: tragen, zum Wurf zurückholen, geworfen (dann fliegt er als eigenes Bild)
    weapon: (p, act, h) => {
      if (act === 'idle') spear(p, 22, '#8a6a3a', '#e0e4ea');
      else if (act === 'windup') pole(p, h.x - 7, h.y + 5, h.x + 11, h.y - 3, '#8a6a3a', '#e0e4ea');
    },
  });
}
// Handball mit Nähten
function handball(p, cx, cy) {
  blob(p, cx, cy, 3.5, 3.5, '#f2c230', 0.35);
  p.line(cx - 3, cy, cx + 3, cy, '#2f6fd8');
  p.line(cx, cy - 3, cx, cy + 3, '#2f6fd8');
}

// Yanndalf (Yannick): breit und muskulös, Glatze, rotes Trikot mit kurzen Ärmeln, Handball
function drawYannick(p, pose) {
  const shirt = '#c8302a'; // rotes Trikot
  const socks = '#a8261e';
  const skin = '#e0a878';
  humanoid(p, {
    pose,
    grip: 'throw',
    skin,
    torso: shirt,
    chest: (p) => {
      // breite Schultern
      p.rect(8, 14, 1, 7, lighten(shirt, 0.15));
      p.rect(19, 14, 1, 6, darken(shirt, 0.3));
      p.rect(7, 14, 3, 2, darken(shirt, 0.1)); // Ärmel hinten
      p.rect(11, 16, 6, 1, darken(shirt, 0.18)); // Brustmuskeln
      p.rect(12, 14, 4, 1, '#f4f1ea'); // Kragen
      p.rect(9, 17, 10, 2, '#f4f1ea'); // weisser Streifen
      p.rect(9, 17, 10, 1, lighten('#f4f1ea', 0.3));
    },
    legs: '#e0a878',
    lower: (p, st) => {
      // weisse Hose, rote Socken, Hallenschuhe
      p.rect(9, 20, 10, 5, '#f4f1ea');
      p.rect(9, 24, 4, 1, '#d4cfc4');
      p.rect(15, 24, 4, 1, '#d4cfc4');
      p.rect(18, 20, 1, 5, '#d4cfc4');
      p.rect(10 + st.d1, 27 - st.l1, 3, 4, socks);
      p.rect(15 + st.d2, 27 - st.l2, 3, 4, darken(socks, 0.15));
      p.rect(9 + st.d1, 31 - st.l1, 5, 2, '#f4f1ea');
      p.rect(15 + st.d2, 31 - st.l2, 5, 2, '#d4cfc4');
      p.rect(9 + st.d1, 32 - st.l1, 5, 1, '#e94b3a');
      p.rect(15 + st.d2, 32 - st.l2, 5, 1, '#c03a2a');
    },
    head: (p) => {
      // Glatze mit Glanzlicht, Ohr, Augenbrauen
      p.rect(12, 4, 3, 1, lighten(skin, 0.35));
      p.px(11, 5, lighten(skin, 0.25));
      p.rect(10, 8, 2, 2, darken(skin, 0.15)); // Ohr
      p.px(13, 6, '#5a3a24');
      p.rect(16, 6, 2, 1, '#5a3a24');
    },
    // Handball: in der Hand, hinter dem Kopf zum Wurf, beim Wurf schon vorne
    overHand: (p, act, h) => {
      p.rect(18, 14, 3, 2, shirt); // Ärmel vorne (kurz, die Arme sind frei)
      p.px(18, 14, lighten(shirt, 0.2));
      if (act === 'idle') {
        p.px(20, 17, lighten(skin, 0.25)); // Oberarm-Muskel
        handball(p, 23, 19);
        p.rect(19, 21, 3, 1, '#f4f1ea'); // Tape an den Fingern
      } else if (act === 'windup') {
        handball(p, h.x - 2, h.y - 2);
      } else {
        handball(p, h.x + 4, h.y - 1);
      }
    },
  });
}

// ---------- Götter (für den Auswahlbildschirm) ----------

// Blitz (Zickzack) mit Spitze unten, Mitte bei x/y
function lightningBolt(p, x, y) {
  const pts = [
    [x + 1, y - 7],
    [x - 1, y - 2],
    [x + 2, y - 1],
    [x - 1, y + 6],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    p.line(ax - 1, ay, bx - 1, by, '#f2d35b');
    p.line(ax, ay, bx, by, '#fff6c0');
    p.line(ax + 1, ay, bx + 1, by, '#f2d35b');
  }
  p.px(x - 1, y + 7, '#ffffff');
}

// Zeus: weisses Haar und langer Bart, weisses Gewand, purpurner Umhang, Blitz in der Hand
function drawZeus(p, pose) {
  const white = '#ecebf2';
  const gold = '#e9c25a';
  humanoid(p, {
    pose,
    grip: 'throw',
    skin: '#e8b890',
    arm: '#e8b890',
    torso: '#f4f1ea',
    chest: (p) => {
      p.line(9, 14, 17, 21, gold); // goldene Schärpe
      p.line(10, 14, 18, 21, gold);
    },
    belt: gold,
    skirt: '#f4f1ea',
    longSkirt: true,
    legs: false,
    lower: (p, st) => {
      p.rect(9 + st.d1, 31 - st.l1, 5, 2, '#a07a4a');
      p.rect(15 + st.d2, 31 - st.l2, 5, 2, '#8a6a3a');
    },
    behind: (p, pose) => {
      const f = pose.step ? -1 : 0;
      p.rect(5 + f, 13, 5, 17, '#5a3a9a'); // purpurner Umhang
      p.rect(5 + f, 13, 1, 17, lighten('#5a3a9a', 0.25));
      p.rect(4 + f, 29, 6, 1, gold);
    },
    head: (p) => {
      // weisses Haar, Lorbeerkranz, langer weisser Bart bis auf die Brust
      p.ellipse(13.5, 4.5, 5.2, 3, white);
      p.rect(9, 4, 3, 8, white);
      p.rect(9, 4, 1, 8, '#ffffff');
      for (let x = 9; x <= 18; x += 2) p.px(x, 3, '#6aa84f');
      p.rect(9, 4, 10, 1, '#4a8a3a');
      p.rect(12, 10, 7, 4, white);
      p.rect(13, 14, 5, 3, white);
      p.rect(14, 17, 3, 1, white);
      p.px(13, 12, '#c8c8d4');
      p.px(16, 15, '#c8c8d4');
      p.rect(15, 11, 2, 1, '#9a5a4a');
      p.rect(13, 6, 2, 1, white); // buschige Augenbrauen
      p.rect(16, 6, 2, 1, white);
    },
    // Blitz: erhoben, zum Wurf zurückgeholt, geschleudert
    overHand: (p, act, h) => {
      if (act === 'idle') lightningBolt(p, 22, 14);
      else if (act === 'windup') lightningBolt(p, h.x - 1, h.y - 5);
      else lightningBolt(p, h.x + 4, h.y - 3);
    },
  });
}

// Glänzendes Schwert: Griff bei x0/y0, Spitze bei x1/y1
function sword(p, x0, y0, x1, y1) {
  p.line(x0, y0, x1, y1, '#e0e4ea');
  p.line(x0 + 1, y0, x1 + 1, y1, '#9aa0a8');
  p.rect(x0 - 1, y0 - 1, 3, 3, '#e9c25a');
}

// Ares: geschlossener dunkler Helm mit glühenden Augen, roter Busch und Umhang, Schwert und Schild
function drawAres(p, pose) {
  const armor = '#4a2a24';
  humanoid(p, {
    pose,
    grip: 'club',
    skin: '#c98a56',
    arm: '#c98a56',
    torso: armor,
    chest: (p) => {
      p.rect(10, 15, 8, 2, '#8a1a1a');
      p.rect(11, 15, 2, 1, '#c0392b');
      p.rect(13, 17, 2, 3, '#b08a3a');
    },
    belt: '#b08a3a',
    skirt: '#6a1a14',
    pteruges: true,
    legs: '#c98a56',
    greaves: '#8a6a3a',
    boots: '#2a1a10',
    behind: (p, pose) => {
      const f = pose.step ? -1 : 0;
      p.rect(5 + f, 13, 5, 16, '#a8261e'); // langer roter Umhang
      p.rect(5 + f, 13, 1, 16, lighten('#a8261e', 0.2));
    },
    head: (p) => helmet(p, '#3a3a44', '#c0392b', { closed: true, glow: '#ffb020' }),
    overBody: (p) =>
      roundShield(p, 9, 20, 7, '#8a1a1a', (x, y) => {
        p.line(x - 3, y + 2, x + 1, y - 4, '#e9c25a'); // goldener Speer als Zeichen
        p.px(x + 1, y - 4, '#fff3c0');
      }),
    weapon: (p, act, h) => {
      if (act === 'idle') sword(p, 22, 19, 23, 6);
      else if (act === 'windup') sword(p, h.x, h.y, h.x - 8, h.y - 6);
      else sword(p, h.x + 1, h.y, h.x + 8, h.y + 6);
    },
  });
}

// Hera: Krone, langes Haar mit Schleier, blaugrünes Gewand, Zepter mit Pfauenfeder
function drawHera(p, pose) {
  const gown = '#2a8a84';
  const gold = '#e9c25a';
  const peacock = (x, y) => {
    p.ellipse(x, y, 2.5, 3, '#1f6a8a');
    p.ellipse(x, y, 1.5, 2, '#3fb8af');
    p.px(x, y, '#1c130d');
    p.px(x - 1, y - 3, gold);
  };
  humanoid(p, {
    pose,
    grip: 'throw',
    skin: '#f0c8a0',
    arm: '#f0c8a0',
    eye: '#2a5a7a',
    torso: gown,
    chest: (p) => {
      p.rect(11, 14, 6, 1, gold); // goldener Ausschnitt
      p.px(14, 16, '#e05a8a'); // Edelstein
    },
    belt: gold,
    skirt: gown,
    longSkirt: true,
    legs: false,
    lower: (p, st) => {
      p.rect(9 + st.d1, 31 - st.l1, 5, 2, gold);
      p.rect(15 + st.d2, 31 - st.l2, 5, 2, darken(gold, 0.2));
    },
    behind: (p) => {
      // langes dunkles Haar und ein weisser Schleier
      p.rect(8, 7, 4, 12, '#3a2210');
      p.rect(6, 9, 3, 16, '#f4f1ea');
      p.rect(6, 9, 1, 16, '#ffffff');
    },
    head: (p) => {
      p.ellipse(13.5, 5, 5, 2.5, '#3a2210');
      p.rect(9, 5, 3, 6, '#3a2210');
      // hohe goldene Krone mit Edelsteinen
      p.rect(10, 0, 8, 4, gold);
      p.rect(10, 0, 8, 1, lighten(gold, 0.4));
      p.rect(10, 3, 8, 1, darken(gold, 0.25));
      p.px(12, 2, '#e05a8a');
      p.px(15, 2, '#3fb8af');
      p.rect(15, 10, 2, 1, '#c0505a'); // Lippen
    },
    // Zepter mit Pfauenfeder
    weapon: (p, act, h) => {
      if (act === 'idle') {
        p.rect(22, 6, 1, 28, gold);
        p.rect(23, 6, 1, 28, darken(gold, 0.3));
        peacock(22.5, 3);
      } else {
        p.line(h.x, h.y + 6, h.x + (act === 'strike' ? 4 : -2), h.y - 9, gold);
        peacock(h.x + (act === 'strike' ? 4.5 : -1.5), h.y - 11);
      }
    },
  });
}

// Kleiner weisser Flügel (für Hut und Sandalen von Hermes); dir = 1 zeigt nach hinten oben
function tinyWing(p, x, y, size = 3) {
  for (let i = 0; i < size; i++) {
    p.rect(x - i - 1, y - i, i + 2, 1, '#ffffff');
    p.px(x - i - 1, y - i, '#d8dce6');
  }
  p.px(x, y + 1, '#c8ccd6');
}

// Heroldsstab des Hermes: goldener Stab, zwei Schlangen, Flügel oben
function caduceus(p, x, top, bottom) {
  const gold = '#e9c25a';
  p.rect(x, top, 1, bottom - top, gold);
  p.rect(x + 1, top, 1, bottom - top, darken(gold, 0.3));
  p.rect(x - 1, top - 2, 4, 2, lighten(gold, 0.3)); // Knauf
  tinyWing(p, x - 1, top - 1, 3);
  p.rect(x + 2, top - 2, 2, 1, '#ffffff');
  p.rect(x + 3, top - 3, 2, 1, '#ffffff');
  // zwei Schlangen winden sich um den Stab
  for (let i = 0; i < 4; i++) {
    const y = top + 2 + i * 3;
    p.px(x - 1, y, '#5aa84f');
    p.px(x + 2, y + 1, '#3f8a3a');
    p.px(x - 1, y + 2, '#3f8a3a');
    p.px(x + 2, y + 2, '#5aa84f');
  }
}

// Hermes, der Götterbote (erklärt in der Einführung): junges Gesicht, braune Locken,
// Flügelhut, kurzes weisses Gewand, himmelblauer Umhang, Flügelsandalen, Heroldsstab
function drawHermes(p, pose) {
  const gold = '#e9c25a';
  const cloak = '#3f8fd0';
  humanoid(p, {
    pose,
    grip: 'throw',
    skin: '#e8b890',
    arm: '#e8b890',
    torso: '#f4f1ea',
    chest: (p) => {
      p.line(10, 14, 17, 20, cloak); // Umhang über die Schulter
      p.line(11, 14, 18, 20, cloak);
      p.px(10, 14, gold); // Spange
    },
    belt: gold,
    skirt: '#f4f1ea',
    legs: '#e8b890',
    boots: '#b08a3a',
    lower: (p, st) => {
      // Flügel an den Sandalen
      tinyWing(p, 9 + st.d1, 30 - st.l1, 3);
      tinyWing(p, 14 + st.d2, 30 - st.l2, 3);
    },
    behind: (p, pose) => {
      const f = pose.step ? -1 : 0;
      p.rect(5 + f, 13, 5, 12, cloak); // kurzer Umhang weht nach hinten
      p.rect(4 + f, 22, 4, 4, cloak);
      p.rect(5 + f, 13, 1, 12, lighten(cloak, 0.3));
    },
    head: (p) => {
      // braune Locken unter dem Hut
      p.ellipse(13, 6, 5, 2.5, '#5a3418');
      p.rect(9, 5, 3, 6, '#5a3418');
      for (let x = 9; x <= 17; x += 2) p.px(x, 7, '#7a4a24');
      // runder Reisehut (Petasos) mit breiter Krempe und zwei Flügeln
      p.rect(7, 3, 15, 2, gold);
      p.rect(7, 3, 15, 1, lighten(gold, 0.35));
      p.rect(7, 4, 15, 1, darken(gold, 0.25));
      p.ellipse(14, 2, 4, 2.2, gold);
      p.ellipse(13, 1.5, 2, 1, lighten(gold, 0.35));
      tinyWing(p, 9, 2, 4);
      p.rect(15, 10, 2, 1, '#b05a4a'); // Lächeln
      p.px(17, 9, '#b05a4a');
    },
    weapon: (p, act, h) => {
      if (act === 'idle') caduceus(p, 22, 8, 33);
      else caduceus(p, h.x, h.y - 12, h.y + 6);
    },
  });
}

// ---------- Hopliten der Kaserne und Krieger des Ares ----------

function drawHoplite(colors) {
  return (p, pose) =>
    humanoid(p, {
      pose,
      skin: '#e0a878',
      arm: colors.armor,
      torso: colors.armor,
      chest: (p) => {
        p.rect(11, 15, 2, 2, lighten(colors.armor, 0.3));
        p.rect(15, 15, 2, 2, lighten(colors.armor, 0.15));
        p.rect(13, 18, 2, 1, darken(colors.armor, 0.3));
        if (colors.elite) {
          // Goldrand am Panzer und Schulterschutz
          p.rect(9, 14, 10, 1, colors.trim);
          p.rect(9, 19, 10, 1, colors.trim);
          p.rect(13, 15, 2, 3, colors.trim);
          slab(p, 8, 13, 4, 3, colors.armor);
          p.rect(8, 15, 4, 1, colors.trim);
        }
      },
      belt: colors.belt,
      skirt: colors.cloth,
      pteruges: true,
      legs: '#e0a878',
      greaves: colors.greaves === false ? null : colors.armor,
      boots: '#5a3a1e',
      behind: (p, pose) => {
        if (!colors.cape) return;
        const f = pose.step ? -1 : 0; // Umhang weht beim Laufen
        const len = colors.elite ? 17 : 12; // Elite: langer Umhang bis zu den Knien
        p.rect(6 + f, 14, 4, len, colors.cape);
        p.rect(6 + f, 14, 1, len, lighten(colors.cape, 0.2));
        if (colors.elite) p.rect(5 + f, 14 + len - 1, 5, 1, colors.trim); // goldener Saum
      },
      head: (p) => {
        helmet(p, colors.helmet, colors.crest);
        if (colors.elite) {
          // Goldband unter dem hohen Helmbusch, Goldrand an der Wange
          p.rect(9, 3, 11, 1, colors.trim);
          p.rect(9, 11, 3, 1, colors.trim);
          p.px(12, 5, '#ffffff'); // Glanz auf dem polierten Helm
          p.px(13, 5, '#ffffff');
        }
      },
      overBody: (p) => {
        if (colors.elite) {
          // grösserer Schild mit Goldrand und Eule der Athene
          blob(p, 9, 20, 7.5, 8, colors.trim, 0.3);
          p.ellipse(8.5, 19.5, 6, 6.5, colors.shield);
          p.ellipse(7.5, 18.5, 2.5, 2.5, lighten(colors.shield, 0.3));
          p.ellipse(8.5, 20, 2.5, 3, colors.emblem); // Eule: Körper
          p.px(7, 18, colors.trim); // Augen
          p.px(10, 18, colors.trim);
          p.px(7, 17, colors.emblem); // Ohren
          p.px(10, 17, colors.emblem);
          return;
        }
        roundShield(p, 9, 20, 6.5, colors.shield, (x, y) => {
          p.ellipse(x - 1, y - 1, 2.2, 2.2, colors.emblem);
          p.ellipse(x - 1, y - 1, 0.8, 0.8, colors.shield);
        });
      },
      weapon: spearWeapon('#7a5230', colors.elite ? '#f0c850' : '#cfd4dc'),
    });
}

// Hopliten der Kaserne, je nach Stufe der Kaserne prächtiger:
// Stufe I Rekruten (Leinenpanzer, Lederkappe, Holzschild), II Bronze, III Elite in Gold
const RECRUIT_COLORS = {
  armor: '#cdb98e', helmet: '#8a6a3a', crest: null, cloth: '#d8ccb0', belt: '#6a4a2a',
  cape: null, shield: '#8a5a2e', emblem: '#b07a44', greaves: false,
};
const ELITE_COLORS = {
  armor: '#c9d2de', helmet: '#c9d2de', crest: '#ffffff', cloth: '#2c4f9e', belt: '#e9c25a',
  cape: '#2c4f9e', shield: '#2c4f9e', emblem: '#c9d2de', trim: '#e9c25a', elite: true,
};
const HOPLITE_COLORS = {
  armor: '#d9a63a', helmet: '#d9a63a', crest: '#c0392b', cloth: '#f4f1ea', belt: '#8a6a3a',
  cape: '#a8261e', shield: '#c9a227', emblem: '#8a1a24',
};
const ARES_COLORS = {
  armor: '#8a1a1a', helmet: '#5a1010', crest: '#1c130d', cloth: '#3a1a14', belt: '#3a2a1a',
  cape: '#1c130d', shield: '#a8261e', emblem: '#1c130d',
};

// Kleiner Bogenschütze oben auf dem Turm
function drawTowerArcher(p) {
  p.rect(4, 10, 2, 4, '#5a3a1e');
  p.rect(7, 10, 2, 4, '#4a2e16');
  slab(p, 3, 5, 7, 6, '#3f6fb5');
  p.rect(3, 9, 7, 1, '#8a6a3a');
  blob(p, 6, 3, 3, 3, '#e0a878', 0.1);
  blob(p, 5.5, 1.5, 3, 2, '#d9a63a', 0.3); // Helm
  p.px(7, 3, INK);
  // Bogen und Sehne
  p.line(11, 0, 12, 3, '#8a5a2e');
  p.line(12, 4, 12, 8, '#8a5a2e');
  p.line(12, 9, 11, 12, '#8a5a2e');
  p.line(11, 1, 11, 11, '#e8e0d0');
  p.rect(9, 6, 2, 2, '#e0a878');
}

// Eine Menschen-Figur in allen Posen (key, key-w1, key-w2, key-a1, key-a2)
function figure(scene, key, draw) {
  for (const [name, pose] of Object.entries(POSES)) {
    makeTexture(scene, name ? `${key}-${name}` : key, FW, 34, (p) => draw(shift(p, FX), pose), FINE);
  }
}

// Eine Tier-Figur in eigener Grösse; names = welche Posen es gibt
function creature(scene, key, w, h, draw, names) {
  for (const name of names) makeTexture(scene, name ? `${key}-${name}` : key, w, h, (p) => draw(p, POSES[name]), FINE);
}

// Alle Bildnamen einer Figur (für die Testansicht)
export const FRAME_NAMES = Object.keys(POSES);

// Scharfe Pixel beim Vergrössern (sonst glättet der Browser und die Figur wird verschwommen)
export function sharpen(scene, key) {
  for (const name of FRAME_NAMES) {
    const k = name ? `${key}-${name}` : key;
    if (scene.textures.exists(k)) scene.textures.get(k).setFilter(1); // 1 = NEAREST (scharf)
  }
}

// Erstellt alle Figuren-Texturen (nur einmal pro Spiel)
export function createUnitTextures(scene) {
  figure(scene, 'enemy-soldier', drawSoldier);
  figure(scene, 'enemy-satyr', drawSatyr);
  figure(scene, 'enemy-skeleton', drawSkeleton);
  figure(scene, 'enemy-hoplite', drawEnemyHoplite);
  makeTexture(scene, 'enemy-skeleton-bones', FW, 34, (p) => drawBones(shift(p, FX)), FINE);
  // Harpyie: drei Flügelstellungen
  makeTexture(scene, 'enemy-harpy', 34, 24, (p) => drawHarpy(p, 0), FINE);
  makeTexture(scene, 'enemy-harpy-w1', 34, 24, (p) => drawHarpy(p, -1), FINE);
  makeTexture(scene, 'enemy-harpy-w2', 34, 24, (p) => drawHarpy(p, 1), FINE);
  creature(scene, 'enemy-centaur', 36, 34, drawCentaur, ['', 'w1', 'w2', 'a1', 'a2']);
  creature(scene, 'enemy-cow', 30, 21, drawCow, ['', 'w1', 'w2']);
  creature(scene, 'enemy-crab', 80, 56, drawCrab, ['', 'w1', 'w2', 'a1', 'a2']);
  createMedusaTextures(scene); // Medusa und ihre Schlangen (art/medusa.js)
  createMinotaurTextures(scene); // der Minotaurus (art/minotaur.js)
  createKerberosTextures(scene); // Kerberos (art/kerberos.js)
  createHadesTextures(scene); // Hades, sein Thron und sein Helm (art/hades.js)
  createFoes2Textures(scene); // Steinwächter, Bronze-Kranich, Schatten-Hoplit (art/foes2.js)
  createFoes3Textures(scene); // Stiermensch, Höhlenspinne, Bronzekäfer (art/foes3.js)
  createFoes4Textures(scene); // Seele mit Fährgeld, Erinye, Flammenhund (art/foes4.js)

  figure(scene, 'hero-herkules', drawBrahm); // Brahm (id bleibt 'herkules')
  figure(scene, 'hero-athene', drawArisienne); // Arisienne (id bleibt 'athene')
  figure(scene, 'hero-yannick', drawYannick);

  figure(scene, 'god-zeus', drawZeus);
  figure(scene, 'god-ares', drawAres);
  figure(scene, 'god-hera', drawHera);
  figure(scene, 'god-hermes', drawHermes); // Hermes erklärt in der Einführung

  figure(scene, 'unit-hoplite-0', drawHoplite(RECRUIT_COLORS));
  figure(scene, 'unit-hoplite-1', drawHoplite(HOPLITE_COLORS));
  figure(scene, 'unit-hoplite-2', drawHoplite(ELITE_COLORS));
  figure(scene, 'unit-ares', drawHoplite(ARES_COLORS));
  makeTexture(scene, 'tower-archer-man', 13, 14, drawTowerArcher, FINE);
}
