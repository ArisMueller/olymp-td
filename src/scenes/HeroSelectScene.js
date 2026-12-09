import Phaser from 'phaser';
import { HEROES, HERO_ORDER } from '../data/heroes.js';
import { createUnitTextures } from '../art/units.js';
import { createScreenTextures } from '../art/screens.js';
import { selectCard, selectHeader } from '../ui/SelectCard.js';
import { clickSounds } from '../audio/sound.js';

// Nach dem Startbildschirm: Man wählt einen der drei Helden (im Tempel, auf Marmortafeln).
export class HeroSelectScene extends Phaser.Scene {
  constructor() {
    super('HeroSelectScene');
  }

  create() {
    clickSounds(this);
    createUnitTextures(this);
    createScreenTextures(this);
    this.add.image(0, 0, 'bg-temple').setOrigin(0, 0);
    selectHeader(this, 'Wähle deinen Helden', 'Zwischen den Wellen baust du. Im Kampf steuerst du ihn: Rechtsklick und Q W E.');

    this.cards = HERO_ORDER.map((id, i) => {
      const hero = HEROES[id];
      return selectCard(this, 340 + i * 300, {
        figure: `hero-${id}`,
        scale: 4 * (hero.size || 1), // Brahm grösser, Arisienne kleiner
        wide: hero.wide || 1, // Yanndalf breiter
        name: hero.name,
        nameColor: '#' + hero.color.toString(16).padStart(6, '0'),
        subtitle: hero.role,
        entries: hero.abilities.map((ab) => ({ title: `${ab.key}  ${ab.name}`, desc: ab.desc })),
        onPick: () => this.scene.start('GodSelectScene', { heroId: id }),
      });
    });
  }

  update(time, delta) {
    for (const card of this.cards) card(time, delta);
  }
}
