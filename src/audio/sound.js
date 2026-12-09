// Geräusche (Wahl «K2 U1–U7 M2 A2 S2 L1»): Alle Töne erzeugt der Browser selbst (Web Audio),
// es gibt keine Tondateien. Klangfarbe «weich-retro»: Dreieck-Wellen, sanfter Tiefpass, leichter Nachhall.
// M2: Held, Götter, Bosse und Warnklänge laut; Türme und Treffer leise im Hintergrund und gedrosselt.
// A2: leise Umgebung je Karte (Meer, Wind, Labyrinth, Unterwelt).

const KEY = 'olymp-td-sound';
const VOLUME = 0.55; // Gesamtlautstärke
const LP = 2600; // Tiefpass: macht die Töne weich
const ECHO = 0.3; // Anteil Nachhall
const DEC = 1.35; // Töne klingen etwas länger aus
const BG = 0.38; // Hintergrund-Geräusche (Türme, Treffer) leiser

let ac = null;
let master = null;
let fxBus = null; // Kampf-Geräusche und Bedienung
let ambBus = null; // Umgebung (Meer, Wind, Feuer …)
let curBus = null; // wohin der nächste Klang geht (Umgebung schaltet kurz um)
let echoIn = null;
let ambEchoIn = null;
let noiseBuf = null;
// volume: Gesamt, fx: Kampf-Geräusche, ambient: Umgebung (je 0 … 1, Wahl «Extras: I1 I2»)
let settings = { muted: false, volume: 1, fx: 1, ambient: 1 };
try {
  settings = { ...settings, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
} catch (e) {
  /* ohne Speicher geht es auch */
}
// Testläufe (Bot, ?mute) bleiben still
const q = new URLSearchParams(window.location.search);
const silent = q.has('autotest') || q.has('mute');

// Der Browser erlaubt Töne erst nach dem ersten Klick oder Tastendruck
function unlock() {
  if (silent) return;
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = masterLevel();
    master.connect(ac.destination);
    fxBus = ac.createGain();
    fxBus.gain.value = settings.fx;
    fxBus.connect(master);
    ambBus = ac.createGain();
    ambBus.gain.value = settings.ambient;
    ambBus.connect(master);
    // Nachhall: Verzögerung mit Rückkopplung (je einer für Kampf und Umgebung)
    const makeEcho = (bus) => {
      const delay = ac.createDelay();
      delay.delayTime.value = 0.13;
      const fb = ac.createGain();
      fb.gain.value = 0.28;
      const input = ac.createGain();
      input.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(bus);
      return input;
    };
    echoIn = makeEcho(fxBus);
    ambEchoIn = makeEcho(ambBus);
    // Rauschen für Zischen, Schläge, Wind und Meer
    const n = ac.sampleRate * 2;
    noiseBuf = ac.createBuffer(1, n, ac.sampleRate);
    const c = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) c[i] = Math.random() * 2 - 1;
    if (pendingAmbient) startAmbient(pendingAmbient);
  }
  if (ac.state === 'suspended') ac.resume();
}
window.addEventListener('pointerdown', unlock, true);
window.addEventListener('keydown', unlock, true);

const ready = () => ac && ac.state === 'running';

// ---------- Ein- und ausschalten (Lautsprecher-Knopf, Taste M) ----------

export function isMuted() {
  return settings.muted;
}

function masterLevel() {
  return settings.muted ? 0 : VOLUME * settings.volume;
}

function saveSettings() {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch (e) {
    /* egal */
  }
}

export function setMuted(m) {
  settings.muted = m;
  saveSettings();
  if (master) master.gain.setTargetAtTime(masterLevel(), ac.currentTime, 0.03);
}

// Lautstärken für die Einstellungen: name = 'volume' (Gesamt), 'fx' (Kampf) oder 'ambient' (Umgebung)
export function getLevel(name) {
  return settings[name];
}

export function setLevel(name, value) {
  settings[name] = Math.max(0, Math.min(1, value));
  saveSettings();
  if (!ac) return;
  const t = ac.currentTime;
  if (name === 'volume') master.gain.setTargetAtTime(masterLevel(), t, 0.03);
  if (name === 'fx') fxBus.gain.setTargetAtTime(settings.fx, t, 0.03);
  if (name === 'ambient') ambBus.gain.setTargetAtTime(settings.ambient, t, 0.03);
}

export function toggleMuted() {
  setMuted(!settings.muted);
  return settings.muted;
}

// ---------- Bausteine ----------

// Ausgang eines Klangs: Tiefpass, dann zum Lautsprecher und ein Teil in den Nachhall
function dest(lp = LP, echo = ECHO) {
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = lp;
  f.connect(curBus || fxBus);
  if (echo > 0) {
    const g = ac.createGain();
    g.gain.value = echo;
    f.connect(g);
    g.connect(curBus === ambBus ? ambEchoIn : echoIn);
  }
  return f;
}

