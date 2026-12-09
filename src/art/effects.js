import { makeTexture, OUTLINE, lighten, hash, rng } from './pixel.js';

// Pixel-Bilder und kleine Helfer für alle Effekte:
// Geschosse, Götterkräfte, Heldenfähigkeiten, Funken, Staub und Rauch.

const FINE = { px: 1, outline: OUTLINE };
const INK = '#1c130d';

// ---------- Geschosse ----------

function drawArrow(p) {
  p.rect(3, 2, 13, 1, '#8a5a2e');
  p.rect(3, 3, 13, 1, '#5e3c1e');
  p.rect(15, 1, 2, 4, '#9aa0a8');
  p.rect(17, 2, 1, 2, '#cfd4dc');
  p.rect(0, 0, 4, 2, '#c0392b');
  p.rect(0, 4, 4, 2, '#8a1a24');
}

function drawJavelin(p) {
  p.rect(0, 1, 18, 1, '#5a3e24');
  p.rect(0, 2, 18, 1, '#3a2614');
  p.rect(18, 0, 3, 4, '#b08a3a');
  p.px(21, 1, '#e9c25a');
}

function drawHeroSpear(p) {
  p.rect(0, 2, 20, 1, '#a07a4a');
  p.rect(0, 3, 20, 1, '#6e5030');
  p.rect(8, 2, 2, 2, '#e9c25a');
  p.rect(20, 1, 3, 4, '#e0e4ea');
  p.rect(23, 2, 2, 2, '#ffffff');
}

function drawWisdomSpear(p) {
  // leuchtender Speer: goldener Schaft, weisse Spitze, Lichthof
  p.ellipse(20, 4.5, 20, 4.5, 'rgba(255,240,170,0.35)');
  p.rect(2, 4, 28, 1, '#f0c040');
  p.rect(2, 5, 28, 1, '#c99a20');
  p.rect(12, 3, 2, 3, '#fff3c0');
  p.rect(30, 2, 5, 5, '#f4f1ea');
  p.rect(35, 3, 3, 3, '#ffffff');
  p.px(38, 4, '#ffffff');
}

function drawOrb(p) {
  p.ellipse(7, 7, 7, 7, 'rgba(143,211,255,0.35)');
  p.ellipse(7, 7, 4.5, 4.5, '#5b9bd8');
  p.ellipse(6.5, 6.5, 3, 3, '#8fd3ff');
  p.ellipse(6, 6, 1.5, 1.5, '#ffffff');
}

function drawBoulder(p) {
  p.ellipse(11, 10, 10, 9, '#6e6656');
  p.ellipse(10, 9, 9, 8, '#8a8476');
  p.ellipse(8, 7, 5, 4, '#aaa494');
  p.px(6, 5, '#cfc8b8');
  p.line(12, 6, 15, 11, '#5a5246');
  p.line(6, 12, 10, 14, '#5a5246');
  p.rect(13, 14, 3, 2, '#5a7a3a'); // Moos
}

function drawPot(p) {
  p.rect(5, 0, 3, 3, '#e9c25a'); // brennender Lappen
  p.px(6, 0, '#ff6a1f');
  p.rect(5, 3, 3, 2, '#8d4a1f');
  p.ellipse(6.5, 9, 5.5, 5, '#a0522d');
  p.ellipse(5.5, 8, 3, 3, '#c8763d');
  p.rect(2, 8, 9, 1, INK);
  p.rect(2, 10, 9, 1, '#e9c25a');
}

// ---------- Götter ----------

