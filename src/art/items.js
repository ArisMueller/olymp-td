import { makeTexture, OUTLINE } from './pixel.js';
import { GEAR_ORDER, POTION_ORDER } from '../data/items.js';

// Bilder für Ausrüstung und Tränke (16 × 16 Kunst-Pixel).
// Jedes Ausrüstungsteil gibt es in 4 Seltenheiten, die immer prächtiger aussehen:
//   Gewöhnlich: schlichte Bronze und Leder
//   Selten:     poliertes Silber mit blauem Stein
//   Episch:     dunkles Silber mit violetten Steinen und Verzierungen, leichter Schimmer
//   Legendär:   Gold mit orangem Stein, leuchtendem Schein und Funkeln

const TIERS = [
  { metal: '#a08a62', light: '#c4b08a', dark: '#6a5a40', gem: null, accent: '#7a6a50' },
  { metal: '#c8d0dc', light: '#f4f8fc', dark: '#7a8494', gem: '#3d8bfd', accent: '#3d8bfd' },
  { metal: '#a8a0c0', light: '#e8e0f8', dark: '#5a5070', gem: '#b45cf0', accent: '#b45cf0' },
  { metal: '#f0c040', light: '#fff4b0', dark: '#a07010', gem: '#ff8a1f', accent: '#ff8a1f' },
];
const WOOD = '#8a5a2e';
const INK = '#1c130d';

export const gearIconKey = (id, rarity) => `item-${id}-${rarity}`;
export const potionIconKey = (id) => `potion-${id}`;

// Schein hinter epischen und legendären Teilen
function aura(p, t) {
  if (t === 2) p.ellipse(8, 8, 8, 8, 'rgba(180,92,240,0.2)');
  if (t === 3) {
    p.ellipse(8, 8, 8, 8, 'rgba(255,138,31,0.25)');
    p.ellipse(8, 8, 6, 6, 'rgba(255,210,90,0.2)');
  }
}

// Funkeln in den Ecken (legendär)
function sparkle(p, t) {
  if (t < 3) return;
  for (const [x, y] of [
    [1, 1],
    [14, 13],
  ]) {
    p.px(x, y, '#ffffff');
    p.px(x - 1, y, '#fff4b0');
    p.px(x + 1, y, '#fff4b0');
    p.px(x, y - 1, '#fff4b0');
    p.px(x, y + 1, '#fff4b0');
  }
}