function env(g, t0, v, a, d) {
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(v, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + d);
}

// Ton: f Tonhöhe (f2 gleitet dahin, curve [[f, t], …] frei), d Dauer, v Lautstärke, t Start,
// w Wellenform, vib [Tempo, Tiefe], a Anschwellen, keep: Dauer nicht verlängern, lp eigener Tiefpass
function T(o, vol) {
  const t0 = ac.currentTime + (o.t || 0);
  const d = o.d * (o.keep ? 1 : DEC);
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = o.w || 'triangle';
  if (o.curve) {
    osc.frequency.setValueAtTime(o.curve[0][0], t0);
    for (const [f, t] of o.curve.slice(1)) osc.frequency.linearRampToValueAtTime(f, t0 + t);
  } else {
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + d);
  }
  if (o.vib) {
    const l = ac.createOscillator();
    const lg = ac.createGain();
    l.frequency.value = o.vib[0];
    lg.gain.value = o.vib[1];
    l.connect(lg);
    lg.connect(osc.frequency);
    l.start(t0);
    l.stop(t0 + d + 0.05);
  }
  env(g, t0, (o.v || 0.3) * vol, o.a || 0.005, d);
  osc.connect(g);
  g.connect(dest(o.lp, o.echo ?? ECHO));
  osc.start(t0);
  osc.stop(t0 + d + 0.05);
}

// Rauschen: lp/hp/bp Filter (f2 gleitet dahin), sonst wie T
function N(o, vol) {
  const t0 = ac.currentTime + (o.t || 0);
  const d = o.d * (o.keep ? 1 : DEC);
  const src = ac.createBufferSource();
  const g = ac.createGain();
  const f = ac.createBiquadFilter();
  src.buffer = noiseBuf;
  src.loop = true;
  f.type = o.bp ? 'bandpass' : o.hp ? 'highpass' : 'lowpass';
  f.frequency.setValueAtTime(o.bp || o.hp || o.lp || 8000, t0);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + d);
  env(g, t0, (o.v || 0.3) * vol, o.a || 0.004, d);
  src.connect(f);
  f.connect(g);
  g.connect(dest(o.bp || o.hp ? 12000 : LP, o.echo ?? ECHO));
  src.start(t0, Math.random());
  src.stop(t0 + d + 0.05);
}

