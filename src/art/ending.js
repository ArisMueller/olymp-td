import { makeTexture, mix, hash, OUTLINE } from './pixel.js';

// Bilder für den Schluss (Wahl «S1», 09.12.): das Fest im Küstendorf am Abend.
// Der Hintergrund ist 640 × 360 Kunst-Pixel gross (jedes Kunst-Pixel = 2 × 2 Bildschirm-Pixel),
// wie das Titelbild. Dazu Dorfbewohner, Laternen und Lorbeer für die Schriftrolle.

const W = 640;
const H = 360;
const FINE = { px: 1, outline: OUTLINE };

// Wo die Dinge im Bild stehen (Bildschirm-Pixel), damit die Szene Figuren und Lichter dazusetzen kann
export const FEST = {
  fire: { x: 640, y: 560 }, // Feuerstelle (Mitte unten)
  moon: { x: 1170, y: 84 },
  clouds: [
    { x: 250, y: 120 },
    { x: 640, y: 92 },
    { x: 1010, y: 130 },
  ],
  // Lichterketten: Punkte, an denen die Laternen hängen
  lanterns: [],
};

// Lichterketten zwischen den Häusern (Kunst-Pixel): von (x0,y0) nach (x1,y1), Durchhang sag
const GARLANDS = [
  [150, 150, 490, 150, 34],
  [110, 182, 530, 182, 26],
];
for (const [x0, y0, x1, y1, sag] of GARLANDS) {
  for (let i = 1; i < 12; i++) {
    const t = i / 12;
    FEST.lanterns.push({ x: (x0 + (x1 - x0) * t) * 2, y: (y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag + 3) * 2 });
  }
}

function gradient(p, y0, y1, stops) {
  for (let y = y0; y < y1; y++) {
    const t = (y - y0) / (y1 - y0);
    let c = stops[stops.length - 1][1];
    for (let i = 0; i < stops.length - 1; i++) {
      const [ta, ca] = stops[i];
      const [tb, cb] = stops[i + 1];
      if (t <= tb) {
        // in Stufen wie Pixel-Kunst, an den Übergängen gerastert
        const f = (t - ta) / (tb - ta || 1);
        const steps = 6;
        const fq = Math.floor(f * steps) / steps;
        c = [fq, Math.min(1, fq + 1 / steps)];
        const frac = f * steps - Math.floor(f * steps);
        const useNext = frac > 0.7 && y % 2 === 0;
        c = mix(ca, cb, useNext ? c[1] : c[0]);
        break;
      }
    }
    for (let x = 0; x < W; x++) {
      const odd = (x + y) % 2 === 0 && (y - y0) % 7 === 3;
      p.px(x, y, odd ? mix(c, '#000000', 0.04) : c);
    }
  }
}

// Weiches Wölkchen aus Ellipsen (oben vom Abendlicht rosa beleuchtet)
function cloud(p, x, y, w) {
  for (let i = 0; i < 5; i++) {
    const cx = x + (i - 2) * w * 0.22;
    const r = w * (0.18 + 0.1 * (1 - Math.abs(i - 2) / 2));
    p.ellipse(cx, y + 3, r, r * 0.5, '#4a4270');
  }
  for (let i = 0; i < 5; i++) {
    const cx = x + (i - 2) * w * 0.22;
    const r = w * (0.18 + 0.1 * (1 - Math.abs(i - 2) / 2));
    p.ellipse(cx, y, r * 0.92, r * 0.42, '#8a7aa8');
    p.ellipse(cx - 1, y - 2, r * 0.7, r * 0.25, '#c8a8c8');
  }
}

