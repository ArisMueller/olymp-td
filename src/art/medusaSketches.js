import { makeTexture, OUTLINE, lighten, darken } from './pixel.js';

// Drei Skizzen, wie Medusa (Boss auf Karte 2) aussehen könnte. Nur für die Auswahl (?gallery=medusa).
// Gezeichnet wie die anderen Figuren: feine Pixel, Licht von links oben, schaut nach rechts.
// Bildgrösse 56 × 67 (etwas grösser als die Helden, kleiner als der Riesenkrebs).

const FINE = { px: 1, outline: OUTLINE };
const INK = '#1c130d';
const EYE = '#d8ff5a'; // leuchtende Augen (der versteinernde Blick)
const W = 56;
const TOP = 3; // Platz oben für die Schlangenköpfe
const H = 64 + TOP;

// Schattierte Ellipse wie in units.js
function blob(p, cx, cy, rx, ry, c, shine = 0.25) {
  p.ellipse(cx, cy, rx, ry, darken(c, 0.3));
  p.ellipse(cx - 0.5, cy - 0.5, rx - 0.7, ry - 0.7, c);
  if (shine) p.ellipse(cx - rx * 0.35, cy - ry * 0.35, Math.max(1, rx * 0.4), Math.max(1, ry * 0.35), lighten(c, shine));
}

// Eine Schlange als Linie durch Punkte, 2 Pixel dick, mit Kopf, Auge und Zunge am Ende
function snake(p, pts, c) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    p.line(x0, y0 + 1, x1, y1 + 1, darken(c, 0.35));
    p.line(x0, y0, x1, y1, c);
  }
  const [hx, hy] = pts[pts.length - 1];
  const [px0, py0] = pts[pts.length - 2];
  const dx = Math.sign(hx - px0) || 1;
  p.ellipse(hx, hy, 1.8, 1.4, c);
  p.px(hx, hy - 1, lighten(c, 0.35));
  p.px(hx + dx, hy, '#f2e05a'); // Auge
  p.px(hx + dx * 2, hy + 1, '#d0302a'); // Zunge
}

// Schlangenhaar rund um den Kopf (Kopfmitte cx/cy)
function snakeHair(p, cx, cy, c) {
  const s = [
    [[cx - 3, cy - 4], [cx - 6, cy - 9], [cx - 4, cy - 12], [cx - 7, cy - 14]],
    [[cx - 1, cy - 5], [cx - 1, cy - 10], [cx + 2, cy - 12], [cx + 1, cy - 15]],
    [[cx + 2, cy - 4], [cx + 5, cy - 8], [cx + 8, cy - 9], [cx + 9, cy - 12]],
    [[cx - 4, cy - 2], [cx - 9, cy - 4], [cx - 11, cy - 8], [cx - 14, cy - 8]],
    [[cx - 4, cy + 1], [cx - 9, cy + 2], [cx - 11, cy + 6], [cx - 14, cy + 6]],
    [[cx - 3, cy + 3], [cx - 6, cy + 7], [cx - 5, cy + 11], [cx - 8, cy + 13]],
  ];
  for (const pts of s) snake(p, pts, c);
  // Haaransatz: dichtes Gewirr am Hinterkopf
  p.ellipse(cx - 2, cy - 2, 4, 4.5, darken(c, 0.15));
  p.ellipse(cx - 2.5, cy - 3, 2.5, 2.5, c);
}

// Gesicht mit leuchtenden Augen (schaut nach rechts)
function face(p, cx, cy, skin, { grin = false } = {}) {
  blob(p, cx, cy, 4.6, 5, skin, 0.15);
  p.rect(cx, cy - 1, 2, 2, EYE);
  p.rect(cx + 3, cy - 1, 2, 2, EYE);
  p.px(cx + 1, cy - 1, '#ffffff');
  p.px(cx + 4, cy - 1, '#ffffff');
  p.line(cx - 0, cy - 3, cx + 2, cy - 2, darken(skin, 0.5)); // böse Brauen
  p.line(cx + 3, cy - 2, cx + 5, cy - 3, darken(skin, 0.5));
  p.px(cx + 5, cy + 1, darken(skin, 0.3)); // Nase
  if (grin) {
    p.rect(cx + 1, cy + 3, 5, 2, '#5a1010');
    p.px(cx + 1, cy + 3, '#f4f1ea'); // Hauer
    p.px(cx + 5, cy + 3, '#f4f1ea');
    p.rect(cx + 3, cy + 5, 2, 2, '#d0302a'); // Zunge raus
  } else {
    p.rect(cx + 2, cy + 3, 3, 1, darken(skin, 0.5));
  }
}

