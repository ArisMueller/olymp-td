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
// In Welle 5 bebt die Erde und der Schatten des Minotaurus rennt durch einen Gang, in Welle 10 kommt er selbst.
export const WAVES_MAP3 = [
  // 1: Aufwärmen (leicht: man lernt erst die zwei Eingänge kennen), die ersten Spinnen
  [
    { type: 'soldier', count: 6, gap: 1100 },
    { type: 'spider', count: 3, gap: 1400 },
  ],
  // 2: Bronzekäfer, je eine kleine Gruppe pro Eingang
  [
    { type: 'soldier', count: 6, gap: 800 },
    { type: 'beetle', count: 5, gap: 260, path: 0 },
    { type: 'spider', count: 3, gap: 1200 },
    { type: 'beetle', count: 5, gap: 260, path: 1 },
  ],
  // 3: Stierkrieger stürmen
  [
    { type: 'soldier', count: 6, gap: 700 },
    { type: 'bullman', count: 3, gap: 2200 },
    { type: 'spider', count: 4, gap: 900 },
  ],
  // 4
  [
    { type: 'shade', count: 6, gap: 900 },
    { type: 'beetle', count: 6, gap: 220, path: 1 },
    { type: 'bullman', count: 3, gap: 1800 },
    { type: 'beetle', count: 6, gap: 220, path: 0 },
  ],
  // 5: viele Spinnen, Türme werden eingesponnen; der Minotaurus brüllt in der Tiefe (Vorbote)
  [
    { event: 'minotaurOmen', count: 1, gap: 2500 },
    { type: 'spider', count: 8, gap: 700 },
    { type: 'hoplite', count: 3, gap: 1400 },
    { type: 'harpy', count: 4, gap: 900 },
  ],
  // 6
  [
    { type: 'bullman', count: 4, gap: 1600 },
    { type: 'beetle', count: 6, gap: 200, path: 0 },
    { type: 'beetle', count: 6, gap: 200, path: 1 },
    { type: 'centaur', count: 3, gap: 1300 },
  ],
  // 7
  [
    { type: 'golem', count: 3, gap: 1900 },
    { type: 'spider', count: 8, gap: 600 },
    { type: 'crane', count: 10, gap: 240 },
  ],
  // 8
  [
    { type: 'bullman', count: 5, gap: 1400 },
    { type: 'shade', count: 8, gap: 700 },
    { type: 'beetle', count: 7, gap: 200, path: 0 },
    { type: 'beetle', count: 7, gap: 200, path: 1 },
  ],
  // 9: die grosse Armee
  [
    { type: 'spider', count: 10, gap: 550 },
    { type: 'bullman', count: 6, gap: 1200 },
    { type: 'hoplite', count: 6, gap: 1000 },
    { type: 'beetle', count: 7, gap: 200, path: 1 },
    { type: 'beetle', count: 7, gap: 200, path: 0 },
  ],
  // 10: der Minotaurus (sein Gebrüll ruft noch mehr Stierkrieger)
  [
    { type: 'spider', count: 8, gap: 600 },
    { type: 'bullman', count: 4, gap: 1300 },
    { type: 'minotaur', count: 1, gap: 3500, path: 0 },
    { type: 'beetle', count: 6, gap: 200, path: 1 },
    { type: 'golem', count: 3, gap: 1800 },
    { type: 'beetle', count: 6, gap: 200, path: 0 },
  ],
];

