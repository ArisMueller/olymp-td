import { makeTexture, OUTLINE, hash } from './pixel.js';

// Die Bilder für Karte 3 (Labyrinth des Minotaurus, tief unter der Erde):
// Fackeln, Wandbilder mit Stierspringern, Spuren früherer Helden, Fledermäuse,
// das Tor zum Palast von Knossos mit Stierhörnern und rote Palastsäulen.
// Fein gezeichnet (1 Kunst-Pixel = 1 Bildschirm-Pixel), wie Karte 1 und 2.

const FINE = { px: 1, outline: OUTLINE };
const STONE = { hi: '#a8988a', top: '#8a7c70', mid: '#6e6258', lo: '#54483f', dk: '#3a302a' };
const RED = { hi: '#d8584a', mid: '#a8302a', lo: '#78201c' };
const OCHRE = { hi: '#f0c878', mid: '#d8a050', lo: '#a87430' };
const BLUEF = { hi: '#6aa8d8', mid: '#3a78b0', lo: '#24507c' };

// Fackel an der Wand: eiserner Halter, Holzgriff, Flamme (3 Bilder zum Flackern), 10 × 20
function drawTorch(frame) {
  return (p) => {
    p.rect(3, 12, 4, 2, '#3a3436'); // Wandhalter
    p.rect(4, 10, 2, 9, '#6a4a2a'); // Griff
    p.px(4, 10, '#8a6a3a');
    p.rect(3, 9, 4, 2, '#4a3a30'); // Pech-Kopf
    const h = [7, 9, 8][frame];
    const sway = [0, 1, -1][frame];
    for (let y = 0; y < h; y++) {
      const w = Math.max(1, Math.round((y / h) * 3.2));
      const cx = 5 + (y < h / 2 ? sway : 0);
      for (let x = -w; x < w; x++) {
        const inner = Math.abs(x + 0.5) < w * 0.45 && y > h * 0.4;
        p.px(cx + x, 9 - h + y, inner ? '#fff0a0' : y < h * 0.35 ? '#e8501a' : '#ffa62a');
      }
    }
  };
}

// Wandbild (Fresko): Stierspringer auf blauem Grund mit Ockerrand, etwas verblasst, 48 × 14
function drawFresco(variant) {
  return (p) => {
    p.rect(0, 0, 48, 14, OCHRE.mid);
    p.rect(0, 0, 48, 1, OCHRE.hi);
    p.rect(0, 13, 48, 1, OCHRE.lo);
    p.rect(2, 2, 44, 10, variant ? '#c89a58' : BLUEF.mid);
    // Wellenband (Spiralen) am Rand
    for (let x = 2; x < 46; x += 4) {
      p.px(x, 2, '#f4e8d0');
      p.px(x + 1, 3, '#f4e8d0');
    }
    // Stier
    const bx = variant ? 26 : 14;
    p.rect(bx, 6, 12, 4, RED.mid);
    p.rect(bx + 1, 5, 9, 1, RED.mid);
    p.rect(bx + 11, 4, 3, 4, RED.mid); // Kopf
    p.px(bx + 14, 3, '#f4e8d0'); // Horn
    p.px(bx + 12, 3, '#f4e8d0');
    for (const lx of [bx + 1, bx + 3, bx + 8, bx + 10]) p.px(lx, 10, RED.lo);
    p.px(bx - 1, 6, RED.lo); // Schwanz
    // Springer im Salto über dem Stier
    const jx = bx + 5;
    p.rect(jx, 3, 4, 1, '#f4e8d0');
    p.px(jx - 1, 4, '#f4e8d0');
    p.px(jx + 4, 2, '#3a2418'); // Kopf mit schwarzem Haar
    // zweiter Springer steht daneben
    const sx = variant ? 10 : 34;
    p.rect(sx, 4, 1, 5, '#c87a4a');
    p.px(sx, 3, '#3a2418');
    p.px(sx - 1, 5, '#c87a4a');
    p.px(sx + 1, 5, '#c87a4a');
    // verblasst: ein paar Stellen sind abgeplatzt
    for (let i = 0; i < 14; i++) p.px(Math.floor(hash(i, variant, 701) * 48), Math.floor(hash(i, variant, 702) * 14), '#8a7a68');
  };
}