// ---------- A: Schlangenleib mit Bogen ----------
function drawA(p) {
  const scale = '#3f7d3a';
  const belly = '#d8cf8a';
  const skin = '#a9c79a';
  const bronze = '#c08a32';
  // Schwanzspitze hinten
  p.line(10, 55, 4, 50, scale);
  p.line(4, 50, 3, 45, scale);
  p.line(11, 56, 5, 51, darken(scale, 0.3));
  // Windung am Boden
  blob(p, 24, 55, 17, 6, scale, 0.2);
  p.ellipse(25, 57, 13, 3, darken(scale, 0.2));
  for (let x = 12; x < 40; x += 3) p.px(x, 53 + ((x / 3) % 2), lighten(scale, 0.25)); // Schuppen
  // aufgerichteter Leib
  for (let y = 33; y < 55; y++) {
    const w = 9 + Math.round((y - 33) / 7);
    p.rect(21, y, w, 1, scale);
    p.px(21, y, lighten(scale, 0.2));
    p.rect(21 + w - 3, y, 3, 1, belly); // heller Bauch vorne
    if (y % 2) p.px(21 + w - 3, y, darken(belly, 0.25));
    if (y % 3 === 0) p.px(23 + (y % 4), y, darken(scale, 0.3));
  }
  // hinterer Arm
  p.rect(19, 24, 3, 8, darken(skin, 0.15));
  // Oberkörper mit Bronze-Brustpanzer
  p.rect(21, 22, 10, 12, skin);
  p.rect(21, 24, 10, 9, bronze);
  p.rect(21, 24, 1, 9, lighten(bronze, 0.3));
  p.rect(30, 24, 1, 9, darken(bronze, 0.3));
  p.line(23, 27, 25, 28, darken(bronze, 0.3)); // Brustwölbung
  p.line(26, 28, 28, 27, darken(bronze, 0.3));
  p.rect(21, 32, 10, 2, darken(bronze, 0.35)); // Gürtel
  // Hals und Kopf
  p.rect(25, 19, 4, 4, darken(skin, 0.15));
  snakeHair(p, 27, 14, '#4e9a3e');
  face(p, 27, 14, skin);
  // Bogen vorne in der Hand
  p.line(42, 12, 45, 20, '#6b4a2a');
  p.line(45, 20, 45, 30, '#6b4a2a');
  p.line(45, 30, 42, 38, '#6b4a2a');
  p.line(43, 12, 46, 20, '#8a6438');
  p.line(41, 13, 41, 37, '#e8e0c8'); // Sehne
  // vorderer Arm hält den Bogen
  p.line(30, 25, 40, 25, skin);
  p.line(30, 26, 40, 26, darken(skin, 0.2));
  p.rect(40, 24, 3, 3, skin);
  // goldener Armreif als Schlange
  p.rect(35, 24, 2, 3, '#e9c25a');
}

// ---------- B: Gorgone im grünen Gewand ----------
function drawB(p) {
  const robe = '#245a3a';
  const skin = '#8fb57e';
  const gold = '#e9c25a';
  // langes Gewand, unten weiter
  for (let y = 22; y < 62; y++) {
    const ext = Math.round(Math.max(0, y - 30) / 5);
    const x0 = 19 - ext;
    const w = 13 + ext * 2;
    p.rect(x0, y, w, 1, robe);
    p.px(x0, y, lighten(robe, 0.2));
    p.px(x0 + w - 1, y, darken(robe, 0.3));
    if (y > 34) {
      // Falten
      p.px(x0 + Math.round(w * 0.35), y, darken(robe, 0.25));
      p.px(x0 + Math.round(w * 0.7), y, darken(robe, 0.25));
    }
  }
  p.rect(12, 59, 33, 2, gold); // goldener Saum
  for (let x = 13; x < 44; x += 3) p.px(x, 60, darken(gold, 0.4));
  // hinterer Arm
  p.rect(17, 23, 3, 11, darken(skin, 0.15));
  p.px(17, 26, darken(skin, 0.4)); // Schuppen
  p.px(18, 29, darken(skin, 0.4));
  // Gürtel mit Schlangenschnalle
  p.rect(19, 32, 13, 2, gold);
  p.rect(19, 32, 13, 1, lighten(gold, 0.3));
  p.ellipse(28, 33, 2, 1.5, '#4e9a3e');
  p.px(29, 33, '#f2e05a');
  // Halsausschnitt mit Haut und Schuppen
  p.rect(22, 22, 7, 4, skin);
  p.px(24, 23, darken(skin, 0.35));
  p.px(26, 24, darken(skin, 0.35));
  // Hals und Kopf mit goldenem Diadem
  p.rect(24, 18, 4, 5, darken(skin, 0.15));
  snakeHair(p, 26, 12, '#3f8a3a');
  face(p, 26, 12, skin);
  p.rect(21, 7, 9, 2, gold);
  p.px(26, 6, gold);
  p.px(26, 5, '#5bd8a0'); // grüner Stein
  // vorderer Arm nach vorne gestreckt, Hand mit grünem Leuchten (der Blick)
  p.line(29, 24, 38, 21, skin);
  p.line(29, 25, 38, 22, darken(skin, 0.2));
  p.line(30, 26, 38, 23, darken(skin, 0.2));
  p.rect(38, 19, 3, 4, skin);
  p.px(41, 19, skin); // Finger
  p.px(41, 21, skin);
  p.rect(33, 21, 2, 3, gold); // Armreif
  p.ellipse(45, 20, 3, 3, 'rgba(160, 255, 120, 0.55)');
  p.ellipse(45, 20, 1.5, 1.5, EYE);
}