// Mehrere Töne nacheinander: [Tonhöhe, Start, Dauer, Lautstärke]
const seq = (vol, arr, base = {}) => arr.forEach(([f, t, d, v]) => T({ ...base, f, t, d, v }, vol));
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- Die Geräusche ----------
// bg: leise im Hintergrund (M2); gap: so viele ms mindestens zwischen zwei gleichen Klängen
const SOUNDS = {
  // Türme (U1)
  arrow: { bg: 1, gap: 70, play: (v) => { T({ f: rnd(1250, 1500), f2: 350, d: 0.09, v: 0.22 }, v); N({ d: 0.05, v: 0.12, hp: 3000 }, v); } },
  orb: { bg: 1, gap: 90, play: (v) => { T({ f: 500, f2: 1300, d: 0.22, v: 0.18, w: 'sine', vib: [28, 60] }, v); T({ f: 750, f2: 1900, d: 0.2, v: 0.08, t: 0.03 }, v); } },
  sword: { bg: 1, gap: 90, play: (v) => { N({ d: 0.07, v: 0.25, hp: 2500 }, v); T({ f: rnd(1900, 2300), d: 0.12, v: 0.08 }, v); } },
  build: { play: (v) => { for (const t of [0, 0.15, 0.3]) { N({ d: 0.07, v: 0.35, lp: 900, t }, v); T({ f: 170, f2: 90, d: 0.07, v: 0.22, t }, v); } seq(v, [[784, 0.5, 0.08, 0.12], [1047, 0.58, 0.18, 0.12]]); } },
  upgrade: { play: (v) => { for (const t of [0, 0.13]) N({ d: 0.06, v: 0.3, lp: 1000, t }, v); seq(v, [[523, 0.25, 0.08, 0.14], [659, 0.32, 0.08, 0.14], [784, 0.39, 0.08, 0.14], [1047, 0.46, 0.25, 0.16]]); } },
  sell: { play: (v) => { N({ d: 0.25, v: 0.25, lp: 700, f2: 200 }, v); seq(v, [[1319, 0.15, 0.06, 0.12], [988, 0.21, 0.18, 0.12]]); } },

  // Gegner (U2)
  hit: { bg: 1, gap: 55, play: (v) => { N({ d: 0.1, v: 0.35, lp: 1800, f2: 300 }, v); T({ f: 180, f2: 70, d: 0.1, v: 0.25 }, v); } },
  die: { bg: 1, gap: 80, play: (v) => { T({ f: rnd(380, 460), f2: 60, d: 0.3, v: 0.22 }, v); N({ d: 0.22, v: 0.18, lp: 1200, f2: 150, t: 0.04 }, v); } },
  bones: { bg: 1, gap: 120, play: (v) => { for (let i = 0; i < 5; i++) T({ f: rnd(900, 1600), d: 0.03, v: 0.18, t: i * 0.055, w: 'square', lp: 3000 }, v); } },
  fall: { bg: 1, gap: 120, play: (v) => { T({ f: 700, f2: 160, d: 0.4, v: 0.18, w: 'sine' }, v); N({ d: 0.12, v: 0.2, lp: 900, t: 0.38 }, v); } },
  wings: { bg: 1, gap: 400, play: (v) => { for (const t of [0, 0.16, 0.32]) N({ d: 0.12, v: 0.28, bp: 700, f2: 350, a: 0.05, t }, v); } },
  charge: { gap: 300, play: (v) => { N({ d: 0.35, v: 0.3, lp: 500, a: 0.05 }, v); T({ f: 110, f2: 70, d: 0.35, v: 0.2, w: 'sawtooth', lp: 600 }, v); } },
  web: { gap: 300, play: (v) => { T({ f: 1200, f2: 400, d: 0.18, v: 0.12, w: 'sine' }, v); N({ d: 0.15, v: 0.12, hp: 3000 }, v); } },
  scream: { gap: 500, play: (v) => T({ curve: [[900, 0], [1400, 0.15], [700, 0.5]], d: 0.5, v: 0.14, w: 'sawtooth', vib: [24, 60], lp: 3000, keep: 1 }, v) },
  growl: { gap: 400, play: (v) => { T({ f: 120, f2: 80, d: 0.4, v: 0.22, w: 'sawtooth', vib: [14, 10], a: 0.04, lp: 800 }, v); N({ d: 0.35, v: 0.15, lp: 500 }, v); } },
  sparks: { bg: 1, gap: 150, play: (v) => { for (let i = 0; i < 4; i++) T({ f: rnd(2000, 3200), d: 0.04, v: 0.12, t: i * 0.04, w: 'square', lp: 6000 }, v); } },
  enemyHit: { bg: 1, gap: 120, play: (v) => { N({ d: 0.09, v: 0.3, lp: 1500, f2: 300 }, v); T({ f: 150, f2: 80, d: 0.09, v: 0.2 }, v); } },

  // Held (U3)
  swing: { gap: 80, play: (v) => { N({ d: 0.1, v: 0.3, bp: 1100, f2: 350 }, v); T({ f: 210, f2: 100, d: 0.1, v: 0.22, t: 0.05 }, v); } },
  throw: { gap: 80, play: (v) => { N({ d: 0.14, v: 0.22, bp: 1800, f2: 700 }, v); T({ f: 900, f2: 500, d: 0.08, v: 0.08 }, v); } },
  spin: { play: (v) => { for (const t of [0, 0.12, 0.24]) N({ d: 0.14, v: 0.32, bp: 900, f2: 1800, t, a: 0.04 }, v); T({ f: 160, f2: 90, d: 0.3, v: 0.18, t: 0.1 }, v); } },
  boom: { gap: 80, play: (v) => { N({ d: 0.5, v: 0.5, lp: 1400, f2: 120 }, v); T({ f: 110, f2: 35, d: 0.5, v: 0.4, w: 'sine' }, v); } },
  toss: { play: (v) => N({ d: 0.4, v: 0.2, bp: 500, f2: 1200, a: 0.1 }, v) },
  rain: { gap: 150, play: (v) => { for (let i = 0; i < 4; i++) T({ f: rnd(1500, 2000), f2: 500, d: 0.1, v: 0.1, t: i * 0.03 }, v); N({ d: 0.12, v: 0.25, lp: 900, t: 0.12 }, v); } },
  shield: { play: (v) => { seq(v, [[523, 0, 0.5, 0.12], [659, 0.05, 0.5, 0.12], [784, 0.1, 0.5, 0.12], [1047, 0.15, 0.6, 0.12]], { w: 'sine', a: 0.04 }); N({ d: 0.5, v: 0.08, hp: 5000, a: 0.1 }, v); } },
  zap: { play: (v) => { T({ f: 400, f2: 1600, d: 0.2, v: 0.2, vib: [40, 80] }, v); N({ d: 0.25, v: 0.15, hp: 2500, a: 0.02 }, v); T({ f: 1600, f2: 700, d: 0.2, v: 0.1, t: 0.15, w: 'sine' }, v); } },
  clinch: { play: (v) => { N({ d: 0.3, v: 0.4, lp: 600 }, v); T({ f: 140, f2: 90, d: 0.35, v: 0.3, w: 'sawtooth', lp: 700 }, v); T({ f: 220, f2: 180, d: 0.25, v: 0.1, t: 0.05 }, v); } },
  confuse: { play: (v) => { for (let i = 0; i < 6; i++) T({ f: i % 2 ? 660 : 880, d: 0.08, v: 0.12, t: i * 0.06, vib: [12, 40] }, v); T({ curve: [[500, 0], [900, 0.2], [400, 0.5]], d: 0.5, v: 0.12, t: 0.35, w: 'sine', keep: 1 }, v); } },
  whistle: { play: (v) => { T({ f: 2750, d: 0.16, v: 0.17, w: 'sine', vib: [40, 190], keep: 1, lp: 9000 }, v); T({ f: 2750, d: 0.45, v: 0.2, w: 'sine', vib: [40, 190], t: 0.22, keep: 1, lp: 9000 }, v); } },
  levelUp: { play: (v) => seq(v, [[523, 0, 0.1, 0.2], [659, 0.08, 0.1, 0.2], [784, 0.16, 0.1, 0.2], [1047, 0.24, 0.3, 0.22]]) },
  heroDown: { play: (v) => seq(v, [[392, 0, 0.18, 0.2], [330, 0.16, 0.18, 0.2], [262, 0.32, 0.45, 0.2]]) },
  heroBack: { play: (v) => seq(v, [[392, 0, 0.08, 0.15], [523, 0.07, 0.08, 0.15], [659, 0.14, 0.2, 0.16]]) },
  stone: { gap: 200, play: (v) => { N({ d: 0.35, v: 0.35, lp: 700, f2: 200 }, v); for (let i = 0; i < 4; i++) T({ f: rnd(300, 600), d: 0.04, v: 0.12, t: 0.05 + i * 0.05, w: 'square', lp: 1500 }, v); } },
  knock: { gap: 200, play: (v) => { N({ d: 0.2, v: 0.35, lp: 800 }, v); T({ f: 160, f2: 60, d: 0.2, v: 0.25 }, v); } },
  potion: { play: (v) => { for (let i = 0; i < 4; i++) T({ f: rnd(500, 900), f2: rnd(1000, 1500), d: 0.06, v: 0.1, t: i * 0.06, w: 'sine' }, v); seq(v, [[784, 0.25, 0.1, 0.12], [1047, 0.32, 0.2, 0.12]], { w: 'sine' }); } },
  fire: { play: (v) => { N({ d: 0.6, v: 0.35, lp: 1200, f2: 400, a: 0.03 }, v); for (let i = 0; i < 6; i++) N({ d: 0.02, v: 0.12, hp: 3000, t: 0.1 + Math.random() * 0.5 }, v); } },
  gust: { play: (v) => N({ d: 0.9, v: 0.4, bp: 400, f2: 1400, a: 0.2, keep: 1 }, v) },
  horse: { play: (v) => { for (const t of [0, 0.2, 0.4]) N({ d: 0.1, v: 0.3, lp: 600, t }, v); seq(v, [[392, 0.6, 0.15, 0.18], [523, 0.75, 0.3, 0.2]]); } },
  caltrops: { play: (v) => { for (let i = 0; i < 9; i++) T({ f: rnd(1800, 3200), d: 0.03, v: 0.1, t: i * 0.035 + Math.random() * 0.03, w: 'square', lp: 5000, keep: 1 }, v); } },
  lyre: { gap: 500, play: (v) => { const f = [523, 587, 659, 784, 880][Math.floor(Math.random() * 5)]; T({ f, d: 0.6, v: 0.07, w: 'sine', a: 0.003 }, v); T({ f: f * 2, d: 0.3, v: 0.03, w: 'sine', a: 0.003 }, v); } },
  splash: { bg: 1, gap: 150, play: (v) => N({ d: 0.3, v: 0.3, lp: 2500, f2: 500, a: 0.02 }, v) },

  // Götter und Trophäen (U4)
  thunder: { play: (v) => { N({ d: 0.08, v: 0.45, hp: 2000, keep: 1 }, v); N({ d: 0.9, v: 0.5, lp: 9000, f2: 200, keep: 1 }, v); T({ f: 90, f2: 28, d: 1, v: 0.45, w: 'sine', keep: 1 }, v); } },
  eagle: { play: (v) => T({ curve: [[1800, 0], [2400, 0.08], [1500, 0.45]], d: 0.5, v: 0.14, w: 'sawtooth', vib: [30, 50], lp: 4000, keep: 1 }, v) },
  dive: { gap: 200, play: (v) => { N({ d: 0.3, v: 0.2, bp: 1500, f2: 3000, a: 0.15, keep: 1 }, v); N({ d: 0.1, v: 0.3, lp: 1500, t: 0.25 }, v); } },
  fear: { play: (v) => { T({ f: 70, f2: 40, d: 1, v: 0.35, w: 'sawtooth', lp: 500, a: 0.1, keep: 1 }, v); N({ d: 1, v: 0.3, lp: 600, f2: 150, a: 0.15, keep: 1 }, v); T({ curve: [[300, 0], [250, 0.5], [180, 1]], d: 1, v: 0.1, w: 'sine', vib: [7, 20], keep: 1 }, v); } },
  warcry: { play: (v) => { T({ f: 262, d: 0.25, v: 0.2, a: 0.03 }, v); T({ f: 392, d: 0.35, v: 0.2, a: 0.03, t: 0.2 }, v); N({ d: 0.5, v: 0.2, bp: 900, a: 0.1, t: 0.15, keep: 1 }, v); } },
  curse: { play: (v) => { seq(v, [[659, 0, 0.4, 0.1], [622, 0.1, 0.4, 0.1], [587, 0.2, 0.6, 0.12]], { w: 'sine', vib: [6, 15], a: 0.05 }); N({ d: 0.6, v: 0.1, hp: 4000, a: 0.2 }, v); } },
  poof: { play: (v) => { N({ d: 0.35, v: 0.35, bp: 800, f2: 300, a: 0.02 }, v); seq(v, [[880, 0.05, 0.08, 0.12], [1175, 0.12, 0.15, 0.12]], { w: 'sine' }); } },
  gaze: { play: (v) => { T({ f: 300, f2: 1200, d: 0.4, v: 0.15, w: 'sine', vib: [20, 50] }, v); N({ d: 0.4, v: 0.15, hp: 4000, a: 0.1 }, v); } },
  horn: { play: (v) => { T({ f: 196, d: 0.4, v: 0.22, a: 0.06 }, v); T({ f: 294, d: 0.7, v: 0.22, a: 0.06, t: 0.3 }, v); T({ f: 147, d: 1, v: 0.1, a: 0.1, w: 'sawtooth', lp: 700 }, v); } },
  ring: { play: (v) => { N({ d: 0.06, v: 0.4, hp: 2500, keep: 1 }, v); N({ d: 0.5, v: 0.35, lp: 6000, f2: 250, keep: 1 }, v); T({ f: 120, f2: 40, d: 0.5, v: 0.3, w: 'sine', keep: 1 }, v); } },

  // Bosse (U5)
  roar: { gap: 600, play: (v) => { T({ f: 95, f2: 55, d: 1.1, v: 0.35, w: 'sawtooth', vib: [9, 14], a: 0.08, keep: 1, lp: 900 }, v); N({ d: 1, v: 0.28, lp: 700, f2: 200, a: 0.1, keep: 1 }, v); T({ f: 142, f2: 80, d: 1, v: 0.12, w: 'sawtooth', a: 0.1, keep: 1, lp: 900 }, v); } },
  hiss: { gap: 600, play: (v) => { N({ d: 0.9, v: 0.28, hp: 4500, a: 0.15, keep: 1 }, v); T({ f: 180, d: 0.5, v: 0.06, w: 'sine', vib: [30, 40], keep: 1 }, v); } },
  howl: { gap: 800, play: (v) => T({ curve: [[300, 0], [620, 0.4], [560, 0.9], [260, 1.3]], d: 1.3, v: 0.22, a: 0.15, keep: 1, vib: [6, 12], w: 'sawtooth', lp: 1500 }, v) },
  bark: { gap: 100, play: (v) => { T({ curve: [[420, 0], [560, 0.04], [300, 0.14]], d: 0.15, v: 0.3, w: 'sawtooth', lp: 1400, keep: 1 }, v); N({ d: 0.1, v: 0.25, bp: 900, keep: 1 }, v); } },
  bite: { gap: 200, play: (v) => { N({ d: 0.08, v: 0.4, lp: 2500 }, v); T({ f: 220, f2: 90, d: 0.1, v: 0.25, w: 'square', lp: 1500 }, v); } },
  flame: { gap: 400, play: (v) => { N({ d: 0.9, v: 0.4, lp: 1600, f2: 500, a: 0.08, keep: 1 }, v); T({ f: 80, d: 0.8, v: 0.15, w: 'sawtooth', lp: 400, a: 0.1, keep: 1 }, v); } },
  warn: { gap: 300, play: (v) => { for (const t of [0, 0.22]) T({ f: 880, d: 0.14, v: 0.16, t, w: 'square', keep: 1, lp: 2500 }, v); } },
  scrape: { gap: 400, play: (v) => { for (const t of [0, 0.25, 0.5]) N({ d: 0.18, v: 0.25, bp: 600, f2: 250, t, a: 0.03 }, v); } },
  quake: { gap: 400, play: (v) => { N({ d: 1, v: 0.5, lp: 180, a: 0.1, keep: 1 }, v); T({ f: 45, d: 1, v: 0.3, w: 'sine', a: 0.1, vib: [8, 6], keep: 1 }, v); } },
  vanish: { gap: 400, play: (v) => { T({ f: 800, f2: 150, d: 0.6, v: 0.15, w: 'sine', vib: [10, 30] }, v); N({ d: 0.6, v: 0.15, hp: 3000, f2: 600 }, v); } },
  reveal: { gap: 400, play: (v) => { T({ f: 150, f2: 800, d: 0.4, v: 0.15, w: 'sine' }, v); N({ d: 0.2, v: 0.2, hp: 2500 }, v); } },
  rise: { gap: 500, play: (v) => { T({ curve: [[100, 0], [160, 0.6], [120, 1]], d: 1, v: 0.18, w: 'sawtooth', lp: 600, a: 0.2, vib: [5, 8], keep: 1 }, v); N({ d: 1, v: 0.15, lp: 400, a: 0.3, keep: 1 }, v); } },
  laugh: { gap: 1500, play: (v) => { for (let i = 0; i < 4; i++) T({ f: 150 - i * 10, f2: 110 - i * 8, d: 0.14, v: 0.22, t: i * 0.17, w: 'sawtooth', lp: 900, keep: 1 }, v); } },
  snore: { gap: 1500, play: (v) => { N({ d: 0.8, v: 0.2, lp: 400, a: 0.4, keep: 1 }, v); T({ f: 70, d: 0.8, v: 0.12, w: 'sawtooth', lp: 300, a: 0.4, keep: 1 }, v); } },
  bossDown: { play: (v) => { N({ d: 1.4, v: 0.5, lp: 1500, f2: 100, keep: 1 }, v); T({ f: 200, f2: 40, d: 1.4, v: 0.35, w: 'sawtooth', lp: 900, keep: 1 }, v); seq(v, [[523, 1.2, 0.12, 0.18], [659, 1.32, 0.12, 0.18], [784, 1.44, 0.12, 0.18], [1047, 1.56, 0.5, 0.2]]); } },

  // Bedienung (U6)
  click: { gap: 40, play: (v) => T({ f: 900, d: 0.03, v: 0.12, echo: 0 }, v) },
  buy: { play: (v) => { seq(v, [[1319, 0, 0.06, 0.12], [988, 0.06, 0.06, 0.12], [1568, 0.12, 0.25, 0.14]]); N({ d: 0.15, v: 0.1, hp: 5000, t: 0.12 }, v); } },
  coin: { play: (v) => seq(v, [[988, 0, 0.08, 0.15], [1319, 0.07, 0.22, 0.15]]) },
  nope: { gap: 200, play: (v) => { T({ f: 220, d: 0.09, v: 0.15, w: 'square', lp: 1200 }, v); T({ f: 180, d: 0.14, v: 0.15, w: 'square', lp: 1200, t: 0.1 }, v); } },
  bubble: { play: (v) => T({ f: 500, f2: 900, d: 0.08, v: 0.14, w: 'sine' }, v) },
  page: { play: (v) => N({ d: 0.15, v: 0.15, bp: 3000, f2: 1500, a: 0.03 }, v) },

  // Ereignisse (U7)
  waveStart: { play: (v) => { T({ f: 196, d: 0.4, v: 0.22, a: 0.06 }, v); T({ f: 294, d: 0.8, v: 0.22, a: 0.06, t: 0.32 }, v); T({ f: 147, d: 1.1, v: 0.1, a: 0.1, w: 'sawtooth', lp: 700 }, v); } },
  lifeLost: { gap: 250, play: (v) => { T({ f: 300, f2: 200, d: 0.15, v: 0.22 }, v); T({ f: 200, f2: 110, d: 0.28, v: 0.22, t: 0.15 }, v); } },
  victory: { play: (v) => seq(v, [[392, 0, 0.12, 0.2], [523, 0.12, 0.12, 0.2], [659, 0.24, 0.12, 0.2], [784, 0.36, 0.45, 0.22], [659, 0.55, 0.12, 0.16], [784, 0.67, 0.7, 0.22]]) },
  defeat: { play: (v) => seq(v, [[330, 0, 0.3, 0.2], [294, 0.3, 0.3, 0.2], [262, 0.6, 0.3, 0.2], [196, 0.9, 0.9, 0.2]]) },
  star: { play: (v) => seq(v, [[1047, 0, 0.1, 0.16], [1568, 0.08, 0.3, 0.16]], { w: 'sine' }) },
  firework: { play: (v) => { N({ d: 0.6, v: 0.3, lp: 3000, f2: 300, keep: 1 }, v); T({ f: 90, f2: 40, d: 0.4, v: 0.2, w: 'sine', keep: 1 }, v); for (let i = 0; i < 8; i++) N({ d: 0.03, v: 0.08, hp: 4000, t: 0.1 + Math.random() * 0.6, keep: 1 }, v); } },
};