// Spuren früherer Helden
function drawSkull(p) {
  p.ellipse(4, 3.5, 3.5, 3, '#d8d0bc');
  p.ellipse(3.4, 2.8, 2, 1.6, '#f0eadc');
  p.rect(2, 4, 2, 2, '#2a2020');
  p.rect(5, 4, 2, 2, '#2a2020');
  p.rect(3, 6, 4, 2, '#c8c0aa');
  p.px(4, 7, '#2a2020');
}
function drawBones(p) {
  p.line(1, 6, 11, 2, '#d8d0bc');
  p.line(1, 7, 11, 3, '#b8b0a0');
  p.ellipse(1, 6, 1.4, 1.4, '#e8e0d0');
  p.ellipse(11, 2.5, 1.4, 1.4, '#e8e0d0');
  p.line(3, 1, 9, 7, '#c8c0ac');
  p.ellipse(3, 1, 1.2, 1.2, '#e8e0d0');
  p.ellipse(9, 7, 1.2, 1.2, '#d8d0bc');
}
function drawShield(p) {
  // zerbrochener runder Schild, liegt schräg
  p.ellipse(6, 5, 6, 4.5, '#8a5a2a');
  p.ellipse(6, 5, 4.6, 3.3, '#c8902e');
  p.ellipse(5.4, 4.4, 2.4, 1.6, '#e8b848');
  p.ellipse(6, 5, 1.2, 1, '#6a4420');
  p.line(8, 0, 12, 7, '#24201c'); // Bruch
  p.line(9, 0, 12, 5, '#24201c');
}
function drawHelmet(p) {
  p.ellipse(5, 5, 4.5, 4, '#a87a2a');
  p.ellipse(4.2, 4, 2.4, 2, '#e0b04a');
  p.rect(2, 6, 2, 3, '#7a5418');
  p.rect(6, 6, 2, 3, '#7a5418');
  p.rect(3, 0, 4, 2, '#b83028'); // Busch
  p.rect(2, 1, 6, 1, '#d84838');
}
function drawSword(p) {
  p.line(0, 5, 7, 1, '#c8ccd0');
  p.line(0, 6, 7, 2, '#8a9098');
  p.rect(7, 0, 2, 4, '#6a4a2a');
  p.rect(6, 1, 1, 3, '#c89a2a');
  p.px(11, 6, '#a8acb0'); // abgebrochene Spitze
  p.px(12, 6, '#8a9098');
}
function drawRock(p) {
  p.ellipse(6, 4.5, 6, 4, STONE.lo);
  p.ellipse(5.2, 3.6, 4.6, 3, STONE.mid);
  p.ellipse(4.2, 2.6, 2.4, 1.6, STONE.top);
}

// Fledermaus (12 × 7): Flügel oben / unten
function drawBat(up) {
  return (p) => {
    p.ellipse(6, 4, 1.8, 2, '#2a2228');
    p.px(5, 2, '#2a2228');
    p.px(7, 2, '#2a2228');
    p.px(5, 3, '#e04040');
    p.px(7, 3, '#e04040');
    if (up) {
      p.line(4, 4, 0, 0, '#3a3038');
      p.line(4, 5, 1, 1, '#3a3038');
      p.line(8, 4, 12, 0, '#3a3038');
      p.line(8, 5, 11, 1, '#3a3038');
    } else {
      p.line(4, 4, 0, 6, '#3a3038');
      p.line(4, 3, 1, 5, '#3a3038');
      p.line(8, 4, 12, 6, '#3a3038');
      p.line(8, 3, 11, 5, '#3a3038');
    }
  };
}

