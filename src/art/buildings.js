import { makeTexture, spriteFromRows, OUTLINE, lighten, darken, hash, fbm } from './pixel.js';

// Türme, Bauplätze, Bäume, Häuser und das Stadttor als Pixel-Kunst.
// Ansicht leicht schräg von oben: man sieht die Vorderseite und ein Stück vom Dach.

// Türme: 36 × 46 Kunst-Pixel. Der Boden-Mittelpunkt liegt bei (18, 40).
export const TOWER_W = 36;
export const TOWER_H = 46;
export const TOWER_GROUND_Y = 40;

const STONE = { light: '#d8d0bc', mid: '#b8ae98', dark: '#8a806c', mortar: '#6e6656', top: '#cfc6b0' };
const WOOD = { light: '#b07a44', mid: '#8a5a2e', dark: '#5e3c1e' };

// Runder Steinturm (Zylinder) mit Mauersteinen
function stoneCylinder(p, cx, top, bottom, rx, ry, col = STONE) {
  for (let x = -rx; x < rx; x++) {
    const t = (x + 0.5) / rx;
    const curve = Math.sqrt(Math.max(0, 1 - t * t)) * ry;
    const shade = t < -0.45 ? col.light : t < 0.35 ? col.mid : col.dark;
    const yStart = Math.floor(top + curve);
    const yEnd = Math.floor(bottom + curve);
    for (let y = yStart; y <= yEnd; y++) {
      const ry2 = y - yStart;
      const row = Math.floor(ry2 / 4);
      let c = shade;
      if (ry2 % 4 === 0) c = col.mortar;
      else if ((x + rx + (row % 2) * 3) % 6 === 0) c = col.mortar;
      p.px(cx + x, y, c);
    }
  }
  p.ellipse(cx, top, rx, ry, col.top);
}

// Zinnen auf einem runden Turm (vorne sichtbar)
function crenels(p, cx, top, rx, ry, col = STONE) {
  for (let x = -rx; x < rx - 1; x += 4) {
    const t = (x + 1) / rx;
    const curve = Math.sqrt(Math.max(0, 1 - t * t)) * ry;
    const y = Math.floor(top + curve) - 3;
    p.rect(cx + x, y, 2, 3, t < -0.4 ? col.light : t < 0.35 ? col.mid : col.dark);
  }
}

// Schräger Kasten: Vorderseite, Dach oben (nach hinten rechts versetzt) und rechte Seite
function skewBox(p, x, y, w, h, d, front, top, side) {
  p.rect(x, y, w, h, front);
  for (let i = 1; i <= d; i++) {
    const dx = Math.floor(i / 2);
    p.rect(x + dx, y - i, w, 1, top);
    p.rect(x + w + dx - 1, y - i + 1, 1, h, side);
  }
}

