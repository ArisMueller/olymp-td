// Die Wellen der Karte 1.
// Jede Welle besteht aus Gruppen: welcher Gegner, wie viele,
// und wie viele Millisekunden zwischen zwei Gegnern liegen.

// Pause zwischen zwei Wellen. Wer früher startet, bekommt pro übrige Sekunde 1 Gold.
export const WAVE_PAUSE = 20000;

export const WAVES_MAP1 = [
  [{ type: 'soldier', count: 6, gap: 900 }],
  [{ type: 'soldier', count: 10, gap: 700 }],
  [
    { type: 'soldier', count: 8, gap: 600 },
    { type: 'brute', count: 2, gap: 1500 },
  ],
  [
    { type: 'brute', count: 4, gap: 1200 },
    { type: 'soldier', count: 12, gap: 450 },
  ],
  [
    { type: 'soldier', count: 15, gap: 400 },
    { type: 'brute', count: 6, gap: 900 },
  ],
  [
    { type: 'brute', count: 8, gap: 800 },
    { type: 'soldier', count: 20, gap: 350 },
  ],
  [
    { type: 'soldier', count: 25, gap: 300 },
    { type: 'brute', count: 12, gap: 600 },
  ],
];
