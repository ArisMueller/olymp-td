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

  // Hades sitzt von Anfang an auf seinem Thron am Styx (Mitte unten des Throns)
  hadesThrone: { x: 785, y: 215 },
  // die drei Höhlen links (für den Vorboten von Kerberos und das Ende, wenn sie einstürzen)
  caves: [120, 350, 580],

  // 15 Bauplätze, gesetzt vom Spieler mit dem Bauplatz-Werkzeug (08.12.)
  buildSpots: [
    { x: 130, y: 195 },
    { x: 130, y: 275 },
    { x: 125, y: 420 },
    { x: 115, y: 510 },
    { x: 275, y: 435 },
    { x: 270, y: 260 },
    { x: 420, y: 260 },
    { x: 375, y: 440 },
    { x: 610, y: 440 },
    { x: 615, y: 265 },
    { x: 780, y: 405 },
    { x: 855, y: 400 },
    { x: 1035, y: 255 },
    { x: 1035, y: 375 },
    { x: 860, y: 255 },
  ],
  // Das Aussehen (Wiesen, Styx, Höhlen, Tor) steht in art/map4Background.js
};
