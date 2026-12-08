// Schwierigkeitsstufen. Sie verändern nur die Gegner (Entscheid: Helden und Türme bleiben gleich).
//   health = Faktor für die Lebenspunkte der Gegner
//   damage = Faktor für ihren Schaden (gegen Held und Hopliten)
//   count  = Faktor für die Anzahl Gegner pro Gruppe (gerundet, mindestens 1; Bosse bleiben einzeln)
//   gap    = Faktor für den Abstand zwischen zwei Gegnern (kleiner = dichter)
//   growth = so viel zäher werden die Gegner pro Welle (0.06 = +6 % Leben pro Welle)
// Ziele (gemessen am 08.12. mit dem Testspieler auf allen drei Karten, Nutzerwunsch):
//   Leicht: leicht, wenn man mitspielt; die Türme allein schaffen es fast (nur Türme: 20/20 Leben).
//   Normal: dazwischen; wer den Helden mitkämpfen lässt, gewinnt mit etwas Verlust (13–20 Leben).
//   Schwer: nur machbar, wenn man alles optimal macht: Türme, Ausrüstung, alle Fähigkeiten und Götter.
export const DIFFICULTIES = {
  easy: { name: 'Leicht', health: 1.0, damage: 1.0, count: 1.0, gap: 1.0, growth: 0.06 },
  normal: { name: 'Normal', health: 1.5, damage: 1.5, count: 1.25, gap: 0.85, growth: 0.06 },
  hard: { name: 'Schwer', health: 4.0, damage: 2.9, count: 1.95, gap: 0.61, growth: 0.095 },
};
export const DIFFICULTY_ORDER = ['easy', 'normal', 'hard'];
export const DEFAULT_DIFFICULTY = 'normal';

// Die zuletzt gewählte Stufe merkt sich der Browser
export function loadDifficulty() {
  try {
    const d = localStorage.getItem('olymp-td-difficulty');
    if (DIFFICULTIES[d]) return d;
  } catch {
    // ohne Speicher einfach die Standardstufe
  }
  return DEFAULT_DIFFICULTY;
}

export function saveDifficulty(id) {
  try {
    localStorage.setItem('olymp-td-difficulty', id);
  } catch {
    // nicht schlimm, dann gilt beim nächsten Mal wieder die Standardstufe
  }
}
