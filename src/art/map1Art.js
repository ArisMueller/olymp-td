import { makeTexture, OUTLINE, hash, lighten, darken } from './pixel.js';

// Die Bilder für Karte 1 (Küstendorf) im Mittagslicht: Häuser, Bauernhöfe, Kuppel, Glockenturm,
// Windmühlen, Olivenbäume, Zypressen, Tiere, Mauertürme und Tor.
// Fein gezeichnet (1 Kunst-Pixel = 1 Bildschirm-Pixel), wie Karte 2.
// Licht kommt von links oben: Dächer sind am hellsten, die Front etwas dunkler, rechte Kanten im Schatten.

const FINE = { px: 1, outline: OUTLINE };

const WH = { hi: '#fdfcf8', top: '#f6f3ec', face: '#e8e4da', mid: '#d4cfc2', lo: '#b2ad9f', dk: '#868174' };
const BLUE = { hi: '#6aa4e8', mid: '#2f6fc0', lo: '#1f4f94', dk: '#163764' };
const TERRA = { hi: '#ea9a64', mid: '#cc6a3c', lo: '#a24e2c', dk: '#6e321e' };
const STONE = { hi: '#f4ead6', top: '#e2d6bc', mid: '#c8b898', lo: '#a49274', dk: '#76664e' };
const WOOD = { hi: '#b07a48', mid: '#8a5a32', lo: '#5e3a20' };
const DARK = '#24303e'; // Fensterglas / dunkle Öffnungen

// ---------- Häuser ----------

// Topf mit Blumen
function pot(p, x, y, flower) {
  p.rect(x, y, 3, 3, TERRA.mid);
  p.px(x, y, TERRA.hi);
  p.rect(x - 1, y - 2, 5, 2, '#3e7a30');
  p.px(x, y - 3, flower);
  p.px(x + 2, y - 2, flower);
  p.px(x - 1, y - 2, lighten(flower, 0.3));
}

// Fenster mit blauen Läden (w × h, Läden links und rechts)
function windowBlue(p, x, y, w = 4, h = 5) {
  p.rect(x - 2, y, 2, h, BLUE.mid);
  p.px(x - 2, y, BLUE.hi);
  p.rect(x + w, y, 2, h, BLUE.lo);
  p.rect(x, y, w, h, DARK);
  p.px(x, y, '#4a6078');
  p.rect(x, y + h, w, 1, WH.lo); // Fensterbank
}

// Tür (oben rund), Farbe c
function door(p, x, y, w, h, c) {
  p.rect(x, y + 1, w, h - 1, c.mid);
  p.rect(x + 1, y, w - 2, 1, c.mid);
  p.rect(x, y + 1, 1, h - 1, c.hi);
  p.rect(x + w - 1, y + 1, 1, h - 1, c.lo);
  p.px(x + w - 2, y + Math.floor(h / 2) + 1, '#f0c848'); // Türknauf
  p.rect(x - 1, y + h, w + 2, 1, WH.mid); // Schwelle
}

// Flaches Dach von oben (Kykladen-Haus): weiss mit Rand
function flatRoof(p, x, y, w, d) {
  p.rect(x, y, w, d, WH.top);
  p.rect(x, y, w, 1, WH.hi);
  p.rect(x, y, 1, d, WH.hi);
  p.rect(x + w - 1, y, 1, d, WH.mid);
  p.rect(x + 1, y + 1, w - 2, 1, WH.mid); // Brüstung innen (Schatten)
  p.rect(x + 1, y + 1, 1, d - 2, WH.mid);
}

// Ziegeldach von oben (schräg): Reihen aus roten Ziegeln
function tileRoof(p, x, y, w, d) {
  for (let yy = 0; yy < d; yy++) {
    const row = Math.floor(yy / 3);
    for (let xx = 0; xx < w; xx++) {
      let c = TERRA.mid;
      if (yy % 3 === 2) c = TERRA.lo; // Unterkante der Ziegelreihe
      else if ((xx + row * 2) % 5 === 0) c = TERRA.lo; // Fuge zwischen den Ziegeln
      else if (yy % 3 === 0) c = TERRA.hi;
      if (xx < 2) c = lighten(c, 0.12);
      if (xx > w - 3) c = darken(c, 0.15);
      if (hash(xx, yy, 301 + x) < 0.04) c = TERRA.dk;
      p.px(x + xx, y + yy, c);
    }
  }
  p.rect(x - 1, y + d, w + 2, 2, TERRA.dk); // Traufe wirft Schatten
  p.rect(x - 1, y + d, w + 2, 1, TERRA.lo);
}

