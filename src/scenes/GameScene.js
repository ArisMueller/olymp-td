import Phaser from 'phaser';
import { MAP1 } from '../data/map1.js';
import { TOWERS, BUILD_ORDER } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { WAVES_MAP1, WAVE_HEALTH_GROWTH } from '../data/waves.js';
import { HEROES, XP_RADIUS, XP_FACTOR } from '../data/heroes.js';
import { GODS } from '../data/gods.js';
import { RARITIES, GEAR, GEAR_COSTS, GEAR_SELL_REFUND, POTIONS, POTION_STACK } from '../data/items.js';
import { WarBand } from '../objects/WarBand.js';
import { Shop } from '../ui/Shop.js';
import { Enemy } from '../objects/Enemy.js';
import { Tower } from '../objects/Tower.js';
import { Barracks, nearestPointOnPath } from '../objects/Barracks.js';
import { Projectile } from '../objects/Projectile.js';
import { Hero } from '../objects/Hero.js';
import { TowerMenu } from '../ui/TowerMenu.js';

const FONT = 'Georgia, serif';
const BLOCK_PREVIEW = 75; // Grösse des Kreises, der zeigt, wo Hopliten kämpfen

// Die Spielszene: Hier läuft eine Karte von Anfang bis Ende.
// Sie wechselt zwischen zwei Phasen:
//   'build': Bauphase. Türme bauen, ausbauen, verkaufen, Sammelplatz verschieben.
//   'wave':  Kampfphase. Nur der Held wird gesteuert (Rechtsklick, Q W E), kein Bauen.
export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create(data) {
    this.heroId = (data && data.heroId) || 'herkules';
    this.godId = (data && data.godId) || 'zeus';
    this.god = GODS[this.godId];
    this.map = MAP1;
    this.waves = WAVES_MAP1;

    this.gold = this.map.startGold;
    // Nur auf dem eigenen PC zum Testen: ?gold=1000 gibt mehr Startgold
    const testGold = Number(new URLSearchParams(window.location.search).get('gold'));
    if (import.meta.env.DEV && testGold) this.gold = testGold;
    this.lives = this.map.startLives;
    this.waveIndex = 0; // wie viele Wellen schon gestartet wurden
    this.spawnQueue = []; // Gegner, die in der aktuellen Welle noch kommen
    this.spawnTimer = 0;
    this.state = 'playing'; // 'playing', 'won' oder 'lost'
    this.phase = 'build'; // 'build' oder 'wave'
    this.paused = false;
    this.speed = 1;
    this.rallyMode = null; // Kaserne, deren Sammelplatz gerade verschoben wird

    this.enemies = [];
    this.towers = [];
    this.projectiles = [];
    this.bubbles = []; // sichtbare Ägis-Schilde rund um Held und Hopliten
    this.godCooldowns = [0, 0]; // Abklingzeit der beiden Götterkräfte (D und F)
    this.warBands = []; // Ares: Krieger auf dem Weg
    this.curseZones = []; // Hera: Gebiete mit Fluch
    this.eagles = []; // Zeus: Adler am Himmel
    this.fireZones = []; // Griechisches Feuer am Boden
    this.seenTypes = new Set(); // welche Gegnerarten schon aufgetaucht sind (für die Hinweise)

    this.input.mouse.disableContextMenu(); // Rechtsklick ist für den Helden, nicht fürs Browsermenü

    this.drawMap();
    this.rangePreview = this.add.circle(0, 0, 100).setDepth(30).setVisible(false);
    this.rangePreview.setStrokeStyle(2, 0xffffff, 0.6).setFillStyle(0xffffff, 0.08);
    this.menu = new TowerMenu(this);
    this.createBuildSpots();
    this.createHud();
    this.createControls();
    this.createHero();
    this.createGodPanel();
    this.createInventory();
    this.updateHud();

    this.input.on('pointerdown', (pointer, over) => this.onPointerDown(pointer, over));

    if (this.godId === 'hera' && this.heroId === 'herkules') {
      // In der Sage hasste Hera den Herkules
      this.announce('Hera: «Ausgerechnet Herkules?! … Na gut. Aber nur, weil die Unterwelt noch schlimmer ist.»');
      this.time.delayedCall(4300, () => {
        if (this.phase === 'build' && this.waveIndex === 0) this.announce('Bauphase: Baue Türme, dann starte die erste Welle');
      });
    } else {
      this.announce('Bauphase: Baue Türme, dann starte die erste Welle');
    }
    this.startAutotest();
  }

  // Wenn es nur einen Knopf für die linke Maustaste geben soll
  leftClick(obj, fn) {
    obj.on('pointerdown', (pointer) => {
      if (!pointer.rightButtonDown()) fn(pointer);
    });
  }

  // ---------- Klicks auf die Karte ----------

  onPointerDown(pointer, over) {
    if (this.state !== 'playing') return;
    const isUi = over.some((obj) => !(obj.getData && obj.getData('keepMenu')));

    // Beim Zielen: Linksklick löst aus, Rechtsklick bricht ab
    if (this.aiming !== null && !isUi) {
      if (pointer.rightButtonDown()) this.stopAiming();
      else this.castAimed(pointer.worldX, pointer.worldY);
      return;
    }

    // Rechtsklick: Held laufen lassen oder einen Gegner angreifen lassen
    if (pointer.rightButtonDown()) {
      if (isUi) return;
      this.commandHero(pointer.worldX, pointer.worldY);
      return;
    }

    // Linksklick während «Sammelplatz verschieben»
    if (this.rallyMode && !isUi) {
      this.placeRally(pointer.worldX, pointer.worldY);
      return;
    }

    // Klick ins Leere schliesst das Menü
    if (!over.some((obj) => obj.getData && obj.getData('keepMenu'))) this.menu.close();
  }

  commandHero(x, y) {
    if (this.paused) return;
    const hero = this.hero;
    // Wurde ein Gegner angeklickt?
    let clicked = null;
    let best = Infinity;
    for (const e of this.enemies) {
      if (!e.targetable) continue;
      const d = Math.hypot(e.x - x, e.drawY - y);
      if (d <= e.stats.size / 2 + 12 && d < best) {
        clicked = e;
        best = d;
      }
    }
    if (clicked) {
      if (hero.orderAttack(clicked)) {
        this.clickMarker(clicked.x, clicked.drawY, 0xff5d4a);
        return;
      }
      this.floatText(hero.x, hero.y - 40, 'Flieger erreicht er nicht', '#ff8a7a');
    }
    const cx = Phaser.Math.Clamp(x, 20, 1260);
    const cy = Phaser.Math.Clamp(y, 60, 640);
    hero.orderMove(cx, cy);
    this.clickMarker(cx, cy, 0x7dff7a);
  }

  // ---------- Karte ----------

  drawMap() {
    const { colors, path, pathWidth } = this.map;
    const g = this.add.graphics();

    g.fillStyle(colors.grass, 1);
    g.fillRect(0, 0, 1280, 720);

    // Weg: dicke Linien zwischen den Wegpunkten, runde Ecken an den Knicken
    g.lineStyle(pathWidth, colors.path, 1);
    g.fillStyle(colors.path, 1);
    for (let i = 0; i < path.length - 1; i++) {
      g.lineBetween(path[i].x, path[i].y, path[i + 1].x, path[i + 1].y);
    }
    for (const p of path) g.fillCircle(p.x, p.y, pathWidth / 2);

    // Stadttor am Ende des Weges
    const end = path[path.length - 1];
    this.add.rectangle(1250, end.y, 40, 110, 0x8a8a8a).setStrokeStyle(3, 0x3a3a3a);
    this.add
      .text(1250, end.y - 75, 'Stadttor', { fontFamily: FONT, fontSize: '16px', color: '#ffffff' })
      .setOrigin(0.5);
  }

  showRange(x, y, radius) {
    this.rangePreview.setPosition(x, y).setRadius(radius).setVisible(true);
  }

  hideRange() {
    this.rangePreview.setVisible(false);
  }

  // ---------- Bauplätze und Bauen (nur in der Bauphase) ----------

  createBuildSpots() {
    this.spotCircles = [];
    for (const spot of this.map.buildSpots) {
      const circle = this.add.circle(spot.x, spot.y, 30, this.map.colors.spot).setStrokeStyle(3, 0x4a4030);
      circle.setInteractive({ useHandCursor: true });
      circle.setData('keepMenu', true);
      const entry = { spot, circle, tower: null };
      this.spotCircles.push(entry);

      circle.on('pointerover', () => {
        if (!entry.tower && this.phase === 'build') circle.setStrokeStyle(3, 0xffffff);
      });
      circle.on('pointerout', () => circle.setStrokeStyle(3, 0x4a4030));
      this.leftClick(circle, () => this.openBuildMenu(entry));
    }
  }

  // Bauen geht nur zwischen den Wellen
  canBuildNow(x, y) {
    if (this.state !== 'playing' || this.rallyMode || this.aiming) return false;
    if (this.phase !== 'build') {
      this.floatText(x, y - 40, 'Bauen geht nur zwischen den Wellen', '#ff8a7a');
      return false;
    }
    return true;
  }

  openBuildMenu(entry) {
    if (entry.tower) return;
    const { spot } = entry;
    if (!this.canBuildNow(spot.x, spot.y)) return;

    const options = BUILD_ORDER.map((type) => {
      const def = TOWERS[type];
      const cost = def.levels[0].cost;
      return {
        title: def.short,
        sub: `${cost} Gold`,
        enabled: true,
        warn: this.gold < cost,
        onClick: () => this.build(entry, type),
        onHover: (on) => {
          if (!on) return this.hideRange();
          if (def.kind === 'ranged') this.showRange(spot.x, spot.y, def.levels[0].range);
          else this.hideRange();
        },
      };
    });
    this.menu.open(spot.x, spot.y, options, () => this.hideRange());
  }

  build(entry, type) {
    const def = TOWERS[type];
    const cost = def.levels[0].cost;
    const { spot, circle } = entry;
    if (this.gold < cost) {
      this.floatText(spot.x, spot.y - 40, 'Zu wenig Gold', '#ff8a7a');
      return;
    }

    this.gold -= cost;
    const tower =
      def.kind === 'barracks'
        ? new Barracks(this, type, def, spot.x, spot.y, this.map.path)
        : new Tower(this, type, def, spot.x, spot.y);
    entry.tower = tower;
    circle.disableInteractive();
    circle.setStrokeStyle(3, 0x4a4030);
    this.towers.push(tower);

    tower.base.on('pointerover', () => {
      if (!this.menu.isOpen) this.showTowerArea(tower);
    });
    tower.base.on('pointerout', () => {
      if (!this.menu.isOpen && !this.rallyMode) this.hideRange();
    });
    this.leftClick(tower.base, () => this.openTowerMenu(entry));

    this.updateHud();
  }

  // Zeigt die Reichweite eines Turms oder den Kampfbereich einer Kaserne
  showTowerArea(tower, nextLevel = false) {
    const stats = tower.def.levels[tower.level + (nextLevel ? 1 : 0)];
    if (tower.def.kind === 'barracks') this.showRange(tower.rally.x, tower.rally.y, BLOCK_PREVIEW);
    else this.showRange(tower.x, tower.y, stats.range);
  }

  openTowerMenu(entry) {
    const tower = entry.tower;
    if (!this.canBuildNow(tower.x, tower.y)) return;
    const options = [];

    if (tower.canUpgrade) {
      const cost = tower.upgradeCost;
      options.push({
        title: 'Ausbauen',
        sub: `${cost} Gold`,
        enabled: true,
        warn: this.gold < cost,
        onClick: () => this.upgrade(tower),
        onHover: (on) => this.showTowerArea(tower, on),
      });
    } else {
      options.push({ title: 'Höchste Stufe', sub: 'III', enabled: false });
    }
    if (tower.def.kind === 'barracks') {
      options.push({
        title: 'Sammelplatz',
        sub: 'verschieben',
        enabled: true,
        onClick: () => this.startRallyMode(tower),
      });
    }
    options.push({
      title: 'Verkaufen',
      sub: `+${tower.sellValue} Gold`,
      enabled: true,
      onClick: () => this.sell(entry),
    });

    this.menu.open(tower.x, tower.y, options, () => {
      if (!this.rallyMode) this.hideRange();
    });
    this.showTowerArea(tower);
  }

  upgrade(tower) {
    const cost = tower.upgradeCost;
    if (this.gold < cost) {
      this.floatText(tower.x, tower.y - 40, 'Zu wenig Gold', '#ff8a7a');
      return;
    }
    this.gold -= cost;
    tower.upgrade();
    this.floatText(tower.x, tower.y - 40, 'Stufe ' + (tower.level + 1), '#e9c25a');
    this.updateHud();
  }

  sell(entry) {
    const tower = entry.tower;
    this.gold += tower.sellValue;
    this.floatText(tower.x, tower.y - 40, `+${tower.sellValue}`, '#e9c25a');
    tower.destroy();
    this.towers = this.towers.filter((t) => t !== tower);
    entry.tower = null;
    entry.circle.setInteractive({ useHandCursor: true });
    this.updateHud();
  }

  // ---------- Sammelplatz der Kaserne verschieben ----------

  startRallyMode(barracks) {
    this.rallyMode = barracks;
    // Zeigt, wie weit weg der Sammelplatz sein darf
    this.showRange(barracks.x, barracks.y, barracks.def.rallyRange);
    this.announce('Klicke auf den Weg, wo die Hopliten stehen sollen');
  }

  placeRally(x, y) {
    const barracks = this.rallyMode;
    const p = nearestPointOnPath(this.map.path, x, y);
    if (Math.hypot(p.x - x, p.y - y) > this.map.pathWidth) {
      this.floatText(x, y - 20, 'Bitte auf den Weg klicken', '#ff8a7a');
      return;
    }
    if (Math.hypot(p.x - barracks.x, p.y - barracks.y) > barracks.def.rallyRange) {
      this.floatText(x, y - 20, 'Zu weit von der Kaserne', '#ff8a7a');
      return;
    }
    barracks.setRally(p);
    this.rallyMode = null;
    this.hideRange();
    this.clickMarker(p.x, p.y, 0xb5523a);
  }

  // ---------- Anzeige oben, Wellen-Knopf ----------

  createHud() {
    this.add.rectangle(0, 0, 1280, 44, 0x14100d, 0.75).setOrigin(0, 0).setDepth(40);
    this.hudText = this.add
      .text(16, 10, '', { fontFamily: FONT, fontSize: '22px', color: '#f4e9dc' })
      .setDepth(41);
    this.hintText = this.add
      .text(1264, 13, '', { fontFamily: FONT, fontSize: '15px', color: '#e9c25a' })
      .setOrigin(1, 0)
      .setDepth(41);

    // Knopf «Welle starten» unten rechts
    this.waveButton = this.add
      .rectangle(1172, 680, 196, 52, 0xd8743a)
      .setStrokeStyle(3, 0x14100d)
      .setInteractive({ useHandCursor: true })
      .setDepth(40);
    this.waveButtonText = this.add
      .text(1172, 680, '', { fontFamily: FONT, fontSize: '18px', color: '#1c0c02' })
      .setOrigin(0.5)
      .setDepth(41);
    this.leftClick(this.waveButton, () => this.startWave());
  }

  updateHud() {
    const hud = `Gold: ${this.gold}     Leben: ${this.lives}     Welle: ${this.waveIndex} / ${this.waves.length}`;
    if (this.hudText.text !== hud) this.hudText.setText(hud);

    const hint =
      this.phase === 'build'
        ? 'Bauphase: Bauplätze anklicken · H = Händler · dann Welle starten'
        : 'Rechtsklick = laufen/angreifen · Q W E · D F · 1 2 · Linksklick = auslösen · Leertaste = Pause';
    if (this.hintText.text !== hint) this.hintText.setText(hint);

    const canStart = this.state === 'playing' && this.phase === 'build' && this.waveIndex < this.waves.length;
    this.waveButton.setAlpha(canStart ? 1 : 0.4);
    this.waveButtonText.setAlpha(canStart ? 1 : 0.4);
    const label = canStart ? `Welle ${this.waveIndex + 1} starten ▶` : `Welle ${this.waveIndex} läuft …`;
    if (this.waveButtonText.text !== label) this.waveButtonText.setText(label);
  }

  // ---------- Pause und Tempo ----------

  createControls() {
    const makeButton = (x, text, onClick) => {
      const rect = this.add
        .rectangle(x, 680, 100, 46, 0x2b1e15, 0.95)
        .setStrokeStyle(2, 0xd8743a)
        .setInteractive({ useHandCursor: true })
        .setDepth(40);
      const label = this.add
        .text(x, 680, text, { fontFamily: FONT, fontSize: '18px', color: '#f4e9dc' })
        .setOrigin(0.5)
        .setDepth(41);
      this.leftClick(rect, onClick);
      return label;
    };
    this.pauseLabel = makeButton(60, '⏸ Pause', () => this.togglePause());
    this.speedLabel = makeButton(168, 'Tempo 1×', () => this.toggleSpeed());

    this.pauseOverlay = this.add
      .text(640, 360, 'Pause', {
        fontFamily: FONT,
        fontSize: '64px',
        color: '#f4e9dc',
        stroke: '#000000',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(55)
      .setVisible(false);

    this.input.keyboard.on('keydown-SPACE', () => this.togglePause());
    this.input.keyboard.on('keydown-T', () => this.toggleSpeed());
  }

  togglePause() {
    if (this.state !== 'playing') return;
    this.paused = !this.paused;
    this.pauseLabel.setText(this.paused ? '▶ Weiter' : '⏸ Pause');
    this.pauseOverlay.setVisible(this.paused);
    // Auch Sprünge und fliegende Felsen anhalten
    if (this.paused) this.tweens.pauseAll();
    else this.tweens.resumeAll();
  }

  toggleSpeed() {
    this.speed = this.speed === 1 ? 2 : 1;
    this.speedLabel.setText(`Tempo ${this.speed}×`);
    this.tweens.timeScale = this.speed;
  }

  // ---------- Held und seine Leiste unten in der Mitte ----------

  createHero() {
    const def = HEROES[this.heroId];
    this.hero = new Hero(this, def, this.map.heroStart, this.map.heroRespawn);

    this.add.rectangle(526, 680, 596, 56, 0x14100d, 0.85).setStrokeStyle(2, 0x3e2f24).setDepth(40);
    this.heroInfo = this.add
      .text(238, 657, '', { fontFamily: FONT, fontSize: '15px', color: '#f4e9dc' })
      .setDepth(41);
    this.heroBarBack = this.add.rectangle(238, 686, 130, 8, 0x000000).setOrigin(0, 0.5).setDepth(41);
    this.heroBar = this.add.rectangle(238, 686, 130, 8, 0x6fd16f).setOrigin(0, 0.5).setDepth(42);
    this.xpBarBack = this.add.rectangle(238, 698, 130, 5, 0x000000).setOrigin(0, 0.5).setDepth(41);
    this.xpBar = this.add.rectangle(238, 698, 130, 5, 0x5b9bd8).setOrigin(0, 0.5).setDepth(42);

    this.abilityButtons = def.abilities.map((ab, i) => {
      const x = 452 + i * 133;
      const rect = this.add
        .rectangle(x, 680, 128, 46, 0x2b1e15)
        .setStrokeStyle(2, 0xd8743a)
        .setInteractive({ useHandCursor: true })
        .setDepth(41);
      // Dunkle Fläche, die schrumpft, während die Fähigkeit wieder lädt
      const shade = this.add.rectangle(x - 64, 680, 128, 46, 0x000000, 0.6).setOrigin(0, 0.5).setDepth(42);
      const label = this.add
        .text(x, 670, `${ab.key}  ${ab.name}`, { fontFamily: FONT, fontSize: '14px', color: '#f4e9dc' })
        .setOrigin(0.5)
        .setDepth(43);
      if (label.width > 120) label.setScale(120 / label.width); // lange Namen passen in den Knopf
      const sub = this.add
        .text(x, 691, '', { fontFamily: FONT, fontSize: '13px', color: '#e9c25a' })
        .setOrigin(0.5)
        .setDepth(43);
      this.leftClick(rect, () => this.useHeroAbility(i));

      // «+»-Knopf: Fähigkeitspunkt in diese Fähigkeit stecken
      const plus = this.add
        .text(x + 52, 648, '+', {
          fontFamily: FONT,
          fontSize: '20px',
          color: '#1c0c02',
          backgroundColor: '#e9c25a',
          padding: { x: 6, y: 0 },
        })
        .setOrigin(0.5)
        .setDepth(44)
        .setInteractive({ useHandCursor: true });
      this.leftClick(plus, () => {
        if (this.hero.rankUp(i)) this.updateHeroPanel();
      });
      return { rect, shade, label, sub, plus, ability: ab };
    });

    ['Q', 'W', 'E'].forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => this.useHeroAbility(i));
    });
    this.input.keyboard.on('keydown-ESC', () => {
      this.stopAiming();
      if (this.shop) this.shop.close();
    });

    // Zielvorschau: zeigt beim Zielen, wo die Fähigkeit oder Götterkraft treffen würde
    this.aiming = null; // { kind: 'hero' oder 'god', index } oder null
    this.aimGraphics = this.add.graphics().setDepth(28);
    this.updateHeroPanel();
  }

  // Fähigkeiten rund um den Helden wirken sofort.
  // Gezielte Fähigkeiten: erst zielen, dann mit Linksklick auslösen.
  useHeroAbility(index) {
    if (this.state !== 'playing' || this.paused) return;
    const hero = this.hero;
    const ab = hero.def.abilities[index];
    if (ab.target === 'self') {
      this.stopAiming();
      const p = this.input.activePointer;
      hero.useAbility(index, p.worldX, p.worldY);
      this.updateHeroPanel();
      return;
    }
    if (hero.dead) return;
    if (hero.abilityCooldowns[index] > 0) {
      this.floatText(hero.x, hero.y - 40, 'Noch nicht bereit', '#ff8a7a');
      return;
    }
    this.startAiming('hero', index);
  }

  startAiming(kind, index) {
    this.stopAiming();
    this.aiming = { kind, index };
    const buttons = { hero: this.abilityButtons, god: this.godButtons, item: this.potionSlots };
    buttons[kind][index].rect.setStrokeStyle(3, 0xffffff);
    this.drawAim();
  }

  // Linksklick beim Zielen: Fähigkeit, Götterkraft oder Trank auslösen
  castAimed(x, y) {
    const { kind, index } = this.aiming;
    let used = false;
    if (kind === 'hero') used = this.hero.useAbility(index, x, y);
    else if (kind === 'god') used = this.useGodPower(index, x, y);
    else used = this.throwFire(index, x, y);
    if (used) this.stopAiming();
    this.updateHeroPanel();
  }

  stopAiming() {
    if (this.aiming === null) return;
    this.aiming = null;
    this.aimGraphics.clear();
    this.abilityButtons.forEach((btn) => btn.rect.setStrokeStyle(2, 0xd8743a));
    this.godButtons.forEach((btn) => btn.rect.setStrokeStyle(2, this.god.color));
    this.updateInventory();
  }

  // Ist das Zielen noch sinnvoll? (z. B. nicht mehr, wenn der Held gefallen ist)
  aimStillValid() {
    const { kind, index } = this.aiming;
    if (kind === 'god') return this.phase === 'wave' && this.godCooldowns[index] <= 0;
    if (kind === 'item') {
      const p = this.hero.potions[index];
      return !this.hero.dead && this.phase === 'wave' && p && p.id === 'fire';
    }
    return !this.hero.dead && this.hero.abilityCooldowns[index] <= 0;
  }

  drawAim() {
    const g = this.aimGraphics;
    g.clear();
    if (this.aiming === null) return;
    const p = this.input.activePointer;

    // Götterkräfte wirken überall auf der Karte
    if (this.aiming.kind === 'god') {
      const power = this.god.powers[this.aiming.index];
      let { worldX: tx, worldY: ty } = p;
      if (power.target === 'path') ({ x: tx, y: ty } = nearestPointOnPath(this.map.path, tx, ty));
      g.fillStyle(this.god.color, 0.2).fillCircle(tx, ty, power.radius);
      g.lineStyle(3, this.god.color, 0.95).strokeCircle(tx, ty, power.radius);
      return;
    }

    const hero = this.hero;
    const ab =
      this.aiming.kind === 'item' ? POTIONS[hero.potions[this.aiming.index].id] : hero.def.abilities[this.aiming.index];
    const dx = p.worldX - hero.x;
    const dy = p.worldY - hero.y;
    const d = Math.hypot(dx, dy) || 1;
    const range = ab.castRange || ab.length;
    // Reichweite rund um den Helden
    g.lineStyle(2, 0xffffff, 0.35).strokeCircle(hero.x, hero.y, range);
    if (ab.target === 'line') {
      const ex = hero.x + (dx / d) * ab.length;
      const ey = hero.y + (dy / d) * ab.length;
      g.lineStyle(ab.width, 0xe9c25a, 0.35).lineBetween(hero.x, hero.y, ex, ey);
      return;
    }
    // Zielpunkt höchstens so weit wie die Reichweite
    const k = Math.min(1, range / d);
    const tx = hero.x + dx * k;
    const ty = hero.y + dy * k;
    const r = ab.target === 'enemy' ? 30 : ab.radius;
    g.fillStyle(0xe9c25a, 0.18).fillCircle(tx, ty, r);
    g.lineStyle(2, 0xe9c25a, 0.9).strokeCircle(tx, ty, r);
  }

  updateHeroPanel() {
    const hero = this.hero;
    let info = `${hero.def.name} · Stufe ${hero.level}`;
    if (hero.dead) info = `${hero.def.name} · zurück in ${Math.ceil(hero.respawnTimer / 1000)} s`;
    else if (hero.skillPoints > 0) info += ` · ${hero.skillPoints} Punkt${hero.skillPoints > 1 ? 'e' : ''}`;
    if (this.heroInfo.text !== info) this.heroInfo.setText(info);
    this.heroBar.setScale(hero.dead ? 0 : Math.max(0, hero.health / hero.maxHealth), 1);
    this.xpBar.setScale(hero.xpNeeded ? Math.min(1, hero.xp / hero.xpNeeded) : 0, 1);

    this.abilityButtons.forEach((btn, i) => {
      const left = hero.abilityCooldowns[i];
      btn.shade.setScale(left / hero.cooldownOf(i), 1);
      const rank = hero.ranks[i];
      const sub = left > 0 ? `${Math.ceil(left / 1000)} s` : '●'.repeat(rank) + '○'.repeat(5 - rank);
      if (btn.sub.text !== sub) btn.sub.setText(sub);
      btn.label.setAlpha(left > 0 || hero.dead ? 0.6 : 1);
      btn.plus.setVisible(hero.canRankUp(i));
    });
  }

  // ---------- Inventar und Händler ----------

  createInventory() {
    this.shop = new Shop(this);

    // Leiste mit den Fächern über der Heldenleiste: 4 Ausrüstung, 2 Tränke
    this.add.rectangle(355, 620, 254, 42, 0x14100d, 0.85).setStrokeStyle(2, 0x3e2f24).setDepth(40);
    const makeSlot = (x, onClick) => {
      const rect = this.add
        .rectangle(x, 620, 34, 34, 0x2a2017)
        .setStrokeStyle(2, 0x4a3a2c)
        .setInteractive({ useHandCursor: true })
        .setDepth(41);
      const icon = this.add.text(x, 620, '', { fontSize: '20px' }).setOrigin(0.5).setDepth(42);
      const count = this.add
        .text(x + 15, 634, '', { fontFamily: FONT, fontSize: '12px', color: '#ffffff', stroke: '#000', strokeThickness: 3 })
        .setOrigin(1, 1)
        .setDepth(43);
      this.leftClick(rect, onClick);
      return { rect, icon, count };
    };
    this.gearSlots = this.hero.gear.map((_, i) => makeSlot(248 + i * 38, () => this.openShop()));
    this.potionSlots = this.hero.potions.map((_, i) => {
      const slot = makeSlot(414 + i * 40, () => this.usePotion(i));
      this.add
        .text(414 + i * 40 - 15, 605, `${i + 1}`, { fontFamily: FONT, fontSize: '11px', color: '#9fc8ff' })
        .setDepth(43);
      return slot;
    });

    // Knopf «Händler» (nur in der Bauphase sichtbar)
    this.shopButton = this.add
      .rectangle(1140, 621, 150, 36, 0x2b1e15)
      .setStrokeStyle(2, 0xe9c25a)
      .setInteractive({ useHandCursor: true })
      .setDepth(40);
    this.shopButtonText = this.add
      .text(1140, 621, '🛒 Händler (H)', { fontFamily: FONT, fontSize: '16px', color: '#e9c25a' })
      .setOrigin(0.5)
      .setDepth(41);
    this.leftClick(this.shopButton, () => this.openShop());

    this.input.keyboard.on('keydown-H', () => {
      if (this.shop.isOpen) this.shop.close();
      else this.openShop();
    });
    this.input.keyboard.on('keydown-ONE', () => this.usePotion(0));
    this.input.keyboard.on('keydown-TWO', () => this.usePotion(1));
    this.updateInventory();
  }

  openShop() {
    if (this.state !== 'playing') return;
    if (this.phase !== 'build') {
      this.floatText(1140, 590, 'Der Händler kommt in der Bauphase', '#ff8a7a');
      return;
    }
    this.menu.close();
    this.rallyMode = null;
    this.hideRange();
    this.shop.open();
  }

  // Fächer neu zeichnen (nach Kauf, Verkauf oder Trank)
  updateInventory() {
    const hero = this.hero;
    hero.gear.forEach((g, i) => {
      const slot = this.gearSlots[i];
      slot.icon.setText(g ? GEAR[g.id].icon : '');
      slot.rect.setStrokeStyle(g && g.rarity === 3 ? 3 : 2, g ? RARITIES[g.rarity].color : 0x4a3a2c);
    });
    hero.potions.forEach((p, i) => {
      const slot = this.potionSlots[i];
      slot.icon.setText(p ? POTIONS[p.id].icon : '');
      slot.count.setText(p && p.count > 1 ? `${p.count}` : '');
      const aimingHere = this.aiming && this.aiming.kind === 'item' && this.aiming.index === i;
      slot.rect.setStrokeStyle(2, aimingHere ? 0xffffff : p ? 0x5b9bd8 : 0x4a3a2c);
    });
    const build = this.phase === 'build' && this.state === 'playing';
    this.shopButton.setVisible(build);
    this.shopButtonText.setVisible(build);
    if (this.shop.isOpen) this.shop.refresh();
  }

  // ----- Kaufen und Verkaufen (vom Händler-Fenster aufgerufen) -----

  pay(cost) {
    if (this.gold < cost) {
      this.floatText(640, 560, 'Nicht genug Gold', '#ff8a7a');
      return false;
    }
    this.gold -= cost;
    return true;
  }

  // Nach jedem Kauf in der Bauphase ist der Held voll geheilt (z. B. nach dem Gürtel)
  afterShopping() {
    this.hero.health = this.hero.maxHealth;
    this.hero.draw();
    this.updateHud();
    this.updateHeroPanel();
    this.updateInventory();
  }

  // Wo liegt dieses Teil? { list: 'gear' oder 'chest', slot } oder null
  findOwned(id) {
    for (const list of ['gear', 'chest']) {
      const slot = this.hero[list].findIndex((g) => g && g.id === id);
      if (slot >= 0) return { list, slot };
    }
    return null;
  }

  // Neues Teil: zuerst auf einen freien Platz, sonst in die Truhe
  canBuyGear(id) {
    const hero = this.hero;
    return !this.findOwned(id) && (hero.gear.includes(null) || hero.chest.includes(null));
  }

  buyGear(id) {
    const hero = this.hero;
    if (!this.canBuyGear(id)) return;
    if (!this.pay(GEAR_COSTS[0])) return;
    const list = hero.gear.includes(null) ? 'gear' : 'chest';
    hero[list][hero[list].indexOf(null)] = { id, rarity: 0, spent: GEAR_COSTS[0] };
    if (list === 'chest') this.floatText(640, 560, 'In die Truhe gelegt (alle Plätze belegt)', '#e9c25a');
    this.afterShopping();
  }

  // Anlegen oder ablegen (gratis, nur in der Bauphase)
  toggleEquip(list, slot) {
    const hero = this.hero;
    const other = list === 'gear' ? 'chest' : 'gear';
    const free = hero[other].indexOf(null);
    if (free < 0) {
      const msg = other === 'gear' ? 'Alle Plätze belegt: zuerst ein Teil ablegen' : 'Die Truhe ist voll';
      this.floatText(640, 560, msg, '#ff8a7a');
      return;
    }
    hero[other][free] = hero[list][slot];
    hero[list][slot] = null;
    this.afterShopping();
  }

  upgradeGear(list, slot) {
    const g = this.hero[list][slot];
    if (!g || g.rarity >= 3) return;
    const cost = GEAR_COSTS[g.rarity + 1];
    if (!this.pay(cost)) return;
    g.rarity += 1;
    g.spent += cost;
    if (g.rarity === 3) this.announce(`${GEAR[g.id].name} ist jetzt legendär!`, false);
    this.afterShopping();
  }

  gearRefund(g) {
    return Math.floor(g.spent * GEAR_SELL_REFUND);
  }

  sellGear(list, slot) {
    const g = this.hero[list][slot];
    if (!g) return;
    this.gold += this.gearRefund(g);
    this.hero[list][slot] = null;
    this.hero.health = Math.min(this.hero.health, this.hero.maxHealth);
    this.afterShopping();
  }

  // Passt dieser Trank noch ins Inventar? (gleiches Fach bis 3, sonst ein leeres Fach)
  canAddPotion(id) {
    const ps = this.hero.potions;
    return ps.some((p) => p && p.id === id && p.count < POTION_STACK) || ps.includes(null);
  }

  buyPotion(id) {
    if (!this.canAddPotion(id)) return;
    if (!this.pay(POTIONS[id].cost)) return;
    const ps = this.hero.potions;
    const stack = ps.find((p) => p && p.id === id && p.count < POTION_STACK);
    if (stack) stack.count += 1;
    else ps[ps.indexOf(null)] = { id, count: 1 };
    this.afterShopping();
  }

  consumePotion(slot) {
    const p = this.hero.potions[slot];
    if (!p) return;
    p.count -= 1;
    if (p.count <= 0) this.hero.potions[slot] = null;
    this.updateInventory();
  }

  // ----- Tränke einsetzen (Tasten 1 und 2) -----

  usePotion(slot) {
    if (this.state !== 'playing' || this.paused) return;
    const hero = this.hero;
    const p = hero.potions[slot];
    const x = this.potionSlots[slot].rect.x;
    if (!p) {
      this.floatText(x, 590, 'Leeres Fach', '#ff8a7a');
      return;
    }
    const def = POTIONS[p.id];
    if (def.passive) {
      this.floatText(x, 590, 'Wirkt von selbst, wenn der Held fällt', '#e9c25a');
      return;
    }
    if (this.phase !== 'wave') {
      this.floatText(x, 590, 'Tränke gibt es während einer Welle', '#ff8a7a');
      return;
    }
    if (hero.dead) return;
    switch (p.id) {
      case 'nectar':
        hero.health = Math.min(hero.maxHealth, hero.health + hero.maxHealth * def.heal);
        hero.draw();
        this.burst(hero.x, hero.y, 40, 0x6fd16f);
        this.floatText(hero.x, hero.y - 40, 'Nektar!', '#6fd16f');
        this.consumePotion(slot);
        break;
      case 'hermes':
        hero.hermesTimer = def.duration;
        this.floatText(hero.x, hero.y - 40, 'Schnell wie Hermes!', '#9fc8ff');
        this.consumePotion(slot);
        break;
      case 'fire':
        this.startAiming('item', slot);
        break;
    }
  }

  // Griechisches Feuer: Topf fliegt zur Stelle, dann brennt der Boden
  throwFire(slot, tx, ty) {
    const hero = this.hero;
    const p = hero.potions[slot];
    if (!p || p.id !== 'fire' || hero.dead) return false;
    const def = POTIONS.fire;
    const d = Math.hypot(tx - hero.x, ty - hero.y);
    const k = Math.min(1, def.castRange / (d || 1));
    const x = hero.x + (tx - hero.x) * k;
    const y = hero.y + (ty - hero.y) * k;
    this.consumePotion(slot);

    const pot = this.add.circle(hero.x, hero.y, 7, 0x8d4a1f).setStrokeStyle(2, 0xffa040).setDepth(31);
    this.tweens.add({
      targets: pot,
      x,
      y,
      duration: 380,
      onComplete: () => {
        pot.destroy();
        const gfx = this.add.circle(x, y, def.radius, 0xff6a1f, 0.3).setStrokeStyle(3, 0xffa040).setDepth(8);
        this.fireZones.push({ x, y, def, timer: def.duration, tick: 0, gfx });
        this.burst(x, y, def.radius, 0xffa040);
      },
    });
    return true;
  }

  updateFireZones(delta, time) {
    this.fireZones = this.fireZones.filter((z) => {
      z.timer -= delta;
      if (z.timer <= 0) {
        z.gfx.destroy();
        return false;
      }
      z.tick -= delta;
      if (z.tick <= 0) {
        z.tick = 500;
        for (const e of this.enemies) {
          if (e.targetable && !e.flying && Math.hypot(e.x - z.x, e.y - z.y) <= z.def.radius + e.stats.size / 2) {
            e.takeDamage(z.def.damage, 'magic');
          }
        }
      }
      z.gfx.setAlpha(0.6 + 0.4 * Math.sin(time / 70));
      return true;
    });
  }

  // ---------- Götter: Knöpfe D und F ----------

  createGodPanel() {
    const god = this.god;
    this.add.rectangle(950, 680, 236, 56, 0x14100d, 0.85).setStrokeStyle(2, 0x3e2f24).setDepth(40);
    this.godButtons = god.powers.map((power, i) => {
      const x = 892 + i * 116;
      const rect = this.add
        .rectangle(x, 680, 110, 46, 0x2b1e15)
        .setStrokeStyle(2, god.color)
        .setInteractive({ useHandCursor: true })
        .setDepth(41);
      const shade = this.add.rectangle(x - 55, 680, 110, 46, 0x000000, 0.6).setOrigin(0, 0.5).setDepth(42);
      const label = this.add
        .text(x, 670, `${power.key}  ${power.name}`, { fontFamily: FONT, fontSize: '14px', color: god.text })
        .setOrigin(0.5)
        .setDepth(43);
      if (label.width > 102) label.setScale(102 / label.width);
      const sub = this.add
        .text(x, 691, '', { fontFamily: FONT, fontSize: '12px', color: '#bfae9c' })
        .setOrigin(0.5)
        .setDepth(43);
      this.leftClick(rect, () => this.useGodKey(i));
      return { rect, shade, label, sub };
    });
    this.input.keyboard.on('keydown-D', () => this.useGodKey(0));
    this.input.keyboard.on('keydown-F', () => this.useGodKey(1));
    this.updateGodPanel();
  }

  updateGodPanel() {
    this.godButtons.forEach((btn, i) => {
      const left = this.godCooldowns[i];
      const power = this.god.powers[i];
      btn.shade.setScale(left / power.cooldown, 1);
      let sub = 'bereit';
      if (left > 0) sub = `${Math.ceil(left / 1000)} s`;
      else if (this.phase !== 'wave') sub = 'in der Welle';
      if (btn.sub.text !== sub) btn.sub.setText(sub);
      btn.label.setAlpha(left > 0 || this.phase !== 'wave' ? 0.6 : 1);
    });
  }

  // Taste D/F oder Knopf: Kraft ohne Ziel sofort, sonst zuerst zielen
  useGodKey(index) {
    if (this.state !== 'playing' || this.paused) return;
    const power = this.god.powers[index];
    const btn = this.godButtons[index];
    if (this.phase !== 'wave') {
      this.floatText(btn.rect.x, 620, 'Nur während einer Welle', '#ff8a7a');
      return;
    }
    if (this.godCooldowns[index] > 0) {
      this.floatText(btn.rect.x, 620, 'Noch nicht bereit', '#ff8a7a');
      return;
    }
    if (power.target === 'none') {
      this.stopAiming();
      this.useGodPower(index, 0, 0);
      return;
    }
    this.startAiming('god', index);
  }

  // Setzt die Götterkraft ein. Gibt true zurück, wenn es geklappt hat.
  useGodPower(index, x, y) {
    if (this.phase !== 'wave' || this.godCooldowns[index] > 0) return false;
    const power = this.god.powers[index];
    const inArea = (radius) =>
      this.enemies.filter((e) => e.targetable && Math.hypot(e.x - x, e.y - y) <= radius + e.stats.size / 2);

    switch (power.id) {
      case 'bolt': {
        this.lightning(x, y);
        for (const e of inArea(power.radius)) {
          e.takeDamage(power.damage, 'magic');
          e.stun(power.duration);
        }
        break;
      }
      case 'eagle': {
        this.spawnEagle(power);
        this.announce('Der Adler des Zeus kreist über dem Schlachtfeld!');
        break;
      }
      case 'fear': {
        this.burst(x, y, power.radius, 0x8b1a1a);
        const hit = inArea(power.radius);
        for (const e of hit) e.fear(e.stats.boss ? power.duration / 2 : power.duration);
        this.floatText(x - 30, y - 20, 'Phobos!', '#ff7a5c');
        this.floatText(x + 30, y + 10, 'Deimos!', '#ff7a5c');
        break;
      }
      case 'warriors': {
        const p = nearestPointOnPath(this.map.path, x, y);
        this.warBands.push(new WarBand(this, power, p));
        this.burst(p.x, p.y, power.radius + 20, this.god.color);
        this.floatText(p.x, p.y - 34, 'Für Ares!', '#ff7a5c');
        break;
      }
      case 'wrath': {
        const gfx = this.add
          .circle(x, y, power.radius, 0x6a1b9a, 0.22)
          .setStrokeStyle(3, 0xb36ad8, 0.9)
          .setDepth(8);
        this.curseZones.push({ x, y, power, timer: power.duration, gfx });
        this.burst(x, y, power.radius, 0xb36ad8);
        break;
      }
      case 'cow': {
        this.burst(x, y, power.radius, 0xffffff);
        let moo = 0;
        for (const e of inArea(power.radius)) {
          if (e.stats.boss) {
            e.slow(power.duration, 0.5);
          } else {
            e.turnIntoCow(power.duration);
            if (moo < 4) this.floatText(e.x, e.drawY - 26, 'Muh!', '#ffffff');
            moo += 1;
          }
        }
        if (moo === 0) this.floatText(x, y - 20, 'Muh?', '#ffffff');
        break;
      }
    }
    this.godCooldowns[index] = power.cooldown;
    this.updateGodPanel();
    return true;
  }

  // Läuft jedes Bild: Abklingzeiten, Krieger, Fluch-Gebiete, Adler
  updateGods(delta, time) {
    if (this.phase === 'wave') {
      this.godCooldowns = this.godCooldowns.map((c) => Math.max(0, c - delta));
    }

    for (const band of this.warBands) band.update(delta, this.enemies);
    this.warBands = this.warBands.filter((band) => {
      if (!band.done) return true;
      band.destroy();
      return false;
    });

    this.curseZones = this.curseZones.filter((zone) => {
      zone.timer -= delta;
      if (zone.timer <= 0) {
        zone.gfx.destroy();
        return false;
      }
      for (const e of this.enemies) {
        if (Math.hypot(e.x - zone.x, e.y - zone.y) <= zone.power.radius) {
          e.slow(300, zone.power.slow);
          e.curse(300, zone.power.vulnerable);
        }
      }
      zone.gfx.setAlpha(zone.timer < 1500 ? 0.5 + 0.5 * Math.sin(time / 80) : 1);
      return true;
    });

    this.eagles = this.eagles.filter((eagle) => this.updateEagle(eagle, delta));
    this.updateFireZones(delta, time);
  }

  // Zeus' Blitz: gezackte Linie vom Himmel, Wackeln, Lichtblitz
  lightning(x, y) {
    const g = this.add.graphics().setDepth(48);
    const points = [];
    let px = x + Phaser.Math.Between(-60, 60);
    for (let py = 44; py < y; py += 40) {
      points.push({ x: px, y: py });
      px += Phaser.Math.Between(-25, 25) + (x - px) * 0.25;
    }
    points.push({ x, y });
    for (const [width, color] of [
      [10, 0xf2d35b],
      [4, 0xffffff],
    ]) {
      g.lineStyle(width, color, 1);
      g.beginPath();
      g.moveTo(points[0].x, points[0].y);
      for (const p of points) g.lineTo(p.x, p.y);
      g.strokePath();
    }
    this.tweens.add({ targets: g, alpha: 0, duration: 350, onComplete: () => g.destroy() });
    this.burst(x, y, 70, 0xf2d35b);
    this.cameras.main.shake(180, 0.006);
  }

  spawnEagle(power) {
    const body = this.add.text(640, 60, '🦅', { fontSize: '34px' }).setOrigin(0.5).setDepth(34);
    this.eagles.push({ power, body, x: 640, y: 60, angle: -Math.PI / 2, timer: power.duration, cooldown: 400, prey: null });
  }

  // Gibt false zurück, wenn der Adler wieder verschwindet
  updateEagle(eagle, delta) {
    const { power } = eagle;
    eagle.timer -= delta;
    if (eagle.timer <= 0) {
      this.tweens.add({ targets: eagle.body, alpha: 0, y: eagle.y - 60, duration: 600, onComplete: () => eagle.body.destroy() });
      return false;
    }
    const moveTo = (tx, ty, speed) => {
      const dx = tx - eagle.x;
      const dy = ty - eagle.y;
      const d = Math.hypot(dx, dy);
      const step = (speed * delta) / 1000;
      if (d <= step) {
        eagle.x = tx;
        eagle.y = ty;
        return true;
      }
      eagle.x += (dx / d) * step;
      eagle.y += (dy / d) * step;
      eagle.body.setFlipX(dx < 0);
      return false;
    };

    if (eagle.prey && !eagle.prey.targetable) eagle.prey = null;
    if (eagle.prey) {
      // Sturzflug auf die Beute
      if (moveTo(eagle.prey.x, eagle.prey.drawY, 650)) {
        eagle.prey.takeDamage(power.damage, 'physical');
        this.burst(eagle.x, eagle.y, 26, 0xf2d35b);
        eagle.prey = null;
        eagle.cooldown = power.diveDelay;
      }
    } else {
      // Kreisen über der Karte
      eagle.angle += delta * 0.0012;
      moveTo(640 + Math.cos(eagle.angle) * 380, 340 + Math.sin(eagle.angle) * 200, 420);
      eagle.cooldown -= delta;
      if (eagle.cooldown <= 0) {
        // Am liebsten Flieger, sonst den Gegner, der am weitesten gekommen ist
        const alive = this.enemies.filter((e) => e.targetable);
        const flyers = alive.filter((e) => e.flying);
        const pool = flyers.length ? flyers : alive;
        eagle.prey = pool.reduce((best, e) => (!best || e.traveled > best.traveled ? e : best), null);
      }
    }
    eagle.body.setPosition(eagle.x, eagle.y);
    return true;
  }

  // ---------- Wellen ----------

  startWave() {
    if (this.state !== 'playing' || this.phase !== 'build') return;
    if (this.waveIndex >= this.waves.length) return;

    this.menu.close();
    this.shop.close();
    this.rallyMode = null;
    this.hideRange();
    this.phase = 'wave';
    this.updateInventory();

    // Aus den Gruppen der Welle eine Liste machen: welcher Gegner, nach welcher Wartezeit
    const wave = this.waves[this.waveIndex];
    for (const group of wave) {
      for (let i = 0; i < group.count; i++) {
        this.spawnQueue.push({ type: group.type, wait: group.gap });
      }
    }
    this.spawnTimer = 0;
    this.waveIndex += 1;
    this.announce(`Welle ${this.waveIndex}: Steuere deinen Helden mit Rechtsklick!`);
    this.updateHud();
  }

  updateSpawning(delta) {
    if (this.spawnQueue.length === 0) return;
    this.spawnTimer -= delta;
    if (this.spawnTimer > 0) return;

    const next = this.spawnQueue.shift();
    const stats = ENEMIES[next.type];
    const healthFactor = 1 + WAVE_HEALTH_GROWTH * (this.waveIndex - 1);
    this.enemies.push(new Enemy(this, stats, this.map.path, healthFactor));
    this.spawnTimer = next.wait;
    if (!this.seenTypes.has(next.type)) {
      this.seenTypes.add(next.type);
      if (stats.intro) this.announce(stats.intro, stats.boss);
    }
  }

  // Alle Gegner der Welle sind besiegt oder durch: zurück in die Bauphase
  endWave() {
    if (this.waveIndex >= this.waves.length) {
      this.endGame(true);
      return;
    }
    this.phase = 'build';
    this.stopAiming();
    this.hero.restoreForBuildPhase();
    this.announce(`Welle ${this.waveIndex} geschafft! Bauphase: Baue, rüste nach oder besuche den Händler`);
    this.updateHud();
    this.updateInventory();
  }

  // ---------- Schiessen und Effekte ----------

  fireProjectile(tower, target) {
    const look = tower.def.projectile;
    const type = tower.def.magic ? 'magic' : 'physical';
    this.projectiles.push(new Projectile(this, tower.x, tower.y, target, tower.stats.damage, look, type));
  }

  // Athenes Speerwurf (Auto-Angriff)
  fireHeroProjectile(hero, target, damage, onHit) {
    const look = { shape: 'arrow', color: 0xdfe6ee, speed: 600 };
    this.projectiles.push(new Projectile(this, hero.x, hero.y, target, damage, look, 'physical', onHit));
  }

  // Athenes durchbohrender Speer (jeder dritte Wurf): fliegt durch das Ziel hindurch
  // und trifft alle Gegner auf der Linie bis ein Stück dahinter
  firePiercingSpear(hero, target, extra, damage) {
    const tx = target.x;
    const ty = target.drawY;
    const d = Math.hypot(tx - hero.x, ty - hero.y) || 1;
    const len = d + extra;
    const ex = hero.x + ((tx - hero.x) / d) * len;
    const ey = hero.y + ((ty - hero.y) / d) * len;
    this.spearLine(hero.x, hero.y, ex, ey, 18, damage, 'physical', 0xe9c25a);
  }

  // Zentauren werfen Speere auf Hopliten und den Helden
  fireEnemySpear(enemy, soldier, damage) {
    const look = { shape: 'arrow', color: 0x2b1a0e, speed: 450 };
    this.projectiles.push(new Projectile(this, enemy.x, enemy.drawY, soldier, damage, look));
  }

  // Alle Hopliten und der Held, solange sie leben (für Speerwürfe und den Ägis-Schild)
  allSoldiers() {
    const result = [];
    if (this.hero && !this.hero.dead) result.push(this.hero);
    for (const group of [...this.towers, ...this.warBands]) {
      if (!group.soldiers) continue;
      for (const s of group.soldiers) if (!s.dead) result.push(s);
    }
    return result;
  }

  // Herkules' Felsbrocken: fliegt zur Stelle und trifft dort alle Gegner am Boden
  throwBoulder(fromX, fromY, x, y, radius, damage) {
    const rock = this.add.circle(fromX, fromY, 12, 0x7f7f7f).setStrokeStyle(2, 0x3a3a3a).setDepth(31);
    const mark = this.add.circle(x, y, radius).setStrokeStyle(2, 0xffffff, 0.5).setDepth(8);
    this.tweens.add({
      targets: rock,
      x,
      y,
      duration: 450,
      onComplete: () => {
        rock.destroy();
        mark.destroy();
        for (const e of this.enemies) {
          if (e.targetable && !e.flying && Math.hypot(e.x - x, e.y - y) <= radius) e.takeDamage(damage, 'physical');
        }
        this.burst(x, y, radius, 0x9e9e9e);
      },
    });
  }

  // Athenes Speerhagel: mehrere Wellen von Speeren fallen auf die Stelle (treffen auch Flieger)
  spearRain(x, y, radius, damage, volleys) {
    const mark = this.add.circle(x, y, radius, 0xdfe6ee, 0.12).setStrokeStyle(2, 0xdfe6ee, 0.6).setDepth(8);
    for (let v = 0; v < volleys; v++) {
      const last = v === volleys - 1;
      for (let i = 0; i < 7; i++) {
        // zufällige Stelle im Kreis
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * radius * 0.9;
        const sx = x + Math.cos(a) * r;
        const sy = y + Math.sin(a) * r;
        const spear = this.add.rectangle(sx, sy - 90, 3, 22, 0xdfe6ee).setStrokeStyle(1, 0x5a5a5a).setDepth(31);
        const hits = i === 0; // nur ein Speer pro Welle löst den Schaden aus
        this.tweens.add({
          targets: spear,
          y: sy,
          duration: 220,
          delay: 150 + v * 300 + i * 25,
          onComplete: () => {
            spear.destroy();
            if (!hits) return;
            for (const e of this.enemies) {
              if (e.targetable && Math.hypot(e.x - x, e.drawY - y) <= radius + e.stats.size / 2) {
                e.takeDamage(damage, 'physical');
              }
            }
            this.burst(x, y, radius * 0.6, 0xdfe6ee);
            if (last) mark.destroy();
          },
        });
      }
    }
  }

  // Ein sichtbarer Schild-Ring um eine Einheit (Athenes Ägis)
  shieldBubble(unit, size) {
    const old = this.bubbles.find((b) => b.unit === unit);
    if (old) return;
    const b = this.add.circle(unit.x, unit.y, size, 0x5b9bd8, 0.25).setStrokeStyle(2, 0x9fd0ff).setDepth(17);
    b.unit = unit;
    this.bubbles.push(b);
  }

  // Athenes Speer der Weisheit: trifft alle Gegner auf einer Linie (auch Flieger).
  // Er ist Magie und geht deshalb durch Rüstung.
  // (Auch für den durchbohrenden Speer ihres normalen Angriffs, dann als normaler Schaden.)
  spearLine(x1, y1, x2, y2, width, damage, type = 'magic', color = 0xdfe6ee) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    for (const e of this.enemies) {
      if (!e.targetable) continue;
      const ey = e.drawY;
      const t = Math.max(0, Math.min(1, ((e.x - x1) * dx + (ey - y1) * dy) / len2));
      const d = Math.hypot(x1 + dx * t - e.x, y1 + dy * t - ey);
      if (d <= width / 2 + e.stats.size / 2) e.takeDamage(damage, type);
    }
    const line = this.add.graphics().setDepth(31);
    line.lineStyle(width / 2, color, 0.8);
    line.lineBetween(x1, y1, x2, y2);
    this.tweens.add({ targets: line, alpha: 0, duration: 400, onComplete: () => line.destroy() });
  }

  // Kleiner Kreis, der zeigt, wohin geklickt wurde
  clickMarker(x, y, color) {
    const m = this.add.circle(x, y, 14).setStrokeStyle(3, color).setDepth(14);
    this.tweens.add({ targets: m, scale: 0.3, alpha: 0, duration: 500, onComplete: () => m.destroy() });
  }

  // Ein Ring, der sich ausbreitet: zeigt, wo eine Fähigkeit wirkt
  burst(x, y, radius, color) {
    const c = this.add.circle(x, y, radius, color, 0.25).setStrokeStyle(3, color).setDepth(29).setScale(0.2);
    this.tweens.add({ targets: c, scale: 1, alpha: 0, duration: 500, onComplete: () => c.destroy() });
  }

  // ---------- Spielablauf (läuft viele Male pro Sekunde) ----------

  update(time, rawDelta) {
    if (this.state !== 'playing' || this.paused) return;
    // Bei Tempo 2× läuft alles doppelt so schnell. Sehr lange Pausen (Tab im Hintergrund)
    // werden begrenzt, damit nichts durch Wände springt.
    const delta = Math.min(rawDelta, 100) * this.speed;

    this.updateSpawning(delta);

    for (const enemy of this.enemies) enemy.update(delta);
    for (const tower of this.towers) tower.update(delta, this.enemies);
    this.hero.update(delta, this.enemies);
    this.updateGods(delta, time);
    if (this.aiming !== null) {
      if (!this.aimStillValid()) this.stopAiming();
      else this.drawAim();
    }
    for (const p of this.projectiles) p.update(delta);

    // Getroffene Geschosse wegräumen
    this.projectiles = this.projectiles.filter((p) => {
      if (p.done) p.destroy();
      return !p.done;
    });

    // Ägis-Schilde folgen ihrer Einheit und verschwinden, wenn sie ablaufen
    this.bubbles = this.bubbles.filter((b) => {
      if (b.unit.dead || b.unit.shieldTimer <= 0) {
        b.destroy();
        return false;
      }
      b.setPosition(b.unit.x, b.unit.y);
      b.setAlpha(b.unit.shieldTimer < 1000 ? 0.5 + 0.5 * Math.sin(time / 60) : 1); // blinkt kurz vor dem Ende
      return true;
    });

    // Besiegte und durchgekommene Gegner wegräumen
    const hero = this.hero;
    this.enemies = this.enemies.filter((enemy) => {
      if (enemy.dead) {
        const dist = hero.dead ? Infinity : Math.hypot(hero.x - enemy.x, hero.y - enemy.y);
        // Legendärer Lorbeerkranz: mehr Gold für Gegner in der Nähe des Helden
        const reward = Math.round(enemy.stats.reward * (dist <= XP_RADIUS && hero.hasLegendary('laurel') ? 1.25 : 1));
        this.gold += reward;
        this.floatText(enemy.x, enemy.y - 20, `+${reward}`, '#e9c25a');
        // Erfahrung für den Helden, wenn er in der Nähe war
        if (dist <= XP_RADIUS) hero.gainXp(enemy.stats.reward * XP_FACTOR);
        if (dist <= 150) hero.onNearbyKill();
        enemy.destroy();
        return false;
      }
      if (enemy.reachedEnd) {
        this.lives -= enemy.stats.livesCost || 1;
        enemy.destroy();
        return false;
      }
      return true;
    });

    this.updateHud();
    this.updateHeroPanel();
    this.updateGodPanel();
    this.checkEnd();
  }

  checkEnd() {
    if (this.lives <= 0) {
      this.lives = 0;
      this.endGame(false);
      return;
    }
    if (this.phase === 'wave' && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      this.endWave();
    }
  }

  endGame(won) {
    this.state = won ? 'won' : 'lost';
    this.menu.close();
    this.shop.close();
    this.stopAiming();
    this.updateHud();
    this.hideRange();

    this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setDepth(50);
    this.add
      .text(640, 320, won ? 'Sieg! Das Küstendorf ist gerettet.' : 'Die Unterwelt hat das Dorf erobert.', {
        fontFamily: FONT,
        fontSize: '42px',
        color: won ? '#e9c25a' : '#ff8a7a',
      })
      .setOrigin(0.5)
      .setDepth(51);
    this.add
      .text(640, 390, 'Klicken, um neu zu starten', { fontFamily: FONT, fontSize: '22px', color: '#f4e9dc' })
      .setOrigin(0.5)
      .setDepth(51);

    // Kurz warten, damit ein Klick im Spiel nicht sofort neu startet
    this.time.delayedCall(400, () => {
      this.input.once('pointerdown', () => this.scene.start('HeroSelectScene'));
    });
  }

  // Grosser Hinweis oben in der Mitte, z. B. wenn ein neuer Gegner auftaucht
  announce(text, important = false) {
    if (this.announceText) this.announceText.destroy();
    const t = this.add
      .text(640, 95, text, {
        fontFamily: FONT,
        fontSize: important ? '30px' : '24px',
        color: important ? '#ff8a7a' : '#f4e9dc',
        backgroundColor: '#14100dcc',
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(46);
    this.announceText = t;
    this.tweens.add({
      targets: t,
      alpha: 0,
      delay: 3500,
      duration: 800,
      onComplete: () => {
        if (this.announceText === t) this.announceText = null;
        t.destroy();
      },
    });
  }

  // Kleine Schrift, die nach oben schwebt und verblasst (z. B. «+6» Gold)
  floatText(x, y, text, color) {
    const t = this.add
      .text(x, y, text, { fontFamily: FONT, fontSize: '18px', color, stroke: '#000000', strokeThickness: 3 })
      .setOrigin(0.5)
      .setDepth(45);
    this.tweens.add({ targets: t, y: y - 30, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  // ---------- Testmodus (nur auf dem eigenen PC) ----------
  // Adresse mit ?autotest&hero=herkules (oder athene, yannick) öffnen: Ein «Computerspieler»
  // baut in der Bauphase, startet die Wellen und steuert im Kampf den Helden wie ein Spieler
  // (Gegner angreifen, Fähigkeiten einsetzen, Fähigkeitspunkte verteilen), auf 4-fachem Tempo.
  startAutotest() {
    if (!import.meta.env.DEV || !new URLSearchParams(window.location.search).has('autotest')) return;

    // Bauplätze (Nummern aus map1.js): 0 links, 13 Mitte-links, 15 Mitte, 4 oben Mitte,
    // 7 unten rechts, 8 rechts unten, 3 unten Mitte, 9 vor dem Tor, 5 oben rechts
    const plan = [
      ['build', 0, 'archer'],
      ['build', 13, 'barracks'],
      ['build', 15, 'temple'],
      ['build', 4, 'archer'],
      ['upgrade', 0],
      ['build', 7, 'archer'],
      ['upgrade', 15],
      ['build', 8, 'temple'],
      ['upgrade', 13],
      ['upgrade', 4],
      ['upgrade', 7],
      ['build', 3, 'archer'],
      ['upgrade', 8],
      ['upgrade', 15],
      ['upgrade', 0],
      ['build', 9, 'barracks'],
      ['build', 5, 'archer'],
      ['upgrade', 13],
      ['upgrade', 3],
      ['upgrade', 8],
      ['upgrade', 7],
      ['upgrade', 4],
      ['upgrade', 9],
      ['upgrade', 5],
      ['upgrade', 3],
      ['upgrade', 5],
      ['upgrade', 9],
    ];
    let step = 0;
    const costOf = (action) => {
      const entry = this.spotCircles[action[1]];
      return action[0] === 'build' ? TOWERS[action[2]].levels[0].cost : entry.tower.upgradeCost;
    };
    const anchor = { x: 600, y: 330 }; // hier wartet der Held, wenn nichts los ist
    const skillOrder = [2, 0, 1];
    let buildWait = 0;

    this.speed = 4;
    this.tweens.timeScale = 4;
    // ?autotest&gold=3000: viel Startgold, um Items bis legendär zu prüfen
    const extraGold = Number(new URLSearchParams(window.location.search).get('gold'));
    if (extraGold) this.gold = extraGold;

    this.time.addEvent({
      delay: 250,
      loop: true,
      callback: () => {
        if (this.state !== 'playing') return;
        const h = this.hero;

        // Fähigkeitspunkte verteilen
        for (const i of skillOrder) while (h.rankUp(i));

        if (this.phase === 'build') {
          while (step < plan.length && this.gold >= costOf(plan[step])) {
            const action = plan[step];
            const entry = this.spotCircles[action[1]];
            if (action[0] === 'build') this.build(entry, action[2]);
            else this.upgrade(entry.tower);
            step += 1;
          }
          // Ab Welle 3: auch beim Händler einkaufen (ein Nektar, dann Ausrüstung kaufen und aufwerten)
          if (this.waveIndex >= 2) {
            if (!h.potions.some((p) => p && p.id === 'nectar') && this.gold >= POTIONS.nectar.cost + 40) {
              this.buyPotion('nectar');
            }
            // ?autotest&items=amulet,fleece: diese Teile kaufen (zum Prüfen)
            const itemParam = new URLSearchParams(window.location.search).get('items');
            const wish = itemParam ? itemParam.split(',') : ['sword', 'belt', 'string', 'hoplon'];
            for (const id of wish) {
              const slot = h.gear.findIndex((g) => g && g.id === id);
              if (slot < 0 && this.gold >= GEAR_COSTS[0] + 60) this.buyGear(id);
              else if (slot >= 0 && h.gear[slot].rarity < 3 && this.gold >= GEAR_COSTS[h.gear[slot].rarity + 1] + 60) {
                this.upgradeGear('gear', slot);
              }
            }
          }
          buildWait += 1;
          if (buildWait >= 3) {
            buildWait = 0;
            this.startWave();
          }
          return;
        }

        // Kampf: den gefährlichsten Gegner in der Nähe angreifen
        if (h.dead) return;
        const nectar = h.potions.findIndex((p) => p && p.id === 'nectar');
        if (nectar >= 0 && h.health < h.maxHealth * 0.35) this.usePotion(nectar);
        let target = null;
        for (const e of this.enemies) {
          if (!h.canAttack(e) || Math.hypot(e.x - h.x, e.y - h.y) > 350) continue;
          if (!target || e.traveled > target.traveled) target = e;
        }
        if (target) {
          if (h.forcedTarget !== target) h.orderAttack(target);
          const d = Math.hypot(target.x - h.x, target.y - h.y);
          h.def.abilities.forEach((ab, i) => {
            if (h.abilityCooldowns[i] > 0) return;
            // Die Ägis wirkt auch ohne Gegner direkt daneben
            const support = ab.id === 'aegis';
            if (ab.target === 'self' && !support && d > 90) return;
            if (ab.target !== 'self' && d > (ab.castRange || ab.length || 200)) return;
            h.useAbility(i, target.x, target.drawY);
          });
          // Götterkräfte: sobald bereit, auf den vordersten Gegner
          const front = this.enemies.reduce((b, e) => (e.targetable && (!b || e.traveled > b.traveled) ? e : b), null);
          this.god.powers.forEach((p, i) => {
            if (front && this.godCooldowns[i] <= 0) this.useGodPower(i, front.x, front.y);
          });
        } else if (!h.moveTarget && Math.hypot(anchor.x - h.x, anchor.y - h.y) > 40) {
          h.orderMove(anchor.x, anchor.y);
        }
      },
    });
    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (this.autotestDone) return;
        const h = this.hero;
        const boss = this.enemies.find((e) => e.stats.boss);
        console.log(
          `[autotest] ${this.phase === 'build' ? 'Bauphase' : 'Kampf'} Welle ${this.waveIndex}/${this.waves.length}, ` +
            `Gegner ${this.enemies.length}, Gold ${this.gold}, Leben ${this.lives}, Bau-Schritt ${step}/${plan.length}` +
            (boss ? `, Boss-Leben ${Math.round(boss.health)}` : '') +
            `, Held ${h.def.name} St.${h.level} Ränge ${h.ranks.join('/')}, Gott ${this.god.name} ` +
            `[${this.godCooldowns.map((c) => Math.ceil(c / 1000)).join('/')}] Krieger ${this.warBands.length} ` +
            `Adler ${this.eagles.length} Fluch ${this.curseZones.length} ` +
            `Items [${h.gear.map((g) => (g ? g.id + g.rarity : '-')).join(',')}|${h.potions.map((p) => (p ? p.id + p.count : '-')).join(',')}] ` +
            `${h.dead ? 'gefallen' : Math.round(h.health) + ' LP'}, Zustand ${this.state}`
        );
        if (this.state !== 'playing') this.autotestDone = true;
      },
    });
  }
}
