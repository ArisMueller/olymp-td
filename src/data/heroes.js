// Die Helden. Man wählt vor der Karte einen davon.
//
// health = Lebenspunkte, damage/attackDelay = Schaden und Pause zwischen Schlägen,
// armor = so viel Anteil vom Schaden wird abgewehrt, speed = Bildpunkte pro Sekunde,
// regen = so viele Lebenspunkte pro Sekunde erholt er sich, wenn er nicht kämpft,
// respawn = so lange dauert es, bis er nach einer Niederlage zurückkommt.
// Mit jeder Welle steigt er eine Stufe auf (bis Stufe 10): +8 % Leben und Schaden pro Stufe.
//
// Fähigkeiten: cooldown = Wartezeit bis zum nächsten Einsatz, radius = Wirkungsbereich
// um den Helden, duration = wie lange die Wirkung anhält (alles in Millisekunden bzw. Bildpunkten).

export const HERO_RESPAWN = 15000;
export const HERO_MAX_LEVEL = 10;
export const HERO_LEVEL_BONUS = 0.08;

export const HEROES = {
  herkules: {
    name: 'Herkules',
    role: 'Der Tank: hält viel aus und kämpft ganz vorne',
    color: 0xd35400,
    health: 420,
    damage: 20,
    attackDelay: 1000,
    armor: 0.3,
    speed: 90,
    regen: 10,
    abilities: [
      {
        id: 'club',
        name: 'Keulenwirbel',
        key: 'E',
        cooldown: 12000,
        radius: 90,
        damage: 60,
        desc: 'Wirbelt die Keule herum und trifft alle Gegner rundherum.',
      },
      {
        id: 'stomp',
        name: 'Erdstampfer',
        key: 'R',
        cooldown: 18000,
        radius: 120,
        damage: 20,
        duration: 2500,
        desc: 'Schlägt auf den Boden: Gegner rundherum sind kurz betäubt.',
      },
    ],
  },

  athene: {
    name: 'Athene',
    role: 'Die Strategin: macht Türme und Hopliten stärker',
    color: 0x5dade2,
    health: 300,
    damage: 17,
    attackDelay: 900,
    armor: 0.1,
    speed: 100,
    regen: 8,
    abilities: [
      {
        id: 'plan',
        name: 'Schlachtplan',
        key: 'E',
        cooldown: 16000,
        radius: 240,
        duration: 10000,
        desc: 'Türme in ihrer Nähe schiessen 10 Sekunden lang schneller und weiter.',
      },
      {
        id: 'aegis',
        name: 'Ägis-Schild',
        key: 'R',
        cooldown: 15000,
        radius: 180,
        duration: 8000,
        desc: 'Athene und Hopliten in der Nähe nehmen 8 Sekunden lang 70 % weniger Schaden.',
      },
    ],
  },

  yannick: {
    name: 'Yannick',
    role: 'Der Kreisläufer: packt zu und bringt Gegner durcheinander',
    color: 0x16a085,
    health: 320,
    damage: 17,
    attackDelay: 950,
    armor: 0.15,
    speed: 105,
    regen: 9,
    abilities: [
      {
        id: 'hold',
        name: 'Festhalten',
        key: 'E',
        cooldown: 15000,
        radius: 130,
        duration: 4000,
        bossDuration: 3000,
        desc: 'Packt den stärksten Gegner in der Nähe und hält ihn fest. Auch Bosse!',
      },
      {
        id: 'confuse',
        name: 'Verwirrung',
        key: 'R',
        cooldown: 20000,
        radius: 130,
        duration: 5000,
        desc: 'Gegner in der Nähe werden verwirrt und greifen sich gegenseitig an.',
      },
    ],
  },
};

export const HERO_ORDER = ['herkules', 'athene', 'yannick'];