// Blitz von oben nach unten (mehrere Varianten)
function drawBolt(seed) {
  return (p) => {
    const rand = rng(seed);
    const H = 160;
    let x = 12;
    const pts = [];
    for (let y = 0; y <= H; y += 8) {
      pts.push([x, y]);
      x = Math.max(4, Math.min(20, x + Math.round((rand() - 0.5) * 8)));
    }
    pts[pts.length - 1][0] = 12;
    // Seitenäste
    for (let b = 0; b < 3; b++) {
      const [bx, by] = pts[3 + Math.floor(rand() * (pts.length - 6))];
      const dir = rand() < 0.5 ? -1 : 1;
      p.line(bx, by, bx + dir * 6, by + 14, '#f2d35b');
      p.line(bx + dir * 6, by + 14, bx + dir * 9, by + 22, '#f2d35b');
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      for (const dx of [-2, 2]) p.line(x0 + dx, y0, x1 + dx, y1, '#f2d35b');
      for (const dx of [-1, 1]) p.line(x0 + dx, y0, x1 + dx, y1, '#fff6c8');
      p.line(x0, y0, x1, y1, '#ffffff');
    }
  };
}

function drawEagle(wingsUp) {
  return (p) => {
    const brown = '#6a4426';
    const dark = '#3e2614';
    const gold = '#e9c25a';
    // Flügel
    if (wingsUp) {
      for (let i = 0; i < 6; i++) {
        p.line(10 + i * 2, 12, 4 + i * 3, 1 + i, i % 2 ? brown : dark);
      }
      p.line(4, 1, 2, 0, gold);
    } else {
      for (let i = 0; i < 6; i++) {
        p.line(10 + i * 2, 13, 4 + i * 3, 23 - i, i % 2 ? brown : dark);
      }
      p.line(4, 23, 2, 24, gold);
    }
    // Schwanz
    p.rect(1, 12, 6, 3, '#f4f1ea');
    p.rect(1, 14, 6, 1, '#d4cfc4');
    // Körper
    p.ellipse(15, 13, 9, 3.5, brown);
    p.ellipse(14, 12, 6, 2, lighten(brown, 0.25));
    // weisser Kopf, gelber Schnabel
    p.ellipse(25, 11.5, 3.5, 3, '#f4f1ea');
    p.rect(28, 11, 3, 2, gold);
    p.px(30, 13, '#c99a20');
    p.px(26, 11, INK);
    // Krallen
    p.rect(14, 16, 1, 2, gold);
    p.rect(17, 16, 1, 2, gold);
  };
}

// Heras Zorn: violetter Kreis mit Pfauenaugen am Rand (wird auf die richtige Grösse gezogen)
function drawWrathZone(p) {
  const R = 60;
  for (let y = 0; y < R * 2; y++) {
    for (let x = 0; x < R * 2; x++) {
      const d = Math.hypot(x + 0.5 - R, y + 0.5 - R);
      if (d > R) continue;
      if (d > R - 3) p.px(x, y, '#b36ad8');
      else if (d > R - 5) p.px(x, y, 'rgba(106,27,154,0.6)');
      else if ((x + y) % 4 === 0) p.px(x, y, 'rgba(179,106,216,0.35)');
      else p.px(x, y, 'rgba(106,27,154,0.18)');
    }
  }
  // innerer Ring mit Zeichen
  for (let a = 0; a < 360; a += 4) {
    const r = R - 18;
    const x = R + Math.cos((a * Math.PI) / 180) * r;
    const y = R + Math.sin((a * Math.PI) / 180) * r;
    p.px(x, y, a % 24 < 12 ? '#d9a0f0' : 'rgba(217,160,240,0.4)');
  }
  // Pfauenaugen
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = R + Math.cos(a) * (R - 9);
    const y = R + Math.sin(a) * (R - 9);
    p.ellipse(x, y, 3.5, 3.5, '#1f8a7a');
    p.ellipse(x, y, 2.2, 2.2, '#2f6fd8');
    p.ellipse(x, y, 1, 1, '#e9c25a');
  }
}

// Zielkreis am Boden (gestrichelt)
function drawTarget(p) {
  const R = 32;
  for (let a = 0; a < 360; a += 3) {
    if (a % 30 > 18) continue;
    const x = R + Math.cos((a * Math.PI) / 180) * (R - 1);
    const y = R + Math.sin((a * Math.PI) / 180) * (R - 1);
    p.rect(x - 1, y - 1, 2, 2, '#ffffff');
  }
}

