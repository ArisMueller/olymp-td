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

  lionskin(p, t, m) {
    // Fell des Nemeischen Löwen, ausgebreitet: vier Beine zu den Ecken, oben der Kopf mit Mähne
    const fur = ['#d0a050', '#e0b45a', '#c0a070', '#f0c040'][t];
    const dark = ['#9a6a2a', '#a8762e', '#7a5a6a', '#b07a10'][t];
    const mane = ['#8a4a1a', '#9a5420', '#6a3a5a', '#c0561a'][t];
    // Beine mit Tatzen
    for (const [x0, y0, x1, y1] of [[6, 8, 2, 6], [10, 8, 14, 6], [6, 12, 2, 15], [10, 12, 14, 15]]) {
      p.line(x0, y0, x1, y1, fur);
      p.line(x0, y0 + 1, x1, y1 + 1, dark);
      p.px(x1, y1, dark);
    }
    // Körper
    p.ellipse(8, 10.5, 3.6, 4.5, fur);
    p.rect(7, 8, 1, 6, dark); // Rücken
    p.line(9, 15, 11, 15, dark); // Schwanz
    p.px(12, 14, mane);
    // Kopf mit Mähne
    p.ellipse(8, 4, 4.5, 4, mane);
    p.ellipse(8, 4.5, 2.6, 2.4, fur);
    p.px(7, 4, INK);
    p.px(9, 4, INK);
    p.px(8, 6, '#5a3010');
    p.px(6, 1, dark);
    p.px(10, 1, dark);
    if (m.gem) p.px(8, 10, m.gem);
    if (t >= 2) {
      p.px(1, 10, m.accent);
      p.px(15, 10, m.accent);
    }
  },
  torch(p, t, m) {
    // Fackel: Holzgriff, Metallring, Flamme (legendär: Hekates blaue Zauberflamme)
    const outer = ['#ff6a1f', '#ff8a1f', '#c060f0', '#5ac8ff'][t];
    const inner = ['#ffd060', '#ffe080', '#f0c0ff', '#e8fbff'][t];
    p.line(5, 15, 9, 8, WOOD);
    p.line(6, 15, 10, 8, '#5a3a1e');
    p.rect(8, 6, 4, 3, m.dark);
    p.rect(8, 6, 3, 2, m.metal);
    p.ellipse(10.5, 3.5, 3.5, 3.5, outer);
    p.ellipse(10.5, 4, 2, 2.2, inner);
    p.px(11, 0, outer);
    p.px(13, 1, outer);
    if (m.gem) p.px(9, 7, m.gem);
    if (t >= 2) {
      p.px(4, 4, outer); // Funken
      p.px(14, 6, outer);
    }
  },

  midas(p, t, m) {
    // Ring aus Gold (wird mit jeder Seltenheit prächtiger), oben ein Stein
    const gold = ['#c8a040', '#e0b840', '#f0c040', '#ffd860'][t];
    for (let y = 4; y < 16; y++) {
      for (let x = 1; x < 16; x++) {
        const outer = ((x + 0.5 - 8) / 6.5) ** 2 + ((y + 0.5 - 10) / 5.5) ** 2;
        const inner = ((x + 0.5 - 8) / 3.5) ** 2 + ((y + 0.5 - 10) / 2.6) ** 2;
        if (outer > 1 || inner < 1) continue;
        p.px(x, y, x + y < 15 ? '#fff4b0' : x + y > 20 ? '#a07010' : gold);
      }
    }
    p.px(4, 9, '#fff4b0');
    p.rect(6, 2, 4, 4, '#a07010');
    p.rect(6, 2, 3, 3, m.gem || '#e8e0c0');
    p.px(6, 2, '#ffffff');
    if (t >= 2) {
      p.px(3, 3, '#fff4b0');
      p.px(13, 4, '#fff4b0');
    }
  },

  trident(p, t, m) {
    // Dreizack des Poseidon: senkrechter Schaft, Querstück, drei Zacken mit Widerhaken (legendär: Wasser umspült ihn)
    const shaft = t === 0 ? WOOD : m.dark;
    p.rect(7, 7, 1, 9, shaft);
    p.rect(8, 7, 1, 9, t === 0 ? '#5a3a1e' : m.metal);
    p.rect(3, 6, 10, 2, m.dark); // Querstück
    p.rect(3, 6, 10, 1, m.metal);
    for (const x of [3, 7, 12]) {
      p.rect(x, 1, x === 7 ? 2 : 1, 5, m.light); // Zacken
      p.px(x === 12 ? 12 : x, 0, '#ffffff');
    }
    p.px(8, 0, '#ffffff');
    p.px(2, 2, m.light); // Widerhaken
    p.px(13, 2, m.light);
    if (m.gem) p.rect(7, 8, 2, 1, m.gem);
    if (t >= 2) {
      p.px(1, 7, m.accent);
      p.px(14, 7, m.accent);
    }
    if (t === 3) {
      // Wellen um den Schaft
      for (const [x, y] of [[4, 12], [5, 11], [6, 12], [10, 12], [11, 11], [12, 12], [5, 14], [11, 14]]) p.px(x, y, '#5ac8ff');
      p.px(6, 13, '#bfe6ff');
      p.px(10, 13, '#bfe6ff');
    }
  },
  lyre(p, t, m) {
    // Leier des Orpheus: zwei geschwungene Arme, Querholz, Saiten, unten der Klangkörper
    const arm = t === 0 ? WOOD : m.metal;
    const armDark = t === 0 ? '#5a3a1e' : m.dark;
    p.ellipse(8, 12.5, 5, 3, armDark); // Klangkörper
    p.ellipse(8, 12, 4.2, 2.4, t === 0 ? '#a8763e' : m.light);
    for (const s of [-1, 1]) {
      p.line(8 + s * 4, 11, 8 + s * 5, 6, arm);
      p.line(8 + s * 5, 6, 8 + s * 4, 2, arm);
      p.px(8 + s * 3, 1, armDark);
      p.line(8 + s * 5, 11, 8 + s * 6, 6, armDark);
    }
    p.line(3, 3, 13, 3, armDark); // Querholz
    for (let x = 6; x <= 10; x += 2) p.line(x, 4, x, 11, t === 3 ? '#fff4b0' : '#e8e0d0'); // Saiten
    if (m.gem) p.px(8, 13, m.gem);
    if (t >= 2) {
      p.px(2, 8, m.accent);
      p.px(14, 8, m.accent);
    }
    if (t === 3) {
      p.px(13, 0, '#fff4b0'); // Note
      p.px(13, 1, '#fff4b0');
      p.px(12, 2, '#fff4b0');
    }
  },

  wings(p, t, m) {
    // Flügel des Ikarus: zwei Federflügel, die nach oben aussen gespreizt sind, in der Mitte mit Wachs verbunden
    const feather = ['#e8e4da', '#f4f8fc', '#ece4fa', '#fff8e0'][t];
    const shade = ['#b8b2a4', '#a8b4c8', '#b0a0d0', '#e0c070'][t];
    const tip = t === 3 ? '#f0c040' : shade;
    for (const s of [-1, 1]) {
      const x = (d) => 8 + s * d - (s < 0 ? 1 : 0);
      p.ellipse(8 + s * 4.5 - (s < 0 ? 1 : 0) + 0.5, 6, 3.6, 3.4, feather);
      p.line(x(1), 9, x(7), 1, '#ffffff'); // Vorderkante
      // Schwungfedern nach unten aussen
      p.line(x(2), 10, x(7), 6, shade);
      p.line(x(1), 11, x(6), 9, shade);
      p.line(x(1), 12, x(4), 12, shade);
      p.px(x(7), 6, tip);
      p.px(x(6), 9, tip);
      p.px(x(4), 12, tip);
      p.px(x(7), 1, tip);
    }
    p.rect(7, 8, 2, 5, t === 0 ? '#c8a040' : m.metal); // Wachs und Riemen in der Mitte
    if (m.gem) p.rect(7, 9, 2, 1, m.gem);
    if (t >= 2) {
      p.px(1, 13, m.accent);
      p.px(14, 13, m.accent);
    }
  },

  zeusRing(p, t, m) {
    // Blitzring des Zeus: Ring aus Metall, oben ein Zickzack-Blitz statt eines Steins (legendär: kleine Blitze daneben)
    for (let y = 6; y < 16; y++) {
      for (let x = 1; x < 16; x++) {
        const outer = ((x + 0.5 - 8) / 7) ** 2 + ((y + 0.5 - 11.5) / 4.3) ** 2;
        const inner = ((x + 0.5 - 8) / 4.8) ** 2 + ((y + 0.5 - 11.5) / 2.3) ** 2;
        if (outer > 1 || inner < 1) continue;
        p.px(x, y, y < 10 ? m.light : y > 13 ? m.dark : m.metal);
      }
    }
    // Fassung oben auf dem Ring und ein grosser Zickzack-Blitz
    p.rect(5, 6, 6, 2, m.dark);
    p.rect(6, 6, 4, 1, m.metal);
    const bolt = t === 0 ? '#e8d890' : '#fff26a';
    const boltDark = t === 0 ? '#b8a860' : '#e0b020';
    const rows = [[9, 12], [8, 11], [7, 10], [5, 11], [7, 10], [6, 9]]; // je Zeile von x bis x
    rows.forEach(([a, b], y) => {
      for (let x = a; x < b; x++) p.px(x, y, x === a ? '#ffffff' : x === b - 1 ? boltDark : bolt);
    });
    if (m.gem) {
      p.px(2, 11, m.gem);
      p.px(13, 11, m.gem);
    }
    if (t >= 2) {
      p.px(1, 4, m.accent);
      p.px(15, 6, m.accent);
    }
    if (t === 3) {
      for (const [x, y] of [[2, 1], [3, 2], [2, 3], [13, 1], [14, 2], [13, 3]]) p.px(x, y, '#fff26a');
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
  pomegranate(p) {
    // Granatapfel, aufgebrochen: rote Kerne
    p.ellipse(8, 9, 6, 6, '#a8202a');
    p.ellipse(7, 8, 3, 3, '#d0404a');
    p.rect(7, 1, 3, 3, '#7a1a20'); // Krone
    p.px(6, 1, '#7a1a20');
    p.px(10, 1, '#7a1a20');
    p.ellipse(10, 11, 3, 2.5, '#f0d8b0'); // aufgebrochen
    for (const [x, y] of [[9, 10], [11, 10], [10, 12], [12, 11]]) p.px(x, y, '#e0203a');
    p.px(5, 6, '#ffffff');
  },
  caltrops(p) {
    // Eisenspitzen (Fussangeln) auf einem Häufchen
    for (const [x, y] of [[5, 10], [11, 11], [8, 6]]) {
      p.line(x - 3, y + 2, x + 3, y - 2, '#7a8494');
      p.line(x - 3, y - 2, x + 3, y + 2, '#5a6070');
      p.line(x, y - 4, x, y + 3, '#c8d0dc');
      p.px(x, y - 4, '#ffffff');
    }
  },
  aiolos(p) {
    // Schlauch des Aiolos: prall gefüllter Lederschlauch, zugebunden, oben pfeift Wind heraus
    p.ellipse(7, 10, 5.5, 5, '#8a5a2e');
    p.ellipse(6, 9, 3, 3, '#a8763e');
    p.rect(9, 4, 3, 3, '#6a4220'); // Hals
    p.rect(9, 5, 3, 1, '#e9c25a'); // goldene Schnur
    p.line(12, 3, 15, 1, '#dff2ff'); // Windstreifen
    p.line(12, 5, 15, 5, '#bfe6ff');
    p.line(11, 1, 13, 0, '#ffffff');
    p.px(4, 8, '#c8945a');
  },
  artemis(p) {
    // Pfeile der Artemis: drei silberne Pfeile im Bündel, Mondsichel daneben
    for (const dx of [0, 2, 4]) {
      p.line(2 + dx, 14, 9 + dx, 3, '#c8d0dc');
      p.px(9 + dx, 2, '#ffffff');
      p.px(10 + dx, 3, '#ffffff');
      p.px(2 + dx, 14, '#e0dccf');
      p.px(3 + dx, 14, '#e0dccf');
    }
    p.rect(5, 9, 5, 2, '#5b9bd8'); // Band
    for (const [x, y] of [[2, 0], [1, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 6]]) p.px(x, y, '#f4f1d0'); // Mondsichel
    p.px(1, 2, '#fffbe8');
  },
  trojan(p) {
    // Trojanisches Pferd: kleines Holzpferd auf einem Brett mit Rädern
    p.rect(2, 12, 12, 2, '#5a3a1e'); // Brett
    p.ellipse(4, 14.5, 1.6, 1.6, '#3a2614'); // Räder
    p.ellipse(12, 14.5, 1.6, 1.6, '#3a2614');
    for (const x of [4, 6, 10, 12]) p.rect(x, 9, 1, 3, '#8a5a2e'); // Beine
    p.ellipse(8.5, 8, 5, 2.6, '#b8844a'); // Bauch
    p.line(5, 6, 14, 6, '#d4a066');
    p.line(4, 7, 3, 2, '#b8844a'); // Hals
    p.line(5, 7, 4, 2, '#a8763e');
    p.rect(1, 1, 4, 2, '#b8844a'); // Kopf
    p.px(0, 2, '#a8763e');
    p.px(3, 1, INK); // Auge
    p.px(4, 0, '#8a5a2e'); // Ohr
    p.line(5, 2, 6, 6, '#5a3a1e'); // Mähne
    p.line(14, 7, 15, 10, '#5a3a1e'); // Schweif
    p.rect(7, 8, 3, 2, '#7a5228'); // Klappe
    p.px(9, 9, '#e9c25a');
  },
};

// Grosses Trojanisches Pferd auf dem Weg (52 × 54, fein): Holz in Planken, auf Rädern; offen mit Klappe und Seil
function drawTrojanHorse(open) {
  return (p) => {
    const wood = '#b8844a';
    const light = '#d4a066';
    const dark = '#8a5a2e';
    const deep = '#5a3a1e';
    // Brett mit Rädern
    p.rect(6, 43, 42, 4, deep);
    p.rect(6, 43, 42, 1, dark);
    for (const x of [12, 26, 40]) {
      p.ellipse(x, 49, 4, 4, '#3a2614');
      p.ellipse(x, 49, 2, 2, '#6a4a2a');
      p.px(x, 49, '#c8a040');
    }
    // Beine (vorne links, hinten rechts)
    for (const x of [14, 19, 33, 38]) {
      p.rect(x, 30, 3, 13, x === 19 || x === 38 ? dark : wood);
      p.rect(x, 30, 1, 13, x === 19 || x === 38 ? deep : light);
      p.rect(x - 1, 41, 5, 2, deep); // Huf
    }
    // Bauch aus Planken
    p.ellipse(27, 26, 17, 8.5, wood);
    for (const y of [21, 25, 29]) {
      for (let x = 11; x < 44; x++) {
        if (((x + 0.5 - 27) / 17) ** 2 + ((y + 0.5 - 26) / 8.5) ** 2 < 0.92) p.px(x, y, dark);
      }
    }
    p.ellipse(26, 21, 12, 2.5, light);
    for (const x of [16, 24, 32, 39]) p.px(x, 23, deep); // Nägel
    // Hals schräg nach oben links, Kopf mit Maul, Ohren, Auge und goldenem Zaumzeug
    for (let i = 0; i < 6; i++) p.line(13 + i, 26, 6 + i, 9, i < 2 ? light : i > 4 ? dark : wood);
    p.ellipse(6, 8, 6, 4, wood);
    p.rect(0, 8, 6, 4, '#a8763e'); // Maul
    p.px(0, 9, deep);
    p.rect(1, 11, 4, 1, dark);
    p.px(6, 6, INK); // Auge
    p.px(7, 5, '#ffffff');
    p.line(9, 4, 10, 0, dark); // Ohren
    p.line(11, 4, 12, 1, wood);
    p.line(3, 7, 9, 10, '#e9c25a'); // Zaumzeug
    p.px(9, 10, '#fff4b0');
    // Mähne und Schweif
    for (let i = 0; i < 16; i++) p.px(12 + Math.round(i * 0.45), 5 + i, i % 3 === 0 ? '#3a2614' : deep);
    p.line(43, 22, 48, 33, deep);
    p.line(44, 22, 49, 31, '#3a2614');
    p.line(45, 23, 47, 35, deep);
    // Klappe im Bauch
    if (open) {
      p.rect(22, 29, 10, 4, '#1c130d'); // dunkles Loch
      p.rect(22, 33, 2, 8, dark); // Klappe hängt herunter
      p.line(28, 33, 29, 43, '#d8c090'); // Seil
      p.px(28, 36, '#b8a070');
      p.px(29, 40, '#b8a070');
    } else {
      p.rect(22, 29, 10, 1, deep);
      p.rect(22, 32, 10, 1, deep);
      p.rect(22, 29, 1, 4, deep);
      p.rect(31, 29, 1, 4, deep);
      p.px(30, 31, '#e9c25a'); // Griff
    }
  };
}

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
// Horn des Minotaurus (Belohnung für den Sieg über den Minotaurus): gebogenes Horn mit goldenem Band
function drawMinotaurHorn(p) {
  p.ellipse(8, 8, 8, 8, 'rgba(255,138,58,0.22)');
  const pts = [[3, 13], [4, 11], [5, 9], [6, 7], [8, 5], [10, 4], [12, 3], [13, 2], [14, 1]];
  pts.forEach(([x, y], i) => {
    const w = Math.max(1, 3.2 - i * 0.3);
    p.ellipse(x, y, w, w, i < 6 ? '#dccca6' : '#fbf4e2');
  });
  p.line(3, 14, 6, 9, '#a8946c'); // Schatten unten
  p.line(5, 12, 9, 6, '#fbf4e2'); // Glanz
  p.rect(3, 11, 5, 2, '#e9c25a'); // goldenes Band
  p.px(4, 11, '#fff4b0');
}
// Halsband des Kerberos (Belohnung für den Sieg über Kerberos): schwarzes Lederband mit Stacheln und goldener Marke
function drawKerberosCollar(p) {
  p.ellipse(8, 8, 8, 8, 'rgba(255,122,32,0.22)');
  // Ring aus Leder
  for (let a = 0; a < 360; a += 6) {
    const r = (a * Math.PI) / 180;
    p.rect(Math.round(8 + Math.cos(r) * 5.5) - 1, Math.round(8 + Math.sin(r) * 4.5) - 1, 2, 2, a > 180 && a < 360 ? '#4a3424' : '#2a1e18');
  }
  // silberne Stacheln oben
  for (const [x, y] of [[1, 5], [4, 2], [8, 1], [12, 2], [15, 5]]) p.px(x, y, '#e0e0e8');
  p.ellipse(8, 13, 2.5, 2.5, '#e9c25a'); // Marke
  p.px(7, 12, '#fff4b0');
  p.px(8, 14, '#b88a2a');
}
export const trophyIconKey = (id) => `trophy-${id}`;

export function createItemTextures(scene) {
  makeTexture(scene, trophyIconKey('medusaHead'), 16, 16, drawMedusaHead, { px: 2, outline: OUTLINE });
  makeTexture(scene, trophyIconKey('minotaurHorn'), 16, 16, drawMinotaurHorn, { px: 2, outline: OUTLINE });
  makeTexture(scene, trophyIconKey('kerberosCollar'), 16, 16, drawKerberosCollar, { px: 2, outline: OUTLINE });
  // eine einzelne Fussangel am Boden
  makeTexture(scene, 'fx-caltrop', 7, 6, (p) => {
    p.line(0, 4, 6, 2, '#7a8494');
    p.line(1, 1, 5, 5, '#5a6070');
    p.line(3, 0, 3, 4, '#d8dee8');
  }, { px: 2, outline: OUTLINE });
  makeTexture(scene, 'fx-trojan', 52, 54, drawTrojanHorse(false), { px: 1, outline: OUTLINE });
  makeTexture(scene, 'fx-trojan-open', 52, 54, drawTrojanHorse(true), { px: 1, outline: OUTLINE });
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
