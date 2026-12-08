// Karte 3: das Labyrinth des Minotaurus, tief unter der Erde (Entscheide W3 O2 T1 L1, 07.12.)
// Alles in Bildpunkten (Pixel). Das Spielfeld ist 1280 breit und 720 hoch, (0, 0) ist oben links.
// Zwei Eingänge links (oben und unten), die Wege treffen sich in der Mitte bei (420, 360)
// und laufen gemeinsam zum Tor des Palasts von Knossos rechts.
// Beide Wege sind bis zum Treffpunkt genau gleich lang (680 Pixel), damit die Türme
// den Gegner richtig erkennen, der am weitesten gelaufen ist.

// der gemeinsame Teil ab dem Treffpunkt
const SHARED = [
  { x: 420, y: 360 },
  { x: 640, y: 360 },
  { x: 640, y: 120 },
  { x: 880, y: 120 },
  { x: 880, y: 560 },
  { x: 1080, y: 560 },
  { x: 1080, y: 300 },
  { x: 1320, y: 300 },
];

const PATH_TOP = [{ x: -40, y: 140 }, { x: 200, y: 140 }, { x: 200, y: 220 }, { x: 420, y: 220 }, ...SHARED];
const PATH_BOTTOM = [{ x: -40, y: 580 }, { x: 200, y: 580 }, { x: 200, y: 500 }, { x: 420, y: 500 }, ...SHARED];

export const MAP3 = {
  name: 'Labyrinth',

  // mehr Startgold als Karte 2, weil man zwei Eingänge verteidigen muss
  startGold: 420,
  startLives: 20,
  // Gegner etwas zäher als auf Karte 1 (07.12.: 2.2 war viel zu schwer, schon Welle 1 nicht zu schaffen)
  healthBase: 1.2,

  // Zwei Wege: die Gegner kommen abwechselnd oben und unten
  paths: [PATH_TOP, PATH_BOTTOM],
  path: PATH_TOP, // für alles, was nur einen Weg kennt
  pathWidth: 56,

  heroStart: { x: 560, y: 600 },
  heroRespawn: { x: 1140, y: 300 },

  // Vorbote (Welle 5): hier rennt der Schatten des Minotaurus durch die Gänge
  minotaurRun: [{ x: 640, y: 400 }, { x: 640, y: 120 }, { x: 900, y: 120 }],

  // Bauplätze für Türme, gesetzt vom Spieler mit dem Bauplatz-Werkzeug (08.12.)
  buildSpots: [
    { x: 105, y: 205 },
    { x: 95, y: 490 },
    { x: 330, y: 415 },
    { x: 320, y: 290 },
    { x: 295, y: 125 },
    { x: 300, y: 565 },
    { x: 515, y: 425 },
    { x: 515, y: 265 },
    { x: 560, y: 205 },
    { x: 720, y: 185 },
    { x: 800, y: 185 },
    { x: 715, y: 335 },
    { x: 795, y: 335 },
    { x: 950, y: 480 },
    { x: 1010, y: 450 },
    { x: 945, y: 290 },
    { x: 995, y: 625 },
    { x: 1155, y: 395 },
    { x: 795, y: 500 },
  ],
  // Das Aussehen (Gänge, Fackeln, Wandbilder, Tor) steht in art/map3Background.js
};
