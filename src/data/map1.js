// Karte 1: Küstendorf
// Alles in Bildpunkten (Pixel). Das Spielfeld ist 1280 breit und 720 hoch.
// (0, 0) ist oben links.

export const MAP1 = {
  name: 'Küstendorf',

  // Startwerte
  startGold: 300, // 08.12.: mit 220 reichte es auf Normal nur für 2 Türme, die Satyrn in Welle 2 kamen durch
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

  // Bauplätze für Türme (viele, damit man frei wählen kann; nie werden alle besetzt)
  // Gesetzt mit dem Bauplatz-Werkzeug. Abstand zum Weg mindestens 62, zueinander mindestens 66.
  buildSpots: [
    // 0–9: Plätze in den Kurven, nah am Weg
    { x: 165, y: 220 },
    { x: 370, y: 250 },
    { x: 545, y: 350 },
    { x: 460, y: 490 },
    { x: 620, y: 130 },
    { x: 785, y: 130 },
    { x: 785, y: 270 },
    { x: 880, y: 480 },
    { x: 1020, y: 490 },
    { x: 1100, y: 490 },
    // 10–23: vom Spieler dazugesetzt
    { x: 235, y: 215 },
    { x: 235, y: 340 },
    { x: 365, y: 485 },
    { x: 375, y: 345 },
    { x: 560, y: 495 },
    { x: 685, y: 345 },
    { x: 540, y: 235 },
    { x: 705, y: 270 },
    { x: 870, y: 265 },
    { x: 695, y: 135 },
    { x: 870, y: 130 },
    { x: 1025, y: 275 },
    { x: 880, y: 395 },
    { x: 875, y: 575 },
  ],
  // Das Aussehen (Wiese, Meer, Bäume, Häuser, Stadttor) steht in art/map1Background.js
};