// Weisse Hauswand (Front)
function facade(p, x, y, w, h) {
  p.rect(x, y, w, h, WH.face);
  p.rect(x, y, 2, h, WH.hi);
  p.rect(x + w - 3, y, 3, h, WH.mid);
  p.rect(x, y, w, 1, WH.lo); // Schatten unter der Dachkante
  p.rect(x, y + h - 2, w, 2, '#c8ccd0'); // grauer Sockel
  p.rect(x, y + h - 1, w, 1, '#a8acb0');
}

function chimney(p, x, y, h = 6) {
  p.rect(x, y, 4, h, WH.face);
  p.rect(x, y, 1, h, WH.hi);
  p.rect(x + 3, y, 1, h, WH.mid);
  p.rect(x, y, 4, 1, '#5a5650');
}

// Die Häuser: Masse, damit das Spiel weiss, wo der Kamin ist (für den Rauch)
// chimney = Kaminspitze relativ zur Bildmitte unten (Ursprung 0.5, 1)
export const HOUSE_SPECS = {
  'm1-house-0': { w: 40, h: 36, chimney: { x: 9, y: -33 } },
  'm1-house-1': { w: 48, h: 46, chimney: { x: -12, y: -44 } },
  'm1-house-2': { w: 40, h: 37, chimney: { x: 8, y: -35 } },
  'm1-house-3': { w: 28, h: 27, chimney: null },
  'm1-farm': { w: 66, h: 44, chimney: { x: 4, y: -42 } },
};

// Kykladen-Haus mit flachem Dach, blauer Tür, zwei Fenstern, Blumentöpfen und Kamin (40 × 36)
function drawHouse0(p) {
  chimney(p, 27, 1);
  flatRoof(p, 3, 6, 34, 11);
  p.rect(8, 9, 5, 3, TERRA.mid); // Tontöpfe auf dem Dach
  p.px(8, 9, TERRA.hi);
  facade(p, 3, 17, 34, 18);
  door(p, 17, 25, 6, 9, BLUE);
  windowBlue(p, 9, 21);
  windowBlue(p, 29, 21);
  pot(p, 10, 32, '#e0407a');
  pot(p, 27, 32, '#f06a3a');
  p.rect(37, 20, 2, 15, WH.lo); // Schattenseite
}

// Zweistöckiges Haus mit Treppe und Weinlaube (48 × 46)
function drawHouse1(p) {
  // oberes Stockwerk hinten links
  chimney(p, 10, 0);
  flatRoof(p, 4, 5, 22, 9);
  facade(p, 4, 14, 22, 12);
  windowBlue(p, 12, 17, 5, 5);
  // unteres Stockwerk (breiter), dessen Dach ist eine Terrasse vor dem oberen
  flatRoof(p, 2, 26, 44, 6);
  p.rect(28, 14, 18, 12, WH.top); // Terrasse rechts neben dem oberen Stock
  p.rect(28, 14, 18, 1, WH.hi);
  p.rect(45, 14, 1, 12, WH.mid);
  // Weinlaube aus Holz mit grünen Ranken auf der Terrasse
  for (const x of [30, 43]) p.rect(x, 9, 1, 8, WOOD.mid);
  p.rect(29, 8, 16, 2, WOOD.lo);
  for (let i = 0; i < 14; i++) p.px(30 + i, 7 + (i % 3 === 0 ? 0 : 1), i % 2 ? '#4a8a36' : '#6aaa44');
  p.px(33, 10, '#7a3a8a'); // Trauben
  p.px(38, 10, '#7a3a8a');
  facade(p, 2, 32, 44, 13);
  door(p, 9, 35, 6, 9, BLUE);
  windowBlue(p, 22, 36, 4, 4);
  windowBlue(p, 34, 36, 4, 4);
  // Treppe aussen hinauf zur Terrasse (rechts)
  for (let i = 0; i < 6; i++) {
    p.rect(40 - i * 2 + 6, 44 - i * 3 - 3, 6, 3, i % 2 ? WH.top : WH.hi);
    p.rect(40 - i * 2 + 6, 44 - i * 3 - 1, 6, 1, WH.lo);
  }
  pot(p, 4, 42, '#e0407a');
  pot(p, 18, 42, '#f0d040');
}