function archerTower(level) {
  return (p) => {
    const cx = 18;
    // Schatten am Boden
    p.ellipse(cx, 40, 15, 4, 'rgba(0,0,0,0.25)');
    if (level === 0) {
      // Hölzerner Wachturm auf vier Pfosten
      for (const x of [9, 26]) p.rect(x, 22, 2, 18, WOOD.dark);
      for (const x of [12, 23]) p.rect(x, 22, 2, 14, darken(WOOD.dark, 0.2));
      p.line(10, 25, 26, 36, WOOD.mid);
      p.line(26, 25, 10, 36, WOOD.mid);
      p.rect(5, 15, 27, 6, WOOD.light); // Plattform oben
      for (let x = 7; x < 32; x += 4) p.rect(x, 15, 1, 6, WOOD.mid);
      p.rect(5, 21, 27, 3, WOOD.dark); // Vorderkante
      for (let x = 6; x < 32; x += 5) p.rect(x, 11, 1, 5, WOOD.mid); // Geländer
      p.rect(5, 11, 27, 1, WOOD.light);
    } else if (level === 1) {
      // Steinsockel mit Holzplattform
      stoneCylinder(p, cx, 19, 36, 11, 4);
      p.ellipse(cx, 16, 14, 5, WOOD.dark);
      p.ellipse(cx, 15, 14, 5, WOOD.light);
      for (let x = -12; x < 14; x += 4) p.rect(cx + x, 12, 1, 7, WOOD.mid);
      for (let x = -13; x < 14; x += 5) p.rect(cx + x, 9, 1, 6, WOOD.dark);
      p.rect(cx - 13, 9, 27, 1, WOOD.light);
      p.rect(cx - 3, 28, 6, 8, '#3a2a1e'); // Tür
      p.rect(cx - 2, 27, 4, 1, '#3a2a1e');
    } else {
      // Hoher Steinturm mit Zinnen und blauer Fahne
      p.rect(cx + 9, 0, 1, 14, WOOD.dark);
      p.rect(cx + 10, 1, 6, 4, '#3d8bfd');
      p.rect(cx + 10, 5, 4, 1, '#3d8bfd');
      p.rect(cx + 10, 1, 6, 1, lighten('#3d8bfd', 0.3));
      stoneCylinder(p, cx, 13, 36, 13, 5);
      crenels(p, cx, 13, 13, 5);
      p.ellipse(cx, 13, 10, 3, darken(STONE.top, 0.15));
      p.rect(cx - 3, 28, 6, 8, '#3a2a1e');
      p.rect(cx - 2, 27, 4, 1, '#3a2a1e');
      p.rect(cx - 8, 20, 2, 4, '#2a1e14'); // Schiessscharten
      p.rect(cx + 6, 20, 2, 4, '#2a1e14');
      p.rect(cx - 6, 38, 12, 1, '#3d8bfd'); // blaues Band am Sockel
    }
  };
}

function templeTower(level) {
  return (p) => {
    const cx = 18;
    const white = '#f1ece0';
    const shade = '#cfc6b0';
    const dark = '#9a917c';
    const gold = '#e9c25a';
    p.ellipse(cx, 40, 16, 4, 'rgba(0,0,0,0.25)');

    const wide = level > 0;
    const left = wide ? 3 : 6;
    const right = wide ? 33 : 30;
    // Stufen
    p.rect(left, 35, right - left, 3, shade);
    p.rect(left, 38, right - left, 2, dark);
    p.rect(left + 2, 32, right - left - 4, 3, white);
    // Innenraum (Cella) mit blauer Flamme
    p.rect(left + 4, 18, right - left - 8, 14, '#4a4034');
    p.rect(cx - 2, 27, 4, 5, shade); // Altar
    p.ellipse(cx, 24, 2, 3, '#5b9bd8');
    p.ellipse(cx, 25, 1, 2, '#bfe6ff');
    // Säulen
    const cols = wide ? [left + 3, left + 10, right - 13, right - 6] : [left + 3, right - 6];
    for (const x of cols) {
      p.rect(x, 18, 3, 14, white);
      p.rect(x + 2, 18, 1, 14, shade);
      p.rect(x - 1, 31, 5, 1, shade);
      p.rect(x - 1, 17, 5, 1, shade);
    }
    // Gebälk und Giebel
    const roofCol = level === 2 ? gold : white;
    p.rect(left + 1, 14, right - left - 2, 3, roofCol);
    p.rect(left + 1, 16, right - left - 2, 1, level === 2 ? darken(gold, 0.25) : shade);
    const peak = wide ? 4 : 7;
    for (let y = peak; y < 14; y++) {
      const half = Math.floor(((y - peak + 1) / (14 - peak)) * ((right - left) / 2));
      p.rect(cx - half, y, half * 2, 1, roofCol);
    }
    // dunkles Giebelfeld
    for (let y = peak + 3; y < 13; y++) {
      const half = Math.floor(((y - peak - 2) / (14 - peak)) * ((right - left) / 2)) - 1;
      if (half > 0) p.rect(cx - half, y, half * 2, 1, level === 2 ? darken(gold, 0.35) : shade);
    }
    if (level === 2) {
      // Goldene Kugel auf dem Giebel und Fahnen
      p.ellipse(cx, peak - 2, 2, 2, gold);
      p.px(cx - 1, peak - 3, '#fff3c0');
      p.rect(left, 6, 1, 26, WOOD.dark);
      p.rect(left + 1, 7, 4, 6, '#3d8bfd');
      p.rect(right - 1, 6, 1, 26, WOOD.dark);
      p.rect(right - 5, 7, 4, 6, '#3d8bfd');
    }
  };
}

