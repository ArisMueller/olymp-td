// Einstellungen (Wahl «Extras: I3 I4 I5 I6»): werden im Browser gemerkt.
// Die Lautstärken stehen in audio/sound.js, hier nur, was man sieht.

const KEY = 'olymp-td-settings';
const DEFAULTS = {
  shake: true, // Bildschirm wackelt bei Einschlägen
  flashes: true, // helle Lichtblitze über dem ganzen Bild
  numbers: true, // Schadenszahlen über den Gegnern
  tips: true, // Hermes gibt Tipps beim ersten Mal
};

let settings = { ...DEFAULTS };
try {
  settings = { ...settings, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
} catch (e) {
  /* ohne Speicher geht es auch */
}

export function getSetting(name) {
  return settings[name];
}

export function setSetting(name, value) {
  settings[name] = value;
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch (e) {
    /* egal */
  }
}
