import { makeTexture, OUTLINE, lighten, darken } from './pixel.js';

// Medusa (Boss auf Karte 2) und die kleinen Schlangen aus ihrem Haar.
// Aussehen nach Skizze M1 (Wahl des Nutzers): unten Schlangenleib, oben Bronze-Brustpanzer, Bogen,
// Schlangenhaar und leuchtende Augen. Feine Pixel, Licht von links oben, schaut nach rechts.

const FINE = { px: 1, outline: OUTLINE };
const EYE = '#d8ff5a'; // leuchtende Augen (der versteinernde Blick)
const TOP = 3; // Platz oben für die Schlangenköpfe
export const MEDUSA_W = 56;
export const MEDUSA_H = 64 + TOP;
// Wo ihre Augen im Bild sind (für das Leuchten im Spiel), gemessen ab der Bildmitte
export const MEDUSA_EYES = { dx: 2.5, dy: 14 + TOP - (64 + TOP) / 2 };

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
  const [px0] = pts[pts.length - 2];
  const dx = Math.sign(hx - px0) || 1;
  p.ellipse(hx, hy, 1.8, 1.4, c);
  p.px(hx, hy - 1, lighten(c, 0.35));
  p.px(hx + dx, hy, '#f2e05a'); // Auge
  p.px(hx + dx * 2, hy + 1, '#d0302a'); // Zunge
}

// Schlangenhaar rund um den Kopf (Kopfmitte cx/cy); wave bewegt die Schlangen ein wenig
function snakeHair(p, cx, cy, c, wave = 0) {
  const w = wave;
  const s = [
    [[cx - 3, cy - 4], [cx - 6, cy - 9], [cx - 4 + w, cy - 12], [cx - 7 + w, cy - 14]],
    [[cx - 1, cy - 5], [cx - 1, cy - 10], [cx + 2 - w, cy - 12], [cx + 1 - w, cy - 15]],
    [[cx + 2, cy - 4], [cx + 5, cy - 8], [cx + 8, cy - 9 + w], [cx + 9, cy - 12 + w]],
    [[cx - 4, cy - 2], [cx - 9, cy - 4], [cx - 11, cy - 8 - w], [cx - 14, cy - 8 - w]],
    [[cx - 4, cy + 1], [cx - 9, cy + 2], [cx - 11, cy + 6 + w], [cx - 14, cy + 6 + w]],
    [[cx - 3, cy + 3], [cx - 6, cy + 7], [cx - 5 - w, cy + 11], [cx - 8 - w, cy + 13]],
  ];
  for (const pts of s) snake(p, pts, c);
  // Haaransatz: dichtes Gewirr am Hinterkopf
  p.ellipse(cx - 2, cy - 2, 4, 4.5, darken(c, 0.15));
  p.ellipse(cx - 2.5, cy - 3, 2.5, 2.5, c);
}

// Gesicht mit leuchtenden Augen (schaut nach rechts)
function face(p, cx, cy, skin, open) {
  blob(p, cx, cy, 4.6, 5, skin, 0.15);
  p.rect(cx, cy - 1, 2, 2, EYE);
  p.rect(cx + 3, cy - 1, 2, 2, EYE);
  p.px(cx + 1, cy - 1, '#ffffff');
  p.px(cx + 4, cy - 1, '#ffffff');
  p.line(cx, cy - 3, cx + 2, cy - 2, darken(skin, 0.5)); // böse Brauen
  p.line(cx + 3, cy - 2, cx + 5, cy - 3, darken(skin, 0.5));
  p.px(cx + 5, cy + 1, darken(skin, 0.3)); // Nase
  if (open) {
    p.rect(cx + 2, cy + 2, 3, 2, '#5a1010'); // zischt beim Schiessen
    p.px(cx + 4, cy + 3, '#d0302a');
  } else p.rect(cx + 2, cy + 3, 3, 1, darken(skin, 0.5));
}