const DRAW = {
  sword(p, t, m) {
    // Klinge schräg nach oben rechts
    for (let i = 0; i < 9; i++) {
      p.px(5 + i, 10 - i, m.light);
      p.px(6 + i, 10 - i, m.metal);
      p.px(6 + i, 11 - i, m.dark);
    }
    p.px(14, 1, m.light);
    p.px(15, 0, '#ffffff');
    if (t >= 2) for (let i = 1; i < 8; i++) p.px(6 + i, 10 - i, m.dark); // Blutrinne
    if (t === 3) for (let i = 0; i < 9; i += 2) p.px(5 + i, 9 - i, '#ff8a1f'); // Flammenschneide
    // Parierstange und Griff
    p.line(2, 9, 6, 13, t === 0 ? m.dark : m.metal);
    p.line(3, 9, 7, 13, m.dark);
    p.line(3, 12, 1, 14, WOOD);
    p.rect(0, 14, 2, 2, m.metal);
    if (m.gem) {
      p.px(4, 11, m.gem);
      p.px(0, 15, m.gem);
    }
    if (t >= 2) {
      p.px(1, 8, m.accent);
      p.px(8, 14, m.accent);
    }
  },

  mirror(p, t, m) {
    // Runder, blank polierter Schild: heller Spiegel mit Glanzstreifen, Rand aus Metall
    const glass = ['#b8c4c8', '#d8f0ff', '#e8dcff', '#fff4d0'][t];
    p.ellipse(8, 8, 7.5, 7.5, m.dark);
    p.ellipse(7.5, 7.5, 6.8, 6.8, m.metal);
    p.ellipse(8, 8, 5.4, 5.4, glass);
    p.ellipse(9, 9, 4, 4, ['#9aa8ae', '#a8d0f0', '#c8b8f0', '#ffe090'][t]);
    p.line(4, 9, 9, 4, '#ffffff'); // Glanzstreifen
    p.line(5, 11, 11, 5, '#ffffffaa');
    p.px(4, 4, m.light);
    if (m.gem) p.ellipse(8, 8, 1, 1, m.gem);
    if (t >= 2) for (const [x, y] of [[8, 1], [1, 8], [14, 8], [8, 14]]) p.px(x, y, m.accent);
  },

  hoplon(p, t, m) {
    const field = ['#8a5a2e', '#2f5fa8', '#5a2a8a', '#c0392b'][t];
    p.ellipse(8, 8, 7.5, 7.5, m.dark);
    p.ellipse(7.5, 7.5, 6.8, 6.8, m.metal);
    p.ellipse(8, 8, 5, 5, field);
    p.px(4, 4, m.light);
    p.px(5, 3, m.light);
    if (t >= 1)
      for (const [x, y] of [
        [8, 1],
        [1, 8],
        [14, 8],
        [8, 14],
      ])
        p.px(x, y, m.light); // Nieten
    if (t === 1) {
      p.ellipse(8, 8, 2.5, 2.5, '#f4f1ea');
      p.ellipse(8, 8, 1.2, 1.2, field);
    }
    if (t === 2) {
      // Eule der Athene
      p.px(6, 7, '#e9c25a');
      p.px(9, 7, '#e9c25a');
      p.px(7, 9, '#e9c25a');
      p.px(8, 9, '#e9c25a');
      p.rect(6, 6, 4, 1, '#c9a0e8');
    }
    if (t === 3) {
      // Sonne mit Strahlen
      p.ellipse(8, 8, 2, 2, m.light);
      for (let a = 0; a < 8; a++) {
        const r = (a / 8) * Math.PI * 2;
        p.px(8 + Math.round(Math.cos(r) * 4), 8 + Math.round(Math.sin(r) * 4), m.metal);
      }
    }
  },

  boots(p, t, m) {
    const leather = ['#8a5a2e', '#6a4a2e', '#4a3050', '#c99a20'][t];
    const wing = ['#d4cfc4', '#f4f8fc', '#e8e0f8', '#fff4b0'][t];
    // Flügel an der Ferse, je seltener desto grösser
    const len = 3 + t;
    for (let i = 0; i < 3 + Math.min(t, 2); i++) p.line(5 + i, 9, 5 + i - len + i, 8 - len + i, i % 2 ? wing : m.light);
    p.rect(4, 8, 5, 5, leather);
    p.rect(8, 10, 6, 3, leather);
    p.rect(4, 8, 1, 5, '#ffffff22');
    p.rect(3, 13, 12, 2, '#4a2e16');
    p.rect(5, 10, 3, 1, m.metal); // Riemen
    p.rect(9, 11, 3, 1, m.metal);
    if (m.gem) p.px(6, 8, m.gem);
    if (t >= 2) p.px(13, 12, m.accent);
  },

  belt(p, t, m) {
    const leather = ['#8a5a2e', '#6a4a2e', '#3a2a4a', '#8a3a1a'][t];
    for (let x = 0; x < 16; x++) {
      const y = 6 + Math.round(Math.abs(x - 7.5) / 5);
      p.rect(x, y, 1, 4, leather);
      p.px(x, y, '#ffffff33');
      if (t >= 2 && x % 3 === 0) p.px(x, y + 2, m.metal); // Nieten
    }
    // Schnalle
    p.rect(5, 4, 6, 7, m.dark);
    p.rect(5, 4, 5, 6, m.metal);
    p.rect(6, 5, 1, 4, m.light);
    if (t === 3) {
      // Löwenkopf
      p.px(7, 6, INK);
      p.px(9, 6, INK);
      p.rect(7, 8, 3, 1, m.dark);
    } else if (m.gem) {
      p.rect(7, 6, 2, 2, m.gem);
    }
  },

  amulet(p, t, m) {
    // Kette
    for (let i = 0; i < 6; i++) {
      p.px(2 + i, i, i % 2 ? m.dark : m.metal);
      p.px(14 - i, i, i % 2 ? m.dark : m.metal);
    }
    if (t >= 2) {
      // kleine Flügel am Anhänger
      p.line(2, 9, 4, 11, m.light);
      p.line(14, 9, 12, 11, m.light);
    }
    p.ellipse(8.5, 10.5, 4.5, 4.5, m.dark);
    p.ellipse(8, 10, 4, 4, m.metal);
    // Eulengesicht
    const eye = m.gem || INK;
    p.rect(6, 9, 2, 2, eye);
    p.rect(9, 9, 2, 2, eye);
    p.px(6, 9, '#ffffff');
    p.px(9, 9, '#ffffff');
    p.px(8, 12, m.dark);
    p.px(6, 7, m.light);
  },

  fleece(p, t, m) {
    const wool = ['#d8c8a0', '#e9d070', '#e9c25a', '#ffd040'][t];
    p.line(0, 2, 15, 2, WOOD); // Ast, an dem das Vlies hängt
    // Fell hängt über dem Ast, mit vier herunterhängenden Beinen
    p.ellipse(7.5, 8, 6.5, 5, wool);
    for (const x of [2, 5, 10, 13]) {
      p.rect(x, 11, 2, 4, wool);
      p.px(x, 15, '#5a3a1e');
      p.px(x + 1, 15, '#5a3a1e');
    }
    for (let y = 4; y < 13; y += 2) {
      for (let x = 2 + (y % 4 === 0 ? 1 : 0); x < 14; x += 3) p.px(x, y, '#ffffff66');
    }
    p.ellipse(13.5, 6, 2.5, 2.5, wool); // Widderkopf
    p.px(15, 6, INK);
    p.ellipse(12, 4.5, 1.6, 1.6, m.dark); // gedrehtes Horn
    p.px(12, 4, wool);
    if (t >= 2) p.rect(4, 4, 2, 3, m.accent); // Band
    if (m.gem && t < 2) p.px(5, 5, m.gem);
  },

  laurel(p, t, m) {
    const leaf = ['#5a8a3a', '#4a9a4a', '#c8d0dc', '#f0c040'][t];
    const leafDark = ['#3a6a2a', '#2a7a3a', '#7a8494', '#a07010'][t];
    for (let a = 120; a <= 420; a += 22) {
      const r = (a * Math.PI) / 180;
      const x = 8 + Math.cos(r) * 5.5;
      const y = 8 + Math.sin(r) * 5.5;
      p.ellipse(x, y, 1.8, 1.2, leaf);
      p.px(x + 1, y + 1, leafDark);
    }
    if (t >= 1) {
      // Band unten
      p.rect(6, 13, 4, 2, m.accent);
      p.px(5, 15, m.accent);
      p.px(10, 15, m.accent);
    }
  },

  string(p, t, m) {
    const wood = [WOOD, m.metal, '#5a3a6a', m.metal][t];
    // Bogen
    for (let y = 1; y < 16; y++) {
      const x = 4 + Math.round(Math.sin((Math.PI * (y - 1)) / 14) * 7);
      p.rect(x, y, 2, 1, wood);
      p.px(x, y, m.light);
    }
    p.line(4, 1, 4, 15, t === 3 ? '#fff4b0' : '#f4f1ea'); // Sehne
    p.rect(10, 7, 2, 3, t === 0 ? '#5a3a1e' : m.dark); // Griff
    if (m.gem) p.px(11, 8, m.gem);
    if (t === 3) {
      p.ellipse(12, 8, 1.5, 1.5, '#ff8a1f'); // Sonnenscheibe
    }
  },
};

