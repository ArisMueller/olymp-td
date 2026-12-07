// Die Wellen der Karte 1.
// Jede Welle besteht aus Gruppen: welcher Gegner, wie viele,
// und wie viele Millisekunden zwischen zwei Gegnern liegen.
// Die Gruppen einer Welle kommen nacheinander.
// Zwischen den Wellen ist Bauphase: Sie dauert, bis der Spieler die nächste Welle startet.

// Gegner werden mit jeder Welle zäher: +12 % Lebenspunkte pro Welle (Welle 1 normal).
export const WAVE_HEALTH_GROWTH = 0.12;

export const WAVES_MAP1 = [
  // 1: Aufwärmen
  [{ type: 'soldier', count: 6, gap: 1000 }],
  // 2: die ersten Satyrn (schnell: ein Held allein erwischt nicht alle, ab hier braucht man Türme)
  [
    { type: 'soldier', count: 8, gap: 700 },
    { type: 'satyr', count: 8, gap: 450 },
  ],
  // 3: Skelette
  [
    { type: 'skeleton', count: 8, gap: 800 },
    { type: 'soldier', count: 8, gap: 500 },
    { type: 'satyr', count: 4, gap: 400 },
  ],
  // 4: Gepanzerte Hopliten
  [
    { type: 'soldier', count: 10, gap: 500 },
    { type: 'hoplite', count: 4, gap: 1400 },
    { type: 'satyr', count: 6, gap: 400 },
  ],
  // 5: Harpyien
  [
    { type: 'harpy', count: 6, gap: 900 },
    { type: 'satyr', count: 8, gap: 450 },
  ],
  // 6: gemischt
  [
    { type: 'skeleton', count: 8, gap: 700 },
    { type: 'hoplite', count: 4, gap: 1400 },
    { type: 'harpy', count: 4, gap: 800 },
  ],
  // 7: Zentauren
  [
    { type: 'soldier', count: 10, gap: 500 },
    { type: 'centaur', count: 4, gap: 1500 },
  ],
  // 8: schnell und viel
  [
    { type: 'satyr', count: 12, gap: 350 },
    { type: 'centaur', count: 5, gap: 1000 },
    { type: 'harpy', count: 6, gap: 700 },
  ],
  // 9: die grosse Armee
  [
    { type: 'hoplite', count: 6, gap: 1000 },
    { type: 'skeleton', count: 10, gap: 500 },
    { type: 'centaur', count: 6, gap: 900 },
    { type: 'harpy', count: 8, gap: 600 },
  ],
  // 10: der Boss mit Begleitung
  [
    { type: 'soldier', count: 10, gap: 500 },
    { type: 'crab', count: 1, gap: 3000 },
    { type: 'skeleton', count: 8, gap: 700 },
    { type: 'hoplite', count: 4, gap: 1200 },
  ],
];

// Die Wellen der Karte 2 (Bergpass), 10 Wellen.
// VORLÄUFIG: Die neuen Gegner (lebende Statuen, Stymphalische Vögel, Schattengeister) kommen noch dazu.
// In Welle 5 zeigt sich Medusa kurz als Vorbote, in Welle 10 kommt sie selbst.
export const WAVES_MAP2 = [
  // 1
  [
    { type: 'soldier', count: 10, gap: 700 },
    { type: 'satyr', count: 8, gap: 450 },
  ],
  // 2
  [
    { type: 'skeleton', count: 10, gap: 700 },
    { type: 'hoplite', count: 4, gap: 1400 },
  ],
  // 3
  [
    { type: 'harpy', count: 8, gap: 800 },
    { type: 'satyr', count: 10, gap: 400 },
  ],
  // 4
  [
    { type: 'soldier', count: 12, gap: 500 },
    { type: 'centaur', count: 5, gap: 1300 },
  ],
  // 5: Medusa beobachtet euch
  [
    { event: 'medusaOmen', count: 1, gap: 2500 },
    { type: 'hoplite', count: 6, gap: 1100 },
    { type: 'harpy', count: 6, gap: 800 },
    { type: 'skeleton', count: 10, gap: 500 },
  ],
  // 6
  [
    { type: 'centaur', count: 6, gap: 1000 },
    { type: 'harpy', count: 8, gap: 700 },
  ],
  // 7
  [
    { type: 'hoplite', count: 8, gap: 900 },
    { type: 'satyr', count: 14, gap: 350 },
  ],
  // 8
  [
    { type: 'skeleton', count: 14, gap: 450 },
    { type: 'centaur', count: 6, gap: 900 },
    { type: 'harpy', count: 8, gap: 600 },
  ],
  // 9
  [
    { type: 'hoplite', count: 8, gap: 900 },
    { type: 'centaur', count: 8, gap: 800 },
    { type: 'harpy', count: 10, gap: 550 },
  ],
  // 10: Medusa
  [
    { type: 'soldier', count: 12, gap: 500 },
    { type: 'medusa', count: 1, gap: 3000 },
    { type: 'skeleton', count: 10, gap: 600 },
    { type: 'hoplite', count: 6, gap: 1100 },
  ],
];