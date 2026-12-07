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
  heroStart: { x: 555, y: 400 },
  // Hier kommt er nach einer Niederlage zurück (beim Tor)
  heroRespawn: { x: 525, y: 550 },

  // Hier zeigt sich Medusa als Vorbote (Welle 5): vor ihrem Tempel auf dem Felsen rechts
  medusaPerch: { x: 1180, y: 296 },

  // Bauplätze für Türme, gesetzt vom Spieler mit dem Bauplatz-Werkzeug (07.12.)
  buildSpots: [
    // zwischen Kehre 1 und 2
    { x: 975, y: 195 },
    { x: 790, y: 195 },
    { x: 605, y: 195 },
    { x: 445, y: 195 },
    { x: 320, y: 210 },
    // zwischen Kehre 2 und 3
    { x: 315, y: 365 },
    { x: 485, y: 365 },
    { x: 625, y: 365 },
    { x: 850, y: 365 },
    { x: 975, y: 365 },
    // links neben der ersten Rampe
    { x: 150, y: 300 },
    // unter Kehre 3, beim Tor
    { x: 995, y: 540 },
    { x: 840, y: 540 },
    { x: 610, y: 535 },
    { x: 400, y: 500 },
  ],
  // Das Aussehen (Felsen, Tempel, Wasserfall, Tor) steht in art/map2Background.js
};
