// Karte 1: Küstendorf
// Alles in Bildpunkten (Pixel). Das Spielfeld ist 1280 breit und 720 hoch.
// (0, 0) ist oben links.

export const MAP1 = {
  name: 'Küstendorf',

  // Startwerte
  startGold: 220,
  startLives: 20,

  // Der Weg der Gegner: Sie laufen von Punkt zu Punkt.
  // Der erste und letzte Punkt liegen ausserhalb des Bildschirms.
  path: [
    { x: -40, y: 150 },
    { x: 300, y: 150 },
    { x: 300, y: 420 },
    { x: 620, y: 420 },
    { x: 620, y: 200 },
    { x: 950, y: 200 },
    { x: 950, y: 560 },
    { x: 1320, y: 560 },
  ],
  pathWidth: 56,

  // Hier steht der Held am Anfang
  heroStart: { x: 560, y: 470 },
  // Hier kommt er nach einer Niederlage zurück (beim Stadttor)
  heroRespawn: { x: 1150, y: 500 },

  // Bauplätze für Türme
  buildSpots: [
    { x: 420, y: 90 },
    { x: 180, y: 240 },
    { x: 460, y: 300 },
    { x: 460, y: 520 },
    { x: 730, y: 320 },
    { x: 780, y: 100 },
    { x: 820, y: 480 },
    { x: 1060, y: 380 },
    { x: 1100, y: 460 },
  ],

  // Farben der Platzhalter (später kommen echte Grafiken)
  colors: {
    grass: 0x6f8f3e,
    path: 0xd9c08a,
    spot: 0x8a7a5a,
  },
};
