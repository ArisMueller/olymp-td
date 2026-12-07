import { makeTexture, OUTLINE, hash } from './pixel.js';

// Die Bilder für Karte 2 (Bergpass): Tempel, Kiefern, Ruinen, Ziegen, Adlerhorst, Tor.
// Fein gezeichnet (1 Kunst-Pixel = 1 Bildschirm-Pixel), wie die Figuren.
// Licht im Abendrot: kommt von links oben, warm-orange; Schatten sind violett.

const FINE = { px: 1, outline: OUTLINE };

// ---------- Kiefern ----------

// Eine Bergkiefer: Stufen aus Ästen, links von der Abendsonne angeleuchtet
function drawPine(w, h, tiers, seed) {
  return (p) => {
    const cx = w / 2;
    // Stamm
    p.rect(cx - 1, h - 9, 3, 9, '#5a3424');
    p.rect(cx - 1, h - 9, 1, 9, '#8a5236');
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1); // 0 = oben, 1 = unten
      const top = 1 + i * ((h - 13) / tiers);
      const tierH = (h - 10) / tiers + 4;
      const half = 2 + t * (w / 2 - 2);
      for (let y = 0; y < tierH; y++) {
        const k = y / tierH;
        const rx = half * (0.25 + 0.75 * k);
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const fx = (x - cx) / Math.max(1, rx); // -1 links … 1 rechts
          // ausgefranster Rand
          if (Math.abs(fx) > 0.82 && hash(x, Math.floor(top + y), seed) < 0.45) continue;
          let c = '#22402e';
          if (fx < -0.45) c = '#3c6a40';
          else if (fx < 0) c = '#2c5236';
          else if (fx > 0.55) c = '#18301f';
          if (k > 0.8) c = '#16281c'; // Schatten unter der Stufe
          if (fx < -0.62 && k < 0.85 && hash(x, Math.floor(top + y), seed + 1) < 0.5) c = '#9a8a48'; // Abendlicht
          if (fx < -0.8 && k < 0.7) c = '#d0a45a';
          p.px(x, top + y, c);
        }
      }
    }
    // Spitze
    p.px(cx, 0, '#3c6a40');
  };
}

// Weicher Schatten am Boden (violett, durchsichtig), lang nach rechts unten
function drawShadow(w, h) {
  return (p) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x + 0.5 - w / 2) / (w / 2);
        const dy = (y + 0.5 - h / 2) / (h / 2);
        const d = dx * dx + dy * dy;
        if (d > 1) continue;
        p.ctx.globalAlpha = d > 0.6 ? 0.22 : 0.34;
        p.px(x, y, '#1e0f2a');
      }
    }
    p.ctx.globalAlpha = 1;
  };
}

// ---------- Medusas Tempel ----------

const MARBLE_HI = '#f4e6d2';
const MARBLE = '#dccbb6';
const MARBLE_MID = '#bba893';
const MARBLE_LO = '#8c7872';
const MARBLE_DARK = '#5e4a52';
const BRONZE_HI = '#7ab07a';
const BRONZE = '#3f7d3a';
const BRONZE_LO = '#2a5430';
const GLOW = '#d8ff5a';

function drawColumn(p, x, top, bottom, broken = 0) {
  // Säule mit Rillen: links hell (Abendsonne), rechts im Schatten
  const t = top + broken;
  p.rect(x, t, 8, bottom - t, MARBLE);
  p.rect(x, t, 2, bottom - t, MARBLE_HI);
  p.rect(x + 5, t, 1, bottom - t, MARBLE_MID);
  p.rect(x + 6, t, 2, bottom - t, MARBLE_LO);
  for (let y = t; y < bottom; y += 1) if (hash(x, y, 71) < 0.08) p.px(x + 3, y, MARBLE_MID); // Rillen
  if (!broken) {
    // Kapitell
    p.rect(x - 2, top - 3, 12, 3, MARBLE_HI);
    p.rect(x - 2, top - 1, 12, 1, MARBLE_MID);
  } else {
    // abgebrochen: zackige Kante
    for (let i = 0; i < 8; i++) p.rect(x + i, t - (hash(i, x, 72) * 3) | 0, 1, 3, i < 3 ? MARBLE_HI : MARBLE_MID);
  }
  // Basis
  p.rect(x - 1, bottom - 2, 10, 2, MARBLE_MID);
}