// Wann jeder Klang zuletzt kam (zum Drosseln)
const recent = {};
let bgTimes = [];

// Spielt einen Klang. opts.vol: lauter/leiser (1 = normal)
export function sfx(name, opts = {}) {
  if (!ready() || settings.muted) return;
  const s = SOUNDS[name];
  if (!s) {
    if (import.meta.env.DEV) console.warn('[ton] unbekannt:', name);
    return;
  }
  const now = performance.now();
  const r = recent[name] || (recent[name] = []);
  while (r.length && now - r[0] > 400) r.shift();
  if (s.gap && r.length && now - r[r.length - 1] < s.gap) return;
  let vol = opts.vol ?? 1;
  if (s.bg) {
    // Hintergrund: höchstens 8 in 0,4 s, und je mehr gleichzeitig, desto leiser
    bgTimes = bgTimes.filter((t) => now - t < 400);
    if (bgTimes.length >= 8) return;
    bgTimes.push(now);
    vol *= BG;
  }
  vol /= 1 + r.length * 0.25;
  r.push(now);
  if (import.meta.env.DEV) (window.__sfx ||= {})[name] = (window.__sfx[name] || 0) + 1; // zum Testen: welche Klänge wie oft
  try {
    s.play(vol);
  } catch (e) {
    if (import.meta.env.DEV) console.warn('[ton]', name, e);
  }
}