// Haus mit rotem Ziegeldach (40 × 37)
function drawHouse2(p) {
  chimney(p, 26, 0, 7);
  tileRoof(p, 3, 5, 34, 13);
  facade(p, 3, 19, 34, 17);
  door(p, 7, 26, 6, 9, { hi: '#5aa070', mid: '#2e7a4a', lo: '#1e5434' }); // grüne Tür
  windowBlue(p, 20, 23);
  windowBlue(p, 30, 23, 3, 5);
  pot(p, 16, 33, '#e0407a');
  // Bank vor dem Haus
  p.rect(20, 32, 9, 1, WOOD.mid);
  p.rect(21, 33, 1, 2, WOOD.lo);
  p.rect(27, 33, 1, 2, WOOD.lo);
}

// Kleines Würfelhaus mit runder blauer Tür (28 × 27)
function drawHouse3(p) {
  flatRoof(p, 2, 3, 24, 8);
  p.rect(18, 5, 4, 3, '#7aa0c8'); // blaue Wassertonne
  p.px(18, 5, '#a8c8e8');
  facade(p, 2, 11, 24, 15);
  door(p, 6, 16, 6, 9, BLUE);
  // Bogenfenster
  p.rect(16, 15, 5, 5, DARK);
  p.rect(17, 14, 3, 1, DARK);
  p.rect(16, 15, 5, 1, BLUE.mid);
  p.rect(16, 20, 5, 1, WH.lo);
  pot(p, 21, 23, '#f06a3a');
}

// Bauernhof: breites Haus mit Ziegeldach, Holzschuppen mit Heu, Hoftor (66 × 44)
function drawFarm(p) {
  // Schuppen links (Holz, offenes Dach mit Heu)
  for (let y = 18; y < 42; y++) for (let x = 2; x < 20; x++) p.px(x, y, x % 4 === 0 ? WOOD.lo : y < 22 ? WOOD.hi : WOOD.mid);
  p.rect(2, 14, 18, 5, '#c8a04a'); // Dach aus Stroh
  for (let x = 2; x < 20; x += 2) p.px(x, 14, '#e8c870');
  p.rect(2, 18, 18, 1, '#8a6a2a');
  p.rect(4, 28, 14, 14, '#2e2014'); // offen
  p.ellipse(10, 37, 6, 5, '#e0c060'); // Heu
  p.ellipse(9, 35, 3, 2.5, '#f4dc88');
  p.px(13, 39, '#b89040');
  // Haupthaus
  chimney(p, 35, 0, 8);
  tileRoof(p, 20, 7, 44, 15);
  facade(p, 20, 23, 44, 20);
  door(p, 37, 30, 8, 11, { hi: WOOD.hi, mid: WOOD.mid, lo: WOOD.lo });
  p.rect(38, 33, 6, 1, WOOD.lo);
  const shutter = { hi: '#6ab07a', mid: '#3a8a4e', lo: '#24603a' };
  for (const wx of [26, 53]) {
    p.rect(wx - 2, 27, 2, 6, shutter.mid);
    p.rect(wx + 4, 27, 2, 6, shutter.lo);
    p.rect(wx, 27, 4, 6, DARK);
    p.rect(wx, 33, 4, 1, WH.lo);
  }
  // Amphoren neben der Tür
  for (const ax of [48, 51]) {
    p.ellipse(ax, 38, 1.6, 2.6, TERRA.mid);
    p.px(ax - 1, 37, TERRA.hi);
    p.rect(ax - 1, 35, 2, 1, TERRA.lo);
  }
  pot(p, 31, 39, '#e0407a');
}

