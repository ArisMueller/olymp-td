// Die Werte der Türme. Jeder Turm hat 3 Stufen.
// Bei Stufe 1 ist cost der Baupreis, bei Stufe 2 und 3 der Preis fürs Ausbauen.
//
// Fernkampf-Türme (kind: 'ranged'):
//   range = Reichweite in Bildpunkten, fireDelay = Pause zwischen zwei Schüssen
//   in Millisekunden (1000 = 1 Sekunde), damage = Schaden pro Treffer.
//   arrows = so viele Pfeile auf einmal (auf verschiedene Gegner), chain = so oft springt die Magie
//   auf einen weiteren Gegner in der Nähe (jeder Sprung etwas schwächer).
// perk = was beim Ausbauen auf diese Stufe neu dazukommt (erscheint beim Ausbauen über dem Turm).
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
    projectile: { shape: 'arrow', key: 'fx-arrow', speed: 600 },
    levels: [
      { cost: 70, damage: 19, range: 170, fireDelay: 750 },
      { cost: 70, damage: 24, range: 185, fireDelay: 500, perk: 'Schiesst schneller!' },
      { cost: 110, damage: 30, range: 200, fireDelay: 480, arrows: 2, perk: 'Zwei Schützen: 2 Pfeile auf einmal!' },
    ],
  },

  temple: {
    name: 'Tempel',
    short: 'Tempel',
    kind: 'ranged',
    magic: true, // später wichtig: Magie wirkt gut gegen Rüstung
    color: 0xe9c25a,
    projectile: { shape: 'orb', key: 'fx-orb', speed: 420 },
    levels: [
      { cost: 100, damage: 46, range: 145, fireDelay: 1500 },
      { cost: 90, damage: 64, range: 155, fireDelay: 1350, chain: 1, perk: 'Magie springt auf einen 2. Gegner!' },
      { cost: 130, damage: 88, range: 165, fireDelay: 1200, chain: 2, perk: 'Magie springt auf 3 Gegner!' },
    ],
  },

  barracks: {
    name: 'Hoplitenkaserne',
    short: 'Kaserne',
    kind: 'barracks',
    color: 0xb5523a,
    rallyRange: 150, // so weit darf der Sammelplatz der Hopliten von der Kaserne entfernt sein
    levels: [
      { cost: 80, soldiers: 3, health: 90, damage: 8, attackDelay: 1000, respawn: 8000 },
      { cost: 80, soldiers: 4, health: 130, damage: 12, attackDelay: 950, respawn: 7000, perk: '4 Hopliten!' },
      { cost: 110, soldiers: 5, health: 180, damage: 17, attackDelay: 900, respawn: 6000, perk: '5 Hopliten!' },
    ],
  },
};

// Reihenfolge im Baumenü
export const BUILD_ORDER = ['archer', 'temple', 'barracks'];