// Kaserne als flacher Übungsplatz (so stehen die Hopliten dahinter nie auf einem Dach).
// Stufe I: einfacher Platz mit Holzpfählen und Strohdach, II: Palisade, rotes Dach, Fahne,
// III: Steinmauer mit Bronzeschilden, goldverziertes Dach, zwei Fahnen.
function barracksTower(level) {
  const RED = '#c0392b';
  const GOLD = '#e9c25a';
  // Fahne an einem Mast; dir = -1 weht nach links (damit sie am rechten Rand nicht abgeschnitten wird)
  const flag = (p, x, top, dir = 1) => {
    const fx = dir > 0 ? x + 1 : x - 6;
    p.rect(x, top, 1, 34 - top, WOOD.dark);
    p.rect(fx, top + 1, 6, 4, RED);
    p.rect(dir > 0 ? fx : fx + 2, top + 5, 4, 1, RED);
    p.rect(fx, top + 1, 6, 1, lighten(RED, 0.3));
    if (level === 2) p.px(x, top - 1, GOLD);
  };
  const shield = (p, x, y) => {
    p.ellipse(x, y, 2.5, 2.5, '#c9a227');
    p.px(x - 1, y - 1, '#f0d77a');
    p.px(x, y, '#8a1a24');
  };
  return (p) => {
    p.ellipse(18, 40, 17, 4, 'rgba(0,0,0,0.25)');
    // Sandplatz
    p.ellipse(18, 33, 16, 7, '#d9c08a');
    p.ellipse(18, 32, 14, 5, '#e6d2a0');

    // Einfassung hinten
    if (level === 0) {
      // ein paar Holzpfähle mit Seil
      for (let x = 3; x < 34; x += 5) {
        const y = 27 + Math.round(Math.abs(x - 18) / 4);
        p.rect(x, y, 2, 5, WOOD.mid);
        p.rect(x + 1, y, 1, 5, WOOD.dark);
      }
      p.line(3, 29, 33, 29, '#c9b48a');
    } else if (level === 1) {
      // Palisade aus spitzen Pfählen
      for (let x = 2; x < 34; x += 2) {
        const y = 25 + Math.round(Math.abs(x - 18) / 4);
        p.rect(x, y, 2, 7, x % 4 ? WOOD.mid : WOOD.light);
        p.px(x, y - 1, WOOD.mid);
        p.rect(x + 1, y, 1, 7, WOOD.dark);
      }
      p.rect(2, 29, 32, 1, WOOD.dark);
    } else {
      // niedrige Steinmauer mit Bronzeschilden
      p.rect(2, 25, 32, 7, STONE.mid);
      p.rect(2, 24, 32, 2, STONE.top);
      p.rect(2, 25, 2, 7, STONE.light);
      p.rect(32, 25, 2, 7, STONE.dark);
      for (let y = 28; y < 32; y += 3) p.rect(2, y, 32, 1, STONE.mortar);
      for (let x = 4; x < 32; x += 4) p.rect(x, 22, 2, 2, STONE.top); // Zinnen
      shield(p, 18, 28);
      shield(p, 26, 28);
    }

    // Unterstand links: Schrägdach auf zwei Pfosten
    const roofA = level === 0 ? '#c9a24a' : RED; // Stroh oder rotes Tuch
    const roofB = level === 0 ? '#a8843a' : '#a8432e';
    p.rect(4, 26, 1, 9, WOOD.dark);
    p.rect(12, 28, 1, 7, WOOD.dark);
    for (let i = 0; i < 4; i++) p.rect(3 + i, 24 + i, 11, 1, i % 2 ? roofB : roofA);
    if (level === 2) p.rect(6, 28, 11, 1, GOLD); // goldene Borte
    p.rect(5, 30, 7, 5, '#4a3424');
    if (level >= 1) shield(p, 8, 32);

    // Waffenständer mit Speeren (mehr und schönere Speere bei höherer Stufe)
    const spears = [2, 4, 4][level];
    p.rect(16, 31, 2 * spears, 1, WOOD.dark);
    for (let i = 0; i < spears; i++) {
      const x = 17 + i * 2;
      p.rect(x, 22, 1, 13, WOOD.mid);
      p.rect(x, 20, 1, 2, level === 2 ? GOLD : '#cfd4dc');
    }

    // Strohpuppe zum Üben
    p.rect(29, 28, 1, 8, WOOD.dark);
    p.rect(26, 29, 7, 1, WOOD.mid);
    p.ellipse(29.5, 26, 2.5, 2.5, '#e2c35a');
    p.ellipse(29.5, 31, 2, 3, '#d4b24a');
    p.px(29, 31, RED);
    if (level === 2) p.rect(28, 23, 3, 1, '#9aa0a8'); // Helm auf der Puppe

    // Fahnen
    if (level >= 1) flag(p, 34, 14, -1);
    if (level === 2) flag(p, 1, 12);
  };
}