const POTION_DRAW = {
  nectar(p) {
    p.ellipse(8, 10, 5, 5, '#c8763d');
    p.ellipse(7, 9, 2.5, 2.5, '#e09a5a');
    p.rect(6, 2, 4, 4, '#a0522d');
    p.rect(5, 1, 6, 2, '#c8763d');
    p.px(4, 6, '#a0522d');
    p.px(12, 6, '#a0522d');
    p.rect(3, 11, 10, 1, '#e9c25a');
    p.rect(7, 0, 2, 1, '#f0c040'); // goldener Nektar
  },
  hermes(p) {
    p.ellipse(8, 11, 5, 4.5, '#bfe6ff');
    p.ellipse(8, 12, 4, 3, '#3d8bfd');
    p.px(6, 9, '#ffffff');
    p.rect(7, 3, 2, 4, '#bfe6ff');
    p.rect(7, 1, 2, 2, '#8a5a2e');
    // kleine Flügel
    p.line(6, 5, 2, 2, '#f4f1ea');
    p.line(6, 6, 3, 4, '#d4cfc4');
    p.line(10, 5, 14, 2, '#f4f1ea');
    p.line(10, 6, 13, 4, '#d4cfc4');
  },
  fire(p) {
    p.ellipse(8, 11, 5, 4.5, '#a0522d');
    p.ellipse(7, 10, 2.5, 2.5, '#c8763d');
    p.rect(3, 10, 10, 1, INK);
    p.rect(6, 5, 4, 2, '#8d4a1f');
    p.ellipse(8, 3, 2.5, 3, '#ff6a1f');
    p.ellipse(8, 4, 1.5, 1.8, '#ffd060');
    p.px(9, 0, '#ff8a1f');
  },
  obolus(p) {
    p.ellipse(8.5, 8.5, 6.5, 6.5, '#7a8494');
    p.ellipse(8, 8, 6, 6, '#c8ccd4');
    p.ellipse(8, 8, 4.5, 4.5, '#b0b6c0');
    p.px(6, 7, INK); // Eule
    p.px(9, 7, INK);
    p.px(7, 9, '#7a8494');
    p.px(8, 9, '#7a8494');
    p.px(5, 4, '#ffffff');
    p.px(4, 5, '#f4f8fc');
  },
};