// Kuppel-Tempelchen des Dorfs: weiss mit blauer Kuppel und goldener Spitze (46 × 54)
function drawDome(p) {
  // Kuppel
  p.rect(22, 0, 2, 4, '#f0c848');
  p.px(22, 0, '#fff0a0');
  for (let y = 0; y < 14; y++) {
    const half = Math.sqrt(1 - ((13 - y) / 13) ** 2) * 13;
    for (let x = Math.floor(23 - half); x < Math.ceil(23 + half); x++) {
      const f = (x - (23 - half)) / (2 * half);
      let c = f < 0.25 ? BLUE.hi : f < 0.7 ? BLUE.mid : BLUE.lo;
      if (y > 11) c = BLUE.dk;
      if ((x - 23) % 5 === 0 && y > 2) c = darken(c, 0.15); // Rippen
      p.px(x, 4 + y, c);
    }
  }
  // Trommel unter der Kuppel mit kleinen Fenstern
  p.rect(10, 18, 26, 6, WH.face);
  p.rect(10, 18, 2, 6, WH.hi);
  p.rect(33, 18, 3, 6, WH.mid);
  for (const x of [14, 20, 26, 31]) p.rect(x, 19, 2, 4, BLUE.dk);
  // Dach des Hauptbaus
  flatRoof(p, 3, 24, 40, 6);
  // Front mit Bogentür und Rundfenster
  facade(p, 3, 30, 40, 23);
  p.ellipse(23, 35.5, 3, 3, BLUE.mid);
  p.ellipse(23, 35.5, 1.6, 1.6, '#a8d0f0');
  p.rect(19, 41, 8, 11, BLUE.mid);
  p.rect(20, 40, 6, 1, BLUE.mid);
  p.rect(19, 41, 1, 11, BLUE.hi);
  p.rect(26, 41, 1, 11, BLUE.lo);
  p.rect(18, 52, 10, 1, WH.mid);
  // Stufen
  p.rect(16, 53, 14, 1, WH.lo);
  pot(p, 8, 49, '#e0407a');
  pot(p, 36, 49, '#f0d040');
}

// Glockenturm: weisser Turm mit Bögen und einer Bronzeglocke (20 × 58)
function drawBellTower(p) {
  p.rect(9, 0, 2, 4, '#f0c848'); // Spitze
  // Haube
  for (let y = 0; y < 7; y++) p.rect(10 - (y + 2), 4 + y, (y + 2) * 2, 1, y < 5 ? BLUE.mid : BLUE.lo);
  p.rect(2, 11, 16, 2, WH.top);
  // Glockenstube mit Bogen
  facade(p, 3, 13, 14, 14);
  p.rect(6, 16, 8, 10, DARK);
  p.rect(7, 15, 6, 1, DARK);
  p.ellipse(10, 21, 2.6, 3, '#c89a3a'); // Glocke
  p.px(9, 19, '#f0d070');
  p.rect(9, 24, 2, 1, '#8a6a24');
  // Turmschaft
  p.rect(2, 27, 16, 2, WH.top);
  facade(p, 3, 29, 14, 28);
  p.rect(8, 36, 4, 6, DARK);
  p.rect(8, 36, 4, 1, BLUE.mid);
  p.rect(7, 48, 6, 8, BLUE.mid);
  p.rect(7, 48, 1, 8, BLUE.hi);
}

// ---------- Windmühle ----------

// Runde weisse Mühle mit Strohdach (24 × 46); die Flügel sind ein eigenes Bild, das sich dreht
function drawMill(p) {
  // Strohdach (Kegel)
  for (let y = 0; y < 11; y++) {
    const half = 2 + y * 1.05;
    for (let x = Math.floor(12 - half); x < Math.ceil(12 + half); x++) {
      const f = (x - (12 - half)) / (2 * half);
      let c = f < 0.3 ? '#e8c47a' : f < 0.75 ? '#c8a050' : '#9a7a3a';
      if ((x + y) % 3 === 0) c = darken(c, 0.12);
      p.px(x, y, c);
    }
  }
  p.rect(1, 11, 22, 1, '#7a5a2a');
  // runder Körper: links hell, rechts im Schatten
  for (let y = 12; y < 46; y++) {
    const half = 10 + (y - 12) * 0.03;
    for (let x = Math.floor(12 - half); x < Math.ceil(12 + half); x++) {
      const f = (x - (12 - half)) / (2 * half);
      let c = f < 0.22 ? WH.hi : f < 0.6 ? WH.face : f < 0.85 ? WH.mid : WH.lo;
      if (y > 43) c = '#b8bcc0';
      p.px(x, y, c);
    }
  }
  p.rect(1, 12, 22, 1, WH.lo);
  // Tür, Fenster
  door(p, 9, 34, 6, 10, WOOD);
  p.rect(14, 20, 3, 4, DARK);
  p.rect(6, 26, 3, 3, DARK);
  // Achse (die Flügel sitzen davor)
  p.ellipse(12, 9, 2, 2, WOOD.lo);
}