// Weisses Haus mit flachem Dach (oder blauer Kuppel), Tür, Fenster mit warmem Licht
function house(p, x, y, w, h, { dome = false, side = 'right', door = true } = {}) {
  const wall = '#e4ded6';
  const shade = '#b8b0c4';
  const edge = '#f6f2ea';
  p.rect(x, y, w, h, wall);
  // Schattenseite (das Licht kommt vom Feuer in der Mitte)
  const sw = Math.max(3, Math.round(w * 0.22));
  if (side === 'right') p.rect(x + w - sw, y, sw, h, shade);
  else p.rect(x, y, sw, h, shade);
  p.rect(x, y, w, 2, edge); // Dachkante
  p.rect(x - 1, y - 1, w + 2, 1, '#d0c8c0');
  if (dome) {
    const cx = x + w / 2;
    p.ellipse(cx, y - 1, w * 0.32, w * 0.26, '#2a5aa8');
    p.ellipse(cx - w * 0.08, y - w * 0.08, w * 0.14, w * 0.1, '#4a84d0');
    p.rect(cx - 0.5, y - w * 0.26 - 5, 1, 5, '#f0e8d8'); // kleines Kreuz/Spitze
  }
  // Fenster mit Licht
  const rows = Math.max(1, Math.floor((h - 14) / 16));
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < Math.max(1, Math.floor(w / 18)); i++) {
      const wx = x + 5 + i * 18;
      const wy = y + 7 + r * 16;
      if (wx + 6 > x + w - 2) continue;
      p.rect(wx - 1, wy - 1, 7, 8, '#2a5aa8'); // blaue Fensterläden
      p.rect(wx, wy, 5, 6, '#ffd070');
      p.rect(wx, wy, 5, 2, '#fff0b0');
    }
  }
  if (door) {
    const dx = side === 'right' ? x + 4 : x + w - 12;
    p.rect(dx, y + h - 13, 8, 13, '#2a5aa8');
    p.rect(dx + 1, y + h - 12, 6, 12, '#3a6ab8');
    p.px(dx + 5, y + h - 6, '#e9c25a');
  }
}

