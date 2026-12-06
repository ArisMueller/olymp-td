// Die Werte der Gegner.
// health = Lebenspunkte, speed = Bildpunkte pro Sekunde,
// reward = Gold, das man fürs Besiegen bekommt, size = Grösse des Platzhalters.
// damage/attackDelay = wie fest und wie oft er Hopliten schlägt, die ihn aufhalten.

export const ENEMIES = {
  soldier: {
    name: 'Soldat der Unterwelt',
    health: 40,
    speed: 70,
    reward: 6,
    damage: 4,
    attackDelay: 1000,
    size: 22,
    color: 0x5a2a6e,
  },
  brute: {
    name: 'Schwerer Soldat',
    health: 140,
    speed: 45,
    reward: 15,
    damage: 10,
    attackDelay: 1200,
    size: 30,
    color: 0x2e1638,
  },
};