function drawTemple(p) {
  const W = 128;
  // Innenraum (dunkel, grünes Leuchten in der Mitte)
  p.rect(14, 34, 100, 54, '#241620');
  p.ellipse(64, 66, 22, 16, '#2c3a26');
  p.ellipse(64, 68, 12, 9, '#3e5a2c');
  // Altar mit grünem Feuer
  p.rect(56, 70, 16, 12, MARBLE_LO);
  p.rect(56, 70, 16, 2, MARBLE_MID);
  p.ellipse(64, 66, 5, 5, '#7ad040');
  p.ellipse(64, 67, 3, 3, GLOW);

  // Stufen unten (Stylobat), drei Stufen
  const steps = [
    { y: 86, x: 6, w: 116 },
    { y: 91, x: 3, w: 122 },
    { y: 96, x: 0, w: 128 },
  ];
  for (const s of steps) {
    p.rect(s.x, s.y, s.w, 5, MARBLE_MID);
    p.rect(s.x, s.y, s.w, 1, MARBLE_HI);
    p.rect(s.x, s.y + 4, s.w, 1, MARBLE_LO);
    for (let x = s.x + 6; x < s.x + s.w; x += 12 + ((hash(x, s.y, 73) * 6) | 0)) p.rect(x, s.y + 1, 1, 3, MARBLE_LO); // Fugen
  }
  // Risse in den Stufen
  p.line(30, 92, 36, 100, MARBLE_DARK);
  p.line(96, 87, 92, 95, MARBLE_DARK);

  // Säulen (eine abgebrochen)
  const cols = [10, 28, 46, 74, 92, 110];
  cols.forEach((x, i) => drawColumn(p, x, 36, 86, i === 4 ? 14 : 0));

  // Gebälk mit Schlangen-Fries
  p.rect(4, 26, W - 8, 9, MARBLE);
  p.rect(4, 26, W - 8, 2, MARBLE_HI);
  p.rect(4, 33, W - 8, 2, MARBLE_LO);
  for (let x = 6; x < W - 6; x++) {
    const y = 30 + Math.round(Math.sin(x * 0.45) * 1.6);
    p.px(x, y, BRONZE);
    if (x % 9 === 0) p.px(x, y - 1, BRONZE_HI); // Schlangenköpfe
  }
  // ein Stück vom Gebälk ist abgebrochen (über der kaputten Säule)
  p.rect(88, 33, 14, 3, '#241620');

  // Giebel (Dreieck) mit grünem Bronze-Rand
  for (let y = 0; y < 20; y++) {
    const half = (y / 20) * (W / 2 - 2);
    p.rect(W / 2 - half, 6 + y, half * 2, 1, y < 2 ? BRONZE_HI : MARBLE_MID);
    // Rand links und rechts
    p.rect(W / 2 - half - 2, 6 + y, 3, 1, BRONZE);
    p.rect(W / 2 + half - 1, 6 + y, 3, 1, BRONZE_LO);
  }
  p.rect(2, 25, W - 4, 2, BRONZE);
  p.rect(2, 25, W - 4, 1, BRONZE_HI);
  // Gorgonenhaupt im Giebel: Gesicht, Schlangenhaar, leuchtende Augen
  p.ellipse(64, 17, 6, 5, MARBLE_HI);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    const r = 7 + (i % 2);
    p.line(64 + Math.cos(a) * 5, 17 + Math.sin(a) * 4, 64 + Math.cos(a) * r, 17 + Math.sin(a) * (r - 1), BRONZE);
  }
  p.px(61, 16, GLOW);
  p.px(66, 16, GLOW);
  p.rect(62, 20, 4, 1, MARBLE_DARK);
  // Akroterien (Zierde oben und an den Ecken)
  p.rect(62, 2, 4, 4, BRONZE);
  p.px(63, 1, BRONZE_HI);
  p.rect(2, 21, 4, 4, BRONZE);
  p.rect(W - 6, 21, 4, 4, BRONZE_LO);

  // Efeu, das über die Säulen wächst
  const ivy = [
    [12, 37, 14],
    [30, 37, 22],
    [93, 50, 10],
    [111, 37, 26],
  ];
  for (const [x, y, len] of ivy) {
    for (let i = 0; i < len; i++) {
      const xx = x + Math.round(Math.sin((y + i) * 0.7) * 1.5);
      p.px(xx, y + i, i % 3 === 0 ? '#5a8a34' : '#2e5a26');
    }
  }
  // Trümmer auf den Stufen
  p.rect(98, 83, 5, 3, MARBLE_MID);
  p.rect(98, 83, 5, 1, MARBLE_HI);
  p.rect(104, 85, 3, 2, MARBLE_LO);
}

