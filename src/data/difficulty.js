// Schwierigkeitsstufen. Sie verändern nur die Gegner (Entscheid: Helden und Türme bleiben gleich).
//   health = Faktor für die Lebenspunkte der Gegner
//   damage = Faktor für ihren Schaden (gegen Held und Hopliten)
//   count  = Faktor für die Anzahl Gegner pro Gruppe (gerundet, mindestens 1; Bosse bleiben einzeln)
//   gap    = Faktor für den Abstand zwischen zwei Gegnern (kleiner = dichter)
//   growth = so viel zäher werden die Gegner pro Welle (0.06 = +6 % Leben pro Welle)
// Ziel bei «Normal»: Welle 1 schafft der Held allein, ab Welle 2 braucht man Türme.
export const DIFFICULTIES = {
  easy: { name: 'Leicht', health: 1.3, damage: 1.3, count: 1.2, gap: 0.9, growth: 0.06 },
  normal: { name: 'Normal', health: 2.3, damage: 2.0, count: 1.5, gap: 0.75, growth: 0.05 },
  hard: { name: 'Schwer', health: 2.4, damage: 2.3, count: 1.6, gap: 0.7, growth: 0.07 },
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