// Medusa in einer Pose: step = Schwanz schwingt (-1, 0, 1), act = 'idle', 'windup' (Bogen spannen), 'strike' (Schuss)
function drawMedusa(p, pose) {
  const scale = '#3f7d3a';
  const belly = '#d8cf8a';
  const skin = '#a9c79a';
  const bronze = '#c08a32';
  const s = pose.step || 0;
  // Schwanzspitze hinten (schwingt beim Gleiten)
  p.line(10, 55, 4 + s, 50, scale);
  p.line(4 + s, 50, 3 + s * 2, 45, scale);
  p.line(11, 56, 5 + s, 51, darken(scale, 0.3));
  // Windung am Boden
  blob(p, 24, 55, 17, 6, scale, 0.2);
  p.ellipse(25, 57, 13, 3, darken(scale, 0.2));
  for (let x = 12; x < 40; x += 3) p.px(x + s, 53 + ((x / 3) % 2), lighten(scale, 0.25)); // Schuppen
  // aufgerichteter Leib (wiegt sich beim Gleiten leicht)
  for (let y = 33; y < 55; y++) {
    const w = 9 + Math.round((y - 33) / 7);
    const sway = y < 44 ? Math.round((s * (44 - y)) / 11) : 0;
    p.rect(21 + sway, y, w, 1, scale);
    p.px(21 + sway, y, lighten(scale, 0.2));
    p.rect(21 + sway + w - 3, y, 3, 1, belly); // heller Bauch vorne
    if (y % 2) p.px(21 + sway + w - 3, y, darken(belly, 0.25));
    if (y % 3 === 0) p.px(23 + sway + (y % 4), y, darken(scale, 0.3));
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
  snakeHair(p, 27, 14, '#4e9a3e', s);
  face(p, 27, 14, skin, pose.act === 'strike');
  // Bogen vorne in der Hand
  const wood = '#6b4a2a';
  p.line(42, 12, 45, 20, wood);
  p.line(45, 20, 45, 30, wood);
  p.line(45, 30, 42, 38, wood);
  p.line(43, 12, 46, 20, '#8a6438');
  // Sehne: beim Spannen nach hinten gezogen (mit Pfeil), sonst gerade
  if (pose.act === 'windup') {
    p.line(41, 13, 34, 25, '#e8e0c8');
    p.line(34, 25, 41, 37, '#e8e0c8');
    p.line(34, 25, 48, 25, '#8a6438'); // Pfeil
    p.rect(48, 24, 2, 3, '#cfd4dc');
  } else {
    p.line(41, 13, 41, 37, '#e8e0c8');
  }
  // vorderer Arm hält den Bogen
  p.line(30, 25, 40, 25, skin);
  p.line(30, 26, 40, 26, darken(skin, 0.2));
  p.rect(40, 24, 3, 3, skin);
  p.rect(35, 24, 2, 3, '#e9c25a'); // goldener Armreif
  // Zughand: beim Spannen hinten an der Sehne
  if (pose.act === 'windup') p.rect(33, 24, 3, 3, skin);
}

// Kleine Schlange aus Medusas Haar (kriecht schnell den Weg entlang)
function drawSnake(p, pose) {
  const c = '#4e9a3e';
  const s = pose.step || 0;
  const ys = [0, 1, 0, -1, 0, 1, 0];
  for (let i = 0; i < 7; i++) {
    const y = 6 + ys[(i + (s === 1 ? 1 : s === -1 ? 3 : 0)) % ys.length];
    p.rect(2 + i * 2, y, 3, 2, i % 2 ? c : darken(c, 0.15));
    p.px(2 + i * 2, y + 1, '#d8cf8a');
  }
  // Kopf vorne rechts, hoch erhoben beim Zubeissen
  const hy = pose.act === 'strike' ? 2 : 4;
  p.ellipse(17, hy + 1, 2.5, 2, c);
  p.px(18, hy, '#f2e05a');
  p.px(20, hy + 2, '#d0302a');
}

// Wie units.js: Posen-Namen und was sie bedeuten
const POSES = {
  '': { step: 0, act: 'idle' },
  w1: { step: 1, act: 'idle' },
  w2: { step: -1, act: 'idle' },
  a1: { step: 0, act: 'windup' },
  a2: { step: 0, act: 'strike' },
};

// Alles ein Stück tiefer zeichnen, damit oben Platz für die Schlangen ist
function down(p) {
  return {
    ...p,
    px: (x, y, c) => p.px(x, y + TOP, c),
    rect: (x, y, w, h, c) => p.rect(x, y + TOP, w, h, c),
    ellipse: (cx, cy, rx, ry, c) => p.ellipse(cx, cy + TOP, rx, ry, c),
    line: (x0, y0, x1, y1, c) => p.line(x0, y0 + TOP, x1, y1 + TOP, c),
  };
}

export function createMedusaTextures(scene) {
  for (const [name, pose] of Object.entries(POSES)) {
    const key = name ? `enemy-medusa-${name}` : 'enemy-medusa';
    makeTexture(scene, key, MEDUSA_W, MEDUSA_H, (p) => drawMedusa(down(p), pose), FINE);
    makeTexture(scene, name ? `enemy-snake-${name}` : 'enemy-snake', 22, 10, (p) => drawSnake(p, pose), FINE);
  }
}