function drawFest(p) {
  // Himmel: oben Nacht, unten noch das letzte Abendrot über dem Meer
  gradient(p, 0, 172, [
    [0, '#0c1028'],
    [0.45, '#1e2a58'],
    [0.75, '#5a4878'],
    [0.92, '#c87a6a'],
    [1, '#f0a868'],
  ]);
  // Sterne
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(hash(i, 3) * W);
    const y = Math.floor(hash(i, 7) * 110);
    const big = hash(i, 11) > 0.85;
    p.px(x, y, big ? '#ffffff' : '#c8d0f0');
    if (big) {
      p.px(x - 1, y, '#8090c0');
      p.px(x + 1, y, '#8090c0');
    }
  }
  // Mond
  const m = { x: FEST.moon.x / 2, y: FEST.moon.y / 2 };
  p.ellipse(m.x, m.y, 15, 15, '#3a3a5a');
  p.ellipse(m.x, m.y, 12, 12, '#f4ecd0');
  p.ellipse(m.x - 3, m.y - 2, 3, 2.5, '#ddd2b0');
  p.ellipse(m.x + 4, m.y + 4, 2, 2, '#ddd2b0');
  // Wolken für die Götter
  for (const c of FEST.clouds) cloud(p, c.x / 2, c.y / 2 + 24, 70);

  // Meer am Horizont mit Mondspiegelung
  for (let y = 172; y < 206; y++) {
    const t = (y - 172) / 34;
    for (let x = 0; x < W; x++) {
      let c = mix('#2a3a6a', '#16203e', t);
      if ((x * 7 + y * 13) % 23 === 0) c = '#4a5a8a'; // Wellen
      if (Math.abs(x - m.x) < 6 + t * 10 && (y + Math.floor(x / 3)) % 3 === 0) c = '#f0dca0'; // Mondweg
      p.px(x, y, c);
    }
  }
  // Ferne Landzunge links mit einem kleinen Tempel
  for (let x = 0; x < 230; x++) {
    const top = 160 + Math.round(Math.pow(x / 230, 1.6) * 20 + Math.sin(x / 13) * 2);
    p.rect(x, top, 1, 206 - top, '#2a2848');
  }
  p.rect(40, 146, 34, 3, '#4a4868');
  for (let i = 0; i < 5; i++) p.rect(42 + i * 7, 149, 2, 10, '#5a5878');
  p.rect(38, 158, 38, 2, '#4a4868');
  for (let x = 40; x < 74; x++) p.px(x, 145 - Math.round((17 - Math.abs(x - 57)) * 0.35), '#4a4868');

  // Dorfplatz: Steinplatten, rund um das Feuer warm beleuchtet
  const fx = FEST.fire.x / 2;
  const fy = FEST.fire.y / 2;
  for (let y = 206; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - fx) / 1.6, y - fy);
      const warm = Math.max(0, 1 - d / 150);
      let c = mix('#4a4058', '#c8925a', warm * 0.85);
      // Fugen der Platten (nach unten grösser)
      const rowH = 6 + Math.floor((y - 206) / 22);
      const row = Math.floor((y - 206) / rowH);
      const colW = rowH * 2 + 4;
      const off = row % 2 ? colW / 2 : 0;
      if ((y - 206) % rowH === 0 || Math.floor(x + off) % colW === 0) c = mix(c, '#1c1424', 0.35);
      else if (hash(x, y) > 0.93) c = mix(c, '#ffffff', 0.06);
      p.px(x, y, c);
    }
  }

  // Häuser links (hinten kleiner, vorne grösser) und rechts
  house(p, 70, 150, 40, 56, { side: 'left' });
  house(p, 4, 132, 60, 80, { dome: true, side: 'left' });
  house(p, 112, 168, 34, 40, { side: 'left', door: false });
  house(p, -10, 196, 70, 90, { side: 'left' });
  house(p, 530, 150, 40, 56, { side: 'right' });
  house(p, 576, 128, 62, 84, { dome: true, side: 'right' });
  house(p, 494, 168, 34, 40, { side: 'right', door: false });
  house(p, 580, 196, 70, 90, { side: 'right' });
  // Treppe und Mäuerchen vor den Häusern
  p.rect(60, 270, 40, 4, '#8a7a88');
  p.rect(540, 270, 40, 4, '#8a7a88');

  // Lichterketten: Schnüre (die Laternen setzt die Szene als leuchtende Bilder dazu)
  for (const [x0, y0, x1, y1, sag] of GARLANDS) {
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0) / (x1 - x0);
      p.px(x, Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag), '#3a2a2a');
    }
  }

  // Feuerstelle: Steinkreis und Holzscheite (die Flammen sind bewegt)
  for (let a = 0; a < 360; a += 30) {
    const r = (a * Math.PI) / 180;
    p.ellipse(fx + Math.cos(r) * 17, fy + 4 + Math.sin(r) * 6, 3.2, 2.2, '#6a6070');
    p.px(fx + Math.cos(r) * 17 - 1, fy + 3 + Math.sin(r) * 6, '#9a90a0');
  }
  p.ellipse(fx, fy + 4, 14, 4.5, '#2a1a10');
  p.line(fx - 12, fy + 6, fx + 10, fy - 2, '#6a3a1e');
  p.line(fx - 12, fy + 5, fx + 10, fy - 3, '#8a5a2e');
  p.line(fx + 12, fy + 6, fx - 10, fy - 2, '#6a3a1e');
  p.line(fx + 12, fy + 5, fx - 10, fy - 3, '#8a5a2e');

  // Tisch mit Essen rechts vorne, Amphoren links vorne
  p.rect(452, 300, 90, 6, '#8a5a2e');
  p.rect(452, 300, 90, 2, '#a8763e');
  p.rect(458, 306, 4, 16, '#6a4220');
  p.rect(532, 306, 4, 16, '#6a4220');
  for (const [x, c] of [[466, '#7a2a6a'], [482, '#e0b060'], [500, '#c83a2a'], [516, '#6a9a3a'], [530, '#7a2a6a']]) {
    p.ellipse(x, 297, 5, 3, c);
    p.px(x - 1, 295, '#ffffff');
  }
  for (const [x, h] of [[80, 22], [96, 18], [110, 24]]) {
    p.ellipse(x, 320 - h / 2, 6, h / 2, '#b8643a');
    p.rect(x - 2, 318 - h, 4, 4, '#a0522d');
    p.rect(x - 5, 322 - h / 2, 10, 2, '#1c130d');
    p.ellipse(x - 2, 318 - h / 2, 2, h / 4, '#d8844a');
  }
}

// Dorfbewohner (14 × 26 fein): Kopf, Haare, Gewand; arms = 'down' oder 'up' (tanzt, jubelt)
const PEOPLE = [
  { skin: '#e8b890', hair: '#3a2414', robe: '#c83a2a', trim: '#e9c25a' },
  { skin: '#d09870', hair: '#1c130d', robe: '#2a6ab0', trim: '#f4ecd8' },
  { skin: '#f0c8a0', hair: '#a8643a', robe: '#e8e0d0', trim: '#2a6ab0' },
  { skin: '#b07850', hair: '#1c130d', robe: '#6a9a3a', trim: '#e9c25a' },
  { skin: '#e8b890', hair: '#e8d090', robe: '#b45cf0', trim: '#f4ecd8' },
  { skin: '#d09870', hair: '#6a4a2a', robe: '#e0903a', trim: '#7a2a1a' },
];

