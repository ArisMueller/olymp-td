// Die Götter. Vor der Karte wählt man einen davon.
// Seine zwei Kräfte liegen auf den Tasten D und F und lassen sich nur während einer Welle einsetzen.
// Die Abklingzeit (cooldown) läuft nur während der Wellen weiter, in der Bauphase bleibt sie stehen.
//
// target = 'point' (an der Stelle der Maus, überall auf der Karte),
//          'path'  (an der Stelle der Maus, aber auf dem Weg),
//          'none'  (wirkt sofort, ohne zu zielen)
// radius = Grösse des Gebiets, duration = Wirkdauer, cooldown = Abklingzeit (alles in ms bzw. Bildpunkten)

export const GODS = {
  zeus: {
    name: 'Zeus',
    title: 'König der Götter',
    color: 0xf2d35b,
    text: '#f2d35b',
    desc: 'Herrscht über Himmel und Wetter. Seine Waffe ist der Blitz, sein Tier der Adler.',
    powers: [
      {
        id: 'bolt',
        name: 'Blitzschlag',
        key: 'D',
        target: 'point',
        cooldown: 60000,
        radius: 55,
        damage: 600, // Magie: geht durch Rüstung
        duration: 1000, // so lange sind Getroffene betäubt
        desc: 'Ein gewaltiger Blitz auf die Stelle der Maus. Riesiger Schaden, ideal gegen Bosse.',
      },
      {
        id: 'eagle',
        name: 'Adler des Zeus',
        key: 'F',
        target: 'none',
        cooldown: 75000,
        duration: 20000,
        damage: 40, // pro Sturzflug
        diveDelay: 1000, // Pause zwischen zwei Sturzflügen
        desc: 'Ein Adler kreist 20 Sekunden über dem Weg und stösst auf Gegner herab, am liebsten auf Flieger.',
      },
    ],
  },

  ares: {
    name: 'Ares',
    title: 'Gott des Krieges',
    color: 0xe0563b,
    text: '#ff7a5c',
    desc: 'Die wilde Seite des Kampfes. Seine Söhne Phobos (Furcht) und Deimos (Schrecken) begleiten ihn.',
    powers: [
      {
        id: 'fear',
        name: 'Phobos und Deimos',
        key: 'D',
        target: 'point',
        cooldown: 60000,
        radius: 110,
        duration: 3500, // so lange rennen sie zurück (Bosse halb so lange)
        desc: 'Gegner in einem Gebiet bekommen Angst, drehen um und rennen ein paar Sekunden zurück.',
      },
      {
        id: 'warriors',
        name: 'Ruf zu den Waffen',
        key: 'F',
        target: 'path',
        cooldown: 75000,
        radius: 45,
        count: 3,
        duration: 20000,
        health: 160,
        damage: 14,
        attackDelay: 800,
        desc: 'Drei wilde Krieger erscheinen auf dem Weg und kämpfen 20 Sekunden für dich.',
      },
    ],
  },

  hera: {
    name: 'Hera',
    title: 'Königin der Götter',
    color: 0x3fb8af,
    text: '#6fd0c8',
    desc: 'Beschützt Familie und Heim. Ihr Tier ist der Pfau. Streng, aber wer das Küstendorf verteidigt, hat sie auf seiner Seite.',
    powers: [
      {
        id: 'wrath',
        name: 'Zorn der Hera',
        key: 'D',
        target: 'point',
        cooldown: 60000,
        radius: 120,
        duration: 8000, // so lange liegt der Fluch auf dem Gebiet
        slow: 0.5, // Gegner im Fluch laufen nur halb so schnell ...
        vulnerable: 1.3, // ... und nehmen 30 % mehr Schaden
        desc: 'Ein Fluch auf ein Gebiet: Gegner dort sind langsamer und nehmen mehr Schaden.',
      },
      {
        id: 'cow',
        name: 'Muh!',
        key: 'F',
        target: 'point',
        cooldown: 75000,
        radius: 110,
        duration: 5000,
        desc: 'Gegner in einem Gebiet werden zu Kühen: Sie trotten langsam und kämpfen nicht. Bosse werden nur langsamer.',
      },
    ],
  },
};

export const GOD_ORDER = ['zeus', 'ares', 'hera'];
