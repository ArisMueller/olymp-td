import { makeTexture, OUTLINE } from './pixel.js';

// Die Bilder für Karte 4 (Unterwelt am Styx, Entscheide O1 T1, Details D1 D2 D3 D6 D8):
// blaue Feuerschalen, Charon mit seiner Fähre, Sisyphos mit seinem Stein, Ketten und Käfige,
// Seelenlichter und das Tor zur Oberwelt.
// Fein gezeichnet (1 Kunst-Pixel = 1 Bildschirm-Pixel), wie die anderen Karten.

const FINE = { px: 1, outline: OUTLINE };
const STONE = { hi: '#8a9a94', top: '#6e7c78', mid: '#56625e', lo: '#404a48', dk: '#2a3230' };
const BRONZE = { hi: '#d8b070', mid: '#a87a40', lo: '#6a4a24' };
const IRON = { hi: '#8a8478', mid: '#5e5850', lo: '#3a3630', rust: '#7a4a2a' };

// Feuerschale auf drei Beinen (Bronze), 16 × 12
function drawBowl(p) {
  p.line(3, 11, 6, 6, BRONZE.lo); // Beine
  p.line(12, 11, 9, 6, BRONZE.lo);
  p.line(8, 11, 8, 6, BRONZE.mid);
  p.ellipse(8, 4.5, 7, 2.6, BRONZE.mid); // Schale
  p.ellipse(8, 3.6, 6, 1.6, '#2a2430'); // Glut darin
  p.rect(2, 4, 12, 1, BRONZE.hi);
  p.px(1, 4, BRONZE.lo);
  p.px(14, 4, BRONZE.lo);
}

// Blaue Flamme (3 Bilder zum ruhigen Flackern), 10 × 14
function drawBlueFlame(frame) {
  return (p) => {
    const h = [11, 13, 12][frame];
    const sway = [0, 1, -1][frame];
    for (let y = 0; y < h; y++) {
      const w = Math.max(1, Math.round((y / h) * 4));
      const cx = 5 + (y < h / 2 ? sway : 0);
      for (let x = -w; x < w; x++) {
        const inner = Math.abs(x + 0.5) < w * 0.45 && y > h * 0.45;
        p.px(cx + x, 13 - h + y, inner ? '#e8f8ff' : y < h * 0.35 ? '#3a6aff' : '#6ab0ff');
      }
    }
  };
}

// Charon in seiner Fähre: langes dunkles Boot, der Fährmann in grauer Kutte mit Stange und Laterne, 46 × 26
function drawFerry(p) {
  // Boot
  p.rect(4, 18, 38, 4, '#3a2a22');
  p.rect(2, 16, 42, 3, '#5a3e2c');
  p.rect(2, 16, 42, 1, '#7a5a3e');
  p.line(0, 13, 3, 17, '#5a3e2c'); // Bug hochgezogen
  p.line(45, 12, 43, 17, '#5a3e2c');
  p.px(45, 11, '#7a5a3e');
  p.rect(6, 21, 34, 1, '#241812');
  // Laterne vorne an einem Haken (grünlich)
  p.line(40, 16, 40, 9, IRON.mid);
  p.px(41, 9, IRON.mid);
  p.rect(41, 10, 3, 4, '#bfffe0');
  p.px(42, 11, '#ffffff');
  // Charon: Kutte, Kapuze, dürre Hände an der Stange
  p.rect(16, 6, 8, 10, '#4a4a52');
  p.rect(17, 6, 6, 10, '#5e5e68');
  p.ellipse(20, 4.5, 3.5, 3.5, '#3a3a42'); // Kapuze
  p.rect(19, 4, 3, 3, '#14141a'); // Gesicht im Schatten
  p.px(19, 5, '#9affd8'); // glühende Augen
  p.px(21, 5, '#9affd8');
  p.line(28, 0, 12, 23, '#6a5038'); // Stange
  p.px(23, 9, '#d8d0bc'); // Hand
  p.px(16, 13, '#d8d0bc');
  // zwei Seelen als Fahrgäste (blasse Gestalten)
  p.rect(30, 11, 3, 5, '#a8d8c8');
  p.px(31, 10, '#c8f0e0');
  p.rect(34, 12, 3, 4, '#98c8b8');
  p.px(35, 11, '#c8f0e0');
}

// Sisyphos stemmt sich gegen den Stein (2 Bilder: Schritt), 14 × 20
function drawSisyphus(step) {
  return (p) => {
    const skin = '#c89068';
    // vorgebeugter Körper, Arme nach vorne rechts
    p.rect(4, 6, 5, 7, '#8a7a5a'); // Tunika
    p.ellipse(9, 5, 2.4, 2.4, skin); // Kopf, nach vorne geneigt
    p.px(10, 3, '#4a3020'); // Haar
    p.px(9, 3, '#4a3020');
    p.line(8, 8, 13, 6, skin); // Arme
    p.line(8, 9, 13, 8, skin);
    // Beine im Schritt
    if (step) {
      p.line(5, 13, 2, 19, skin);
      p.line(7, 13, 9, 19, skin);
    } else {
      p.line(5, 13, 4, 19, skin);
      p.line(7, 13, 6, 19, skin);
    }
    p.px(2, 19, '#4a3020');
    p.px(9, 19, '#4a3020');
  };
}