// Bronzene Feuerschale auf drei Beinen (das grüne Feuer kommt als Effekt dazu)
function drawBrazier(p) {
  p.line(2, 13, 5, 6, '#6a4a2a');
  p.line(9, 13, 6, 6, '#6a4a2a');
  p.line(5, 13, 5, 6, '#8a6234');
  p.ellipse(5.5, 5, 5, 2.5, '#8a6234');
  p.rect(1, 3, 10, 2, '#c08a44');
  p.rect(2, 2, 8, 1, '#3e5a2c');
}

// ---------- Ruinen ----------

function drawStump(h) {
  return (p) => {
    // abgebrochene Säule
    p.rect(2, 4, 10, h - 6, MARBLE);
    p.rect(2, 4, 3, h - 6, MARBLE_HI);
    p.rect(9, 4, 3, h - 6, MARBLE_LO);
    for (let i = 0; i < 10; i++) p.rect(2 + i, 2 + ((hash(i, h, 74) * 3) | 0), 1, 3, i < 4 ? MARBLE_HI : MARBLE_MID);
    p.rect(0, h - 3, 14, 3, MARBLE_MID);
    p.rect(0, h - 3, 14, 1, MARBLE_HI);
    p.px(6, 8, MARBLE_DARK);
    p.line(7, 9, 8, 13, MARBLE_DARK); // Riss
    p.px(3, h - 5, '#5a8a34'); // Moos
    p.px(4, h - 4, '#2e5a26');
  };
}

// Umgefallene Säule: Trommeln liegen auseinander
function drawFallen(p) {
  const drums = [
    { x: 0, w: 11 },
    { x: 12, w: 12 },
    { x: 26, w: 10 },
  ];
  for (const d of drums) {
    p.rect(d.x, 3, d.w, 9, MARBLE);
    p.rect(d.x, 3, d.w, 2, MARBLE_HI);
    p.rect(d.x, 10, d.w, 2, MARBLE_LO);
    for (let x = d.x + 2; x < d.x + d.w; x += 3) p.rect(x, 5, 1, 5, MARBLE_MID); // Rillen
    p.ellipse(d.x + d.w - 0.5, 7.5, 1.5, 4.5, MARBLE_MID); // Bruchfläche
  }
  // Kapitell am Ende
  p.rect(36, 1, 4, 13, MARBLE_HI);
  p.rect(38, 1, 2, 13, MARBLE_MID);
  p.px(18, 12, '#5a8a34');
  p.px(19, 12, '#2e5a26');
}