// Ring für Druckwellen (wird eingefärbt)
function drawRing(p) {
  const R = 64;
  for (let y = 0; y < R * 2; y++) {
    for (let x = 0; x < R * 2; x++) {
      const d = Math.hypot(x + 0.5 - R, y + 0.5 - R);
      if (d > R) continue;
      if (d > R - 2) p.px(x, y, '#ffffff');
      else if (d > R - 4) p.px(x, y, 'rgba(255,255,255,0.55)');
      else if (d > R - 9 && (x + y) % 2 === 0) p.px(x, y, 'rgba(255,255,255,0.25)');
      else p.px(x, y, 'rgba(255,255,255,0.08)');
    }
  }
}

// ---------- Helden ----------

// Wirbel der Keule: Halbmond-Bogen, der um den Helden kreist
function drawSwoosh(p) {
  const R = 30;
  for (let a = 0; a < 200; a += 1) {
    const rad = (a * Math.PI) / 180;
    const t = a / 200;
    for (let w = 0; w < 4 * t + 1; w++) {
      const r = R - w;
      const x = R + Math.cos(rad) * r;
      const y = R + Math.sin(rad) * r;
      p.px(x, y, t > 0.8 ? '#ffffff' : t > 0.4 ? 'rgba(255,240,210,0.8)' : 'rgba(255,220,180,0.45)');
    }
  }
}

// Risse im Boden (Erdstampfer, Felsbrocken, Kempa-Landung)
function drawCrack(p) {
  const rand = rng(5);
  p.ellipse(24, 14, 22, 12, 'rgba(60,40,20,0.35)');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand() * 0.4;
    let x = 24;
    let y = 14;
    for (let s = 0; s < 5; s++) {
      const nx = x + Math.cos(a + (rand() - 0.5)) * 4;
      const ny = y + Math.sin(a + (rand() - 0.5)) * 2.4;
      p.line(x, y, nx, ny, s < 3 ? '#2a1a10' : '#4a3420');
      x = nx;
      y = ny;
    }
  }
}

// Brandfleck (Griechisches Feuer, Blitz)
function drawScorch(p) {
  const R = 36;
  for (let y = 0; y < R * 2; y++) {
    for (let x = 0; x < R * 2; x++) {
      const d = Math.hypot(x + 0.5 - R, (y + 0.5 - R) * 1.0) / R + (hash(x, y, 31) - 0.5) * 0.25;
      if (d > 1) continue;
      if (d > 0.8) p.px(x, y, 'rgba(40,24,12,0.35)');
      else p.px(x, y, hash(x, y, 32) < 0.06 ? '#ff8a1f' : 'rgba(30,16,8,0.6)');
    }
  }
}

function drawFlame(frame) {
  return (p) => {
    const sway = frame ? 1 : -1;
    p.ellipse(5, 11, 4.5, 4.5, '#c0392b');
    p.ellipse(5 + sway * 0.5, 8, 3.5, 5, '#ff6a1f');
    p.ellipse(5, 10, 2.5, 3, '#ffb347');
    p.ellipse(5, 11, 1.5, 1.8, '#fff3c0');
    p.px(5 + sway * 2, 1, '#ff6a1f');
    p.px(5 + sway, 2, '#ff6a1f');
    p.px(5 + sway, 3, '#ff8a1f');
  };
}

// Ägis-Schildblase mit Wabenmuster
function drawBubble(p) {
  const R = 26;
  for (let y = 0; y < R * 2; y++) {
    for (let x = 0; x < R * 2; x++) {
      const d = Math.hypot(x + 0.5 - R, y + 0.5 - R);
      if (d > R) continue;
      const hex = (x % 8 === 0 && y % 4 < 3) || (y % 8 === 0 && x % 4 === 2);
      if (d > R - 2) p.px(x, y, '#9fd0ff');
      else if (d > R - 4) p.px(x, y, 'rgba(159,208,255,0.55)');
      else if (hex) p.px(x, y, 'rgba(159,208,255,0.35)');
      else p.px(x, y, 'rgba(91,155,216,0.14)');
    }
  }
  // Glanz oben links
  for (let a = 200; a < 250; a += 2) {
    const rad = (a * Math.PI) / 180;
    p.rect(R + Math.cos(rad) * (R - 6), R + Math.sin(rad) * (R - 6), 2, 2, 'rgba(255,255,255,0.8)');
  }
}

