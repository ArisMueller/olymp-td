// Die Helden. Man wählt vor der Karte einen davon und steuert ihn während der Welle
// wie in einem MOBA: Rechtsklick zum Laufen oder Angreifen, Fähigkeiten auf Q, W, E.
//
// health = Lebenspunkte, damage/attackDelay = Schaden und Pause zwischen Angriffen,
// attackRange = Reichweite des Auto-Angriffs (Nahkampf etwa 30, Fernkampf mehr),
// armor = so viel Anteil vom Schaden wird abgewehrt, speed = Bildpunkte pro Sekunde,
// regen = so viele Lebenspunkte pro Sekunde erholt er sich, wenn er nicht kämpft.
//
// Fähigkeiten:
//   target = 'self' (wirkt rund um den Helden), 'point' (an der Stelle der Maus),
//            'line' (in Richtung der Maus), 'enemy' (der Gegner, auf den die Maus zeigt)
//   cooldown = Abklingzeit bis zum nächsten Einsatz (Millisekunden)
//   radius / castRange / length = Grössen in Bildpunkten
//   damage / duration = Schaden und Wirkdauer bei Rang 1 (werden mit jedem Rang stärker)

// ---------- Stufen und Erfahrung ----------
export const HERO_MAX_LEVEL = 13;
export const HERO_LEVEL_BONUS = 0.08; // +8 % Leben und Schaden pro Stufe
export const XP_RADIUS = 300; // besiegte Gegner in diesem Umkreis geben dem Helden Erfahrung
export const XP_FACTOR = 0.6; // Erfahrung pro Gegner = sein Gold-Wert × diese Zahl
export const xpToNextLevel = (level) => 60 + 40 * level;

// ---------- Fähigkeiten verbessern ----------
export const MAX_RANK = 5;
export const RANK_POWER = 0.25; // +25 % Schaden und Dauer pro Rang
export const RANK_COOLDOWN = 0.08; // -8 % Abklingzeit pro Rang

// ---------- Rückkehr nach einer Niederlage ----------
export const respawnTime = (level) => 8000 + 1000 * level;

export const HEROES = {
  // Brahm (Yannicks Freund): gross, blond, grünes Gewand, kämpft mit der Keule (id bleibt 'herkules')
  herkules: {
    name: 'Brahm',
    role: 'Der Tank: hält viel aus und kämpft ganz vorne',
    size: 1.12, // grösser als die anderen
    color: 0x2e9e4f, // grün
    health: 420,
    damage: 25,
    attackDelay: 1000,
    attackRange: 30,
    armor: 0.3,
    speed: 95,
    regen: 10,
    abilities: [
      {
        id: 'club',
        name: 'Keulenwirbel',
        key: 'Q',
        target: 'self',
        cooldown: 10000,
        radius: 90,
        damage: 130,
        desc: 'Wirbelt die Keule herum und trifft alle Gegner rundherum.',
      },
      {
        id: 'stomp',
        name: 'Erdstampfer',
        key: 'W',
        target: 'self',
        cooldown: 16000,
        radius: 120,
        damage: 50,
        duration: 2000,
        desc: 'Schlägt auf den Boden: Gegner rundherum sind kurz betäubt.',
      },
      {
        id: 'boulder',
        name: 'Felsbrocken',
        key: 'E',
        target: 'point',
        cooldown: 12000,
        castRange: 350,
        radius: 75,
        damage: 230,
        desc: 'Wirft einen Felsen an die Stelle der Maus.',
      },
    ],
  },

  // Arisienne: blau, etwas kleiner und dafür schneller, kämpft mit Speeren (id bleibt 'athene')
  athene: {
    name: 'Arisienne',
    role: 'Der Stratege: kämpft aus der Ferne und schützt seine Hopliten',
    size: 0.9, // etwas kleiner
    color: 0x3d7fe0, // blau
    health: 300,
    damage: 21, // etwas weniger als die anderen: er ist schneller und trifft aus der Ferne
    attackDelay: 1000,
    attackRange: 170,
    pierceEvery: 3, // jeder dritte Speer durchbohrt das Ziel ...
    pierceExtra: 120, // ... und fliegt noch so weit dahinter weiter
    armor: 0.1,
    speed: 118, // schneller als die anderen
    regen: 8,
    abilities: [
      {
        id: 'rain',
        name: 'Speerhagel',
        key: 'Q',
        target: 'point',
        cooldown: 10000,
        castRange: 380,
        radius: 85,
        damage: 70, // pro Speer-Welle, es kommen 3 Wellen
        volleys: 3,
        desc: 'Drei Wellen von Speeren regnen auf die Stelle der Maus, auch auf Flieger.',
      },
      {
        id: 'aegis',
        name: 'Hagges-Schild',
        key: 'W',
        target: 'self',
        cooldown: 15000,
        radius: 200,
        duration: 6000,
        heal: 0.25, // heilt sofort diesen Anteil der Lebenspunkte
        desc: 'Arisienne und Hopliten in der Nähe werden geheilt und nehmen eine Weile 70 % weniger Schaden.',
      },
      {
        id: 'spear',
        name: 'Speer der Weisheit',
        key: 'E',
        target: 'line',
        cooldown: 9000,
        length: 420,
        width: 34,
        damage: 150,
        desc: 'Magischer Speer Richtung Maus: trifft alle Gegner in einer Linie, auch Gepanzerte.',
      },
    ],
  },

  yannick: {
    name: 'Yanndalf', // Yannick, der Held des Spiels «Yanndalf's Revenge»: breit, muskulös, Glatze
    size: 1.04,
    wide: 1.14, // breiter gebaut
    role: 'Der Kreisläufer: klammert und bringt Gegner durcheinander',
    color: 0x16a085,
    health: 340,
    damage: 23,
    attackDelay: 950,
    attackRange: 30,
    armor: 0.15,
    speed: 105,
    regen: 9,
    abilities: [
      {
        // Klammern wie am Kreis: Yanndalf wird zur Wand. Alle Gegner am Boden, die ihn erreichen,
        // bleiben an ihm hängen und bekommen leichten Schaden. Er selbst kann sich so lange nicht bewegen.
        id: 'clinch',
        name: 'Klammern',
        key: 'Q',
        target: 'self',
        cooldown: 16000,
        radius: 75, // so weit reicht die Wand
        duration: 4000, // so lange hält er (Bosse nur halb so lange, Flieger gar nicht)
        damage: 8, // Schaden alle halbe Sekunde an alle Gegner an der Wand (wenig: es geht um Zeit)
        desc: 'Wird zur Wand: Gegner bleiben an ihm hängen und nehmen leichten Schaden.',
      },
      {
        id: 'confuse',
        name: 'Verwirrung',
        key: 'W',
        target: 'self',
        cooldown: 18000,
        radius: 130,
        duration: 3500,
        desc: 'Gegner in der Nähe werden verwirrt und greifen sich gegenseitig an.',
      },
      {
        id: 'kempa',
        name: 'Kempa-Trick',
        key: 'E',
        target: 'point',
        cooldown: 11000,
        castRange: 300,
        radius: 80,
        damage: 150,
        duration: 600,
        desc: 'Springt zur Maus und landet mit Wucht: Schaden rundherum.',
      },
    ],
  },
};

export const HERO_ORDER = ['herkules', 'athene', 'yannick'];
