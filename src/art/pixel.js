// Werkzeug für die Pixel-Grafik.
// Alles wird klein gezeichnet (1 Kunst-Pixel) und dann vergrössert, damit es
// wie echte Pixel-Kunst aussieht: jedes Kunst-Pixel wird PX × PX Bildschirm-Pixel gross.

export const PX = 2;
export const OUTLINE = '#1c130d'; // dunkler Rand um Figuren

// Erstellt eine Textur (ein Bild, das Phaser verwenden kann).
// draw bekommt einen «Pinsel» (painter) mit einfachen Zeichen-Befehlen.
// outline: zeichnet automatisch einen dunklen Rand um alles Gezeichnete.
export function makeTexture(scene, key, w, h, draw, { px = PX, outline = null } = {}) {
  if (scene.textures.exists(key)) return key;
  const pad = outline ? 1 : 0;
  const small = document.createElement('canvas');
  small.width = w + pad * 2;
  small.height = h + pad * 2;
  const ctx = small.getContext('2d');
  draw(painter(ctx, pad, pad));
  if (outline) addOutline(ctx, small.width, small.height, outline);

  const tex = scene.textures.createCanvas(key, small.width * px, small.height * px);
  const big = tex.getContext();
  big.imageSmoothingEnabled = false;
  big.drawImage(small, 0, 0, small.width * px, small.height * px);
  tex.refresh();
  return key;
}

// Figur aus Textzeilen: jeder Buchstabe ist ein Pixel, die Farbe steht in palette.
// '.' oder ' ' bleibt durchsichtig.
export function spriteFromRows(scene, key, rows, palette, opts = {}) {
  const w = Math.max(...rows.map((r) => r.length));
  return makeTexture(scene, key, w, rows.length, (p) => p.rows(0, 0, rows, palette), {
    outline: OUTLINE,
    ...opts,
  });
}

// Der Pinsel: alle Masse in Kunst-Pixeln
function painter(ctx, ox, oy) {
  const p = {
    ctx,
    px(x, y, c) {
      ctx.fillStyle = c;
      ctx.fillRect(Math.floor(ox + x), Math.floor(oy + y), 1, 1);
    },
    rect(x, y, w, h, c) {
      if (w <= 0 || h <= 0) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.floor(ox + x), Math.floor(oy + y), Math.round(w), Math.round(h));
    },
    // Gefüllte Ellipse (Mitte cx/cy, Halbachsen rx/ry)
    ellipse(cx, cy, rx, ry, c) {
      ctx.fillStyle = c;
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const dx = (x + 0.5 - cx) / rx;
          const dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
    },
    line(x0, y0, x1, y1, c) {
      x0 = Math.round(x0);
      y0 = Math.round(y0);
      x1 = Math.round(x1);
      y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0);
      const dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        p.px(x0, y0, c);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) {
          err += dy;
          x0 += sx;
        }
        if (e2 <= dx) {
          err += dx;
          y0 += sy;
        }
      }
    },
    rows(x, y, rows, palette) {
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const c = palette[row[i]];
          if (c) p.px(x + i, y + j, c);
        }
      });
    },
  };
  return p;
}

// Dunkler Rand: jedes leere Pixel neben einem gefüllten wird dunkel
function addOutline(ctx, w, h, color) {
  const img = ctx.getImageData(0, 0, w, h);
  // Halb durchsichtige Pixel (Schatten) zählen nicht als gefüllt
  const a = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? false : img.data[(y * w + x) * 4 + 3] > 200);
  ctx.fillStyle = color;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (a(x, y)) continue;
      if (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1)) ctx.fillRect(x, y, 1, 1);
    }
  }
}

// ---------- Farben ----------

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

// Mischt zwei Farben (t = 0: nur a, t = 1: nur b)
export function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex(ca.map((v, i) => v + (cb[i] - v) * t));
}

export const lighten = (c, t) => mix(c, '#ffffff', t);
export const darken = (c, t) => mix(c, '#000000', t);

// ---------- Zufall, der immer gleich ausfällt (damit die Karte jedes Mal gleich aussieht) ----------

export function hash(x, y, seed = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise(x, y, seed = 0) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - xi);
  const v = s(y - yi);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, y, seed = 0) {
  return valueNoise(x, y, seed) * 0.6 + valueNoise(x * 2, y * 2, seed + 1) * 0.28 + valueNoise(x * 4, y * 4, seed + 2) * 0.12;
}

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