// Tor zum Palast (44 × 110), von oben gesehen über dem Gang, die Gegner laufen darunter durch.
// Oben die Stierhörner aus weissem Stein, dann das Dach des Torhauses, unten die rote Südwand.
function drawGate(p) {
  // Dach des Torhauses
  for (let y = 18; y < 96; y++) {
    for (let x = 4; x < 40; x++) {
      let c = y % 9 === 0 ? STONE.mid : hash(x >> 2, Math.floor(y / 9), 710) < 0.35 ? STONE.top : '#9a8c7e';
      if (x < 7) c = STONE.hi;
      else if (x > 36) c = STONE.lo;
      p.px(x, y, c);
    }
  }
  // rotes Band mit Rosetten
  p.rect(4, 50, 36, 8, RED.mid);
  p.rect(4, 50, 36, 1, RED.hi);
  p.rect(4, 57, 36, 1, RED.lo);
  for (let x = 8; x < 40; x += 8) {
    p.ellipse(x, 54, 2, 2, '#f4e8d0');
    p.px(x, 54, OCHRE.mid);
  }
  // Stierhörner (Hörner der Weihe), weisser Stein, stehen auf dem Dach
  for (const [hx, hy] of [
    [22, 26],
    [22, 78],
  ]) {
    p.rect(hx - 10, hy, 20, 5, '#e8e0d0');
    p.rect(hx - 10, hy + 4, 20, 2, '#b8b0a0');
    for (const side of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const x = hx + side * (7 + Math.round(Math.sin((i / 12) * 1.4) * 3));
        p.rect(x - 1, hy - i, 3, 1, i > 9 ? '#fffaf0' : side < 0 ? '#f4eee2' : '#d0c8b8');
      }
    }
  }
  // Südwand (rot verputzt, wie in Knossos)
  for (let y = 96; y < 110; y++) p.rect(2, y, 40, 1, y === 96 ? '#2a1a16' : y < 100 ? RED.hi : RED.mid);
  p.rect(2, 104, 40, 2, OCHRE.mid);
  p.rect(18, 99, 8, 9, '#1c1412');
}

// Rote Säule von Knossos (oben breiter als unten, schwarzes Kapitell), 18 × 56
function drawColumn(p) {
  p.rect(1, 0, 16, 3, '#2a2224'); // Deckplatte
  p.rect(1, 0, 16, 1, '#4a4044');
  p.ellipse(9, 6, 7.5, 3.4, '#1e1a1c'); // Kapitell (Polster)
  p.ellipse(8, 5, 5, 2, '#3a3236');
  p.rect(3, 9, 12, 2, '#2a2224');
  for (let y = 11; y < 52; y++) {
    const half = 6 - (y - 11) * 0.06; // nach unten schmaler
    for (let x = Math.floor(9 - half); x < Math.ceil(9 + half); x++) {
      const f = (x - (9 - half)) / (2 * half);
      p.px(x, y, f < 0.25 ? RED.hi : f < 0.7 ? RED.mid : RED.lo);
    }
  }
  p.rect(3, 52, 12, 4, '#8a7c70'); // Sockel
  p.rect(3, 52, 12, 1, '#b8a898');
}

export function createMap3Textures(scene) {
  if (scene.textures.exists('m3-gate')) return;
  for (let f = 0; f < 3; f++) makeTexture(scene, `m3-torch-${f}`, 10, 20, drawTorch(f), FINE);
  makeTexture(scene, 'm3-fresco-0', 48, 14, drawFresco(0), { px: 1 });
  makeTexture(scene, 'm3-fresco-1', 48, 14, drawFresco(1), { px: 1 });
  makeTexture(scene, 'm3-skull', 9, 9, drawSkull, FINE);
  makeTexture(scene, 'm3-bones', 13, 9, drawBones, FINE);
  makeTexture(scene, 'm3-shield', 13, 10, drawShield, FINE);
  makeTexture(scene, 'm3-helmet', 10, 9, drawHelmet, FINE);
  makeTexture(scene, 'm3-sword', 13, 8, drawSword, FINE);
  makeTexture(scene, 'm3-rock', 12, 9, drawRock, FINE);
  makeTexture(scene, 'm3-bat-0', 13, 7, drawBat(true), { px: 1 });
  makeTexture(scene, 'm3-bat-1', 13, 7, drawBat(false), { px: 1 });
  makeTexture(scene, 'm3-gate', 44, 110, drawGate, FINE);
  makeTexture(scene, 'm3-column', 18, 56, drawColumn, FINE);
  // weiches Licht (wird eingefärbt und mit «Addieren» über das Bild gelegt)
  if (!scene.textures.exists('m3-glow')) {
    const tex = scene.textures.createCanvas('m3-glow', 128, 128);
    const c = tex.getContext();
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.4)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    tex.refresh();
  }
  // weicher Nebelfleck (ganz sanfter Rand, damit nichts flackert)
  if (!scene.textures.exists('m3-fog')) {
    const tex = scene.textures.createCanvas('m3-fog', 128, 128);
    const c = tex.getContext();
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      g.addColorStop(t, `rgba(255,255,255,${(Math.exp(-t * t * 4) - Math.exp(-4)) / (1 - Math.exp(-4))})`);
    }
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    tex.refresh();
  }
}
