import { makeTexture, OUTLINE, lighten, darken } from './pixel.js';

// Alle Figuren als feine Pixel-Kunst (1 Kunst-Pixel = 1 Bildschirm-Pixel).
// Sie werden aus schattierten Formen zusammengesetzt: Licht kommt von links oben.
// Alle Figuren schauen nach rechts (nach links werden sie im Spiel gespiegelt).

const FINE = { px: 1, outline: OUTLINE };
const INK = '#1c130d';

// ---------- Hilfen ----------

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

// Ein Mensch, aus Teilen zusammengesetzt. o enthält Farben und Zusätze.
function humanoid(p, o) {
  const skin = o.skin;
  const arm = o.arm || skin;
  // hinterer Arm
  slab(p, 7, 15, 3, 7, darken(arm, 0.15));
  p.rect(7, 21, 3, 2, darken(skin, 0.2));
  if (o.behind) o.behind(p);
  // Beine und Schuhe
  if (o.legs !== false) {
    slab(p, 10, 23, 3, 8, o.legs || skin);
    slab(p, 15, 23, 3, 8, darken(o.legs || skin, 0.12));
    if (o.greaves) {
      p.rect(10, 26, 3, 4, o.greaves);
      p.rect(15, 26, 3, 4, darken(o.greaves, 0.12));
      p.px(10, 26, lighten(o.greaves, 0.4));
    }
    p.rect(9, 31, 5, 2, o.boots || '#5a3a1e');
    p.rect(15, 31, 5, 2, darken(o.boots || '#5a3a1e', 0.15));
  }
  if (o.lower) o.lower(p);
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
  p.rect(15, 11, 2, 1, darken(skin, 0.4)); // Mund
  if (o.head) o.head(p);
  if (o.overBody) o.overBody(p);
  if (o.weapon) o.weapon(p);
  // vorderer Arm und Hand
  slab(p, 18, 15, 3, 6, arm);
  p.rect(19, 20, 4, 3, skin);
  p.rect(19, 22, 4, 1, darken(skin, 0.25));
  if (o.overHand) o.overHand(p);
}

// ---------- Gegner ----------

function drawSoldier(p) {
  humanoid(p, {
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
    weapon: (p) => spear(p, 22, '#5a3e24', '#b8bcc4'),
  });
}