// ---------- kleine Teilchen ----------

function drawSpark(p) {
  p.rect(1, 0, 1, 3, '#ffffff');
  p.rect(0, 1, 3, 1, '#ffffff');
}

function drawSmoke(p) {
  p.ellipse(4, 4, 4, 4, 'rgba(255,255,255,0.55)');
  p.ellipse(3.5, 3.5, 2.5, 2.5, 'rgba(255,255,255,0.8)');
}

function drawStar(p) {
  p.rect(2, 0, 1, 5, '#ffffff');
  p.rect(0, 2, 5, 1, '#ffffff');
  p.rect(1, 1, 3, 3, '#ffffff');
}

function drawFeather(p) {
  p.line(0, 4, 5, 0, '#f4f1ea');
  p.line(1, 4, 6, 1, '#d4cfc4');
}

function drawPebble(p) {
  p.rect(0, 0, 3, 3, '#8a8476');
  p.px(0, 0, '#aaa494');
}

// ---------- Zustands-Zeichen über den Gegnern (9 × 9) ----------

const STATUS = {
  // betäubt: kreisende Sterne
  stun(p) {
    for (const [x, y] of [
      [1, 4],
      [4, 1],
      [7, 4],
    ]) {
      p.rect(x, y - 1, 1, 3, '#f2d35b');
      p.rect(x - 1, y, 3, 1, '#f2d35b');
      p.px(x, y, '#ffffff');
    }
    p.line(1, 7, 7, 7, '#f2d35b');
  },
  // festgehalten: grüne Faust
  held(p) {
    p.rect(1, 2, 7, 5, '#7dcea0');
    p.rect(1, 2, 7, 1, '#b8f0d0');
    for (let x = 2; x < 8; x += 2) p.px(x, 3, '#3a8a5a');
    p.rect(2, 7, 5, 2, '#5aae80');
  },
  // staunt (Trojanisches Pferd): goldenes Ausrufezeichen mit Glanz
  wonder(p) {
    p.rect(3, 0, 3, 6, '#e9c25a');
    p.rect(4, 0, 1, 5, '#fff4b0');
    p.rect(3, 7, 3, 2, '#e9c25a');
    p.px(4, 7, '#fff4b0');
  },
  // Angst: blasser Geist mit grossen Augen
  fear(p) {
    p.ellipse(4.5, 4, 4, 4, '#e8e0f8');
    p.rect(1, 4, 7, 4, '#e8e0f8');
    p.px(1, 8, '#e8e0f8');
    p.px(4, 8, '#e8e0f8');
    p.px(7, 8, '#e8e0f8');
    p.rect(2, 3, 2, 2, INK);
    p.rect(5, 3, 2, 2, INK);
    p.rect(3, 6, 3, 1, INK);
  },
  // verwirrt: violettes Fragezeichen
  confuse(p) {
    p.rect(2, 0, 5, 2, '#c37cf5');
    p.rect(6, 1, 2, 3, '#c37cf5');
    p.rect(4, 4, 3, 1, '#c37cf5');
    p.rect(4, 5, 2, 1, '#c37cf5');
    p.rect(4, 7, 2, 2, '#c37cf5');
    p.px(3, 0, '#e8c8ff');
  },
  // verflucht: rotes Wut-Zeichen
  curse(p) {
    for (const [x, y, dx, dy] of [
      [0, 0, 1, 1],
      [8, 0, -1, 1],
      [0, 8, 1, -1],
      [8, 8, -1, -1],
    ]) {
      p.rect(x + dx * 1, y + dy * 3, 1, 1, '#e94b3a');
      p.rect(x + dx * 2, y + dy * 2, 1, 1, '#e94b3a');
      p.rect(x + dx * 3, y + dy * 1, 1, 1, '#e94b3a');
      p.rect(x + dx * 3, y + dy * 3, 1, 1, '#ff8a7a');
    }
  },
  // verlangsamt: blaue Schnecke
  slow(p) {
    p.ellipse(3.5, 4, 3, 3, '#5b9bd8');
    p.ellipse(3.5, 4, 1.5, 1.5, '#9fd0ff');
    p.rect(1, 7, 8, 2, '#b8d0e8');
    p.rect(7, 4, 1, 3, '#b8d0e8');
    p.px(8, 4, INK);
  },
  // brennt: kleine Flamme
  burn(p) {
    p.ellipse(4.5, 6, 3.5, 3, '#c0392b');
    p.ellipse(4.5, 5, 2.5, 3.5, '#ff6a1f');
    p.ellipse(4.5, 6, 1.5, 2, '#ffd060');
    p.px(5, 0, '#ff6a1f');
  },
};

