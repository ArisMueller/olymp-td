// Die Wellen der Karte 1.
// Jede Welle besteht aus Gruppen: welcher Gegner, wie viele,
// und wie viele Millisekunden zwischen zwei Gegnern liegen.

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
];