// Medusenhaupt (Belohnung für den Sieg über Medusa): grünes Gesicht mit Schlangen und leuchtenden Augen
function drawMedusaHead(p) {
  p.ellipse(8, 8, 8, 8, 'rgba(157,255,90,0.25)');
  for (const [x0, y0, x1, y1] of [[5, 5, 1, 1], [8, 4, 8, 0], [11, 5, 15, 1], [4, 8, 0, 7], [12, 8, 15, 8], [5, 11, 1, 14], [11, 11, 15, 14]]) {
    p.line(x0, y0, x1, y1, '#4e9a3e');
    p.px(x1, y1, '#2f6a2a');
  }
  p.ellipse(8, 9, 4.5, 5, '#2f6a2a');
  p.ellipse(8, 9, 3.8, 4.3, '#a9c79a');
  p.rect(6, 8, 1, 1, '#d8ff5a');
  p.rect(9, 8, 1, 1, '#d8ff5a');
  p.rect(7, 11, 2, 1, '#5a1010');
}
export const trophyIconKey = (id) => `trophy-${id}`;

export function createItemTextures(scene) {
  makeTexture(scene, trophyIconKey('medusaHead'), 16, 16, drawMedusaHead, { px: 2, outline: OUTLINE });
  for (const id of GEAR_ORDER) {
    TIERS.forEach((m, t) => {
      makeTexture(
        scene,
        gearIconKey(id, t),
        16,
        16,
        (p) => {
          aura(p, t);
          DRAW[id](p, t, m);
          sparkle(p, t);
        },
        { px: 2, outline: OUTLINE }
      );
    });
  }
  for (const id of POTION_ORDER) {
    makeTexture(scene, potionIconKey(id), 16, 16, POTION_DRAW[id], { px: 2, outline: OUTLINE });
  }
}
