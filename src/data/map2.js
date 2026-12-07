// Karte 2: Bergpass (Medusas Tempel)
// Alles in Bildpunkten (Pixel). Das Spielfeld ist 1280 breit und 720 hoch, (0, 0) ist oben links.
// Der Weg schlängelt sich in drei Kehren vom Pass oben rechts hinunter zum Tor unten (Entscheid W1).
// Die Landschaft hat drei Stufen (Terrassen), dazwischen kleine Felswände.

export const MAP2 = {
  name: 'Bergpass',

  // Startwerte
  startGold: 260,
  startLives: 20,
  // Gegner sind hier von Anfang an zäher (der Held ist ja auch schon stärker). Vorläufig, wird noch ausprobiert.
  healthBase: 1.6,

  // Der Weg der Gegner: Sie kommen oben rechts über den Pass.
  path: [
    { x: 1050, y: -40 },
    { x: 1050, y: 130 },
    { x: 230, y: 130 },
    { x: 230, y: 300 },
    { x: 1050, y: 300 },
    { x: 1050, y: 470 },
    { x: 470, y: 470 },
    { x: 470, y: 760 },
  ],
  pathWidth: 56,

  // Hier steht der Held am Anfang (mittlere Terrasse)
  heroStart: { x: 640, y: 385 },
  // Hier kommt er nach einer Niederlage zurück (beim Tor)
  heroRespawn: { x: 575, y: 545 },

  // Hier zeigt sich Medusa als Vorbote (Welle 5): vor ihrem Tempel auf dem Felsen rechts
  medusaPerch: { x: 1180, y: 296 },

  // Bauplätze für Türme (vorläufig, der Spieler setzt sie noch mit dem Bauplatz-Werkzeug)
  buildSpots: [
    // zwischen Kehre 1 und 2
    { x: 330, y: 205 },
    { x: 470, y: 205 },
    { x: 610, y: 205 },
    { x: 750, y: 205 },
    { x: 890, y: 205 },
    // zwischen Kehre 2 und 3
    { x: 360, y: 375 },
    { x: 520, y: 375 },
    { x: 780, y: 375 },
    { x: 930, y: 375 },
    // unter Kehre 3, beim Tor
    { x: 600, y: 540 },
    { x: 760, y: 540 },
    { x: 920, y: 540 },
    { x: 360, y: 540 },
    // links neben der ersten Rampe und rechts neben der zweiten
    { x: 150, y: 215 },
    { x: 1130, y: 380 },
  ],
  // Das Aussehen (Felsen, Tempel, Wasserfall, Tor) steht in art/map2Background.js
};
