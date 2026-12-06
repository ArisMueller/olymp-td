// Die Werte der Türme.
// range = Reichweite in Bildpunkten, fireDelay = Pause zwischen zwei Schüssen in Millisekunden
// (1000 Millisekunden = 1 Sekunde), damage = Schaden pro Treffer.

export const TOWERS = {
  archer: {
    name: 'Bogenschützen',
    cost: 70,
    range: 170,
    fireDelay: 800,
    damage: 12,
    arrowSpeed: 600, // Bildpunkte pro Sekunde
    color: 0x3f6fb5,
  },
};
