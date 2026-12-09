// Spielstand speichern und laden (im Browser, nur auf diesem PC).
// Gespeichert wird nach jeder geschafften Welle, also immer zu Beginn einer Bauphase.
// Beim Weiterspielen geht es genau dort weiter.
// Nach einer geschafften Karte gibt es einen Stand «zwischen den Karten» (between: true):
// Dann geht es beim Weiterspielen auf der Landkarte weiter.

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
    stars: scene.stars || {}, // Sterne der schon geschafften Karten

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

// Stand zwischen zwei Karten: Held mit allem, was er mitnimmt, Sterne und welche Karte als Nächstes kommt
// (campaign: { heroId, nextMap, stars, seenTypes, hero })
export function saveCampaign(campaign) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, savedAt: Date.now(), between: true, ...campaign }));
  } catch {
    // Speichern geht nicht: Spiel läuft trotzdem weiter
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

// Durchgespielt? Dann gibt es auf dem Startbildschirm den Knopf «Abspann ansehen» (Wahl «N2»).
// Bleibt auch bei einem neuen Spiel erhalten.
const FINISHED_KEY = 'olymp-td-finished';

export function markFinished(heroId) {
  try {
    const old = loadFinished() || { heroes: [] };
    if (!old.heroes.includes(heroId)) old.heroes.push(heroId);
    localStorage.setItem(FINISHED_KEY, JSON.stringify({ ...old, lastHero: heroId, at: Date.now() }));
  } catch {
    // nicht schlimm
  }
}

export function loadFinished() {
  try {
    const data = JSON.parse(localStorage.getItem(FINISHED_KEY));
    if (data && Array.isArray(data.heroes)) return data;
  } catch {
    // nichts gespeichert
  }
  return null;
}

// Einführung mit Hermes (Wahl «W1»): kommt beim ersten Spiel von selbst, danach nur, wenn man sie
// auf dem Startbildschirm wieder einschaltet. Dazu: welche Tipps schon kamen und welche Gegner man
// schon gesehen hat (für das Gegner-Buch der Hilfe). Alles bleibt auch bei einem neuen Spiel erhalten.
const GUIDE_KEY = 'olymp-td-guide';

function loadGuide() {
  try {
    const data = JSON.parse(localStorage.getItem(GUIDE_KEY));
    if (data && typeof data === 'object') return { done: !!data.done, tips: data.tips || [], foes: data.foes || [] };
  } catch {
    // nichts gespeichert
  }
  return { done: false, tips: [], foes: [] };
}

function saveGuide(data) {
  try {
    localStorage.setItem(GUIDE_KEY, JSON.stringify(data));
  } catch {
    // nicht schlimm
  }
}

export function tutorialDone() {
  return loadGuide().done;
}

export function markTutorialDone() {
  saveGuide({ ...loadGuide(), done: true });
}

// «Einführung nochmals»: Einführung und alle Tipps kommen wieder (das Gegner-Buch bleibt)
export function resetTutorial() {
  saveGuide({ ...loadGuide(), done: false, tips: [] });
}

export function tipSeen(id) {
  return loadGuide().tips.includes(id);
}

export function markTipSeen(id) {
  const g = loadGuide();
  if (!g.tips.includes(id)) saveGuide({ ...g, tips: [...g.tips, id] });
}

export function loadSeenFoes() {
  return loadGuide().foes;
}

export function markFoeSeen(type) {
  const g = loadGuide();
  if (!g.foes.includes(type)) saveGuide({ ...g, foes: [...g.foes, type] });
}

// Begrüssung beim allerersten Öffnen (Wahl «Übergabe: E1»): kommt nur einmal
const GREET_KEY = 'olymp-td-greeted';

export function greeted() {
  try {
    return !!localStorage.getItem(GREET_KEY);
  } catch {
    return true; // ohne Speicher lieber nicht jedes Mal begrüssen
  }
}

export function markGreeted() {
  try {
    localStorage.setItem(GREET_KEY, String(Date.now()));
  } catch {
    // nicht schlimm
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nichts zu tun
  }
}
