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
    if (import.meta.env.DEV && (params.has('autotest') || params.has('fxdemo'))) {
      this.scene.start('GameScene', { heroId: params.get('hero') || 'herkules', godId: params.get('god') || 'zeus' });
      return;
    }
    if (import.meta.env.DEV && params.has('gallery')) {
      this.scene.start('GalleryScene');
      return;
    }

    this.add.rectangle(640, 360, 1280, 720, 0x14100d);
    this.add
      .text(640, 52, 'Wähle deinen Helden', { fontFamily: FONT, fontSize: '42px', color: '#d8743a' })
      .setOrigin(0.5);
    this.add
      .text(640, 98, 'Zwischen den Wellen baust du. Im Kampf steuerst du ihn: Rechtsklick und Q W E.', {
        fontFamily: FONT,
        fontSize: '19px',
        color: '#bfae9c',
      })
      .setOrigin(0.5);

    HERO_ORDER.forEach((id, i) => this.createCard(id, 230 + i * 410, 410));
  }

  createCard(id, x, y) {
    const hero = HEROES[id];
    const w = 370;
    const h = 540;

    const card = this.add.rectangle(x, y, w, h, 0x1f1813).setStrokeStyle(3, 0x3e2f24);
    card.setInteractive({ useHandCursor: true });

    this.add.circle(x, y - 222, 30, hero.color).setStrokeStyle(4, 0xffffff);
    this.add.text(x, y - 170, hero.name, { fontFamily: FONT, fontSize: '30px', color: '#f4e9dc' }).setOrigin(0.5);
    this.add
      .text(x, y - 140, hero.role, {
        fontFamily: FONT,
        fontSize: '17px',
        color: '#bfae9c',
        align: 'center',
        wordWrap: { width: w - 40 },
      })
      .setOrigin(0.5, 0);

    hero.abilities.forEach((ab, i) => {
      const top = y - 78 + i * 88;
      this.add.text(x - w / 2 + 24, top, `${ab.key}  ${ab.name}`, {
        fontFamily: FONT,
        fontSize: '20px',
        color: '#e9c25a',
      });
      this.add.text(x - w / 2 + 24, top + 28, ab.desc, {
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

    card.on('pointerover', () => card.setStrokeStyle(3, 0xd8743a));
    card.on('pointerout', () => card.setStrokeStyle(3, 0x3e2f24));
    const next = () => this.scene.start('GodSelectScene', { heroId: id });
    card.on('pointerdown', next);
    pick.setInteractive({ useHandCursor: true }).on('pointerdown', next);
  }
}
