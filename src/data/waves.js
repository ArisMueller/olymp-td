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
// Neue Gegner: Schatten-Hopliten (Welle 2), Stymphalische Vögel (Welle 3), Steinwächter (Welle 4).
// In Welle 5 zeigt sich Medusa kurz als Vorbote, in Welle 10 kommt sie selbst.
// (WAVES_MAP2 steht weiter unten)
// Die Wellen der Karte 3 (Labyrinth), 10 Wellen. Gegner kommen abwechselnd durch den oberen und den
// unteren Eingang; path: 0 (oben) oder 1 (unten) schickt eine ganze Gruppe durch denselben Eingang.
// Neue Gegner: Höhlenspinnen (Welle 1), Bronzekäfer in Gruppen von 6 bis 8 (Welle 2), Stierkrieger (Welle 3).
// Der Minotaurus (Welle 10) kommt, wenn seine Fähigkeiten gewählt sind; bis dahin vorläufig ohne Boss.
export const WAVES_MAP3 = [
  // 1: Aufwärmen, die ersten Spinnen
  [
    { type: 'soldier', count: 10, gap: 650 },
    { type: 'spider', count: 6, gap: 900 },
  ],
  // 2: Bronzekäfer, je eine Gruppe pro Eingang
  [
    { type: 'satyr', count: 8, gap: 450 },
    { type: 'beetle', count: 7, gap: 180, path: 0 },
    { type: 'skeleton', count: 6, gap: 600 },
    { type: 'beetle', count: 7, gap: 180, path: 1 },
  ],
  // 3: Stierkrieger stürmen
  [
    { type: 'soldier', count: 8, gap: 500 },
    { type: 'bullman', count: 4, gap: 1800 },
    { type: 'spider', count: 6, gap: 700 },
  ],
  // 4
  [
    { type: 'shade', count: 8, gap: 800 },
    { type: 'beetle', count: 8, gap: 170, path: 1 },
    { type: 'bullman', count: 4, gap: 1500 },
    { type: 'beetle', count: 8, gap: 170, path: 0 },
  ],
  // 5: viele Spinnen, Türme werden eingesponnen
  [
    { type: 'spider', count: 12, gap: 550 },
    { type: 'hoplite', count: 6, gap: 1000 },
    { type: 'harpy', count: 6, gap: 700 },
  ],
  // 6
  [
    { type: 'bullman', count: 6, gap: 1300 },
    { type: 'beetle', count: 7, gap: 170, path: 0 },
    { type: 'beetle', count: 7, gap: 170, path: 1 },
    { type: 'centaur', count: 6, gap: 900 },
  ],
  // 7
  [
    { type: 'golem', count: 4, gap: 1600 },
    { type: 'spider', count: 10, gap: 500 },
    { type: 'crane', count: 14, gap: 200 },
  ],
  // 8
  [
    { type: 'bullman', count: 8, gap: 1100 },
    { type: 'shade', count: 10, gap: 600 },
    { type: 'beetle', count: 8, gap: 160, path: 0 },
    { type: 'beetle', count: 8, gap: 160, path: 1 },
  ],
  // 9: die grosse Armee
  [
    { type: 'spider', count: 12, gap: 450 },
    { type: 'bullman', count: 8, gap: 1000 },
    { type: 'hoplite', count: 8, gap: 800 },
    { type: 'beetle', count: 8, gap: 160, path: 1 },
    { type: 'beetle', count: 8, gap: 160, path: 0 },
  ],
  // 10: (später mit dem Minotaurus)
  [
    { type: 'bullman', count: 10, gap: 900 },
    { type: 'spider', count: 12, gap: 450 },
    { type: 'golem', count: 6, gap: 1200 },
    { type: 'beetle', count: 8, gap: 160, path: 0 },
    { type: 'beetle', count: 8, gap: 160, path: 1 },
  ],
];

export const WAVES_MAP2 = [
  // 1: Aufwärmen
  [
    { type: 'soldier', count: 10, gap: 700 },
    { type: 'satyr', count: 8, gap: 450 },
  ],
  // 2: die ersten Schattengeister (Magie wirkt kaum)
  [
    { type: 'soldier', count: 8, gap: 600 },
    { type: 'shade', count: 6, gap: 1100 },
  ],
  // 3: ein Schwarm Stymphalischer Vögel
  [
    { type: 'satyr', count: 8, gap: 450 },
    { type: 'crane', count: 10, gap: 260 },
    { type: 'skeleton', count: 6, gap: 700 },
  ],
  // 4: Steinwächter (Pfeile prallen ab, Tempel helfen)
  [
    { type: 'soldier', count: 10, gap: 500 },
    { type: 'golem', count: 3, gap: 2200 },
    { type: 'shade', count: 6, gap: 900 },
  ],
  // 5: Medusa beobachtet euch
  [
    { event: 'medusaOmen', count: 1, gap: 2500 },
    { type: 'hoplite', count: 4, gap: 1200 },
    { type: 'crane', count: 12, gap: 240 },
    { type: 'skeleton', count: 10, gap: 500 },
  ],
  // 6: Stein und Schatten zusammen (Pfeile und Magie werden beide gebraucht)
  [
    { type: 'golem', count: 4, gap: 1800 },
    { type: 'shade', count: 10, gap: 700 },
  ],
  // 7: zwei Schwärme und Zentauren
  [
    { type: 'crane', count: 12, gap: 240 },
    { type: 'centaur', count: 6, gap: 1000 },
    { type: 'crane', count: 12, gap: 240 },
  ],
  // 8
  [
    { type: 'shade', count: 12, gap: 600 },
    { type: 'golem', count: 5, gap: 1500 },
    { type: 'satyr', count: 12, gap: 350 },
  ],
  // 9: die grosse Armee
  [
    { type: 'golem', count: 6, gap: 1300 },
    { type: 'crane', count: 14, gap: 220 },
    { type: 'shade', count: 12, gap: 550 },
    { type: 'centaur', count: 6, gap: 900 },
  ],
  // 10: Medusa mit ihren Statuen
  [
    { type: 'shade', count: 10, gap: 600 },
    { type: 'medusa', count: 1, gap: 3000 },
    { type: 'golem', count: 4, gap: 1500 },
    { type: 'crane', count: 12, gap: 240 },
  ],
];