// Bauplatz: Kreis aus Feldsteinen um festgetretene Erde (Wahl «B», 07.12.).
// Fein gezeichnet (1 Kunst-Pixel = 1 Bildschirm-Pixel), 52 × 36, Mitte des Kreises bei (26, 16).
function drawSpot(p) {
  const cx = 26;
  const cy = 16;
  for (let y = 0; y < 36; y++) {
    for (let x = 0; x < 52; x++) {
      const dx = (x + 0.5 - cx) / 21;
      const dy = (y + 0.5 - cy) / 11.5;
      const d = dx * dx + dy * dy;
      if (d > 1) continue;
      let c = fbm(x / 6, y / 6, 11) < 0.5 ? '#a88a62' : '#b89a70';
      if (hash(x, y, 12) < 0.06) c = '#8e7250';
      else if (hash(x, y, 13) < 0.04) c = '#ccb088';
      if (d > 0.75 && hash(x, y, 14) < 0.35) c = '#5e8a36'; // Gras wächst am Rand hinein
      p.px(x, y, c);
    }
  }
  const stones = [];
  const n = 15;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.2;
    stones.push({ x: cx + Math.cos(a) * 22.5, y: cy + Math.sin(a) * 12.5, rx: 3.4 + hash(i, 1, 15) * 1.4, ry: 2.5 + hash(i, 2, 15) * 0.8 });
  }
  stones.sort((a, b) => a.y - b.y); // hintere Steine zuerst
  for (const s of stones) {
    p.ellipse(s.x + 0.6, s.y + 1.2, s.rx, s.ry, '#4a4438'); // Schatten
    p.ellipse(s.x, s.y, s.rx, s.ry, '#9a948a');
    p.ellipse(s.x - 0.6, s.y - 0.5, s.rx - 1, s.ry - 0.9, '#bab4a8');
    p.px(s.x - 1.5, s.y - 1.5, '#dcd6ca');
  }
}
// Fähnchen für den Sammelplatz der Hopliten
const FLAG_ROWS = ['wrrrr', 'wrrrrr', 'wrrrr', 'wrr', 'w', 'w', 'w', 'w', 'w', 'w'];
const FLAG_PAL = { w: '#5a3a1e', r: '#c0392b' };

// ---------- Landschaft ----------