// Mühlenflügel (44 × 44, Mitte = Achse): 8 Speichen, 4 davon mit weissem Segeltuch.
// turn = wie weit gedreht (mehrere Bilder ergeben die Drehung)
const drawSails = (turn) => (p) => {
  const c = 22;
  const Q = Math.PI / 2;
  for (let y = 0; y < 44; y++) {
    for (let x = 0; x < 44; x++) {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const r = Math.hypot(dx, dy);
      if (r > 21.5 || r < 2) continue;
      const a = ((((Math.atan2(dy, dx) - turn) % Q) + Q) % Q); // Winkel innerhalb einer Viertelumdrehung
      const spoke = Math.min(r * Math.sin(a), r * Math.abs(Math.sin(a - Q / 2)), r * Math.cos(a));
      const side = r * Math.sin(a); // Abstand von der Speiche, an der das Segel hängt
      if (spoke < 0.75) p.px(x, y, r > 20 ? WOOD.lo : WOOD.mid);
      else if (r > 6 && side < Math.min(r * 0.45, 7.5)) {
        let c2 = Math.floor(r) % 4 === 0 ? WH.face : WH.hi;
        if (side > Math.min(r * 0.45, 7.5) - 1.2) c2 = WH.mid;
        p.px(x, y, c2);
      }
    }
  }
  p.ellipse(c, c, 2.5, 2.5, WOOD.lo);
  p.px(c - 1, c - 1, WOOD.hi);
};

// ---------- Bäume, Büsche, Felsen ----------

// Olivenbaum: knorriger Stamm, silbergrüne Krone aus Büscheln
function drawOlive(w, h, seed) {
  return (p) => {
    const cx = w / 2;
    // Stamm, gedreht
    for (let y = h - 11; y < h; y++) {
      const off = Math.round(Math.sin(y * 0.6 + seed) * 1);
      p.rect(cx - 2 + off, y, 4, 1, '#6a5240');
      p.px(cx - 2 + off, y, '#9a7a5e');
      p.px(cx + 1 + off, y, '#4a382c');
    }
    p.px(cx - 3, h - 1, '#5a4434');
    p.px(cx + 3, h - 1, '#5a4434');
    // Krone aus Blätterbüscheln
    const clumps = [];
    for (let i = 0; i < 9; i++) {
      const a = hash(i, seed, 310) * Math.PI * 2;
      const r = hash(i, seed, 311) * 0.8;
      clumps.push({ x: cx + Math.cos(a) * (w / 2 - 5) * r, y: (h - 10) / 2 + Math.sin(a) * ((h - 12) / 2 - 3) * r, r: 3.2 + hash(i, seed, 312) * 2 });
    }
    clumps.sort((a, b) => a.y - b.y);
    for (const k of clumps) {
      p.ellipse(k.x, k.y + 0.8, k.r, k.r * 0.8, '#3e5a30'); // Schatten unten
      p.ellipse(k.x - 0.3, k.y, k.r - 0.4, k.r * 0.75, '#6a8a4a');
      p.ellipse(k.x - k.r * 0.35, k.y - k.r * 0.3, k.r * 0.5, k.r * 0.35, '#a8bc86'); // silbriges Licht
    }
    for (let i = 0; i < 6; i++) p.px(cx - w / 3 + hash(i, seed, 313) * (w * 0.66), 3 + hash(i, seed, 314) * (h - 16), '#d0dcb4');
    for (let i = 0; i < 3; i++) p.px(cx - 4 + hash(i, seed, 315) * 8, 6 + hash(i, seed, 316) * (h - 20), '#2e3a26'); // Oliven
  };
}

function drawCypress(p) {
  for (let y = 0; y < 36; y++) {
    const half = Math.min(4.5, 1 + y * 0.35) * (y > 30 ? 0.8 : 1);
    for (let x = Math.floor(5 - half); x < Math.ceil(5 + half); x++) {
      const f = (x - (5 - half)) / (2 * half);
      let c = f < 0.3 ? '#3e7a3e' : f < 0.7 ? '#24562c' : '#163a20';
      if (hash(x, y, 320) < 0.12) c = '#2e6a34';
      p.px(x, y, c);
    }
  }
  p.rect(4, 36, 2, 3, '#5a4030');
}

function drawBush(p) {
  for (const [x, y, r] of [
    [4, 5, 3.5],
    [9, 4, 4],
    [13, 6, 3],
    [8, 7, 3.5],
  ]) {
    p.ellipse(x, y + 0.6, r, r * 0.8, '#2e5a26');
    p.ellipse(x - 0.4, y, r - 0.5, r * 0.7, '#4e8a36');
  }
  p.ellipse(6, 3, 2, 1.2, '#8ac05a');
  p.ellipse(11, 2.5, 1.6, 1, '#8ac05a');
  p.px(5, 5, '#e04050'); // Beeren
  p.px(12, 6, '#e04050');
}