// Note der Leier des Orpheus (steigt über dem Helden auf)
function drawNote(p) {
  p.ellipse(2, 6.5, 2, 1.5, '#fff4b0');
  p.rect(3, 0, 1, 7, '#fff4b0');
  p.rect(4, 0, 2, 1, '#fff4b0');
  p.px(5, 1, '#fff4b0');
  p.px(5, 2, '#e9c25a');
}

// Flügel des Ikarus: weisse Federn, mit Wachs zusammengeklebt (goldene Spitzen)
function drawIcarusWings(p) {
  for (const s of [-1, 1]) {
    const x = (d) => 11 + s * d;
    p.ellipse(x(5.5), 5, 5.5, 3.5, '#f4f1ea');
    p.line(x(1), 9, x(10), 2, '#ffffff');
    p.line(x(1), 10, x(10), 5, '#e0dccf');
    p.line(x(1), 10, x(9), 7, '#d4cfc4');
    p.line(x(1), 11, x(7), 9, '#c8c2b4');
    p.px(x(10), 2, '#e9c25a');
    p.px(x(10), 5, '#e9c25a');
    p.px(x(9), 7, '#e9c25a');
  }
}

export function createEffectTextures(scene) {
  makeTexture(scene, 'fx-note', 7, 8, drawNote, { px: 2, outline: OUTLINE });
  makeTexture(scene, 'fx-icarus-wings', 22, 12, drawIcarusWings, FINE);
  for (const [name, draw] of Object.entries(STATUS)) makeTexture(scene, `st-${name}`, 9, 9, draw, { px: 2, outline: OUTLINE });
  makeTexture(scene, 'fx-arrow', 18, 6, drawArrow, FINE);
  makeTexture(scene, 'fx-javelin', 22, 4, drawJavelin, FINE);
  makeTexture(scene, 'fx-hero-spear', 25, 6, drawHeroSpear, FINE);
  makeTexture(scene, 'fx-wisdom-spear', 40, 9, drawWisdomSpear, { px: 1 });
  makeTexture(scene, 'fx-orb', 14, 14, drawOrb, { px: 1 });
  makeTexture(scene, 'fx-boulder', 22, 19, drawBoulder, FINE);
  makeTexture(scene, 'fx-pot', 13, 15, drawPot, FINE);
  for (let i = 0; i < 3; i++) makeTexture(scene, `fx-bolt-${i}`, 24, 161, drawBolt(17 + i * 31), { px: 2 });
  makeTexture(scene, 'fx-eagle-0', 32, 25, drawEagle(true), FINE);
  makeTexture(scene, 'fx-eagle-1', 32, 25, drawEagle(false), FINE);
  makeTexture(scene, 'fx-zone-wrath', 120, 120, drawWrathZone, { px: 1 });
  makeTexture(scene, 'fx-target', 64, 64, drawTarget, { px: 1 });
  makeTexture(scene, 'fx-ring', 128, 128, drawRing, { px: 1 });
  makeTexture(scene, 'fx-swoosh', 60, 60, drawSwoosh, { px: 1 });
  makeTexture(scene, 'fx-crack', 48, 28, drawCrack, { px: 2 });
  makeTexture(scene, 'fx-scorch', 72, 72, drawScorch, { px: 1 });
  makeTexture(scene, 'fx-flame-0', 10, 16, drawFlame(0), FINE);
  makeTexture(scene, 'fx-flame-1', 10, 16, drawFlame(1), FINE);
  makeTexture(scene, 'fx-bubble', 52, 52, drawBubble, { px: 1 });
  makeTexture(scene, 'fx-spark', 3, 3, drawSpark, { px: 2 });
  makeTexture(scene, 'fx-smoke', 8, 8, drawSmoke, { px: 2 });
  makeTexture(scene, 'fx-star', 5, 5, drawStar, { px: 2 });
  makeTexture(scene, 'fx-feather', 7, 5, drawFeather, { px: 2 });
  makeTexture(scene, 'fx-pebble', 3, 3, drawPebble, { px: 2 });
}