// Die Wellen der Karte 4 (Unterwelt), 12 Wellen. Gegner kommen abwechselnd aus den drei Höhlen;
// path: 0 (oben), 1 (Mitte) oder 2 (unten) schickt eine ganze Gruppe durch dieselbe Höhle.
// Neue Gegner: Seelen der Toten (Welle 1), Höllenhunde im Rudel (Welle 2), Erinyen (Welle 3).
// Bosse: Kerberos in Welle 11 (Vorbote in Welle 6) und Hades selbst in Welle 12 (sitzt von Anfang an auf seinem Thron).
export const WAVES_MAP4 = [
  // 1: Aufwärmen, die ersten Seelen gehen durch die Hopliten hindurch
  [
    { type: 'soldier', count: 6, gap: 900 },
    { type: 'soul', count: 5, gap: 1200 },
    { type: 'skeleton', count: 5, gap: 900 },
  ],
  // 2: das erste Rudel Höllenhunde (aus der mittleren Höhle)
  [
    { type: 'soul', count: 5, gap: 900 },
    { type: 'skeleton', count: 6, gap: 800 },
    { type: 'hound', count: 4, gap: 300, path: 1 },
  ],
  // 3: die ersten Erinyen
  [
    { type: 'erinys', count: 3, gap: 1500 },
    { type: 'skeleton', count: 8, gap: 600 },
    { type: 'hoplite', count: 3, gap: 1400 },
    { type: 'soul', count: 6, gap: 800 },
  ],
  // 4
  [
    { type: 'hound', count: 5, gap: 260, path: 0 },
    { type: 'shade', count: 6, gap: 800 },
    { type: 'erinys', count: 3, gap: 1800 },
    { type: 'spider', count: 6, gap: 800 },
  ],
  // 5
  [
    { type: 'bullman', count: 3, gap: 1800 },
    { type: 'soul', count: 10, gap: 600 },
    { type: 'crane', count: 10, gap: 240 },
    { type: 'hound', count: 6, gap: 240, path: 0 },
  ],
  // 6: aus der mittleren Höhle bellt es dreimal (Vorbote von Kerberos)
  [
    { event: 'kerberosOmen', count: 1, gap: 2500 },
    { type: 'golem', count: 3, gap: 1800 },
    { type: 'erinys', count: 5, gap: 1000 },
    { type: 'hound', count: 6, gap: 240, path: 2 },
    { type: 'skeleton', count: 10, gap: 500 },
  ],
  // 7
  [
    { type: 'centaur', count: 5, gap: 1000 },
    { type: 'soul', count: 10, gap: 500 },
    { type: 'hound', count: 6, gap: 220, path: 0 },
    { type: 'hound', count: 6, gap: 220, path: 1 },
    { type: 'hoplite', count: 5, gap: 1000 },
  ],
  // 8: Käfer aus jeder Höhle
  [
    { type: 'erinys', count: 6, gap: 900 },
    { type: 'spider', count: 8, gap: 550 },
    { type: 'beetle', count: 6, gap: 200, path: 0 },
    { type: 'beetle', count: 6, gap: 200, path: 1 },
    { type: 'beetle', count: 6, gap: 200, path: 2 },
    { type: 'bullman', count: 4, gap: 1400 },
  ],
  // 9: drei Rudel nacheinander, dazwischen Seelen und Steinwächter
  [
    { type: 'hound', count: 6, gap: 220, path: 0 },
    { type: 'soul', count: 6, gap: 450 },
    { type: 'golem', count: 2, gap: 1500 },
    { type: 'hound', count: 6, gap: 220, path: 1 },
    { type: 'soul', count: 6, gap: 450 },
    { type: 'golem', count: 2, gap: 1500 },
    { type: 'hound', count: 6, gap: 220, path: 2 },
  ],
  // 10: die grosse Armee
  [
    { type: 'hoplite', count: 6, gap: 900 },
    { type: 'bullman', count: 6, gap: 1100 },
    { type: 'erinys', count: 8, gap: 700 },
    { type: 'soul', count: 12, gap: 450 },
    { type: 'hound', count: 7, gap: 220, path: 1 },
  ],
  // 11: Kerberos kommt aus der mittleren Höhle (er ruft selbst noch Höllenhunde aus allen Höhlen)
  [
    { type: 'centaur', count: 5, gap: 900 },
    { type: 'hound', count: 7, gap: 200, path: 0 },
    { type: 'soul', count: 8, gap: 450 },
    { type: 'kerberos', count: 1, gap: 3500, path: 1 },
    { type: 'golem', count: 3, gap: 1500 },
    { type: 'erinys', count: 5, gap: 800 },
    { type: 'hound', count: 7, gap: 200, path: 2 },
  ],
  // 12: Hades steht von seinem Thron auf und kommt selbst aus der mittleren Höhle (die zuletzt
  // besiegten Gegner lässt er als Schatten wieder aufstehen)
  [
    { type: 'bullman', count: 5, gap: 1000 },
    { type: 'erinys', count: 6, gap: 700 },
    { type: 'soul', count: 10, gap: 400 },
    { type: 'hound', count: 6, gap: 200, path: 0 },
    { event: 'hadesRise', count: 1, gap: 3500 },
    { type: 'hades', count: 1, gap: 3000, path: 1 },
    { type: 'golem', count: 4, gap: 1300 },
    { type: 'hound', count: 6, gap: 200, path: 2 },
    { type: 'hoplite', count: 6, gap: 700 },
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