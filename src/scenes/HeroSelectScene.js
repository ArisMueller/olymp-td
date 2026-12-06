import Phaser from 'phaser';
import { HEROES, HERO_ORDER } from '../data/heroes.js';

const FONT = 'Georgia, serif';

// Vor der Karte: Man wählt einen der drei Helden.
export class HeroSelectScene extends Phaser.Scene {
  constructor() {
    super('HeroSelectScene');
  }

  create() {
    // Testmodus: Heldenwahl überspringen (z. B. ?autotest&hero=yannick)
    const params = new URLSearchParams(window.location.search);
    if (import.meta.env.DEV && params.has('autotest')) {
      this.scene.start('GameScene', { heroId: params.get('hero') || 'herkules' });
      return;
    }

    this.add.rectangle(640, 360, 1280, 720, 0x14100d);
    this.add
      .text(640, 70, 'Wähle deinen Helden', { fontFamily: FONT, fontSize: '44px', color: '#d8743a' })
      .setOrigin(0.5);
    this.add
      .text(640, 118, 'Er kämpft an deiner Seite gegen die Armee der Unterwelt.', {
        fontFamily: FONT,
        fontSize: '20px',
        color: '#bfae9c',
      })
      .setOrigin(0.5);

    HERO_ORDER.forEach((id, i) => this.createCard(id, 230 + i * 410, 400));
  }

  createCard(id, x, y) {
    const hero = HEROES[id];
    const w = 370;
    const h = 470;

    const card = this.add.rectangle(x, y, w, h, 0x1f1813).setStrokeStyle(3, 0x3e2f24);
    card.setInteractive({ useHandCursor: true });

    this.add.circle(x, y - 170, 38, hero.color).setStrokeStyle(4, 0xffffff);
    this.add.text(x, y - 108, hero.name, { fontFamily: FONT, fontSize: '32px', color: '#f4e9dc' }).setOrigin(0.5);
    this.add
      .text(x, y - 70, hero.role, {
        fontFamily: FONT,
        fontSize: '17px',
        color: '#bfae9c',
        align: 'center',
        wordWrap: { width: w - 40 },
      })
      .setOrigin(0.5, 0);

    hero.abilities.forEach((ab, i) => {
      const top = y - 5 + i * 105;
      this.add.text(x - w / 2 + 24, top, `${ab.key}  ${ab.name}`, {
        fontFamily: FONT,
        fontSize: '21px',
        color: '#e9c25a',
      });
      this.add.text(x - w / 2 + 24, top + 30, ab.desc, {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#e2d4c4',
        wordWrap: { width: w - 48 },
      });
    });

    const pick = this.add
      .text(x, y + h / 2 - 34, 'Wählen', {
        fontFamily: FONT,
        fontSize: '22px',
        color: '#1c0c02',
        backgroundColor: '#d8743a',
        padding: { x: 28, y: 8 },
      })
      .setOrigin(0.5);

    card.on('pointerover', () => card.setStrokeStyle(3, 0xd8743a));
    card.on('pointerout', () => card.setStrokeStyle(3, 0x3e2f24));
    card.on('pointerdown', () => this.scene.start('GameScene', { heroId: id }));
    pick.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.start('GameScene', { heroId: id }));
  }
}