function drawOlive(size) {
  return (p) => {
    const w = 26;
    const cx = w / 2;
    p.ellipse(cx, 25, 9 * size, 2.5, 'rgba(0,0,0,0.22)');
    // knorriger Stamm
    const trunk = '#6e5e4a';
    const trunkDark = '#4a3e30';
    p.rect(cx - 1, 15, 3, 10, trunk);
    p.rect(cx + 1, 17, 1, 8, trunkDark);
    p.rect(cx - 3, 23, 2, 2, trunk);
    p.rect(cx + 2, 23, 2, 2, trunkDark);
    p.line(cx, 16, cx - 4, 12, trunk);
    p.line(cx + 1, 16, cx + 5, 11, trunkDark);
    // silbergrüne Krone aus mehreren Büscheln
    const dark = '#55704a';
    const mid = '#7d9a6a';
    const light = '#a4bc8e';
    const blobs = [
      [cx - 5, 10, 6, 4],
      [cx + 5, 9, 6, 4],
      [cx, 6, 7, 5],
      [cx - 2, 12, 5, 3],
      [cx + 3, 12, 5, 3],
    ];
    for (const [x, y, rx, ry] of blobs) p.ellipse(x, y + 1, rx * size, ry * size, dark);
    for (const [x, y, rx, ry] of blobs) p.ellipse(x, y, rx * size - 1, ry * size - 1, mid);
    for (const [x, y, rx, ry] of blobs) p.ellipse(x - 1, y - 1, (rx * size) / 2, (ry * size) / 2, light);
    // Oliven
    for (let i = 0; i < 6; i++) {
      p.px(cx - 6 + Math.floor(hash(i, 3, 11) * 13), 5 + Math.floor(hash(i, 4, 11) * 8), '#2a2a3a');
    }
  };
}

function drawCypress(p) {
  p.ellipse(5, 29, 4, 1.5, 'rgba(0,0,0,0.22)');
  p.rect(4, 26, 2, 3, '#4a3e30');
  for (let y = 0; y < 27; y++) {
    const t = y / 27;
    const half = Math.max(1, Math.round(Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.95) * 4.5));
    p.rect(5 - half, y, half * 2, 1, '#2f5530');
    p.rect(5 - half, y, Math.max(1, half - 1), 1, '#3f6e3a');
    if (y % 4 === 1) p.px(5 - half + 1, y, '#5a8a4a');
  }
}

function drawBush(p) {
  p.ellipse(7, 8, 7, 2, 'rgba(0,0,0,0.2)');
  p.ellipse(7, 6, 7, 4, '#4f7a34');
  p.ellipse(6, 5, 5, 3, '#6f9c42');
  p.px(4, 4, '#9cc46a');
  p.px(9, 5, '#e8e0f0');
  p.px(6, 7, '#e8e0f0');
}

function drawRock(p) {
  p.ellipse(6, 7, 6, 2, 'rgba(0,0,0,0.2)');
  p.ellipse(6, 5, 6, 4, '#8a8476');
  p.ellipse(5, 4, 4, 3, '#aaa494');
  p.px(3, 3, '#cfc8b8');
}

// Weisses Haus (wie auf den griechischen Inseln)
function drawHouse(variant) {
  return (p) => {
    const white = '#f4f1ea';
    const shade = '#d4cfc4';
    const topc = '#e6e1d6';
    const blue = '#2f6fd8';
    p.ellipse(16, 31, 15, 3, 'rgba(0,0,0,0.22)');
    if (variant === 0) {
      skewBox(p, 3, 16, 22, 15, 8, white, topc, shade);
      p.rect(3, 16, 22, 1, shade);
      // blaue Kuppel
      p.ellipse(17, 8, 6, 5, blue);
      p.ellipse(16, 7, 3, 2, '#5a92ea');
      p.rect(11, 9, 12, 2, '#1f4fa8');
      p.rect(16, 1, 1, 3, '#e9c25a');
      p.rect(9, 22, 5, 9, blue); // Tür
      p.rect(18, 21, 4, 4, blue); // Fenster
    } else if (variant === 1) {
      skewBox(p, 4, 14, 18, 17, 6, white, topc, shade);
      p.rect(4, 14, 18, 1, shade);
      p.rect(8, 23, 4, 8, blue);
      p.rect(15, 19, 3, 3, blue);
      p.rect(15, 25, 3, 3, blue);
      // kleiner Anbau mit Ziegeldach
      skewBox(p, 22, 22, 7, 9, 3, white, '#c0603a', shade);
    } else {
      // Haus mit Ziegeldach
      skewBox(p, 3, 17, 22, 14, 7, white, '#c0603a', shade);
      for (let i = 1; i <= 7; i += 2) p.rect(3 + Math.floor(i / 2), 17 - i, 22, 1, '#d47a50');
      p.rect(3, 17, 23, 1, '#8a3a24');
      p.rect(12, 23, 5, 8, '#7a4a26');
      p.rect(5, 21, 4, 4, blue);
      p.rect(19, 21, 4, 4, blue);
    }
  };
}

