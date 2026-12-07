// Die Werte der Gegner.
//
// health     = Lebenspunkte
// speed      = Bildpunkte pro Sekunde
// reward     = Gold fürs Besiegen
// damage, attackDelay = wie fest und wie oft er Hopliten schlägt, die ihn aufhalten
// size        = Grösse (für Treffer, Schatten und Lebensbalken), sprite = welches Bild
//
// Besondere Eigenschaften (wenn nicht angegeben: aus):
// armor       = Rüstung: so viel Anteil vom normalen Schaden (Pfeile, Hopliten) wird abgewehrt.
//               0.6 heisst: nur 40 % kommen durch. Magie geht durch Rüstung hindurch.
// magicResist = Magie-Schutz: so viel Anteil vom Magie-Schaden (Tempel) wird abgewehrt.
// flying      = fliegt: Hopliten können ihn nicht aufhalten oder schlagen.
// revives     = steht so oft wieder auf, nachdem er besiegt wurde (mit halben Lebenspunkten).
// ranged      = wirft im Vorbeilaufen auf Hopliten: { damage, range, delay }
// livesCost   = so viele Leben kostet es, wenn er das Stadttor erreicht (normal 1)
// boss        = grosser Gegner mit eigenem Lebensbalken oben
// intro       = Hinweis, der beim ersten Auftauchen erscheint

export const ENEMIES = {
  soldier: {
    sprite: 'soldier', // Bild in art/units.js
    name: 'Soldat der Unterwelt',
    health: 40,
    speed: 70,
    reward: 8,
    damage: 4,
    attackDelay: 1000,
    size: 22,
    color: 0x5a2a6e,
  },

  satyr: {
    sprite: 'satyr', // Bild in art/units.js
    name: 'Satyr',
    health: 30,
    speed: 125,
    reward: 7,
    damage: 3,
    attackDelay: 900,
    size: 18,
    color: 0x9a6a3b,
    intro: 'Satyrn: sehr schnell, aber schwach',
  },

  skeleton: {
    sprite: 'skeleton', // Bild in art/units.js
    name: 'Skelettkrieger',
    health: 55,
    speed: 60,
    reward: 10,
    damage: 5,
    attackDelay: 1000,
    size: 22,
    color: 0xe0d8c0,
    revives: 1,
    intro: 'Skelettkrieger: stehen einmal wieder auf',
  },

  hoplite: {
    sprite: 'hoplite', // Bild in art/units.js
    name: 'Unterwelt-Hoplit',
    health: 120,
    speed: 45,
    reward: 20,
    damage: 9,
    attackDelay: 1200,
    size: 28,
    color: 0x4a4f5a,
    armor: 0.6,
    intro: 'Unterwelt-Hopliten: gepanzert, Pfeile wirken kaum, Magie schon',
  },

  harpy: {
    sprite: 'harpy', // Bild in art/units.js
    name: 'Harpyie',
    health: 50,
    speed: 85,
    reward: 12,
    damage: 0,
    attackDelay: 1000,
    size: 20,
    color: 0x8e44ad,
    flying: true,
    intro: 'Harpyien: fliegen über deine Hopliten hinweg',
  },

  centaur: {
    sprite: 'centaur', // Bild in art/units.js
    name: 'Zentaur',
    health: 110,
    speed: 95,
    reward: 18,
    damage: 7,
    attackDelay: 1100,
    size: 28,
    color: 0x6b4423,
    magicResist: 0.5,
    ranged: { damage: 6, range: 110, delay: 1500 },
    intro: 'Zentauren: schnell, werfen Speere auf Hopliten, Magie-Schutz',
  },

  crab: {
    sprite: 'crab', // Bild in art/units.js
    name: 'Riesenkrebs',
    health: 1600,
    speed: 24,
    reward: 150,
    damage: 30,
    attackDelay: 1600,
    size: 56,
    color: 0xc0392b,
    armor: 0.7,
    livesCost: 10,
    boss: true,
    intro: 'BOSS: der Riesenkrebs! Dicker Panzer, nur Magie hilft richtig',
  },
};
