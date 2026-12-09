import Phaser from 'phaser';
import { GODS, GOD_ORDER } from '../data/gods.js';
import { HEROES } from '../data/heroes.js';
import { campaignEntry } from '../data/campaign.js';
import { selectCard, selectHeader } from '../ui/SelectCard.js';
import { clickSounds } from '../audio/sound.js';

import { BUTTON_FONT } from '../ui/gameStyle.js';

// Nach der Heldenwahl (und vor jeder weiteren Karte): Man wählt einen der drei Götter (im Tempel, auf Marmortafeln).
// data.campaign: es geht auf die nächste Karte (von der Landkarte aus), der Held bleibt derselbe.
export class GodSelectScene extends Phaser.Scene {
  constructor() {
    super('GodSelectScene');
  }

  create(data) {
    clickSounds(this);
    const campaign = data.campaign || null;
    this.heroId = campaign ? campaign.heroId : data.heroId;
    this.add.image(0, 0, 'bg-temple').setOrigin(0, 0);
    const entry = campaign && campaignEntry(campaign.nextMap);
    const who = campaign ? `${HEROES[this.heroId].name} (Stufe ${campaign.hero.level})` : HEROES[this.heroId].name;
    selectHeader(
      this,
      'Welcher Gott steht dir bei?',
      `${who} kämpft${entry ? ` am Ort «${entry.name}»` : ''}. Die Kräfte des Gottes setzt du während der Welle mit D und F ein.`
    );

    this.cards = GOD_ORDER.map((id, i) => {
      const god = GODS[id];
      return selectCard(this, 340 + i * 300, {
        figure: `god-${id}`,
        name: god.name,
        nameColor: god.text,
        subtitle: god.title,
        entries: god.powers.map((p) => ({ title: `${p.key}  ${p.name}`, desc: p.desc })),
        onPick: () =>
          this.scene.start('GameScene', campaign ? { heroId: this.heroId, godId: id, mapId: campaign.nextMap, campaign } : { heroId: this.heroId, godId: id }),
      });
    });

    const back = this.add
      .text(640, 708, campaign ? '← zurück zur Landkarte' : '← zurück zur Heldenwahl', {
        fontFamily: BUTTON_FONT,
        fontSize: '17px',
        fontStyle: '700',
        color: '#3a2a1e',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => (campaign ? this.scene.start('MapScene', { campaign }) : this.scene.start('HeroSelectScene')));
  }

  update(time, delta) {
    for (const card of this.cards) card(time, delta);
  }
}