function drawRock(w, h, seed) {
  return (p) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x + 0.5 - w / 2) / (w / 2);
        const dy = (y + 0.5 - h * 0.55) / (h * 0.5);
        if (dx * dx + dy * dy > 1 - hash(x >> 1, y >> 1, seed) * 0.25) continue;
        const lit = dx + dy * 1.2;
        let c = lit < -0.5 ? STONE.hi : lit < 0.1 ? STONE.mid : lit < 0.7 ? STONE.lo : STONE.dk;
        if (hash(x, y, seed + 1) < 0.08) c = STONE.dk;
        p.px(x, y, c);
      }
    }
  };
}

// Weicher Schatten am Boden (kühl und durchsichtig, Sonne hoch oben links)
function drawShadow(w, h) {
  return (p) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x + 0.5 - w / 2) / (w / 2);
        const dy = (y + 0.5 - h / 2) / (h / 2);
        const d = dx * dx + dy * dy;
        if (d > 1) continue;
        p.ctx.globalAlpha = d > 0.6 ? 0.2 : 0.3;
        p.px(x, y, '#0e2a16');
      }
    }
    p.ctx.globalAlpha = 1;
  };
}

// ---------- Tiere ----------

// Schaf (14 × 11): stehend oder grasend (Kopf unten)
function drawSheep(graze) {
  return (p) => {
    for (const x of [3, 5, 9, 11]) p.rect(x, 7, 1, 4, '#2a2420');
    for (const [x, y, r] of [
      [6, 5, 3.2],
      [9.5, 4.5, 3.2],
      [8, 6.5, 3.4],
      [11, 6, 2.6],
    ]) {
      p.ellipse(x, y + 0.5, r, r * 0.8, '#c8c2b4');
      p.ellipse(x - 0.4, y, r - 0.5, r * 0.7, '#f6f2e8');
    }
    p.px(6, 3, '#ffffff');
    p.px(9, 3, '#ffffff');
    if (graze) {
      p.rect(1, 7, 3, 3, '#2a2420');
      p.px(0, 9, '#2a2420');
      p.px(3, 6, '#f6f2e8');
    } else {
      p.rect(1, 3, 3, 4, '#2a2420');
      p.px(0, 5, '#2a2420');
      p.px(1, 4, '#d8d0c0'); // Auge
      p.px(3, 3, '#f6f2e8'); // Ohr
    }
  };
}

// Huhn (8 × 8): stehend oder pickend; weiss oder braun
function drawChicken(peck, brown) {
  const body = brown ? ['#c87a3a', '#9a5428'] : ['#fbfaf4', '#d0ccc0'];
  return (p) => {
    p.px(3, 7, '#e8a030');
    p.px(5, 7, '#e8a030');
    p.ellipse(4.5, 4.5, 3, 2.2, body[1]);
    p.ellipse(4.2, 4, 2.6, 1.8, body[0]);
    p.rect(6, 2, 2, 2, body[0]); // Schwanz
    if (peck) {
      p.rect(0, 5, 2, 2, body[0]);
      p.px(0, 7, '#e8a030');
      p.px(1, 4, '#e03030');
    } else {
      p.rect(1, 1, 2, 3, body[0]);
      p.px(0, 2, '#e8a030');
      p.px(1, 0, '#e03030');
      p.px(2, 0, '#e03030');
      p.px(1, 2, '#1a1010');
    }
  };
}

// Esel mit Karren voller Amphoren (40 × 20), frame = Beinstellung
function drawDonkeyCart(frame) {
  return (p) => {
    // Karren hinten (links)
    p.rect(2, 8, 18, 6, WOOD.mid);
    p.rect(2, 8, 18, 1, WOOD.hi);
    p.rect(2, 13, 18, 1, WOOD.lo);
    for (const ax of [5, 9, 13, 17]) {
      p.ellipse(ax, 6, 1.8, 2.6, TERRA.mid);
      p.px(ax - 1, 5, TERRA.hi);
      p.rect(ax - 1, 3, 2, 1, TERRA.lo);
    }
    p.ellipse(11, 15, 4, 4, WOOD.lo); // Rad
    p.ellipse(11, 15, 2.6, 2.6, WOOD.mid);
    p.line(11, 12, 11, 18, WOOD.lo);
    p.line(8, 15, 14, 15, WOOD.lo);
    p.line(19, 11, 26, 10, WOOD.lo); // Deichsel
    // Esel
    const s = frame ? 1 : -1;
    for (const [x, d] of [
      [26, s],
      [28, -s],
      [33, -s],
      [35, s],
    ])
      p.line(x, 13, x + d, 18, '#5a5450');
    p.ellipse(31, 11, 6, 3.5, '#8a847c');
    p.ellipse(30, 10, 4.5, 2, '#a8a29a');
    p.rect(35, 6, 3, 5, '#8a847c'); // Hals
    p.rect(36, 5, 4, 4, '#8a847c'); // Kopf
    p.rect(38, 7, 2, 2, '#d8d2c8'); // Maul
    p.rect(35, 2, 1, 4, '#6a6460'); // Ohren
    p.rect(37, 2, 1, 3, '#6a6460');
    p.px(37, 6, '#1a1010');
    p.line(25, 10, 24, 14, '#5a5450'); // Schwanz
  };
}