// Stein des Sisyphos, 14 × 13
function drawStone(p) {
  p.ellipse(7, 6.5, 6.5, 6, STONE.mid);
  p.ellipse(6, 5, 4.5, 4, STONE.top);
  p.ellipse(5, 4, 2, 1.6, STONE.hi);
  p.line(8, 8, 11, 10, STONE.lo);
  p.px(4, 9, STONE.lo);
}

// Steinpfahl mit rostigen Ketten (Tartaros), 14 × 30
function drawPost(p) {
  p.rect(4, 2, 6, 27, STONE.mid);
  p.rect(4, 2, 2, 27, STONE.top);
  p.rect(4, 0, 6, 3, STONE.hi);
  p.rect(9, 3, 1, 26, STONE.lo);
  // Ketten hängen herunter (Glieder abwechselnd)
  for (let i = 0; i < 9; i++) {
    p.px(2 - (i > 5 ? 1 : 0), 6 + i * 2, i % 2 ? IRON.mid : IRON.hi);
    p.px(11 + (i > 6 ? 1 : 0), 4 + i * 2, i % 2 ? IRON.rust : IRON.mid);
  }
  p.rect(1, 24, 3, 2, IRON.lo); // offene Fessel am Boden
  p.rect(10, 27, 4, 2, IRON.rust);
}

// Leerer Eisenkäfig, Tür halb offen, 18 × 22
function drawCage(p) {
  p.ellipse(9, 2.5, 8, 2.5, IRON.mid); // Deckel
  p.rect(1, 20, 16, 2, IRON.lo); // Boden
  for (const x of [1, 5, 9, 13, 16]) p.rect(x, 3, 1, 17, x === 1 ? IRON.hi : IRON.mid);
  p.rect(1, 11, 16, 1, IRON.rust);
  // offene Tür nach rechts gedreht
  p.line(16, 6, 17, 19, IRON.rust);
  p.px(9, 0, IRON.hi); // Ring oben
}

// Seelenlicht: kleiner leuchtender Tropfen mit Schweif, 8 × 12
function drawSoul(p) {
  p.ellipse(4, 4, 3.5, 3.5, '#9affd8');
  p.ellipse(3.6, 3.4, 2, 2, '#e8fff6');
  p.line(4, 8, 3, 11, '#5ad8b0');
  p.px(5, 9, '#5ad8b0');
}

// Tor zur Oberwelt: zwei hohe Pfeiler aus grünem Stein mit eingemeisselten Augen, oben ein Bogen, 48 × 118
function drawGate(p) {
  for (const x0 of [0, 36]) {
    p.rect(x0, 8, 12, 108, STONE.mid);
    p.rect(x0, 8, 4, 108, STONE.top);
    p.rect(x0 + 10, 8, 2, 108, STONE.lo);
    p.rect(x0 - 1, 112, 14, 6, STONE.dk); // Sockel
    p.rect(x0 - 1, 4, 14, 6, STONE.hi); // Kapitell
    // eingemeisseltes Auge (Wächter) mit grünem Glimmen
    p.ellipse(x0 + 6, 40, 3, 2, STONE.dk);
    p.px(x0 + 6, 40, '#9affd8');
    // Risse
    p.line(x0 + 3, 70, x0 + 6, 82, STONE.lo);
  }
  // Bogen oben über den Weg
  p.rect(4, 0, 40, 6, STONE.mid);
  p.rect(4, 0, 40, 2, STONE.hi);
  p.rect(18, 0, 12, 7, STONE.top); // Schlussstein
  p.px(24, 3, '#e9c25a');
}

export function createMap4Textures(scene) {
  if (scene.textures.exists('m4-gate')) return;
  makeTexture(scene, 'm4-bowl', 16, 12, drawBowl, FINE);
  for (let f = 0; f < 3; f++) makeTexture(scene, `m4-bflame-${f}`, 10, 14, drawBlueFlame(f), { px: 1 });
  makeTexture(scene, 'm4-ferry', 46, 26, drawFerry, FINE);
  makeTexture(scene, 'm4-sisy-0', 14, 20, drawSisyphus(0), FINE);
  makeTexture(scene, 'm4-sisy-1', 14, 20, drawSisyphus(1), FINE);
  makeTexture(scene, 'm4-stone', 14, 13, drawStone, FINE);
  makeTexture(scene, 'm4-post', 14, 30, drawPost, FINE);
  makeTexture(scene, 'm4-cage', 18, 22, drawCage, FINE);
  makeTexture(scene, 'm4-soul', 8, 12, drawSoul, { px: 1 });
  makeTexture(scene, 'm4-gate', 48, 118, drawGate, FINE);
  // weiches Licht (wird eingefärbt und mit «Addieren» über das Bild gelegt)
  if (!scene.textures.exists('m4-glow')) {
    const tex = scene.textures.createCanvas('m4-glow', 128, 128);
    const c = tex.getContext();
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.4)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    tex.refresh();
  }
}
