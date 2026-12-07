import { Animator } from '../objects/Animator.js';
import { sharpen } from '../art/units.js';

const FONT = 'Georgia, serif';

// Kopfzeile eines Wahlbildschirms (weisse Schrift mit dunklem Rand, gut lesbar vor dem Himmel)
export function selectHeader(scene, title, subtitle) {
  scene.add
    .text(640, 68, title, {
      fontFamily: FONT,
      fontSize: '40px',
      fontStyle: 'bold',
      color: '#fff4dc',
      stroke: '#2a1a10',
      strokeThickness: 6,
    })
    .setOrigin(0.5);
  scene.add
    .text(640, 106, subtitle, { fontFamily: FONT, fontSize: '18px', color: '#ffffff', stroke: '#2a1a10', strokeThickness: 4 })
    .setOrigin(0.5);
}

// Eine Marmortafel mit grosser Pixel-Figur, Name, Untertitel und Einträgen (Fähigkeiten oder Kräfte).
// Die Figur atmet leicht; fährt man mit der Maus darüber, zeigt sie ihren Angriff.
// opts: { figure, name, nameColor, subtitle, entries: [{ title, desc }], onPick }
export function selectCard(scene, x, opts) {
  const top = 128;
  const w = 290;
  const h = 570;
  const tablet = scene.add.image(x, top, 'ui-tablet').setOrigin(0.5, 0);
  tablet.setInteractive({ useHandCursor: true });

  // Figur mit Schatten
  scene.add.ellipse(x, top + 152, 80, 16, 0x000000, 0.18);
  sharpen(scene, opts.figure);
  const fig = scene.add.image(x, top + 156, opts.figure).setOrigin(0.5, 1).setScale(4);
  const anim = new Animator(fig, opts.figure);
  const state = { hover: false, t: Math.random() * 1000 };

  scene.add
    .text(x, top + 176, opts.name, { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: opts.nameColor })
    .setOrigin(0.5)
    .setStroke('#2a1a10', 3);
  scene.add
    .text(x, top + 200, opts.subtitle, {
      fontFamily: FONT,
      fontSize: '15px',
      fontStyle: 'italic',
      color: '#6a5040',
      align: 'center',
      wordWrap: { width: w - 40 },
    })
    .setOrigin(0.5, 0);

  const gap = opts.entries.length === 2 ? 120 : 86;
  opts.entries.forEach((e, i) => {
    const y = top + 252 + i * gap;
    scene.add.text(x - w / 2 + 22, y, e.title, { fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: '#8a4a14' });
    scene.add.text(x - w / 2 + 22, y + 22, e.desc, {
      fontFamily: FONT,
      fontSize: '14px',
      color: '#3a2a1e',
      wordWrap: { width: w - 44 },
    });
  });

  const btn = scene.add
    .text(x, top + h - 30, 'Wählen', {
      fontFamily: FONT,
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#2a1406',
      backgroundColor: '#e9c25a',
      padding: { x: 28, y: 7 },
    })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true });

  const over = () => {
    state.hover = true;
    tablet.setTint(0xfff2c8);
    btn.setBackgroundColor('#fff0a0');
  };
  const out = () => {
    state.hover = false;
    tablet.clearTint();
    btn.setBackgroundColor('#e9c25a');
  };
  for (const o of [tablet, btn]) {
    o.on('pointerover', over);
    o.on('pointerout', out);
    o.on('pointerdown', opts.onPick);
  }

  // Ablauf: atmen; mit Maus darüber immer wieder ausholen und zuschlagen
  return (time, delta) => {
    anim.tick(delta);
    state.t += delta;
    if (state.hover) {
      // alle 0,9 Sekunden: 0,3 s ausholen, dann zuschlagen
      const c = state.t % 900;
      if (c < 300) {
        state.struck = false;
        anim.show({ windup: true });
      } else {
        if (!state.struck) anim.strike(280);
        state.struck = true;
        anim.show({});
      }
    } else {
      anim.show({});
    }
    fig.y = top + 156 + Math.sin(state.t * 0.003) * 1.5;
  };
}