// ---------- Mauer: Türme und Tor ----------

// Mauerturm (32 × 64) aus hellem Kalkstein, mit blauem Banner (frame = Banner weht)
function drawWallTower(frame) {
  return (p) => {
    const top = 16;
    // Plattform von oben
    p.rect(1, top, 30, 8, STONE.top);
    p.rect(1, top, 30, 1, STONE.hi);
    // Zinnen
    for (let i = 0; i < 4; i++) {
      p.rect(1 + i * 8, top - 5, 6, 5, i === 0 ? STONE.hi : STONE.top);
      p.rect(1 + i * 8, top - 5, 6, 1, STONE.hi);
      p.rect(6 + i * 8, top - 4, 1, 4, STONE.lo);
    }
    // Front aus Quadern
    for (let y = top + 8; y < 64; y++) {
      for (let x = 2; x < 30; x++) {
        const row = Math.floor((y - top - 8) / 5);
        const off = (row % 2) * 4;
        const mortar = (y - top - 8) % 5 === 0 || (x + off) % 9 === 0;
        let c = hash(Math.floor((x + off) / 9), row, 330) < 0.5 ? STONE.mid : STONE.top;
        if (x < 5) c = STONE.hi;
        else if (x > 26) c = STONE.lo;
        if (mortar) c = STONE.lo;
        p.px(x, y, c);
      }
    }
    p.rect(1, top + 8, 30, 1, STONE.dk); // Kante unter der Plattform
    p.rect(14, top + 14, 3, 8, DARK); // Schiessscharte
    p.rect(13, top + 30, 5, 6, DARK);
    // Fahnenstange und Banner
    p.rect(16, 0, 1, top - 5, WOOD.lo);
    const wave = frame ? 1 : 0;
    for (let y = 0; y < 8; y++) {
      const len = 10 - Math.floor(y / 3);
      for (let x = 0; x < len; x++) {
        const dy = Math.round(Math.sin((x + wave * 2) * 0.8) * 0.8);
        p.px(17 + x, 1 + y + dy, x < 2 ? BLUE.hi : y > 5 ? BLUE.lo : BLUE.mid);
      }
    }
    p.px(20, 4, '#f4f0e0'); // weisse Welle als Zeichen
    p.px(21, 3, '#f4f0e0');
    p.px(22, 4, '#f4f0e0');
  };
}

// Torhaus über dem Weg (32 × 74), von oben gesehen: Wehrgang mit Zinnen zur Feldseite (links),
// unten die Südwand. Die Gegner laufen darunter hindurch.
function drawGate(p) {
  for (let y = 0; y < 62; y++) {
    for (let x = 7; x < 32; x++) {
      let c = y % 8 === 0 ? STONE.mid : hash(x >> 2, y >> 3, 350) < 0.35 ? STONE.mid : STONE.top;
      if (x < 9) c = STONE.hi;
      else if (x > 29) c = STONE.lo;
      p.px(x, y, c);
    }
  }
  p.rect(7, 0, 25, 1, STONE.hi);
  // Zinnen zur Feldseite
  for (let y = 0; y < 62; y += 10) {
    p.rect(0, y, 7, 7, STONE.hi);
    p.rect(0, y, 7, 1, '#fffaf0');
    p.rect(0, y + 6, 7, 1, STONE.lo);
    p.rect(7, y + 7, 3, 2, STONE.mid); // Schatten der Zinne
  }
  for (let y = 7; y < 62; y += 10) p.rect(0, y, 7, 3, STONE.mid);
  // Wappenstein mit blauer Welle
  p.rect(14, 26, 12, 10, STONE.hi);
  p.rect(15, 27, 10, 8, BLUE.mid);
  for (let x = 0; x < 8; x++) p.px(16 + x, 31 + Math.round(Math.sin(x * 1.2)), '#f4f0e0');
  // Südwand aus Quadern
  for (let y = 62; y < 74; y++) {
    for (let x = 0; x < 32; x++) {
      const row = Math.floor((y - 62) / 4);
      const mortar = (y - 62) % 4 === 0 || (x + (row % 2) * 4) % 8 === 0;
      p.px(x, y, mortar ? STONE.lo : x < 3 ? STONE.top : STONE.mid);
    }
  }
  p.rect(0, 62, 32, 1, STONE.dk);
  p.rect(14, 66, 3, 6, DARK); // Schiessscharte
}
// ---------- Meer ----------