// ---------- Umgebung (A2): läuft leise, solange eine Karte gespielt wird ----------

let ambient = null;
let pendingAmbient = null;

// Rauschen, das dauernd läuft, mit langsamer Welle in der Lautstärke (oder im Filter)
function loopNoise(nodes, { type = 'lowpass', freq, q = 1, vol, lfo = 0, lfoDepth = 0, lfoFreq = 0, lfoFreqDepth = 0 }) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ac.createGain();
  g.gain.value = vol;
  src.connect(f);
  f.connect(g);
  g.connect(nodes.out);
  src.start();
  nodes.list.push(src);
  if (lfo) {
    const l = ac.createOscillator();
    const lg = ac.createGain();
    l.frequency.value = lfo;
    lg.gain.value = lfoDepth;
    l.connect(lg);
    lg.connect(g.gain);
    l.start();
    nodes.list.push(l);
  }
  if (lfoFreq) {
    const l = ac.createOscillator();
    const lg = ac.createGain();
    l.frequency.value = lfoFreq;
    lg.gain.value = lfoFreqDepth;
    l.connect(lg);
    lg.connect(f.frequency);
    l.start();
    nodes.list.push(l);
  }
}

function startAmbient(kind) {
  pendingAmbient = kind;
  if (!ready() && !ac) return; // kommt nach dem ersten Klick
  stopAmbient(true);
  pendingAmbient = kind;
  const out = ac.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(1, ac.currentTime + 2.5); // sanft einblenden
  out.connect(ambBus);
  const nodes = { out, list: [], timer: null };
  // Einzelne Klänge, die ab und zu dazukommen (Tropfen, Knistern, Möwen …), laufen auch über die Umgebung
  const every = (ms, fn) => {
    nodes.timer = setInterval(() => {
      if (!ready() || settings.muted) return;
      curBus = ambBus;
      try {
        fn();
      } finally {
        curBus = null;
      }
    }, ms);
  };
  // Möwe: zwei, drei kurze Rufe, die nach unten kippen
  const gull = (vol) => {
    const n = 2 + Math.floor(Math.random() * 2);
    const base = rnd(1500, 1900);
    for (let i = 0; i < n; i++) {
      T({ curve: [[base, 0], [base * 1.3, 0.06], [base * 0.8, 0.22]], d: 0.22, v: vol, w: 'sine', keep: 1, echo: 0.25, t: i * 0.26, vib: [28, 40] }, 1);
    }
  };
  const v = 1;
  if (kind === 'map1') {
    // Meeresrauschen: Wellen kommen und gehen
    loopNoise(nodes, { freq: 480, vol: 0.09, lfo: 0.11, lfoDepth: 0.06 });
    loopNoise(nodes, { type: 'highpass', freq: 3500, vol: 0.012, lfo: 0.11, lfoDepth: 0.01 });
    every(9000, () => Math.random() < 0.5 && T({ curve: [[1400, 0], [1700, 0.1], [1200, 0.35]], d: 0.35, v: 0.025, w: 'sine', keep: 1, echo: 0.2 }, v));
  } else if (kind === 'map2') {
    // Wind am Bergpass
    loopNoise(nodes, { type: 'bandpass', freq: 500, q: 0.8, vol: 0.14, lfo: 0.07, lfoDepth: 0.08, lfoFreq: 0.05, lfoFreqDepth: 250 });
    loopNoise(nodes, { freq: 200, vol: 0.05 });
  } else if (kind === 'map3') {
    // Labyrinth: dumpfes Brummen, Tropfen, Fackeln knistern
    loopNoise(nodes, { freq: 200, vol: 0.08 });
    every(1300, () => {
      if (Math.random() < 0.55) T({ f: rnd(900, 1400), f2: 2200, d: 0.07, v: 0.05, w: 'sine', keep: 1, lp: 6000, echo: 0.5 }, v);
      for (let i = 0; i < 3; i++) if (Math.random() < 0.5) N({ d: 0.02, v: 0.02, hp: 2500, t: Math.random(), keep: 1, echo: 0 }, v);
    });
  } else if (kind === 'map4') {
    // Unterwelt: tiefes Grollen, der Styx gluckert
    loopNoise(nodes, { freq: 130, vol: 0.2, lfo: 0.09, lfoDepth: 0.06 });
    const o = ac.createOscillator();
    const og = ac.createGain();
    o.frequency.value = 42;
    og.gain.value = 0.05;
    o.connect(og);
    og.connect(out);
    o.start();
    nodes.list.push(o);
    every(2200, () => Math.random() < 0.6 && T({ f: rnd(400, 700), f2: rnd(900, 1300), d: 0.09, v: 0.04, w: 'sine', keep: 1, lp: 4000 }, v));
  } else if (kind === 'title') {
    // Titelbild vor dem Sieg (D4): die Unterwelt grollt, das Dorf brennt und knistert
    loopNoise(nodes, { freq: 120, vol: 0.16, lfo: 0.08, lfoDepth: 0.06 });
    loopNoise(nodes, { freq: 320, vol: 0.04, lfo: 0.5, lfoDepth: 0.015 });
    every(380, () => {
      for (let i = 0; i < 2; i++) if (Math.random() < 0.55) N({ d: 0.025, v: 0.03, hp: 2200, t: Math.random() * 0.3, keep: 1, echo: 0 }, v);
    });
  } else if (kind === 'titlePeace') {
    // Titelbild nach dem Sieg (D4): ruhiges Meer und Möwen
    loopNoise(nodes, { freq: 480, vol: 0.1, lfo: 0.1, lfoDepth: 0.065 });
    loopNoise(nodes, { type: 'highpass', freq: 3500, vol: 0.012, lfo: 0.1, lfoDepth: 0.01 });
    every(4200, () => Math.random() < 0.6 && gull(0.03));
  } else if (kind === 'fest') {
    // Nachtfest im Küstendorf: das Feuer knistert, leise Brandung
    loopNoise(nodes, { freq: 300, vol: 0.06, lfo: 0.4, lfoDepth: 0.02 });
    loopNoise(nodes, { freq: 480, vol: 0.05, lfo: 0.11, lfoDepth: 0.03 });
    every(350, () => {
      for (let i = 0; i < 2; i++) if (Math.random() < 0.6) N({ d: 0.025, v: 0.035, hp: 2000, t: Math.random() * 0.3, keep: 1, echo: 0 }, v);
    });
  }
  ambient = nodes;
}

export function playAmbient(kind) {
  if (silent) return;
  if (!ac) {
    pendingAmbient = kind; // startet nach dem ersten Klick
    return;
  }
  startAmbient(kind);
}

export function stopAmbient(keepPending = false) {
  if (!keepPending) pendingAmbient = null;
  if (!ambient) return;
  const a = ambient;
  ambient = null;
  clearInterval(a.timer);
  const t = ac.currentTime;
  a.out.gain.cancelScheduledValues(t);
  a.out.gain.setValueAtTime(a.out.gain.value, t);
  a.out.gain.linearRampToValueAtTime(0, t + 0.6);
  setTimeout(() => {
    for (const n of a.list) {
      try {
        n.stop();
      } catch (e) {
        /* schon gestoppt */
      }
    }
    a.out.disconnect();
  }, 700);
}

// Klick-Geräusch für alle Knöpfe einer Szene
export function clickSounds(scene) {
  scene.input.on('gameobjectdown', (pointer, obj) => {
    if (pointer.rightButtonDown()) return;
    if (obj.input && obj.input.cursor) sfx('click'); // nur echte Knöpfe (mit Hand-Zeiger)
  });
}
