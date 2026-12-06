import Phaser from 'phaser';
import { GODS, GOD_ORDER } from '../data/gods.js';
import { HEROES } from '../data/heroes.js';

const FONT = 'Georgia, serif';

// Nach der Heldenwahl: Man wählt einen der drei Götter.
export class GodSelectScene extends Phaser.Scene {
  constructor() {
    super('GodSelectScene');
  }

  create(data) {
    this.heroId = data.heroId;

    this.add.rectangle(640, 360, 1280, 720, 0x14100d);
    this.add
      .text(640, 52, 'Welcher Gott steht dir bei?', { fontFamily: FONT, fontSize: '42px', color: '#d8743a' })
      .setOrigin(0.5);
    this.add
      .text(640, 98, `${HEROES[this.heroId].name} kämpft. Die Kräfte des Gottes setzt du während der Welle mit D und F ein.`, {
        fontFamily: FONT,
        fontSize: '19px',
        color: '#bfae9c',
      })
      .setOrigin(0.5);

    GOD_ORDER.forEach((id, i) => this.createCard(id, 230 + i * 410, 400));

    const back = this.add
      .text(640, 690, '← zurück zur Heldenwahl', { fontFamily: FONT, fontSize: '18px', color: '#bfae9c' })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => this.scene.start('HeroSelectScene'));
  }

  createCard(id, x, y) {
    const god = GODS[id];
    const w = 370;
    const h = 500;
    const start = () => this.scene.start('GameScene', { heroId: this.heroId, godId: id });

    const card = this.add.rectangle(x, y, w, h, 0x1f1813).setStrokeStyle(3, 0x3e2f24);
    card.setInteractive({ useHandCursor: true });

    this.add.star(x, y - 200, 6, 14, 30, god.color).setStrokeStyle(3, 0xffffff);
    this.add.text(x, y - 150, god.name, { fontFamily: FONT, fontSize: '30px', color: god.text }).setOrigin(0.5);
    this.add
      .text(x, y - 120, god.title, { fontFamily: FONT, fontSize: '17px', color: '#bfae9c' })
      .setOrigin(0.5);

    god.powers.forEach((p, i) => {
      const top = y - 85 + i * 115;
      this.add.text(x - w / 2 + 24, top, `${p.key}  ${p.name}`, {
        fontFamily: FONT,
        fontSize: '20px',
        color: '#e9c25a',
      });
      this.add.text(x - w / 2 + 24, top + 28, p.desc, {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#e2d4c4',
        wordWrap: { width: w - 48 },
      });
    });

    const pick = this.add
      .text(x, y + h / 2 - 32, 'Wählen', {
        fontFamily: FONT,
        fontSize: '22px',
        color: '#1c0c02',
        backgroundColor: '#d8743a',
        padding: { x: 28, y: 8 },
      })
      .setOrigin(0.5);

    card.on('pointerover', () => card.setStrokeStyle(3, god.color));
    card.on('pointerout', () => card.setStrokeStyle(3, 0x3e2f24));
    card.on('pointerdown', start);
    pick.setInteractive({ useHandCursor: true }).on('pointerdown', start);
  }
}