function drawSatyr(p) {
  const fur = '#7a5230';
  humanoid(p, {
    skin: '#d9a066',
    torso: '#d9a066',
    chest: (p) => {
      p.rect(11, 16, 3, 1, darken('#d9a066', 0.2)); // Brustmuskeln
      p.rect(15, 16, 3, 1, darken('#d9a066', 0.2));
      p.px(14, 19, darken('#d9a066', 0.25));
    },
    legs: false,
    lower: (p) => {
      // Ziegenbeine mit Knick nach hinten und Hufen
      for (const [x, d] of [
        [10, 0],
        [15, 0.12],
      ]) {
        const c = darken(fur, d);
        p.rect(x - 1, 21, 4, 5, c);
        p.rect(x + 1, 26, 3, 3, c);
        p.rect(x, 29, 2, 2, c);
        p.rect(x - 1, 31, 4, 2, INK);
        p.px(x, 31, '#4a3a30');
        for (let y = 22; y < 28; y += 2) p.px(x + (y % 4 ? 0 : 2), y, lighten(c, 0.2));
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
    weapon: (p) => {
      p.line(21, 22, 25, 8, '#6a4426');
      p.line(22, 22, 26, 8, '#4a2e16');
      blob(p, 25.5, 7, 2.5, 3.5, '#8a5a2a', 0.2);
    },
  });
}

function drawSkeleton(p) {
  const bone = '#ebe3cc';
  const boneD = '#a89e88';
  // Holzschild hinten
  roundShield(p, 7, 18, 4.5, '#6a4a2a', (x, y) => {
    p.line(x - 2, y - 3, x + 1, y + 3, '#3a2a1a'); // Riss
  });
  // Beine aus Knochen
  for (const [x, c] of [
    [11, bone],
    [16, boneD],
  ]) {
    p.rect(x, 23, 2, 8, c);
    p.rect(x - 1, 27, 4, 1, c); // Knie
    p.rect(x - 1, 31, 4, 2, c);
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
  // Arme
  p.rect(8, 14, 2, 7, boneD);
  p.rect(18, 14, 2, 6, bone);
  p.rect(19, 19, 3, 3, bone);
  // Schädel
  blob(p, 14, 7, 4.8, 5, bone, 0.15);
  p.rect(14, 6, 2, 3, INK);
  p.rect(17, 6, 2, 3, INK);
  p.px(15, 7, '#ff6a3a'); // glühende Augen
  p.px(18, 7, '#ff6a3a');
  p.px(17, 9, INK);
  p.rect(14, 11, 5, 1, boneD);
  p.px(15, 11, INK);
  p.px(17, 11, INK);
  // rostiges Schwert
  p.rect(22, 4, 2, 14, '#b8b0a4');
  p.rect(23, 4, 1, 14, '#8a7a6a');
  p.px(22, 8, '#9a6a3a');
  p.px(23, 12, '#9a6a3a');
  p.rect(20, 18, 6, 1, '#6a4a2a');
  p.rect(22, 19, 2, 3, '#5a3a1e');
}

function drawEnemyHoplite(p) {
  humanoid(p, {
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
    weapon: (p) => spear(p, 22, '#4a3420', '#c9ccd2'),
  });
}

function drawHarpy(p) {
  const wing = '#6a2c8a';
  // Flügel (links und rechts ausgebreitet)
  for (const side of [-1, 1]) {
    const cx = 16 + side * 9;
    p.ellipse(cx, 8, 9, 6, darken(wing, 0.25));
    p.ellipse(cx - side, 7, 8, 5, wing);
    p.ellipse(cx - side * 2, 6, 6, 3, lighten(wing, 0.25));
    // Federspitzen
    for (let i = 0; i < 4; i++) {
      const fx = 16 + side * (10 + i * 2);
      p.rect(fx, 12 + (i % 2), 1, 3, darken(wing, 0.3));
    }
    for (let i = 0; i < 3; i++) p.line(16 + side * 4, 9 + i, 16 + side * (12 + i * 2), 4 + i * 2, darken(wing, 0.15));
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

function drawCentaur(p) {
  const horse = '#7a4a26';
  // Schweif
  p.line(4, 15, 1, 22, '#2a1a10');
  p.line(5, 15, 2, 23, '#3a2414');
  p.line(4, 16, 3, 24, '#2a1a10');
  // Beine (hinten dunkler)
  for (const [x, d] of [
    [7, 0.25],
    [11, 0],
    [22, 0.25],
    [26, 0],
  ]) {
    const c = darken(horse, d);
    p.rect(x, 24, 3, 6, c);
    p.rect(x, 26, 1, 2, lighten(c, 0.15));
    p.rect(x, 30, 3, 1, c);
    p.rect(x, 31, 3, 2, '#2a1a10');
  }
  // Pferdekörper
  blob(p, 16, 20, 12, 6, horse, 0.2);
  p.rect(9, 24, 16, 1, darken(horse, 0.35));
  // Menschlicher Oberkörper vorne
  slab(p, 23, 8, 7, 10, '#c98a56');
  p.rect(23, 11, 7, 2, '#5b9bd8'); // blauer Gurt (Magie-Schutz)
  p.rect(23, 11, 7, 1, lighten('#5b9bd8', 0.3));
  p.rect(25, 6, 3, 3, darken('#c98a56', 0.15));
  blob(p, 26.5, 3.5, 3.8, 4, '#c98a56', 0.15);
  p.ellipse(25.5, 1.5, 4, 2, '#2a1a10'); // Haar
  p.rect(22, 1, 3, 5, '#2a1a10');
  p.px(28, 3, INK);
  p.rect(27, 6, 3, 2, '#3a2414'); // Bart
  // hinterer Arm
  p.rect(22, 9, 2, 6, darken('#c98a56', 0.2));
  // Speerwurf-Arm mit Speer
  p.line(29, 9, 32, 4, '#c98a56');
  p.line(30, 9, 33, 4, '#c98a56');
  p.line(24, 12, 35, -1, '#6b4a2a');
  p.rect(33, 0, 2, 2, '#c9ccd2');
}

function drawCow(p) {
  const white = '#f4f1ea';
  const spot = '#2a2420';
  // Beine
  for (const x of [5, 9, 18, 22]) {
    p.rect(x, 15, 2, 5, x % 2 ? white : '#d8d4cc');
    p.rect(x, 19, 2, 1, spot);
  }
  // Körper mit Flecken
  blob(p, 14, 11, 10, 5.5, white, 0.15);
  p.ellipse(10, 9, 3, 2, spot);
  p.ellipse(17, 12, 2.5, 2, spot);
  p.ellipse(7, 13, 1.5, 1.5, spot);
  p.ellipse(16, 16, 2, 1, '#e89aa0'); // Euter
  // Schwanz
  p.line(4, 9, 2, 15, spot);
  p.px(2, 16, spot);
  // Kopf
  blob(p, 25, 8, 3.5, 3.5, white, 0.1);
  p.ellipse(27, 10, 2.5, 1.8, '#e89aa0');
  p.px(26, 10, '#b06a70');
  p.px(28, 10, '#b06a70');
  p.px(25, 7, INK);
  p.line(23, 5, 22, 3, '#e0d6c0'); // Hörner
  p.line(27, 5, 28, 3, '#e0d6c0');
  p.rect(21, 6, 2, 2, '#d8d4cc'); // Ohr
}

// Der Riesenkrebs (Boss), in doppelter Auflösung
function drawCrab(p) {
  const red = '#c0392b';
  const light = '#e8664a';
  const dark = '#7e1f17';
  // Beine (je 3 pro Seite, mit Gelenken)
  for (let i = 0; i < 3; i++) {
    const y = 30 + i * 6;
    for (const side of [-1, 1]) {
      const x0 = 40 + side * 18;
      const x1 = 40 + side * 30;
      const x2 = 40 + side * 34;
      for (let t = 0; t < 3; t++) {
        p.line(x0, y + t - 1, x1, y + 6 + t - 1, t === 1 ? red : dark);
        p.line(x1, y + 6 + t - 1, x2, y + 14, t === 1 ? red : dark);
      }
      p.ellipse(x1, y + 6, 1.5, 1.5, light);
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
  // Scheren
  for (const side of [-1, 1]) {
    const cx = 40 + side * 30;
    // Arm
    for (let t = -1; t <= 1; t++) p.line(40 + side * 16, 24 + t, cx, 16 + t, t ? dark : red);
    p.ellipse(40 + side * 23, 20, 3, 2.5, red);
    // Schere: zwei Hälften mit Zähnen
    blob(p, cx, 11, 9, 7, red, 0.3);
    p.line(cx - side * 1, 9, cx + side * 9, 5, dark);
    p.line(cx - side * 1, 10, cx + side * 9, 6, '#2a0a08');
    for (let k = 0; k < 4; k++) p.px(cx + side * (2 + k * 2), 8 - Math.floor(k / 2), '#f4e0d0');
  }
  // Augen auf Stielen
  for (const x of [34, 46]) {
    p.rect(x, 12, 2, 10, dark);
    p.rect(x, 12, 1, 10, red);
    blob(p, x + 1, 10, 3, 3, '#f4f1ea', 0.1);
    p.rect(x + 1, 9, 2, 2, INK);
  }
  // Mund mit Bläschen
  p.rect(37, 24, 6, 2, '#2a0a08');
  p.ellipse(44, 22, 1.5, 1.5, '#cfeaf5');
}

// ---------- Helden ----------

function drawHerkules(p) {
  const pelt = '#c8902a';
  const mane = '#8a5a1a';
  humanoid(p, {
    skin: '#d9a066',
    torso: '#d9a066',
    chest: (p) => {
      p.rect(11, 16, 3, 1, darken('#d9a066', 0.2));
      p.rect(15, 16, 3, 1, darken('#d9a066', 0.2));
      p.rect(13, 18, 2, 1, darken('#d9a066', 0.2));
      // Löwentatzen über der Brust verknotet
      p.line(9, 14, 14, 17, pelt);
      p.line(10, 14, 15, 17, pelt);
      p.rect(14, 16, 3, 2, darken(pelt, 0.2));
    },
    belt: '#e9c25a',
    skirt: '#8a4a2a',
    pteruges: true,
    legs: '#d9a066',
    boots: '#5a3a1e',
    behind: (p) => {
      // Löwenfell hängt über den Rücken
      p.rect(5, 12, 5, 14, pelt);
      p.rect(5, 12, 1, 14, lighten(pelt, 0.2));
      for (let y = 26; y < 28; y++) p.rect(5 + (y % 2), y, 3, 1, mane);
    },
    head: (p) => {
      // Löwenkopf als Haube mit Mähne
      p.ellipse(10, 7, 3.5, 6.5, mane); // Mähne hinter dem Kopf
      for (let a = 0; a < 8; a++) p.px(6 + a, 1 + (a % 2), mane);
      blob(p, 14, 3, 5.5, 3, pelt, 0.3);
      p.rect(17, 3, 3, 2, pelt); // Schnauze
      p.px(15, 2, INK); // Löwenaugen
      p.px(18, 2, INK);
      p.rect(15, 5, 5, 1, '#f4f1ea'); // Zähne über der Stirn
      p.px(17, 5, mane);
      // Bart
      p.rect(14, 10, 5, 3, '#4a2a14');
      p.rect(15, 13, 3, 1, '#4a2a14');
      p.rect(15, 10, 2, 1, '#8a3a2a');
    },
    // grosse Keule auf der Schulter
    weapon: (p) => {
      for (let t = 0; t < 3; t++) p.line(20 + t, 22, 23 + t, 4, t === 2 ? '#5a3a1e' : '#8a5a2a');
      blob(p, 24.5, 4, 3.5, 4, '#8a5a2a', 0.25);
      p.px(22, 2, '#5a3a1e');
      p.px(26, 5, '#5a3a1e');
      p.px(23, 10, '#5a3a1e');
      p.px(25, 1, '#5a3a1e');
    },
  });
}

function drawAthene(p) {
  const gold = '#e9c25a';
  humanoid(p, {
    skin: '#f0c8a0',
    eye: '#2a3a7a',
    arm: '#f0c8a0',
    torso: '#f4f1ea',
    chest: (p) => {
      p.line(9, 14, 17, 21, '#3d6fb5'); // blaue Schärpe
      p.line(10, 14, 18, 21, '#3d6fb5');
      p.rect(10, 14, 8, 1, gold);
    },
    belt: gold,
    skirt: '#f4f1ea',
    longSkirt: true,
    legs: false,
    lower: (p) => {
      p.rect(9, 31, 5, 2, '#a07a4a');
      p.rect(15, 31, 5, 2, '#8a6a3a');
    },
    behind: (p) => {
      // langes Haar
      p.rect(8, 8, 4, 9, '#5a3a1e');
      p.rect(8, 8, 1, 9, '#7a5230');
    },
    head: (p) => {
      // Helm nach hinten geschoben, Gesicht frei, blauer Busch
      blob(p, 13.5, 3.5, 5, 3, gold, 0.35);
      p.rect(9, 3, 3, 5, gold);
      p.rect(17, 4, 2, 2, darken(gold, 0.25));
      for (let x = 7; x <= 17; x++) {
        const top = Math.round(Math.abs(x - 12) / 3);
        p.rect(x, top, 1, 2, '#3d8bfd');
        p.px(x, top, '#8fc0ff');
      }
      p.rect(12, 6, 6, 1, '#5a3a1e'); // Stirnhaar
    },
    // Ägis: goldener Schild mit Gorgonenkopf
    overBody: (p) =>
      roundShield(p, 8, 20, 6.5, gold, (x, y) => {
        blob(p, x - 1, y - 1, 2, 2, '#b8d0a8', 0);
        for (const [dx, dy] of [
          [-3, -3],
          [1, -3],
          [-4, 0],
          [2, 0],
        ])
          p.px(x - 1 + dx, y - 1 + dy, '#3a7a3a');
        p.px(x - 2, y - 1, INK);
        p.px(x, y - 1, INK);
      }),
    weapon: (p) => spear(p, 22, '#8a6a3a', '#e0e4ea'),
  });
}

function drawYannick(p) {
  const blue = '#2f6fd8';
  humanoid(p, {
    skin: '#e0a878',
    arm: blue,
    torso: blue,
    chest: (p) => {
      p.rect(12, 14, 4, 1, '#f4f1ea'); // Kragen
      p.rect(9, 17, 10, 2, '#f4f1ea'); // weisser Streifen
      p.rect(9, 17, 10, 1, lighten('#f4f1ea', 0.3));
    },
    legs: '#e0a878',
    lower: (p) => {
      // weisse Hose, blaue Socken, Hallenschuhe
      p.rect(9, 20, 10, 5, '#f4f1ea');
      p.rect(9, 24, 4, 1, '#d4cfc4');
      p.rect(15, 24, 4, 1, '#d4cfc4');
      p.rect(18, 20, 1, 5, '#d4cfc4');
      p.rect(10, 27, 3, 4, blue);
      p.rect(15, 27, 3, 4, darken(blue, 0.15));
      p.rect(9, 31, 5, 2, '#f4f1ea');
      p.rect(15, 31, 5, 2, '#d4cfc4');
      p.rect(9, 32, 5, 1, '#e94b3a');
      p.rect(15, 32, 5, 1, '#c03a2a');
    },
    head: (p) => {
      // kurze Haare, Stoppelbart
      p.ellipse(13.5, 4.5, 5, 2.8, '#3a2614');
      p.rect(9, 4, 3, 5, '#3a2614');
      p.px(18, 4, '#3a2614');
      p.px(15, 2, '#5a3e24');
      p.px(12, 3, '#5a3e24');
      p.rect(14, 10, 4, 2, darken('#e0a878', 0.18));
    },
    // Handball mit Nähten in der Hand
    overHand: (p) => {
      blob(p, 23, 19, 3.5, 3.5, '#f2c230', 0.35);
      p.line(20, 19, 26, 19, '#2f6fd8');
      p.line(23, 16, 23, 22, '#2f6fd8');
      p.rect(19, 21, 3, 1, '#f4f1ea'); // Tape an den Fingern
    },
  });
}

// ---------- Hopliten der Kaserne und Krieger des Ares ----------

function drawHoplite(colors) {
  return (p) =>
    humanoid(p, {
      skin: '#e0a878',
      arm: colors.armor,
      torso: colors.armor,
      chest: (p) => {
        p.rect(11, 15, 2, 2, lighten(colors.armor, 0.3));
        p.rect(15, 15, 2, 2, lighten(colors.armor, 0.15));
        p.rect(13, 18, 2, 1, darken(colors.armor, 0.3));
      },
      belt: colors.belt,
      skirt: colors.cloth,
      pteruges: true,
      legs: '#e0a878',
      greaves: colors.armor,
      boots: '#5a3a1e',
      behind: (p) => {
        p.rect(6, 14, 4, 12, colors.cape); // Umhang
        p.rect(6, 14, 1, 12, lighten(colors.cape, 0.2));
      },
      head: (p) => helmet(p, colors.helmet, colors.crest),
      overBody: (p) =>
        roundShield(p, 9, 20, 6.5, colors.shield, (x, y) => {
          p.ellipse(x - 1, y - 1, 2.2, 2.2, colors.emblem);
          p.ellipse(x - 1, y - 1, 0.8, 0.8, colors.shield);
        }),
      weapon: (p) => spear(p, 22, '#7a5230', '#cfd4dc'),
    });
}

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

// Erstellt alle Figuren-Texturen (nur einmal pro Spiel)
export function createUnitTextures(scene) {
  makeTexture(scene, 'enemy-soldier', 28, 34, drawSoldier, FINE);
  makeTexture(scene, 'enemy-satyr', 28, 34, drawSatyr, FINE);
  makeTexture(scene, 'enemy-skeleton', 28, 34, drawSkeleton, FINE);
  makeTexture(scene, 'enemy-hoplite', 28, 34, drawEnemyHoplite, FINE);
  makeTexture(scene, 'enemy-harpy', 34, 24, drawHarpy, FINE);
  makeTexture(scene, 'enemy-centaur', 36, 34, drawCentaur, FINE);
  makeTexture(scene, 'enemy-cow', 30, 21, drawCow, FINE);
  makeTexture(scene, 'enemy-crab', 80, 56, drawCrab, FINE);

  makeTexture(scene, 'hero-herkules', 28, 34, drawHerkules, FINE);
  makeTexture(scene, 'hero-athene', 28, 34, drawAthene, FINE);
  makeTexture(scene, 'hero-yannick', 28, 34, drawYannick, FINE);

  makeTexture(scene, 'unit-hoplite', 28, 34, drawHoplite(HOPLITE_COLORS), FINE);
  makeTexture(scene, 'unit-ares', 28, 34, drawHoplite(ARES_COLORS), FINE);
  makeTexture(scene, 'tower-archer-man', 13, 14, drawTowerArcher, FINE);
}