function drawCapital(p) {
  p.rect(0, 4, 18, 4, MARBLE_MID);
  p.rect(0, 4, 18, 1, MARBLE_HI);
  p.rect(3, 1, 12, 3, MARBLE);
  p.rect(3, 1, 12, 1, MARBLE_HI);
  p.ellipse(2, 6, 2, 2, MARBLE); // Schnecken (Voluten)
  p.ellipse(16, 6, 2, 2, MARBLE_LO);
  p.px(9, 6, MARBLE_DARK);
}

function drawWallRuin(p) {
  // Mauerreste aus grossen Blöcken
  const blocks = [
    [0, 12, 12, 8],
    [12, 12, 12, 8],
    [24, 14, 10, 6],
    [2, 5, 11, 7],
    [13, 7, 9, 5],
    [4, 0, 8, 5],
  ];
  for (const [x, y, w, h] of blocks) {
    p.rect(x, y, w, h, '#b09884');
    p.rect(x, y, w, 1, '#e0c8aa');
    p.rect(x, y, 1, h, '#d0b496');
    p.rect(x + w - 1, y + 1, 1, h - 1, '#7a6260');
  }
  p.px(15, 19, '#5a8a34');
  p.px(26, 19, '#2e5a26');
  p.px(27, 18, '#5a8a34');
}

// ---------- Felsen und Büsche ----------

function drawBoulder(w, h, seed) {
  return (p) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x + 0.5 - w / 2) / (w / 2);
        const dy = (y + 0.5 - h * 0.55) / (h * 0.55);
        const bump = (hash(x >> 1, y >> 1, seed) - 0.5) * 0.25;
        if (dx * dx + dy * dy > 1 + bump || y > h - 1) continue;
        const light = -dx * 0.6 - dy * 0.8 + (hash(x, y, seed + 1) - 0.5) * 0.3;
        const c = light > 0.75 ? '#f0b070' : light > 0.35 ? '#c88458' : light > -0.1 ? '#9a6048' : light > -0.5 ? '#6e4040' : '#4a2c36';
        p.px(x, y, c);
      }
    }
  };
}

function drawShrub(p) {
  const dots = [
    [3, 5, 3],
    [7, 3, 3.5],
    [11, 5, 3],
    [7, 7, 3],
  ];
  for (const [x, y, r] of dots) p.ellipse(x, y, r, r * 0.8, '#4a5a2e');
  p.ellipse(5, 3.5, 2, 1.5, '#8a8a42');
  p.ellipse(9, 2.5, 1.5, 1, '#c09a52');
  p.px(12, 7, '#2e3a22');
  p.px(10, 8, '#2e3a22');
}

// ---------- Ziegen ----------

// Ziege (16 × 13), pose: 'stand' oder 'graze' (Kopf unten)
function drawGoat(coat, pose) {
  const [hi, mid, lo] = coat;
  return (p) => {
    // Beine
    for (const x of [4, 6, 11, 13]) p.rect(x, 9, 1, 4, lo);
    p.px(4, 12, '#2a1a14');
    p.px(13, 12, '#2a1a14');
    // Körper
    p.ellipse(9, 7.5, 5.5, 3, mid);
    p.rect(5, 5, 8, 2, hi);
    p.px(15, 6, mid); // Schwänzchen
    p.px(15, 5, hi);
    if (pose === 'graze') {
      // Hals nach unten, Maul am Boden
      p.rect(2, 7, 3, 3, mid);
      p.rect(1, 9, 3, 3, mid);
      p.px(1, 9, hi);
      p.px(0, 11, '#2a1a14');
      p.line(3, 8, 5, 6, lo); // Horn
      p.px(2, 12, '#e8e0d0'); // Bart
    } else {
      // Kopf oben, Hörner nach hinten gebogen
      p.rect(3, 3, 3, 4, mid);
      p.rect(1, 3, 3, 3, mid);
      p.px(1, 3, hi);
      p.px(2, 3, hi);
      p.px(0, 5, '#2a1a14');
      p.px(2, 4, '#1a1010'); // Auge
      p.line(4, 2, 6, 0, '#8a7a62');
      p.px(7, 1, '#8a7a62');
      p.px(1, 6, '#e8e0d0'); // Bart
      p.px(1, 7, '#e8e0d0');
    }
  };
}