// ---------- Helfer zum Abspielen ----------

// Ein Schwall Teilchen, der danach von selbst verschwindet.
// opts: count, speed, life, tint, scale, gravity, angle, texture, depth, alpha
export function particles(scene, x, y, opts = {}) {
  const {
    count = 12,
    speed = [40, 140],
    life = 500,
    tint = 0xffffff,
    scale = [1.5, 0.3],
    gravity = 0,
    angle = [0, 360],
    texture = 'fx-spark',
    depth = 32,
    alpha = [1, 0],
    rotate = null,
  } = opts;
  const config = {
    speed: { min: speed[0], max: speed[1] },
    lifespan: { min: life * 0.6, max: life },
    scale: { start: scale[0], end: scale[1] },
    alpha: { start: alpha[0], end: alpha[1] },
    angle: { min: angle[0], max: angle[1] },
    gravityY: gravity,
    tint: Array.isArray(tint) ? tint : [tint],
    emitting: false,
  };
  if (rotate) config.rotate = { min: rotate[0], max: rotate[1] };
  const emitter = scene.add.particles(x, y, texture, config).setDepth(depth);
  emitter.explode(count);
  scene.time.delayedCall(life + 100, () => emitter.destroy());
  return emitter;
}

// Abdruck am Boden, der langsam verblasst (Risse, Brandflecken)
export function decal(scene, x, y, key, { scale = 1, life = 2500, alpha = 1 } = {}) {
  const img = scene.add.image(x, y, key).setDepth(1.6).setScale(scale).setAlpha(alpha);
  scene.tweens.add({ targets: img, alpha: 0, delay: life * 0.6, duration: life * 0.4, onComplete: () => img.destroy() });
  return img;
}

// Druckwelle: Ring, der sich ausbreitet, dazu Funken in derselben Farbe
export function ringBurst(scene, x, y, radius, color, { sparks = true, depth = 29 } = {}) {
  const ring = scene.add.image(x, y, 'fx-ring').setTint(color).setDepth(depth).setScale((radius / 64) * 0.2);
  scene.tweens.add({
    targets: ring,
    scale: radius / 64,
    alpha: { from: 1, to: 0 },
    duration: 450,
    ease: 'Cubic.easeOut',
    onComplete: () => ring.destroy(),
  });
  if (sparks) {
    const light = parseInt(lighten('#' + color.toString(16).padStart(6, '0'), 0.5).slice(1), 16);
    particles(scene, x, y, {
      count: Math.min(30, 6 + Math.round(radius / 6)),
      speed: [radius * 0.8, radius * 2],
      life: 450,
      tint: [color, light],
    });
  }
}

// Wurfbahn im Bogen: obj fliegt von (x0,y0) nach (x1,y1), höchster Punkt "height" über der Linie
export function arcTween(scene, obj, x0, y0, x1, y1, { height = 80, duration = 450, spin = 0, onComplete } = {}) {
  const state = { t: 0 };
  obj.setPosition(x0, y0);
  scene.tweens.add({
    targets: state,
    t: 1,
    duration,
    onUpdate: () => {
      const t = state.t;
      obj.setPosition(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * height);
      if (spin) obj.setAngle(spin * t);
    },
    onComplete,
  });
}
