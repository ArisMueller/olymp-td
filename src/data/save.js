// Spielstand speichern und laden (im Browser, nur auf diesem PC).
// Gespeichert wird nach jeder geschafften Welle, also immer zu Beginn einer Bauphase.
// Beim Weiterspielen geht es genau dort weiter.

const KEY = 'olymp-td-save';
const VERSION = 1; // wenn sich der Aufbau ändert, wird ein alter Spielstand nicht mehr geladen

// Hält alles fest, was man zum Weiterspielen braucht
export function saveGame(scene) {
  const h = scene.hero;
  const data = {
    v: VERSION,
    savedAt: Date.now(),
    map: scene.mapId || 'map1',
    heroId: scene.heroId,
    godId: scene.godId,
    difficultyId: scene.difficultyId,
    waveIndex: scene.waveIndex,
    gold: scene.gold,
    lives: scene.lives,
    godCooldowns: scene.godCooldowns,
    seenTypes: [...scene.seenTypes],
    towers: scene.spotCircles
      .map((entry, spot) => {
        const t = entry.tower;
        if (!t) return null;
        return { spot, type: t.type, level: t.level, spent: t.spent, rally: t.rally ? { ...t.rally } : null };
      })
      .filter(Boolean),
    hero: {
      level: h.level,
      xp: h.xp,
      skillPoints: h.skillPoints,
      ranks: h.ranks,
      abilityCooldowns: h.abilityCooldowns,
      gear: h.gear,
      chest: h.chest,
      potions: h.potions,
      trophies: h.trophies,
    },
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Speichern geht nicht (z. B. privates Fenster): Spiel läuft trotzdem weiter
  }
}

// Gibt den gespeicherten Spielstand zurück oder null
export function loadGame() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data && data.v === VERSION) return data;
  } catch {
    // kaputter oder fehlender Spielstand
  }
  return null;
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nichts zu tun
  }
}