const GOAT_COATS = [
  ['#f4ece0', '#d8ccbc', '#9a8a7a'], // weiss
  ['#a8744a', '#7a4e30', '#4a2e1e'], // braun
  ['#5a4a46', '#3a2e2e', '#22191a'], // schwarz
];

// ---------- Adlerhorst ----------

function drawNest(p) {
  // Zerklüftete Felsnadel mit Nest aus Ästen
  for (let y = 9; y < 30; y++) {
    const k = (y - 9) / 21;
    const left = 14 - (5 + k * 9) - Math.round(Math.sin(y * 0.9) * 1.5 + (hash(0, y >> 1, 88) - 0.5) * 2);
    const right = 14 + (4 + k * 8) + Math.round(Math.cos(y * 0.7) * 1.5 + (hash(1, y >> 1, 88) - 0.5) * 2);
    for (let x = left; x <= right; x++) {
      const f = (x - left) / (right - left); // 0 links … 1 rechts
      let c = f < 0.18 ? '#eaa46a' : f < 0.45 ? '#b8744e' : f < 0.75 ? '#7c4842' : '#4e2e38';
      if (hash(x, y, 89) < 0.08) c = '#3a2230'; // Risse
      if ((y + (x >> 2)) % 6 === 0 && f > 0.2) c = '#603439'; // Kanten
      p.px(x, y, c);
    }
  }
  // weisse Spuren (der Adler wohnt schon lange hier)
  p.px(9, 14, '#f0e8dc');
  p.px(10, 17, '#f0e8dc');
  p.px(19, 15, '#d8d0c4');
  p.ellipse(14, 9, 10, 3.5, '#5a3a22');
  for (let i = 0; i < 16; i++) {
    const x = 4 + i * 1.3;
    p.line(x, 7 + (i % 3), x + 3, 9 + ((i + 1) % 3), i % 2 ? '#8a6a3e' : '#6a4a2a');
  }
  p.ellipse(14, 8, 7, 2, '#2a1a14');
}

// Sitzender Adler (14 × 16)
function drawEagleSit(p) {
  p.ellipse(7, 9, 4.5, 5.5, '#5a3a22'); // Körper
  p.ellipse(5.5, 8, 2.5, 4, '#7a5030'); // Flügel hell (Licht von links)
  p.rect(8, 11, 3, 4, '#3a2416');
  p.ellipse(7, 3.5, 3, 3, '#f0e8d8'); // weisser Kopf
  p.px(5, 3, '#1a1010');
  p.rect(3, 4, 2, 1, '#e8b030'); // Schnabel
  p.px(3, 5, '#e8b030');
  p.rect(5, 14, 1, 2, '#e8b030'); // Füsse
  p.rect(8, 14, 1, 2, '#e8b030');
}

// ---------- Tor und Mauer ----------