function drawPerson(c, arms, skirt) {
  return (p) => {
    // Beine und Sandalen
    p.rect(5, 21, 2, 4, c.skin);
    p.rect(8, 21, 2, 4, c.skin);
    p.rect(4, 25, 3, 1, '#6a4220');
    p.rect(8, 25, 3, 1, '#6a4220');
    // Gewand (Chiton), bei Frauen länger
    p.rect(3, 10, 9, skirt ? 14 : 11, c.robe);
    p.rect(3, 10, 9, 1, c.trim);
    p.rect(3, (skirt ? 23 : 20), 9, 1, c.trim);
    p.rect(10, 11, 2, skirt ? 12 : 9, mix(c.robe, '#000000', 0.25));
    p.rect(3, 15, 9, 1, mix(c.robe, '#000000', 0.3)); // Gürtel
    // Arme
    if (arms === 'up') {
      p.rect(1, 3, 2, 8, c.skin);
      p.rect(12, 3, 2, 8, c.skin);
      p.rect(1, 9, 2, 3, c.robe);
      p.rect(12, 9, 2, 3, c.robe);
    } else {
      p.rect(1, 11, 2, 7, c.skin);
      p.rect(12, 11, 2, 7, c.skin);
      p.rect(1, 10, 2, 3, c.robe);
      p.rect(12, 10, 2, 3, c.robe);
    }
    // Kopf
    p.rect(4, 2, 7, 8, c.skin);
    p.rect(4, 1, 7, 3, c.hair);
    p.rect(3, 2, 1, 4, c.hair);
    if (skirt) p.rect(10, 2, 2, 7, c.hair); // langes Haar
    p.px(6, 5, '#1c130d');
    p.px(9, 5, '#1c130d');
    p.rect(6, 7, 3, 1, '#a0503a'); // lacht
  };
}

// Musikant mit Leier
function drawMusician(p) {
  drawPerson(PEOPLE[2], 'down', false)(p);
  p.ellipse(11, 15, 3, 2.5, '#a8763e');
  p.line(9, 14, 8, 8, '#e9c25a');
  p.line(13, 14, 14, 8, '#e9c25a');
  p.line(8, 8, 14, 8, '#e9c25a');
  p.line(10, 9, 10, 14, '#f4ecd8');
  p.line(12, 9, 12, 14, '#f4ecd8');
}

// Laterne an der Schnur (5 × 7 fein)
function drawLantern(p) {
  p.rect(2, 0, 1, 1, '#3a2a2a');
  p.rect(1, 1, 3, 1, '#7a2a1a');
  p.rect(0, 2, 5, 4, '#ff9a40');
  p.rect(1, 3, 3, 2, '#ffe0a0');
  p.rect(1, 6, 3, 1, '#7a2a1a');
}

// Lorbeerzweig für die Schriftrolle (24 × 40 fein)
function drawLaurel(p) {
  for (let i = 0; i < 9; i++) {
    const y = 37 - i * 4;
    const x = 12 + Math.sin(i * 0.45) * 5 - i * 0.4;
    p.px(x, y, '#5a3a1e');
    p.px(x, y + 1, '#5a3a1e');
    p.ellipse(x - 4, y - 1, 3.2, 1.5, '#4e8a3e');
    p.ellipse(x + 4, y - 2, 3.2, 1.5, '#6aa84e');
    p.px(x - 5, y - 1, '#8ac86a');
    p.px(x + 5, y - 2, '#a8e088');
  }
  p.ellipse(10, 4, 2, 2, '#c83a2a'); // Beeren
  p.ellipse(15, 8, 1.6, 1.6, '#c83a2a');
}

export function createEndingTextures(scene) {
  makeTexture(scene, 'bg-fest', W, H, drawFest);
  PEOPLE.forEach((c, i) => {
    const skirt = i % 2 === 1;
    makeTexture(scene, `fest-person-${i}`, 14, 26, drawPerson(c, 'down', skirt), FINE);
    makeTexture(scene, `fest-person-${i}-up`, 14, 26, drawPerson(c, 'up', skirt), FINE);
  });
  makeTexture(scene, 'fest-musician', 16, 26, drawMusician, FINE);
  makeTexture(scene, 'fest-lantern', 5, 7, drawLantern, FINE);
  createLaurelTexture(scene);
}

// Nur der Lorbeerzweig (auch für die Begrüssung auf dem Titelbild)
export function createLaurelTexture(scene) {
  makeTexture(scene, 'fest-laurel', 24, 40, drawLaurel, FINE);
}
