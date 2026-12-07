import { particles } from './effects.js';

// Versteinert: Aus einem Bild wird eine graue Steinstatue (für Medusas Blick und das Medusenhaupt).
// Das Steinbild wird beim ersten Mal aus dem farbigen Bild berechnet und dann wiederverwendet.
export function stoneKey(scene, key) {
  const k = `${key}-stone`;
  if (scene.textures.exists(k)) return k;
  const src = scene.textures.get(key).getSourceImage();
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    // Helligkeit behalten, Farbe weg: warmes Steingrau, etwas heller als das Original
    const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    const v = 62 + l * 0.62;
    d[i] = Math.min(255, v * 1.04);
    d[i + 1] = Math.min(255, v);
    d[i + 2] = Math.min(255, v * 0.92);
  }
  ctx.putImageData(img, 0, 0);
  scene.textures.addCanvas(k, c);
  return k;
}

// Steinsplitter, wenn eine Statue wieder lebendig wird (oder gerade versteinert)
export function stoneCrumble(scene, x, y, count = 8) {
  particles(scene, x, y, {
    texture: 'fx-pebble',
    count,
    speed: [40, 110],
    angle: [200, 340],
    gravity: 300,
    life: 500,
    tint: [0xb8b2a4, 0x8a857a],
    scale: [1.2, 0.8],
    rotate: [0, 360],
  });
}