// ---------- C: Archaische Gorgone mit goldenen Flügeln ----------
function drawC(p) {
  const wing = '#d8a640';
  const skin = '#9aa88a';
  const red = '#a8321e';
  const bronze = '#c08a32';
  // Flügel hinten: oben ein runder Bogen, unten lange Schwungfedern, die nach links unten zeigen
  for (let i = 0; i < 6; i++) {
    const x0 = 19 - i * 3;
    const y0 = 20 - i * 3;
    for (let t = 0; t < 2; t++) p.line(x0 + t, y0, x0 - 5 + t, y0 + 13 - i, t ? darken(wing, 0.35) : darken(wing, 0.1));
  }
  blob(p, 12, 11, 10, 6, wing, 0.3);
  p.line(4, 12, 20, 9, darken(wing, 0.3));
  for (let x = 5; x < 20; x += 3) p.line(x, 13, x - 1, 16, darken(wing, 0.25));
  // Beine im Lauf (Knielauf wie auf alten Vasen)
  p.rect(20, 40, 4, 9, darken(skin, 0.12)); // hinteres Bein, Knie am Boden
  p.rect(14, 47, 9, 4, darken(skin, 0.12));
  p.rect(12, 50, 4, 2, '#5a3a1e');
  p.rect(28, 40, 4, 7, skin); // vorderes Bein, Knie hoch
  p.rect(30, 46, 4, 12, skin);
  p.rect(30, 50, 4, 6, bronze); // Beinschiene
  p.px(30, 50, lighten(bronze, 0.4));
  p.rect(29, 58, 7, 3, '#5a3a1e');
  // kurzes rotes Gewand mit schwarzem Mäandersaum
  p.rect(18, 32, 16, 10, red);
  p.rect(18, 32, 1, 10, lighten(red, 0.2));
  p.rect(17, 40, 18, 3, INK);
  for (let x = 18; x < 34; x += 3) p.px(x, 41, '#e0b070');
  // Schlangen als Gürtel
  snake(p, [[18, 32], [26, 33], [34, 31], [37, 29]], '#4e9a3e');
  // Brustpanzer
  p.rect(19, 22, 12, 10, bronze);
  p.rect(19, 22, 1, 10, lighten(bronze, 0.3));
  p.rect(30, 22, 1, 10, darken(bronze, 0.3));
  p.line(21, 26, 24, 27, darken(bronze, 0.35));
  p.line(25, 27, 28, 26, darken(bronze, 0.35));
  // breiter Kopf mit Grinsen, Hauern und Zunge (wie das Gorgonenhaupt auf alten Schilden)
  p.rect(23, 19, 5, 4, darken(skin, 0.15));
  snakeHair(p, 26, 13, '#4e9a3e');
  blob(p, 27, 13, 6, 5.5, skin, 0.15);
  face(p, 26, 12, skin, { grin: true });
  // Arme: hinten erhoben, vorne mit Krallen nach vorne
  p.line(19, 23, 14, 16, darken(skin, 0.15));
  p.line(20, 23, 15, 16, darken(skin, 0.15));
  p.rect(13, 13, 3, 3, darken(skin, 0.15));
  p.line(30, 24, 39, 27, skin);
  p.line(30, 25, 39, 28, darken(skin, 0.2));
  p.rect(39, 25, 3, 4, skin);
  for (const y of [25, 27, 29]) p.px(42, y, '#f4f1ea'); // Krallen
}

// Erstellt die drei Skizzen als Bilder
export function createMedusaSketches(scene) {
  makeTexture(scene, 'sketch-medusa-a', W, H, (p) => drawA(down(p)), FINE);
  makeTexture(scene, 'sketch-medusa-b', W, H, (p) => drawB(down(p)), FINE);
  makeTexture(scene, 'sketch-medusa-c', W, H, (p) => drawC(down(p)), FINE);
}

// Alles ein Stück tiefer zeichnen, damit oben Platz für die Schlangen ist
function down(p) {
  const dy = TOP;
  return {
    ...p,
    px: (x, y, c) => p.px(x, y + dy, c),
    rect: (x, y, w, h, c) => p.rect(x, y + dy, w, h, c),
    ellipse: (cx, cy, rx, ry, c) => p.ellipse(cx, cy + dy, rx, ry, c),
    line: (x0, y0, x1, y1, c) => p.line(x0, y0 + dy, x1, y1 + dy, c),
  };
}