function drawFoam(p) {
  for (let x = 0; x < 14; x++) {
    const y = 2 + Math.round(Math.sin(x * 0.9) * 1);
    p.px(x, y, '#ffffff');
    if (x % 3 !== 1) p.px(x, y + 1, '#d8f0f4');
  }
  p.px(3, 0, '#ffffff');
  p.px(9, 1, '#ffffff');
}

function drawGlint(p) {
  p.rect(0, 1, 5, 1, '#ffffff');
  p.px(2, 0, '#e8f8ff');
}

// ---------- alle Bilder erstellen ----------

export function createMap1Textures(scene) {
  if (scene.textures.exists('m1-house-0')) return;
  makeTexture(scene, 'm1-house-0', 40, 36, drawHouse0, FINE);
  makeTexture(scene, 'm1-house-1', 48, 46, drawHouse1, FINE);
  makeTexture(scene, 'm1-house-2', 40, 37, drawHouse2, FINE);
  makeTexture(scene, 'm1-house-3', 28, 27, drawHouse3, FINE);
  makeTexture(scene, 'm1-farm', 66, 44, drawFarm, FINE);
  makeTexture(scene, 'm1-dome', 46, 54, drawDome, FINE);
  makeTexture(scene, 'm1-belltower', 20, 58, drawBellTower, FINE);
  makeTexture(scene, 'm1-mill', 24, 46, drawMill, FINE);
  for (let f = 0; f < 8; f++) makeTexture(scene, `m1-sails-${f}`, 44, 44, drawSails((f * Math.PI) / 16), FINE);
  makeTexture(scene, 'm1-olive-0', 28, 28, drawOlive(28, 28, 1), FINE);
  makeTexture(scene, 'm1-olive-1', 24, 25, drawOlive(24, 25, 2), FINE);
  makeTexture(scene, 'm1-olive-2', 30, 30, drawOlive(30, 30, 3), FINE);
  makeTexture(scene, 'm1-cypress', 10, 39, drawCypress, FINE);
  makeTexture(scene, 'm1-bush', 17, 11, drawBush, FINE);
  makeTexture(scene, 'm1-rock-0', 14, 10, drawRock(14, 10, 340), FINE);
  makeTexture(scene, 'm1-rock-1', 22, 14, drawRock(22, 14, 341), FINE);
  makeTexture(scene, 'm1-shadow', 30, 10, drawShadow(30, 10), { px: 1 });
  makeTexture(scene, 'm1-shadow-big', 70, 18, drawShadow(70, 18), { px: 1 });
  makeTexture(scene, 'm1-sheep-0', 14, 11, drawSheep(false), FINE);
  makeTexture(scene, 'm1-sheep-1', 14, 11, drawSheep(true), FINE);
  for (const brown of [0, 1]) {
    makeTexture(scene, `m1-hen-${brown}-0`, 8, 8, drawChicken(false, brown), FINE);
    makeTexture(scene, `m1-hen-${brown}-1`, 8, 8, drawChicken(true, brown), FINE);
  }
  makeTexture(scene, 'm1-cart-0', 41, 20, drawDonkeyCart(0), FINE);
  makeTexture(scene, 'm1-cart-1', 41, 20, drawDonkeyCart(1), FINE);
  makeTexture(scene, 'm1-tower-0', 32, 64, drawWallTower(0), FINE);
  makeTexture(scene, 'm1-tower-1', 32, 64, drawWallTower(1), FINE);
  makeTexture(scene, 'm1-gate', 32, 74, drawGate, FINE);
  makeTexture(scene, 'm1-foam', 14, 5, drawFoam, { px: 1 });
  makeTexture(scene, 'm1-glint', 5, 2, drawGlint, { px: 1 });
}
