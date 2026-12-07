import Phaser from 'phaser';
import { GODS, GOD_ORDER } from '../data/gods.js';
import { HEROES } from '../data/heroes.js';
import { selectCard, selectHeader } from '../ui/SelectCard.js';

import { BUTTON_FONT } from '../ui/gameStyle.js';

// Nach der Heldenwahl: Man wählt einen der drei Götter (im Tempel, auf Marmortafeln).
export class GodSelectScene extends Phaser.Scene {
  constructor() {
    super('GodSelectScene');
  }

  create(data) {
    this.heroId = data.heroId;
    this.add.image(0, 0, 'bg-temple').setOrigin(0, 0);
    selectHeader(
      this,
      'Welcher Gott steht dir bei?',
      `${HEROES[this.heroId].name} kämpft. Die Kräfte des Gottes setzt du während der Welle mit D und F ein.`
    );

    this.cards = GOD_ORDER.map((id, i) => {
      const god = GODS[id];
      return selectCard(this, 340 + i * 300, {
        figure: `god-${id}`,
        name: god.name,
        nameColor: god.text,
        subtitle: god.title,
        entries: god.powers.map((p) => ({ title: `${p.key}  ${p.name}`, desc: p.desc })),
        onPick: () => this.scene.start('GameScene', { heroId: this.heroId, godId: id }),
      });
    });

    const back = this.add
      .text(640, 708, '← zurück zur Heldenwahl', {
        fontFamily: BUTTON_FONT,
        fontSize: '17px',
        fontStyle: '700',
        color: '#3a2a1e',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => this.scene.start('HeroSelectScene'));
  }

  update(time, delta) {
    for (const card of this.cards) card(time, delta);
  }
}
