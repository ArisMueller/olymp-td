// Wählt für eine Figur das passende Bild (art/units.js):
//   stehen, zwei Schritte beim Laufen (-w1, -w2), ausholen (-a1) und zuschlagen (-a2).
// Gibt es ein Bild für eine Figur nicht, bleibt das Stehbild.

const STEPS = ['w1', '', 'w2', '']; // ein ganzer Schritt: links, Mitte, rechts, Mitte

export class Animator {
  constructor(body, key) {
    this.body = body;
    this.key = key;
    this.strikeTimer = 0;
  }

  // Andere Figur (z. B. wenn Hera einen Gegner in eine Kuh verwandelt)
  setKey(key) {
    this.key = key;
  }

  // Zeit läuft (delta in Millisekunden Spielzeit)
  tick(delta) {
    if (this.strikeTimer > 0) this.strikeTimer -= delta;
  }

  // Zuschlag-Bild eine Weile zeigen
  strike(ms = 160) {
    this.strikeTimer = ms;
  }

  // moving: läuft er gerade? phase: wie weit im Schritt (1 = ein ganzer Schritt), windup: holt aus
  show({ moving = false, phase = 0, windup = false } = {}) {
    let name = '';
    if (this.strikeTimer > 0) name = 'a2';
    else if (windup) name = 'a1';
    else if (moving) name = STEPS[(((Math.floor(phase * 4) % 4) + 4) % 4)];
    let key = name ? `${this.key}-${name}` : this.key;
    if (!this.body.scene.textures.exists(key)) key = this.key;
    if (this.body.texture.key !== key) this.body.setTexture(key);
  }
}