// Stadttor: runder Torturm und Steinbogen über dem Weg
function drawGateTower(p) {
  p.ellipse(14, 54, 14, 4, 'rgba(0,0,0,0.25)');
  stoneCylinder(p, 14, 10, 50, 13, 5);
  crenels(p, 14, 10, 13, 5);
  p.ellipse(14, 10, 10, 3, darken(STONE.top, 0.15));
  p.rect(5, 22, 2, 5, '#2a1e14');
  p.rect(20, 22, 2, 5, '#2a1e14');
  p.rect(13, 0, 1, 10, WOOD.dark);
  p.rect(14, 1, 7, 4, '#3d8bfd');
  p.rect(14, 5, 5, 1, '#3d8bfd');
}

function drawGateArch(p) {
  // Torbogen von oben gesehen, quer über dem Weg (von Nord nach Süd).
  // Links die Vorderkante des Bogens (Keilsteine), oben der Wehrgang mit Zinnen.
  const h = 56;
  p.rect(6, 0, 16, h, STONE.top);
  // unregelmässige Pflastersteine auf dem Wehrgang
  for (let y = 0; y < h; y += 5) {
    const off = (y / 5) % 2 ? 0 : 3;
    p.rect(6, y, 16, 1, STONE.mid);
    for (let x = 6 + off; x < 22; x += 6) p.rect(x, y, 1, 5, STONE.mid);
  }
  // Keilsteine des Bogens (Vorderseite, schräg gesehen)
  for (let y = 0; y < h; y += 4) {
    const curve = Math.round(Math.sin((y / h) * Math.PI) * 3);
    p.rect(3 - curve, y, 3 + curve, 3, (y / 4) % 2 ? STONE.light : STONE.mid);
    p.rect(3 - curve, y + 3, 3 + curve, 1, STONE.mortar);
  }
  p.rect(0, h / 2 - 4, 6, 8, '#e9c25a'); // goldener Schlussstein in der Mitte
  p.rect(1, h / 2 - 3, 4, 6, '#c9a227');
  // Zinnen rechts (hinten)
  for (let y = 1; y < h - 1; y += 4) p.rect(22, y, 2, 2, STONE.dark);
}

export function createBuildingTextures(scene) {
  for (let level = 0; level < 3; level++) {
    makeTexture(scene, `tower-archer-${level}`, TOWER_W, TOWER_H, archerTower(level), { outline: OUTLINE });
    makeTexture(scene, `tower-temple-${level}`, TOWER_W, TOWER_H, templeTower(level), { outline: OUTLINE });
    makeTexture(scene, `tower-barracks-${level}`, TOWER_W, TOWER_H, barracksTower(level), { outline: OUTLINE });
  }
  makeTexture(scene, 'build-spot', 52, 36, drawSpot, { px: 1 });
  spriteFromRows(scene, 'rally-flag', FLAG_ROWS, FLAG_PAL);

  makeTexture(scene, 'deco-olive-0', 26, 27, drawOlive(1), { outline: OUTLINE });
  makeTexture(scene, 'deco-olive-1', 26, 27, drawOlive(0.8), { outline: OUTLINE });
  makeTexture(scene, 'deco-cypress', 10, 31, drawCypress, { outline: OUTLINE });
  makeTexture(scene, 'deco-bush', 14, 10, drawBush);
  makeTexture(scene, 'deco-rock', 12, 9, drawRock, { outline: OUTLINE });
  for (let v = 0; v < 3; v++) makeTexture(scene, `deco-house-${v}`, 34, 34, drawHouse(v), { outline: OUTLINE });
  makeTexture(scene, 'gate-tower', 28, 58, drawGateTower, { outline: OUTLINE });
  makeTexture(scene, 'gate-arch', 24, 56, drawGateArch, { outline: OUTLINE });
}
