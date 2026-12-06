// Die Werte der Türme. Jeder Turm hat 3 Stufen.
// Bei Stufe 1 ist cost der Baupreis, bei Stufe 2 und 3 der Preis fürs Ausbauen.
//
// Fernkampf-Türme (kind: 'ranged'):
//   range = Reichweite in Bildpunkten, fireDelay = Pause zwischen zwei Schüssen
//   in Millisekunden (1000 = 1 Sekunde), damage = Schaden pro Treffer.
// Kaserne (kind: 'barracks'):
//   soldiers = Anzahl Hopliten, health = Lebenspunkte pro Hoplit,
//   damage/attackDelay = Schaden und Pause zwischen Schlägen,
//   respawn = so lange dauert es, bis ein gefallener Hoplit ersetzt wird.

export const SELL_REFUND = 0.6; // Beim Verkaufen gibt es 60 % des bezahlten Golds zurück

export const TOWERS = {
  archer: {
    name: 'Bogenschützen',
    short: 'Bogenschützen', // kurzer Name fürs Menü
    kind: 'ranged',
    color: 0x3f6fb5,
    projectile: { shape: 'arrow', color: 0x3b2a1a, speed: 600 },
    levels: [
      { cost: 70, damage: 10, range: 165, fireDelay: 800 },
      { cost: 60, damage: 15, range: 180, fireDelay: 700 },
      { cost: 90, damage: 22, range: 195, fireDelay: 600 },
    ],
  },

  temple: {
    name: 'Tempel',
    short: 'Tempel',
    kind: 'ranged',
    magic: true, // später wichtig: Magie wirkt gut gegen Rüstung
    color: 0xe9c25a,
    projectile: { shape: 'orb', color: 0x8fd3ff, speed: 420 },
    levels: [
      { cost: 100, damage: 30, range: 140, fireDelay: 1600 },
      { cost: 90, damage: 48, range: 150, fireDelay: 1500 },
      { cost: 130, damage: 72, range: 160, fireDelay: 1400 },
    ],
  },

  barracks: {
    name: 'Hoplitenkaserne',
    short: 'Kaserne',
    kind: 'barracks',
    color: 0xb5523a,
    rallyRange: 150, // so weit darf der Sammelplatz der Hopliten von der Kaserne entfernt sein
    levels: [
      { cost: 80, soldiers: 3, health: 60, damage: 5, attackDelay: 1000, respawn: 9000 },
      { cost: 70, soldiers: 3, health: 90, damage: 8, attackDelay: 1000, respawn: 8000 },
      { cost: 100, soldiers: 3, health: 130, damage: 12, attackDelay: 900, respawn: 7000 },
    ],
  },
};

// Reihenfolge im Baumenü
export const BUILD_ORDER = ['archer', 'temple', 'barracks'];