// Torturm (36 × 78) mit blauem Banner (frame 0/1 = Banner weht)
function drawGateTower(frame) {
  return (p) => {
    const top = 14;
    // Turm aus Bruchstein
    for (let y = top; y < 78; y++) {
      for (let x = 2; x < 34; x++) {
        const row = Math.floor((y - top) / 6);
        const brick = Math.floor((x + (row % 2) * 5) / 10);
        const mortar = (y - top) % 6 === 0 || (x + (row % 2) * 5) % 10 === 0;
        let c = hash(brick, row, 75) < 0.5 ? '#bca690' : '#ad967e';
        if (x < 7) c = '#e0c8a6'; // Abendlicht links
        else if (x > 28) c = '#7a6266';
        if (mortar) c = x < 7 ? '#b89c80' : '#6e5a58';
        p.px(x, y, c);
      }
    }
    // Zinnen
    for (let i = 0; i < 4; i++) {
      p.rect(2 + i * 9, top - 6, 6, 6, i === 0 ? '#e0c8a6' : '#bca690');
      p.rect(2 + i * 9, top - 6, 6, 1, '#f4e0c0');
    }
    p.rect(1, top, 34, 3, '#9a8270');
    p.rect(1, top, 34, 1, '#f0dcbc');
    // Schiessscharte und Fenster
    p.rect(16, 28, 3, 9, '#241a1e');
    p.rect(15, 48, 5, 7, '#241a1e');
    p.px(16, 48, '#ffcf6a'); // Licht im Fenster
    p.px(17, 49, '#e8963a');
    // Fahnenstange und Banner (blau mit goldenem Ziegenkopf-Zeichen)
    p.rect(17, 0, 1, top - 6, '#5a3a22');
    const wave = frame ? 1 : 0;
    for (let y = 0; y < 9; y++) {
      const len = 11 - Math.floor(y / 3);
      for (let x = 0; x < len; x++) {
        const dy = Math.round(Math.sin((x + wave * 2) * 0.8) * 0.8);
        p.px(18 + x, 1 + y + dy, x < 2 ? '#4a7ad0' : y > 6 ? '#1e3a7a' : '#2f5fa8');
      }
    }
    p.px(21, 4, '#f0c848');
    p.px(22, 5, '#f0c848');
  };
}

// Torbogen (96 × 46): liegt vor den Gegnern, die unten durch die Mauer gehen
function drawGateArch(p) {
  const W = 96;
  for (let y = 0; y < 46; y++) {
    for (let x = 0; x < W; x++) {
      // Öffnung: Rundbogen in der Mitte
      const dx = (x + 0.5 - W / 2) / 30;
      const dy = (y + 0.5 - 22) / 20;
      const inOpening = y > 22 ? Math.abs(x + 0.5 - W / 2) < 30 : dx * dx + dy * dy < 1;
      if (inOpening) continue;
      const row = Math.floor(y / 6);
      const brick = Math.floor((x + (row % 2) * 6) / 12);
      const mortar = y % 6 === 0 || (x + (row % 2) * 6) % 12 === 0;
      let c = hash(brick, row, 76) < 0.5 ? '#c4ae96' : '#b49c84';
      if (mortar) c = '#7e6a62';
      if (y < 3) c = '#f0dcbc';
      p.px(x, y, c);
    }
  }
  // Bogensteine um die Öffnung
  for (let a = Math.PI; a <= Math.PI * 2 + 0.01; a += 0.06) {
    const x = W / 2 + Math.cos(a) * 32;
    const y = 22 + Math.sin(a) * 22;
    p.rect(x - 1, y - 1, 3, 3, '#e4ceac');
  }
  p.rect(W / 2 - 3, 0, 6, 5, '#f4e0c0'); // Schlussstein
  p.px(W / 2, 2, '#2f5fa8');
}

// Dachfirst eines Dorfhauses (hinter der Mauer, nur oben sichtbar)
function drawHut(variant) {
  return (p) => {
    const roof = variant ? ['#d07040', '#b0563a', '#7a3a2e'] : ['#9a8a7a', '#7a6a62', '#54464a'];
    p.rect(3, 12, 30, 12, '#e8dcc8');
    p.rect(3, 12, 4, 12, '#f8ecd8');
    p.rect(29, 12, 4, 12, '#b8a898');
    p.rect(14, 16, 5, 8, '#4a2e22');
    p.rect(23, 15, 4, 4, '#2a1e22');
    p.px(24, 16, '#ffcf6a');
    for (let y = 0; y < 12; y++) {
      const half = 6 + y * 1.2;
      p.rect(18 - half, y + 1, half * 2, 1, y < 4 ? roof[0] : y < 9 ? roof[1] : roof[2]);
    }
    p.rect(25, 0, 3, 5, '#8a7a6a'); // Kamin
  };
}

// ---------- Wasserfall ----------

