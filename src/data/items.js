// Items für den Helden: Ausrüstung (dauerhaft) und Tränke (zum Verbrauchen).
// Gekauft wird beim Händler in der Bauphase, mit demselben Gold wie die Türme.

// ---------- Seltenheit ----------
// Jedes Ausrüstungsteil startet gewöhnlich und lässt sich bis legendär aufwerten.
// Nur legendäre Teile haben zusätzlich einen besonderen Effekt.
export const RARITIES = [
  { name: 'Gewöhnlich', color: 0xb8b8b8, text: '#c8c8c8' },
  { name: 'Selten', color: 0x3d8bfd, text: '#5aa0ff' },
  { name: 'Episch', color: 0xb45cf0, text: '#c37cf5' },
  { name: 'Legendär', color: 0xff8a1f, text: '#ffa040' },
];

export const GEAR_SLOTS = 4;
export const CHEST_SLOTS = 4; // Truhe für abgelegte Ausrüstung (in der Bauphase gratis tauschen)
export const POTION_SLOTS = 2;
export const POTION_STACK = 3; // so viele gleiche Tränke passen in ein Fach
export const GEAR_SELL_REFUND = 0.5; // Verkauf: die Hälfte von allem, was man dafür bezahlt hat

// Preise: Kaufen, dann Aufwerten auf Selten, Episch, Legendär
export const GEAR_COSTS = [60, 80, 120, 180];

// stat = welchen Wert das Teil verbessert, values = Bonus pro Seltenheit
export const GEAR = {
  sword: {
    name: 'Bronzeschwert',
    icon: '🗡️',
    stat: 'damage',
    values: [0.15, 0.25, 0.4, 0.6],
    legendary: 'Treffer setzen Gegner 3 Sekunden in Brand.',
  },
  hoplon: {
    name: 'Hoplon',
    icon: '🛡️',
    stat: 'armor',
    values: [0.2, 0.28, 0.36, 0.45], // wird zur Rüstung des Helden addiert (höchstens 80 % insgesamt)
    legendary: 'Jeder 4. Treffer gegen den Helden wird ganz abgeblockt.',
  },
  boots: {
    name: 'Flügelschuhe des Hermes',
    icon: '👟',
    stat: 'speed',
    values: [0.12, 0.18, 0.25, 0.35],
    legendary: 'Fällt ein Gegner in seiner Nähe, ist er 2 Sekunden noch schneller.',
  },
  belt: {
    name: 'Gürtel der Hippolyta',
    icon: '💪',
    stat: 'health',
    values: [60, 100, 150, 220],
    legendary: 'Einmal pro Welle überlebt er einen tödlichen Treffer.',
  },
  amulet: {
    name: 'Eulenamulett',
    icon: '🦉',
    stat: 'cooldown',
    values: [0.08, 0.12, 0.17, 0.22],
    legendary: 'Jede 5. Fähigkeit ist sofort wieder bereit.',
  },
  fleece: {
    name: 'Goldenes Vlies',
    icon: '🐏',
    stat: 'regen',
    values: [3, 5, 8, 12],
    legendary: 'Heilt auch Hopliten und Krieger in seiner Nähe.',
  },
  laurel: {
    name: 'Lorbeerkranz',
    icon: '🌿',
    stat: 'xp',
    values: [0.15, 0.25, 0.35, 0.5],
    legendary: 'Gegner, die in seiner Nähe fallen, geben 25 % mehr Gold.',
  },
  string: {
    name: 'Sehne des Apollon',
    icon: '🏹',
    stat: 'attackSpeed',
    values: [0.1, 0.16, 0.23, 0.3],
    legendary: 'Jeder 4. Angriff macht doppelten Schaden.',
  },
  // ab Karte 2 beim Händler (fromMap)
  mirror: {
    name: 'Spiegelschild',
    icon: '🪞',
    stat: 'armor',
    values: [0.12, 0.17, 0.23, 0.3],
    fromMap: 2,
    special: 'Wirft Medusas Blick zurück: Sie wird selbst 3 s zu Stein.',
    legendary: 'Pfeile und Speere von Gegnern prallen ab und fliegen zum Schützen zurück.',
  },
};

export const GEAR_ORDER = ['sword', 'hoplon', 'boots', 'belt', 'amulet', 'fleece', 'laurel', 'string', 'mirror'];

// Belohnungen von Bossen: bleiben über alle Karten, eigenes Fach neben den Tränken
export const TROPHIES = {
  medusaHead: {
    name: 'Medusenhaupt',
    key: 'R',
    stone: 3000, // so lange werden die Gegner zu Stein (Bosse halb so lange)
    range: 200,
    angle: 70, // Öffnung des Kegels in Grad
    desc: 'Taste R, einmal pro Welle: Alle Gegner vor dem Helden (Richtung Maus) werden 3 s zu Stein.',
  },
};

// So wird ein Bonus im Laden angezeigt
export function statText(stat, v) {
  const pct = Math.round(v * 100);
  switch (stat) {
    case 'damage':
      return `+${pct} % Schaden`;
    case 'armor':
      return `+${pct} % Rüstung`;
    case 'speed':
      return `+${pct} % Lauftempo`;
    case 'health':
      return `+${v} Leben`;
    case 'cooldown':
      return `−${pct} % Abklingzeit`;
    case 'regen':
      return `+${v} Leben/s, auch im Kampf`;
    case 'xp':
      return `+${pct} % Erfahrung`;
    case 'attackSpeed':
      return `+${pct} % Angriffstempo`;
    default:
      return '';
  }
}

// ---------- Tränke ----------
// Einsetzen mit den Tasten 1 und 2 (nur während einer Welle).
export const POTIONS = {
  nectar: {
    name: 'Nektar',
    icon: '🏺',
    cost: 30,
    heal: 0.5, // heilt die Hälfte der Lebenspunkte
    desc: 'Heilt sofort die Hälfte der Lebenspunkte.',
  },
  hermes: {
    name: 'Trank des Hermes',
    icon: '💨',
    cost: 25,
    duration: 8000,
    speed: 0.6, // +60 % Lauftempo
    desc: '8 Sekunden lang viel schneller laufen.',
  },
  fire: {
    name: 'Griechisches Feuer',
    icon: '🔥',
    cost: 40,
    target: 'point', // wird wie eine Fähigkeit gezielt
    castRange: 350,
    radius: 70,
    duration: 5000,
    damage: 12, // pro halbe Sekunde, für alle Gegner am Boden im Feuer
    desc: 'Topf an die Stelle der Maus werfen: Der Boden brennt 5 Sekunden.',
  },
  obolus: {
    name: 'Obolus für Charon',
    icon: '🪙',
    cost: 60,
    passive: true, // wirkt von selbst
    desc: 'Fällt der Held, kommt er sofort zurück. Wirkt von selbst.',
  },
};

export const POTION_ORDER = ['nectar', 'hermes', 'fire', 'obolus'];
