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
// swarm       = Schwarm-Vogel: jeder fliegt etwas anders hoch, damit der Schwarm nicht wie eine Linie aussieht
// hover       = schwebt (Geist): wippt sanft auf und ab statt Schritte zu machen
// blunt       = schlägt dumpf zu (Funken wie bei einer Keule)
// featherTint = Farbe der Federn, wenn ein Flieger abstürzt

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

  // ---------- Neue Gegner vom Bergpass (Karte 2) ----------

  // Lebende Statue: von Medusas Zauber erweckt. Langsam, sehr zäh, Pfeile prallen fast ab.
  golem: {
    sprite: 'golem', // Bild in art/foes2.js
    name: 'Steinwächter',
    health: 240,
    speed: 32,
    reward: 26,
    damage: 14,
    attackDelay: 1500,
    size: 30,
    color: 0x9a8a72,
    armor: 0.8,
    blunt: true,
    intro: 'Steinwächter: langsam und sehr zäh, Pfeile prallen fast ab. Tempel helfen!',
  },

  // Stymphalischer Vogel: kommt im Schwarm, wirft Bronzefedern auf Hopliten und Helden
  crane: {
    sprite: 'crane', // Bild in art/foes2.js
    name: 'Stymphalischer Vogel',
    health: 16,
    speed: 100,
    reward: 4,
    damage: 0,
    attackDelay: 1000,
    size: 16,
    color: 0xd09850,
    flying: true,
    swarm: true,
    featherTint: [0xd09850, 0xffe0a0],
    ranged: { damage: 3, range: 120, delay: 2000, key: 'fx-bronze-feather' },
    intro: 'Stymphalische Vögel: ein ganzer Schwarm! Sie werfen Bronzefedern auf deine Hopliten',
  },

  // Schattengeist eines gefallenen Kriegers: Magie wirkt kaum, Pfeile und Hopliten schon
  shade: {
    sprite: 'shade', // Bild in art/foes2.js
    name: 'Schatten-Hoplit',
    health: 90,
    speed: 62,
    reward: 13,
    damage: 7,
    attackDelay: 1000,
    size: 22,
    color: 0x583c80,
    magicResist: 0.75,
    hover: true,
    intro: 'Schattengeister: Magie wirkt kaum, aber Pfeile und Hopliten treffen sie',
  },

  // ---------- Neue Gegner im Labyrinth (Karte 3) ----------

  // Stierkrieger: stürmt auf den ersten Hopliten los und wirft ihn um, dann kämpft er normal
  bullman: {
    sprite: 'bullman', // Bild in art/foes3.js
    name: 'Stierkrieger',
    health: 180,
    speed: 48,
    reward: 24,
    damage: 12,
    attackDelay: 1300,
    size: 28,
    color: 0x6a4028,
    armor: 0.35,
    blunt: true,
    // Ansturm: sieht er Hopliten näher als range, rennt er boost-mal so schnell los (höchstens time ms);
    // der erste, den er erreicht, liegt knock ms am Boden. Nach again ms kann er wieder stürmen.
    charge: { range: 120, boost: 2.6, time: 1600, knock: 2000, again: 7000 },
    intro: 'Stierkrieger: stürmen los und werfen deine Hopliten um',
  },

  // Bleiche Höhlenspinne: spinnt Türme ein, die dann langsamer schiessen
  spider: {
    sprite: 'spider', // Bild in art/foes3.js
    name: 'Höhlenspinne',
    health: 48,
    speed: 88,
    reward: 9,
    damage: 4,
    attackDelay: 800,
    size: 20,
    color: 0xd4cebe,
    // Netz: bleibt kurz stehen und schiesst auf einen Turm näher als range;
    // der Turm schiesst duration ms lang nur noch slow-mal so schnell. Erstes Netz nach first ms, dann alle every ms.
    web: { range: 150, first: 1500, every: 7000, duration: 4000, slow: 0.5 },
    intro: 'Höhlenspinnen: spinnen deine Türme ein, dann schiessen sie halb so schnell',
  },

  // Bronzekäfer des Daidalos: schnell, in Gruppen; zerbricht einer, sprühen Funken auf Hopliten
  beetle: {
    sprite: 'beetle', // Bild in art/foes3.js
    name: 'Bronzekäfer',
    health: 18,
    speed: 100,
    reward: 5,
    damage: 3,
    attackDelay: 900,
    size: 14,
    color: 0xd09850,
    armor: 0.2,
    // Funken beim Zerbrechen: damage Schaden für Hopliten und Held näher als radius
    sparks: { radius: 46, damage: 6 },
    intro: 'Bronzekäfer: schnell und in Gruppen. Zerbricht einer, sprühen Funken auf deine Hopliten',
  },

  // ---------- Neue Gegner in der Unterwelt (Karte 4) ----------

  // Seele mit Fährgeld (Schatten der Toten): geht durch Hopliten hindurch, nur Türme und der Held treffen sie
  soul: {
    sprite: 'soul', // Bild in art/foes4.js
    name: 'Seele der Toten',
    health: 60,
    speed: 56,
    reward: 9,
    damage: 0,
    attackDelay: 1000,
    size: 20,
    color: 0x8a9c88,
    ghost: true, // Hopliten können sie nicht aufhalten
    intro: 'Seelen der Toten: gehen durch deine Hopliten hindurch! Nur Türme und der Held treffen sie',
  },

  // Erinye (Furie mit Schlangenhaar): fliegt, ihr Schrei jagt Hopliten davon
  erinys: {
    sprite: 'erinys', // Bild in art/foes4.js
    name: 'Erinye',
    health: 85,
    speed: 72,
    reward: 15,
    damage: 0,
    attackDelay: 1000,
    size: 22,
    color: 0x3a2a30,
    flying: true,
    featherTint: [0x3a2a30, 0x5a2a34],
    // Schrei: zuerst nach first ms, dann alle every ms; Hopliten näher als radius fliehen flee ms lang zur Kaserne
    scream: { first: 2000, every: 6500, radius: 95, flee: 2000 },
    intro: 'Erinyen: fliegen, und ihr Schrei jagt deine Hopliten 2 Sekunden lang davon',
  },

  // Flammenhund (Höllenhund): schnell, im Rudel; fällt einer, rasen die anderen kurz los
  hound: {
    sprite: 'hound', // Bild in art/foes4.js
    name: 'Höllenhund',
    health: 50,
    speed: 92,
    reward: 7,
    damage: 5,
    attackDelay: 700,
    size: 20,
    color: 0x262020,
    // Wut des Rudels: fällt ein Hund, rennen alle anderen Hunde näher als radius time ms lang boost-mal so schnell
    pack: { radius: 300, boost: 1.9, time: 3000 },
    intro: 'Höllenhunde: kommen im Rudel. Fällt einer, rasen die anderen wütend los',
  },

  // Medusa, Boss vom Bergpass (Karte 2). Ihre Fähigkeiten stehen in objects/Medusa.js.
  medusa: {
    sprite: 'medusa', // Bild in art/medusa.js
    kind: 'medusa', // eigenes Verhalten (objects/Medusa.js)
    name: 'Medusa',
    health: 2200,
    speed: 26,
    reward: 200,
    damage: 22,
    attackDelay: 1400,
    size: 50,
    color: 0x3f7d3a,
    armor: 0.4,
    magicResist: 0.3,
    livesCost: 10,
    boss: true,
    ranged: { damage: 9, range: 150, delay: 1700, key: 'fx-arrow' }, // Bogen (ohne Gift)
    // Blick: zuerst nach first ms, dann alle every ms, abwechselnd Turm und Kegel; warn = Vorwarnung
    gaze: { first: 4000, every: 6500, warn: 1500, towerRange: 260, towerStone: 5000, coneRange: 170, coneAngle: 60, coneStone: 3000 },
    // Schlangenhaar: alle every ms Gift für alle im Umkreis radius (dps Schaden pro Sekunde, duration ms lang)
    poison: { every: 1000, radius: 48, dps: 5, duration: 3000 },
    // Schlangenbrut: alle every ms kriechen count Schlangen aus ihrem Haar
    brood: { first: 6000, every: 10000, count: 3, type: 'snake' },
    // Wut ab halbem Leben: schneller, Blick und Brut öfter (Faktoren für die Wartezeit)
    rage: { at: 0.5, speed: 1.4, gaze: 0.6, brood: 0.7 },
    intro: 'BOSS: Medusa! Wer in ihren Blick gerät, wird zu Stein',
  },

  // Der Minotaurus, Boss im Labyrinth (Karte 3). Seine Fähigkeiten stehen in objects/Minotaur.js.
  minotaur: {
    sprite: 'minotaur', // Bild in art/minotaur.js
    kind: 'minotaur', // eigenes Verhalten (objects/Minotaur.js)
    name: 'Minotaurus',
    health: 2600,
    speed: 26,
    reward: 250,
    damage: 26,
    attackDelay: 1500,
    size: 56,
    color: 0x544856,
    armor: 0.35,
    magicResist: 0.2,
    livesCost: 10,
    boss: true,
    // Ansturm und Packen, abwechselnd: zuerst nach first ms, dann alle every ms. Vorher scharrt er warn ms lang,
    // ein roter Pfeil am Boden zeigt, wohin.
    move: { first: 5000, every: 8000, warn: 1500 },
    // Durchbruch: rennt distance Bildpunkte mit speed den Weg entlang, wer näher als width ist, liegt knock ms am Boden
    // (und bekommt hit-mal seinen Schaden). Danach steht er tired ms erschöpft da und nimmt tiredTaken-mal so viel Schaden.
    rush: { distance: 230, speed: 260, width: 34, knock: 2000, hit: 1, tired: 3000, tiredTaken: 2 },
    // Packen: wer näher als range ist, wird hochgehoben und weggeschleudert (throw-mal Schaden, stun ms betäubt)
    grab: { range: 80, throw: 1.5, stun: 3000 },
    // Gebrüll: alle every ms kommt aus jedem Eingang count-mal type
    roar: { first: 9000, every: 12000, type: 'bullman', count: 1 },
    // Felsbrocken aus der Wand auf einen Turm näher als range: der Turm schiesst silence ms nicht
    boulder: { first: 7000, every: 11000, range: 320, silence: 4000 },
    // Wut ab halbem Leben: schneller, stürmt und packt öfter (Faktor für die Wartezeit)
    rage: { at: 0.5, speed: 1.35, move: 0.6 },
    intro: 'BOSS: Der Minotaurus! Weiche dem roten Pfeil aus und schlag zu, wenn er erschöpft ist',
  },

  // Kerberos, der dreiköpfige Wächter der Unterwelt (Karte 4, Welle 11). Seine Fähigkeiten stehen in objects/Kerberos.js.
  kerberos: {
    sprite: 'kerberos', // Bild in art/kerberos.js
    kind: 'kerberos', // eigenes Verhalten (objects/Kerberos.js)
    name: 'Kerberos',
    health: 2400,
    speed: 27,
    reward: 300,
    damage: 26,
    attackDelay: 1300,
    size: 64,
    color: 0x262020,
    armor: 0.3,
    magicResist: 0.25,
    livesCost: 10,
    boss: true,
    // Drei Köpfe: zuerst nach first ms, dann alle every ms greift der nächste Kopf an (Biss, Feuer, Heulen),
    // sobald jemand näher als range ist
    heads: { first: 2500, every: 2600, range: 110 },
    bite: { hit: 2.2 }, // Biss: so viel mal sein Schaden
    // Feuerkegel: range weit, angle Grad offen; hit-mal Schaden sofort, dann brennen sie burn ms lang (dps-mal Schaden pro Sekunde)
    fire: { range: 130, angle: 70, hit: 0.6, burn: 3000, dps: 0.3 },
    howl: { radius: 120, flee: 1500 }, // Heulen: Hopliten so nah fliehen flee ms
    // Rudel rufen: alle every ms rennt aus jeder Höhle count-mal type heraus
    call: { first: 7000, every: 12000, type: 'hound', count: 1 },
    // Riesensprung, wenn ihn jemand aufhält: duckt sich warn ms, springt distance Bildpunkte (speed, height hoch);
    // wer bei der Landung näher als radius ist, bekommt hit-mal Schaden und liegt knock ms am Boden
    jump: { first: 4000, every: 9000, warn: 900, distance: 150, speed: 300, height: 40, radius: 60, hit: 1, knock: 2000 },
    // Leier des Orpheus: steht der Held mit der Leier näher als radius, schläft er alle every ms time ms lang
    // und nimmt dann taken-mal so viel Schaden
    sleep: { first: 3000, every: 15000, time: 3000, taken: 2, radius: 170 },
    intro: 'BOSS: Kerberos, der dreiköpfige Wächter! Mit der Leier des Orpheus schläft er ein',
  },

  // Hades, Herr der Unterwelt: der Endboss (Karte 4, Welle 12). Seine Fähigkeiten stehen in objects/Hades.js.
  hades: {
    sprite: 'hades', // Bild in art/hades.js
    kind: 'hades', // eigenes Verhalten (objects/Hades.js)
    name: 'Hades',
    health: 2700,
    speed: 24,
    reward: 250,
    damage: 32,
    attackDelay: 1400,
    size: 46,
    color: 0x26222e,
    armor: 0.35,
    magicResist: 0.35,
    livesCost: 20, // kommt er durchs Tor, ist alles verloren
    boss: true,
    // Helm der Unsichtbarkeit: zuerst nach first ms, dann alle every ms für time ms unsichtbar (die Türme treffen ihn nicht)
    helm: { first: 5000, every: 15000, time: 4000 },
    // Totenheer: alle every ms stehen die count zuletzt besiegten Gegner als Schatten auf (mit health-mal so viel Leben)
    army: { first: 8000, every: 14000, count: 5, health: 0.6 },
    // Schwarze Flammen ab halbem Leben: schneller, Helm und Totenheer öfter (Faktor für die Wartezeit)
    rage: { at: 0.5, speed: 1.3, often: 0.6 },
    // Licht der Oberwelt: zwischen x from und x to (Tor) nimmt er bis zu (1 + taken)-mal so viel Schaden
    light: { from: 700, to: 1212, taken: 1.2 },
    // Vom Thron aus (Wellen from bis 11): alle every ms lähmt er einen Turm daze ms lang
    throne: { from: 6, first: 12000, every: 32000, daze: 2500 },
    intro: 'ENDBOSS: Hades, Herr der Unterwelt! Er wird unsichtbar und ruft die Toten zurück',
  },

  snake: {
    sprite: 'snake', // Bild in art/medusa.js
    name: 'Schlange',
    health: 22,
    speed: 120,
    reward: 2,
    damage: 3,
    attackDelay: 800,
    size: 14,
    color: 0x4e9a3e,
    intro: 'Schlangen aus Medusas Haar: klein und schnell',
  },
};