function drawStreak(p) {
  p.rect(0, 0, 1, 7, '#f4ece4');
  p.rect(1, 2, 1, 4, '#bcd8ec');
}

// Grünes Feuer in Medusas Feuerschalen (zwei Bilder zum Flackern)
function drawGreenFlame(frame) {
  return (p) => {
    p.ellipse(4.5, 9, 4, 4, '#2e7a2a');
    p.ellipse(4.5 + (frame ? 0.5 : -0.5), 7, 3, 5, '#6ad040');
    p.ellipse(4.5, 9, 1.8, 2.5, '#e0ff8a');
    p.px(frame ? 5 : 3, 1, '#6ad040');
    p.px(frame ? 3 : 6, 3, '#2e7a2a');
  };
}

// ---------- alle Bilder erstellen ----------

export function createMap2Textures(scene) {
  if (scene.textures.exists('m2-temple')) return;
  makeTexture(scene, 'm2-pine-0', 26, 46, drawPine(26, 46, 5, 81), FINE);
  makeTexture(scene, 'm2-pine-1', 22, 38, drawPine(22, 38, 4, 82), FINE);
  makeTexture(scene, 'm2-pine-2', 16, 28, drawPine(16, 28, 3, 83), FINE);
  makeTexture(scene, 'm2-shadow', 40, 12, drawShadow(40, 12), { px: 1 });
  makeTexture(scene, 'm2-shadow-big', 90, 22, drawShadow(90, 22), { px: 1 });
  makeTexture(scene, 'm2-temple', 128, 101, drawTemple, FINE);
  makeTexture(scene, 'm2-brazier', 12, 14, drawBrazier, FINE);
  makeTexture(scene, 'm2-stump-0', 14, 24, drawStump(24), FINE);
  makeTexture(scene, 'm2-stump-1', 14, 15, drawStump(15), FINE);
  makeTexture(scene, 'm2-fallen', 40, 14, drawFallen, FINE);
  makeTexture(scene, 'm2-capital', 18, 9, drawCapital, FINE);
  makeTexture(scene, 'm2-wallruin', 34, 20, drawWallRuin, FINE);
  makeTexture(scene, 'm2-rock-0', 18, 13, drawBoulder(18, 13, 91), FINE);
  makeTexture(scene, 'm2-rock-1', 12, 9, drawBoulder(12, 9, 92), FINE);
  makeTexture(scene, 'm2-rock-2', 26, 17, drawBoulder(26, 17, 93), FINE);
  makeTexture(scene, 'm2-shrub', 15, 10, drawShrub, FINE);
  GOAT_COATS.forEach((coat, i) => {
    makeTexture(scene, `m2-goat-${i}`, 16, 13, drawGoat(coat, 'stand'), FINE);
    makeTexture(scene, `m2-goat-${i}-graze`, 16, 13, drawGoat(coat, 'graze'), FINE);
  });
  makeTexture(scene, 'm2-nest', 28, 30, drawNest, FINE);
  makeTexture(scene, 'm2-eagle-sit', 14, 16, drawEagleSit, FINE);
  makeTexture(scene, 'm2-gate-tower-0', 36, 78, drawGateTower(0), FINE);
  makeTexture(scene, 'm2-gate-tower-1', 36, 78, drawGateTower(1), FINE);
  makeTexture(scene, 'm2-gate-arch', 96, 46, drawGateArch, FINE);
  makeTexture(scene, 'm2-hut-0', 36, 24, drawHut(0), FINE);
  makeTexture(scene, 'm2-hut-1', 36, 24, drawHut(1), FINE);
  makeTexture(scene, 'm2-streak', 2, 7, drawStreak, { px: 1 });
  makeTexture(scene, 'm2-gflame-0', 9, 13, drawGreenFlame(0), { px: 1 });
  makeTexture(scene, 'm2-gflame-1', 9, 13, drawGreenFlame(1), { px: 1 });
}
