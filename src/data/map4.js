// Karte 4: die Unterwelt, am Totenfluss Styx und den Asphodelwiesen (Entscheide W1 O1 T1, 08.12.)
// Alles in Bildpunkten (Pixel). Das Spielfeld ist 1280 breit und 720 hoch, (0, 0) ist oben links.
// Drei Höhlen links (oben, Mitte, unten), wie die drei Köpfe von Kerberos. Die Wege treffen sich
// bei (520, 350) und laufen gemeinsam zum Tor zur Oberwelt rechts.
// Alle drei Wege sind bis zum Treffpunkt gleich lang (790 Pixel), damit die Türme den Gegner richtig
// erkennen, der am weitesten gelaufen ist. Der mittlere Weg ist eigentlich kürzer: Er beginnt deshalb
// weiter links ausserhalb des Bildes (die Gegner laufen dort erst ein Stück im Dunkeln der Höhle).

// der gemeinsame Teil ab dem Treffpunkt
const SHARED = [
  { x: 520, y: 350 },
  { x: 700, y: 350 },
  { x: 700, y: 560 },
  { x: 940, y: 560 },
  { x: 940, y: 170 },
  { x: 1120, y: 170 },
  { x: 1120, y: 400 },
  { x: 1320, y: 400 },
];

// Oberer und unterer Weg bleiben lange weit weg vom mittleren und biegen erst bei x 520 zum Treffpunkt ab,
// damit zwischen den Wegen genug Wiese für Türme bleibt (Wunsch des Spielers 08.12.: «zu eng»).
const PATH_TOP = [{ x: -40, y: 120 }, { x: 240, y: 120 }, { x: 240, y: 180 }, { x: 520, y: 180 }, ...SHARED];
const PATH_MID = [{ x: -270, y: 350 }, ...SHARED];
const PATH_BOTTOM = [{ x: -40, y: 580 }, { x: 240, y: 580 }, { x: 240, y: 520 }, { x: 520, y: 520 }, ...SHARED];

export const MAP4 = {
  name: 'Unterwelt',

  // drei Eingänge: noch etwas mehr Startgold als im Labyrinth
  startGold: 450,
  startLives: 20,
  // Gegner etwas zäher als im Labyrinth (vorläufig, wird mit dem Testspieler eingestellt)
  healthBase: 1.3,

  // Drei Wege: die Gegner kommen der Reihe nach oben, in der Mitte und unten
  paths: [PATH_TOP, PATH_MID, PATH_BOTTOM],
  path: PATH_MID, // für alles, was nur einen Weg kennt
  pathWidth: 56,

  heroStart: { x: 600, y: 350 },
  heroRespawn: { x: 1160, y: 400 },

  lostText: 'Die Unterwelt ist hinauf in die Oberwelt gestiegen.',

  // VORLÄUFIGE Bauplätze, nur zum Testen: der Spieler setzt sie selbst mit dem Bauplatz-Werkzeug
  buildSpots: [
    { x: 120, y: 235 },
    { x: 120, y: 465 },
    { x: 330, y: 265 },
    { x: 440, y: 265 },
    { x: 330, y: 435 },
    { x: 440, y: 435 },
    { x: 600, y: 270 },
    { x: 610, y: 440 },
    { x: 610, y: 525 },
    { x: 820, y: 460 },
    { x: 820, y: 360 },
    { x: 820, y: 250 },
    { x: 820, y: 625 },
    { x: 1030, y: 260 },
    { x: 1030, y: 360 },
    { x: 1030, y: 470 },
    { x: 1190, y: 290 },
    { x: 1200, y: 490 },
    { x: 700, y: 190 },
    { x: 820, y: 180 },
    { x: 1200, y: 180 },
    { x: 400, y: 615 },
  ],
  // Das Aussehen (Wiesen, Styx, Höhlen, Tor) steht in art/map4Background.js
};
