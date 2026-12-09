import Phaser from 'phaser';
import { MAP1 } from '../data/map1.js';
import { MAP2 } from '../data/map2.js';
import { MAP3 } from '../data/map3.js';
import { MAP4 } from '../data/map4.js';
import { TOWERS, BUILD_ORDER } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { WAVES_MAP1, WAVES_MAP2, WAVES_MAP3, WAVES_MAP4, WAVE_HEALTH_GROWTH } from '../data/waves.js';
import { HEROES, XP_RADIUS, XP_FACTOR } from '../data/heroes.js';
import { GODS } from '../data/gods.js';
import { DIFFICULTIES, loadDifficulty } from '../data/difficulty.js';
import { saveGame, clearSave, saveCampaign, markFoeSeen } from '../data/save.js';
import { Guide } from '../ui/Guide.js';
import { Help } from '../ui/Help.js';
import { campaignEntry, nextMapId, starsForLives, heroProgress } from '../data/campaign.js';
import { goldButton, makeStarTextures, makeSoftGlow, BUTTON_FONT } from '../ui/gameStyle.js';
import { RARITIES, GEAR, GEAR_COSTS, GEAR_SELL_REFUND, POTIONS, POTION_STACK, TROPHIES, TROPHY_ORDER } from '../data/items.js';
import { WarBand } from '../objects/WarBand.js';
import { Shop } from '../ui/Shop.js';
import { Enemy } from '../objects/Enemy.js';
import { Medusa } from '../objects/Medusa.js';
import { Minotaur } from '../objects/Minotaur.js';
import { Kerberos } from '../objects/Kerberos.js';
import { Hades } from '../objects/Hades.js';
import { HADES_TIP } from '../art/hades.js';
import { Tower } from '../objects/Tower.js';
import { Barracks, nearestPointOnPath } from '../objects/Barracks.js';
import { Projectile } from '../objects/Projectile.js';
import { Hero } from '../objects/Hero.js';
import { TowerMenu } from '../ui/TowerMenu.js';
import { createUnitTextures } from '../art/units.js';
import { createBuildingTextures } from '../art/buildings.js';
import { createMap1Background } from '../art/map1Background.js';
import { createMap2Background } from '../art/map2Background.js';
import { createMap3Background } from '../art/map3Background.js';
import { createMap4Background } from '../art/map4Background.js';
import { createEffectTextures, particles, decal, ringBurst, arcTween } from '../art/effects.js';
import { createItemTextures, gearIconKey, potionIconKey, trophyIconKey } from '../art/items.js';
import { stoneCrumble } from '../art/stone.js';
import { sfx, playAmbient, stopAmbient, clickSounds, toggleMuted, isMuted } from '../audio/sound.js';
import { getSetting } from '../data/settings.js';
import { Settings } from '../ui/Settings.js';

const FONT = 'Georgia, serif';
// Die Karten: Daten, Wellen und Landschaft
export const MAPS = {
  map1: { number: 1, data: MAP1, waves: WAVES_MAP1, background: createMap1Background },
  map2: { number: 2, data: MAP2, waves: WAVES_MAP2, background: createMap2Background },
  map3: { number: 3, data: MAP3, waves: WAVES_MAP3, background: createMap3Background },
  map4: { number: 4, data: MAP4, waves: WAVES_MAP4, background: createMap4Background },
};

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
    // data.resume: gespeicherter Spielstand (Weiterspielen), sonst ein neues Spiel
    // data.campaign: die nächste Karte nach einer geschafften (Held mit Stufe und Items kommt mit)
    const resume = data && data.resume;
    const campaign = !resume && data && data.campaign;
    this.heroId = (resume && resume.heroId) || (campaign && campaign.heroId) || (data && data.heroId) || 'herkules';
    this.godId = (resume && resume.godId) || (data && data.godId) || 'zeus';
    this.god = GODS[this.godId];
    // Welche Karte: aus dem Spielstand, vom Startbildschirm oder zum Testen ?map=2
    const testMap = new URLSearchParams(window.location.search).get('map');
    this.mapId = (resume && MAPS[resume.map] && resume.map) || (data && data.mapId) || (MAPS[`map${testMap}`] ? `map${testMap}` : 'map1');
    const mapDef = MAPS[this.mapId];
    this.map = mapDef.data;
    // Karten mit zwei Wegen (ab Karte 3): die Gegner kommen abwechselnd auf beiden
    this.paths = this.map.paths || [this.map.path];
    this.spawnSide = 0;
    this.mapNumber = mapDef.number; // welche Karte (für Items, die erst ab einer Karte zu haben sind)
    this.waves = mapDef.waves;
    // Testlink (auch online, für den Nutzer zum Ausprobieren): ?medusa holt Medusa auf Karte 1 (Vorbote in Welle 5, Boss in Welle 10 statt des Krebses)
    this.testMedusa = new URLSearchParams(window.location.search).has('medusa');
    if (this.testMedusa) {
      this.waves = this.waves.map((wave) => wave.map((g) => (g.type === 'crab' ? { ...g, type: 'medusa' } : { ...g })));
      this.waves[4].unshift({ event: 'medusaOmen', count: 1, gap: 2500 });
    }
    // Schwierigkeit: auf dem Startbildschirm oder der Landkarte gewählt; zum Testen auch ?diff=easy|normal|hard.
    // Sie gilt auch beim Weiterspielen (Entscheid D2: Wird es zu schwer, muss man nicht neu anfangen).
    const testDiff = import.meta.env.DEV && new URLSearchParams(window.location.search).get('diff');
    this.difficultyId = DIFFICULTIES[testDiff] ? testDiff : loadDifficulty();
    this.diff = DIFFICULTIES[this.difficultyId];
    // Nur zum Messen der Balance: &dv=Leben,Schaden,Anzahl,Abstand,Wachstum ersetzt die Werte der Stufe
    const dv = import.meta.env.DEV && new URLSearchParams(window.location.search).get('dv');
    if (dv) {
      const [health, damage, count, gap, growth] = dv.split(',').map(Number);
      this.diff = { ...this.diff, health, damage, count, gap, growth };
    }
    // Sterne der schon geschafften Karten (für die Landkarte)
    this.stars = { ...((resume && resume.stars) || (campaign && campaign.stars) || {}) };

    this.gold = this.map.startGold;
    // Testlink: ?gold=1000 gibt mehr Startgold
    const testGold = Number(new URLSearchParams(window.location.search).get('gold'));
    if (testGold) this.gold = testGold;
    this.lives = this.map.startLives;
    this.waveIndex = 0; // wie viele Wellen schon gestartet wurden
    // Testlink: ?startwave=10 beginnt direkt vor dieser Welle
    const testStart = Number(new URLSearchParams(window.location.search).get('startwave'));
    if (testStart > 1) this.waveIndex = Math.min(this.waves.length, testStart) - 1;
    // Testläufe speichern nicht (sonst wäre der echte Spielstand weg)
    const q = new URLSearchParams(window.location.search);
    this.testRun = this.testMedusa || testStart > 1 || !!testGold || q.has('trophy') || q.has('landkarte') || q.has('tutorial') || !!testMap;
    this.spawnQueue = []; // Gegner, die in der aktuellen Welle noch kommen
    this.spawnTimer = 0;
    this.state = 'playing'; // 'playing', 'won' oder 'lost'
    this.phase = 'build'; // 'build' oder 'wave'
    this.paused = false;
    this.guideHold = false; // Einführung: Das Spiel wartet, bis der Spieler den Schritt gemacht hat
    this.isNewGame = !resume && !campaign;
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
    this.trojanHorses = []; // Trojanische Pferde auf dem Weg
    this.caltropZones = []; // Fussangeln am Boden
    this.seenTypes = new Set(); // welche Gegnerarten schon aufgetaucht sind (für die Hinweise)
    this.fallen = []; // die zuletzt besiegten Gegner (Hades lässt sie als Schatten wieder aufstehen)
    this.endingHold = 0; // nach dem Sieg über Hades: so lange noch das Ende ansehen, bevor das Siegbild kommt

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
    // Testlink: ?trophy gibt dem Helden alle Belohnungen von Bossen (Medusenhaupt, Horn des Minotaurus)
    if (new URLSearchParams(window.location.search).has('trophy')) this.hero.trophies.push(...TROPHY_ORDER);
    this.createInventory();
    this.help = new Help(this); // Knopf «?» oben rechts
    this.createSoundButton(); // Lautsprecher daneben (Taste M)
    this.settings = new Settings(this, { x: 1188, y: 22, inGame: true }); // Zahnrad daneben
    clickSounds(this);
    playAmbient(this.mapId); // leise Umgebung: Meer, Wind, Labyrinth, Unterwelt
    this.events.once('shutdown', () => stopAmbient());
    this.updateHud();

    this.input.on('pointerdown', (pointer, over) => this.onPointerDown(pointer, over));

    if (resume) {
      this.restoreSave(resume);
      this.announce(`Weiter geht's: ${this.waveIndex} von ${this.waves.length} Wellen geschafft. Bauphase!`);
    } else if (campaign) {
      this.applyCampaign(campaign);
      if (!this.testRun) saveGame(this); // «Weiterspielen» führt jetzt auf diese Karte
      this.announce(`${this.map.name}: ${HEROES[this.heroId].name} ist da, mit Stufe ${this.hero.level} und allen Items. Bauphase!`);
    } else {
      if (!this.testRun) clearSave(); // ein neues Spiel ersetzt den alten Spielstand
      this.announce('Bauphase: Baue Türme, dann starte die erste Welle');
    }
    // Hermes: Einführung beim ersten Spiel und Tipps beim ersten Mal
    this.guide = new Guide(this);
    if (campaign) this.guide?.on('newMap');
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
        this.guide?.on('heroCommand');
        return;
      }
      this.floatText(hero.x, hero.y - 40, 'Flieger erreicht er nicht', '#ff8a7a');
    }
    const cx = Phaser.Math.Clamp(x, 20, 1260);
    const cy = Phaser.Math.Clamp(y, 60, 640);
    hero.orderMove(cx, cy);
    this.clickMarker(cx, cy, 0x7dff7a);
    this.guide?.on('heroCommand');
  }

  // ---------- Karte ----------

  // Landschaft, Weg, Bäume, Häuser und Stadttor (Pixel-Kunst aus art/)
  drawMap() {
    createUnitTextures(this);
    createBuildingTextures(this);
    createEffectTextures(this);
    createItemTextures(this);
    MAPS[this.mapId].background(this, this.map);
    if (this.map.hadesThrone) this.createHadesThrone();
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
      // Steinkreis (Pixel-Bild); hell, wenn die Maus darüber ist
      const circle = this.add.image(spot.x, spot.y + 2, 'build-spot').setDepth(1.5);
      circle.setInteractive({
        hitArea: new Phaser.Geom.Ellipse(circle.width / 2, circle.height / 2 - 2, 58, 40),
        hitAreaCallback: Phaser.Geom.Ellipse.Contains,
        useHandCursor: true,
      });
      circle.setData('keepMenu', true);
      const entry = { spot, circle, tower: null };
      this.spotCircles.push(entry);

      circle.on('pointerover', () => {
        if (!entry.tower && this.phase === 'build') circle.setTint(0xfff3b0);
      });
      circle.on('pointerout', () => circle.clearTint());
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
      sfx('nope');
      return;
    }

    this.gold -= cost;
    sfx('build');
    const tower =
      def.kind === 'barracks'
        ? new Barracks(this, type, def, spot.x, spot.y, this.nearestOnPaths(spot.x, spot.y).path)
        : new Tower(this, type, def, spot.x, spot.y);
    entry.tower = tower;
    this.dustPuff(spot.x, spot.y + 8);
    circle.disableInteractive();
    circle.clearTint();
    this.towers.push(tower);
    this.guide?.on('build', type);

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
      sfx('nope');
      return;
    }
    this.gold -= cost;
    tower.upgrade();
    sfx('upgrade');
    // Was die neue Stufe kann (z. B. «2 Pfeile auf einmal!»)
    const perk = tower.stats.perk;
    this.floatText(tower.x, tower.y - 40, perk ? `Stufe ${tower.level + 1}: ${perk}` : 'Stufe ' + (tower.level + 1), '#e9c25a');
    this.updateHud();
  }

  sell(entry) {
    const tower = entry.tower;
    this.gold += tower.sellValue;
    sfx('sell');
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
    const p = this.nearestOnPaths(x, y);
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

  // ---------- Spielstand laden ----------

  // Stellt einen gespeicherten Spielstand wieder her (Beginn der Bauphase nach der letzten geschafften Welle)
  restoreSave(save) {
    // Türme bauen und ausbauen, ohne Gold abzuziehen
    this.gold = Number.MAX_SAFE_INTEGER;
    for (const t of save.towers) {
      const entry = this.spotCircles[t.spot];
      if (!entry || !TOWERS[t.type]) continue;
      this.build(entry, t.type);
      const tower = entry.tower;
      while (tower.level < t.level && tower.canUpgrade) tower.upgrade();
      tower.spent = t.spent;
      if (t.rally && tower.setRally) tower.setRally(t.rally);
    }
    this.gold = save.gold;
    this.lives = save.lives;
    this.waveIndex = save.waveIndex;
    this.hero.trophies = [...(save.hero.trophies || [])];
    this.godCooldowns = save.godCooldowns || [0, 0];
    this.seenTypes = new Set(save.seenTypes || []);

    // Der Held mit Stufe, Erfahrung, Fähigkeiten und Items
    const h = this.hero;
    Object.assign(h, {
      level: save.hero.level,
      xp: save.hero.xp,
      skillPoints: save.hero.skillPoints,
      ranks: save.hero.ranks,
      abilityCooldowns: save.hero.abilityCooldowns,
      gear: save.hero.gear,
      chest: save.hero.chest,
      potions: save.hero.potions,
    });
    h.health = h.maxHealth;
    this.updateHeroPanel();
    this.updateGodPanel();
    this.updateInventory();
    this.updateHud();
  }

  // Neue Karte nach einer geschafften: Der Held bringt Stufe, Fähigkeiten, Items und Trophäen mit.
  // Gold, Leben und Türme beginnen neu (Entscheid G1), die Abklingzeiten sind bereit.
  applyCampaign(c) {
    const h = this.hero;
    const p = c.hero;
    Object.assign(h, {
      level: p.level,
      xp: p.xp,
      skillPoints: p.skillPoints,
      ranks: [...p.ranks],
      gear: [...p.gear],
      chest: [...p.chest],
      potions: p.potions.map((x) => (x ? { ...x } : x)),
      trophies: [...(p.trophies || [])],
    });
    h.health = h.maxHealth;
    this.seenTypes = new Set(c.seenTypes || []);
    this.updateHeroPanel();
    this.updateInventory();
    this.updateHud();
  }

  // ---------- Anzeige oben, Wellen-Knopf ----------

  createHud() {
    this.add.rectangle(0, 0, 1280, 44, 0x14100d, 0.75).setOrigin(0, 0).setDepth(40);
    this.hudText = this.add
      .text(16, 10, '', { fontFamily: FONT, fontSize: '22px', color: '#f4e9dc' })
      .setDepth(41);
    this.hintText = this.add
      .text(1166, 13, '', { fontFamily: FONT, fontSize: '15px', color: '#e9c25a' })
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
    const hud = `Gold: ${this.gold}     Leben: ${this.lives}     Welle: ${this.waveIndex} / ${this.waves.length}     ${this.diff.name}`;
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
    if (this.state !== 'playing' || (this.settings && this.settings.isOpen)) return;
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

  // Lautsprecher-Knopf oben rechts neben «?» (Wahl L1): Klick oder Taste M schaltet alle Töne aus und an
  createSoundButton() {
    const x = 1222;
    const y = 22;
    this.soundButton = this.add.circle(x, y, 15, 0x2b1e15).setStrokeStyle(2, 0xe9c25a).setDepth(42).setInteractive({ useHandCursor: true });
    this.soundIcon = this.add.graphics().setDepth(43);
    const draw = () => {
      const g = this.soundIcon.clear();
      const off = isMuted();
      g.fillStyle(off ? 0x8a7a68 : 0xf4e9dc);
      g.fillRect(x - 8, y - 3, 4, 6); // Lautsprecher
      g.fillTriangle(x - 5, y, x + 1, y - 7, x + 1, y + 7);
      if (off) {
        g.lineStyle(2, 0xe0563b);
        g.lineBetween(x + 3, y - 4, x + 9, y + 4);
        g.lineBetween(x + 9, y - 4, x + 3, y + 4);
      } else {
        g.lineStyle(2, 0xf4e9dc);
        g.beginPath();
        g.arc(x + 1, y, 5, -0.8, 0.8);
        g.strokePath();
        g.beginPath();
        g.arc(x + 1, y, 9, -0.8, 0.8);
        g.strokePath();
      }
    };
    draw();
    this.drawSoundIcon = draw; // auch die Einstellungen schalten den Ton
    const toggle = () => {
      const off = toggleMuted();
      draw();
      if (!off) sfx('click');
      this.floatText(x - 40, 56, off ? 'Ton aus' : 'Ton an', '#e9c25a');
    };
    this.soundButton.on('pointerover', () => this.soundButton.setFillStyle(0x4a3220));
    this.soundButton.on('pointerout', () => this.soundButton.setFillStyle(0x2b1e15));
    this.leftClick(this.soundButton, toggle);
    this.input.keyboard.on('keydown-M', toggle);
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
      if (hero.useAbility(index, p.worldX, p.worldY)) this.guide?.on('heroAbility', index);
      else this.guide?.on('abilityFail', index);
      this.updateHeroPanel();
      return;
    }
    if (hero.dead) return;
    if (hero.abilityCooldowns[index] > 0) {
      this.floatText(hero.x, hero.y - 40, 'Noch nicht bereit', '#ff8a7a');
      sfx('nope');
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
    this.guide?.on('aimStart', kind);
  }

  // Linksklick beim Zielen: Fähigkeit, Götterkraft oder Trank auslösen
  castAimed(x, y) {
    const { kind, index } = this.aiming;
    let used = false;
    if (kind === 'hero') used = this.hero.useAbility(index, x, y);
    else if (kind === 'god') used = this.useGodPower(index, x, y);
    else if (this.hero.potions[index] && this.hero.potions[index].id === 'caltrops') used = this.throwCaltrops(index, x, y);
    else if (this.hero.potions[index] && this.hero.potions[index].id === 'aiolos') used = this.blowAiolos(index, x, y);
    else if (this.hero.potions[index] && this.hero.potions[index].id === 'trojan') used = this.placeTrojanHorse(index, x, y);
    else used = this.throwFire(index, x, y);
    if (used && kind === 'hero') this.guide?.on('heroAbility', index);
    if (used && kind === 'god') this.guide?.on('godPower', index);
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
      return !this.hero.dead && this.phase === 'wave' && p && (p.id === 'fire' || p.id === 'caltrops' || p.id === 'aiolos' || p.id === 'trojan');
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
      if (power.target === 'path') ({ x: tx, y: ty } = this.nearestOnPaths(tx, ty));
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
    // Fächer vor dem Helden (Schlauch des Aiolos)
    if (ab.target === 'cone') {
      const dir = Math.atan2(dy, dx);
      const half = Phaser.Math.DegToRad(ab.angle / 2);
      g.fillStyle(0xbfe6ff, 0.18).slice(hero.x, hero.y, range, dir - half, dir + half, false).fillPath();
      g.lineStyle(2, 0xbfe6ff, 0.9).slice(hero.x, hero.y, range, dir - half, dir + half, false).strokePath();
      return;
    }
    if (ab.target === 'line') {
      const ex = hero.x + (dx / d) * ab.length;
      const ey = hero.y + (dy / d) * ab.length;
      g.lineStyle(ab.width, 0xe9c25a, 0.35).lineBetween(hero.x, hero.y, ex, ey);
      return;
    }
    // Zielpunkt höchstens so weit wie die Reichweite
    const k = Math.min(1, range / d);
    let tx = hero.x + dx * k;
    let ty = hero.y + dy * k;
    // Das Trojanische Pferd steht immer auf dem Weg
    if (ab === POTIONS.trojan) ({ x: tx, y: ty } = this.nearestOnPaths(tx, ty));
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
    this.invBack = this.add.rectangle(355, 620, 254, 42, 0x14100d, 0.85).setStrokeStyle(2, 0x3e2f24).setDepth(40);
    const makeSlot = (x, onClick) => {
      const rect = this.add
        .rectangle(x, 620, 34, 34, 0x2a2017)
        .setStrokeStyle(2, 0x4a3a2c)
        .setInteractive({ useHandCursor: true })
        .setDepth(41);
      const icon = this.add.image(x, 620, potionIconKey('nectar')).setDepth(42).setVisible(false);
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
      if ((this.help && this.help.isOpen) || (this.settings && this.settings.isOpen)) return;
      if (this.shop.isOpen) this.shop.close();
      else this.openShop();
    });
    this.input.keyboard.on('keydown-ONE', () => this.usePotion(0));
    this.input.keyboard.on('keydown-TWO', () => this.usePotion(1));

    // Fächer für Belohnungen von Bossen (Medusenhaupt Taste R, Horn des Minotaurus Taste G, Halsband des Kerberos Taste Z),
    // erscheinen erst, wenn man sie hat
    const useTrophy = { medusaHead: () => this.useMedusaHead(), minotaurHorn: () => this.useMinotaurHorn(), kerberosCollar: () => this.useKerberosCollar() };
    this.trophySlots = {};
    for (const id of TROPHY_ORDER) {
      const slot = makeSlot(500, useTrophy[id]);
      slot.key = this.add
        .text(485, 605, TROPHIES[id].key, { fontFamily: FONT, fontSize: '11px', color: TROPHIES[id].color })
        .setDepth(43);
      this.trophySlots[id] = slot;
      this.input.keyboard.on(`keydown-${TROPHIES[id].key}`, useTrophy[id]);
    }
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
    sfx('page');
  }

  // Fächer neu zeichnen (nach Kauf, Verkauf oder Trank)
  updateInventory() {
    const hero = this.hero;
    hero.gear.forEach((g, i) => {
      const slot = this.gearSlots[i];
      if (g) slot.icon.setTexture(gearIconKey(g.id, g.rarity));
      slot.icon.setVisible(!!g);
      slot.rect.setStrokeStyle(g && g.rarity === 3 ? 3 : 2, g ? RARITIES[g.rarity].color : 0x4a3a2c);
    });
    hero.potions.forEach((p, i) => {
      const slot = this.potionSlots[i];
      if (p) slot.icon.setTexture(potionIconKey(p.id));
      slot.icon.setVisible(!!p);
      slot.count.setText(p && p.count > 1 ? `${p.count}` : '');
      const aimingHere = this.aiming && this.aiming.kind === 'item' && this.aiming.index === i;
      slot.rect.setStrokeStyle(2, aimingHere ? 0xffffff : p ? 0x5b9bd8 : 0x4a3a2c);
    });
    // Belohnungs-Fächer: nur sichtbar, wenn man sie hat (nebeneinander); blass, wenn in dieser Welle schon benutzt
    const owned = TROPHY_ORDER.filter((id) => hero.trophies.includes(id));
    for (const id of TROPHY_ORDER) {
      const ts = this.trophySlots[id];
      const k = owned.indexOf(id);
      for (const part of [ts.rect, ts.icon, ts.key]) part.setVisible(k >= 0);
      if (k < 0) continue;
      const x = 500 + k * 40;
      ts.rect.setX(x);
      ts.icon.setX(x);
      ts.key.setX(x - 15);
      const used = { medusaHead: hero.headUsed, minotaurHorn: hero.hornUsed, kerberosCollar: hero.collarUsed }[id];
      ts.icon.setTexture(trophyIconKey(id)).setAlpha(used ? 0.35 : 1);
      ts.rect.setStrokeStyle(2, used ? 0x4a3a2c : TROPHIES[id].ring);
    }
    this.invBack.setSize(254 + 46 * owned.length, 42).setPosition(355 + 23 * owned.length, 620);
    this.invBack.setOrigin(0.5);
    const build = this.phase === 'build' && this.state === 'playing';
    this.shopButton.setVisible(build);
    this.shopButtonText.setVisible(build);
    if (this.shop.isOpen) this.shop.refresh();
  }

  // ----- Kaufen und Verkaufen (vom Händler-Fenster aufgerufen) -----

  pay(cost) {
    if (this.gold < cost) {
      this.floatText(640, 560, 'Nicht genug Gold', '#ff8a7a');
      sfx('nope');
      return false;
    }
    this.gold -= cost;
    sfx('buy');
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
    sfx('upgrade');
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
    sfx('coin');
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
        sfx('potion');
        break;
      case 'hermes':
        hero.hermesTimer = def.duration;
        sfx('potion');
        sfx('gust', { vol: 0.5 });
        this.floatText(hero.x, hero.y - 40, 'Schnell wie Hermes!', '#9fc8ff');
        this.consumePotion(slot);
        break;
      case 'fire':
      case 'caltrops':
      case 'aiolos':
      case 'trojan':
        this.startAiming('item', slot);
        break;
      case 'artemis':
        this.useArtemis(slot);
        break;
      case 'pomegranate':
        hero.pomTimer = def.duration;
        sfx('potion');
        this.burst(hero.x, hero.y, 40, 0xe0203a);
        this.floatText(hero.x, hero.y - 40, 'Granatapfel!', '#ff6a7a');
        this.consumePotion(slot);
        break;
    }
  }

  // Schlauch des Aiolos: ein Windstoss Richtung Maus bläst alle Gegner im Fächer den Weg zurück
  blowAiolos(slot, tx, ty) {
    const hero = this.hero;
    const p = hero.potions[slot];
    if (!p || p.id !== 'aiolos' || hero.dead) return false;
    const def = POTIONS.aiolos;
    const dir = Math.atan2(ty - hero.y, tx - hero.x);
    const half = Phaser.Math.DegToRad(def.angle / 2);
    this.consumePotion(slot);
    let hit = 0;
    for (const e of this.enemies) {
      if (!e.targetable) continue;
      const d = Math.hypot(e.x - hero.x, e.y - hero.y);
      if (d > def.castRange + e.stats.size / 2) continue;
      const diff = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(e.y - hero.y, e.x - hero.x) - dir));
      if (d > 20 && diff > half) continue;
      e.pushBack(def.push);
      hit++;
    }
    // Windstösse: helle Schwaden und Streifen, die in den Fächer fliegen
    const deg = Phaser.Math.RadToDeg(dir);
    particles(this, hero.x, hero.y - 14, {
      texture: 'fx-smoke', count: 26, speed: [260, 520], angle: [deg - def.angle / 2, deg + def.angle / 2], life: 520,
      tint: [0xffffff, 0xdff2ff, 0xbfe6ff], scale: [1.2, 3.2], alpha: [0.7, 0],
    });
    particles(this, hero.x, hero.y - 14, {
      count: 18, speed: [380, 640], angle: [deg - def.angle / 2, deg + def.angle / 2], life: 380,
      tint: [0xffffff, 0xbfe6ff], scale: [1.4, 0.2],
    });
    this.cameras.main.shake(120, 0.003);
    sfx('gust');
    this.floatText(hero.x, hero.y - 50, 'Aiolos!', '#bfe6ff');
    if (import.meta.env.DEV) console.log(`[item] Aiolos bläst ${hit} Gegner zurück`);
    return true;
  }

  // Pfeile der Artemis: alle Türme schiessen eine Weile doppelt so schnell, Netze fallen ab
  useArtemis(slot) {
    const def = POTIONS.artemis;
    this.consumePotion(slot);
    let n = 0;
    for (const t of this.towers) {
      if (typeof t.artemis !== 'function') continue;
      t.artemis(def.duration, def.speed);
      particles(this, t.x, t.y - 40, { count: 10, speed: [30, 90], angle: [200, 340], life: 600, tint: [0xffffff, 0xcfe4ff, 0xe9e2ff] });
      n++;
    }
    this.floatText(this.hero.x, this.hero.y - 50, 'Pfeile der Artemis!', '#cfe4ff');
    sfx('potion');
    for (let i = 0; i < 3; i++) this.time.delayedCall(150 + i * 110, () => sfx('arrow', { vol: 2 }));
    if (import.meta.env.DEV) console.log(`[item] Artemis: ${n} Türme schneller`);
  }

  // Dreizack des Poseidon, legendär: eine Flutwelle rollt vom Helden zum Ziel und spült Gegner zurück
  floodWave(hero, tx, ty) {
    const f = GEAR.trident.flood;
    const dir = Math.atan2(ty - hero.y, tx - hero.x);
    const cos = Math.cos(dir);
    const sin = Math.sin(dir);
    for (const e of this.enemies) {
      if (!e.targetable) continue;
      const rx = e.x - hero.x;
      const ry = e.y - hero.y;
      const along = rx * cos + ry * sin;
      const side = Math.abs(-rx * sin + ry * cos);
      if (along < -10 || along > f.length || side > f.width / 2 + e.stats.size / 2) continue;
      e.takeDamage(hero.damage * f.damage, 'physical', 'hero');
      e.pushBack(f.push);
    }
    for (let i = 1; i <= 5; i++) {
      const d = (f.length * i) / 5;
      this.time.delayedCall(i * 40, () => {
        particles(this, hero.x + cos * d, hero.y + sin * d - 6, {
          count: 8, speed: [40, 120], angle: [200, 340], gravity: 260, life: 450,
          tint: [0x3d8bfd, 0x5ac8ff, 0xbfe6ff, 0xffffff], scale: [1.6, 0.4],
        });
      });
    }
    this.floatText(hero.x, hero.y - 50, 'Flutwelle!', '#5ac8ff');
    sfx('splash', { vol: 2.5 });
    if (import.meta.env.DEV) console.log('[item] Flutwelle');
  }

  // Blitzring des Zeus: ein grosser Blitzschlag trifft alle Gegner rund um das Ziel
  // (legendär: sie sind kurz gelähmt). Trifft er den unsichtbaren Hades, wird er wieder sichtbar.
  ringBolt(hero, target, factor) {
    const def = GEAR.zeusRing;
    const x = target.x;
    const y = target.y;
    let n = 0;
    for (const e of this.enemies) {
      if (!e.targetable || Math.hypot(e.x - x, e.y - y) > def.radius + e.stats.size / 2) continue;
      if (e.hidden && typeof e.reveal === 'function') {
        e.reveal();
        this.floatText(e.x, e.drawY - 50, 'Vom Blitz enthüllt!', '#fff6c8');
        if (!this.ringRevealTip) {
          this.ringRevealTip = true;
          this.announce('Der Blitzring hat Hades enthüllt: Jetzt treffen ihn die Türme wieder!');
        }
      }
      e.takeDamage(hero.damage * factor, 'magic', 'hero');
      if (hero.hasLegendary('zeusRing') && !e.stats.boss) e.stun(def.stun);
      n++;
    }
    // Pixel-Blitz vom Himmel, kleiner als Zeus' eigener Blitz und ohne Bildschirm-Blitz
    const bolt = this.add.image(x, y, `fx-bolt-${Phaser.Math.Between(0, 2)}`).setOrigin(0.5, 1).setDepth(48);
    bolt.setScale(0.75, Math.max(0.3, (y - 30) / bolt.height));
    this.tweens.add({ targets: bolt, alpha: { from: 1, to: 0.3 }, duration: 50, yoyo: true, repeat: 1 });
    this.tweens.add({ targets: bolt, alpha: 0, delay: 200, duration: 160, onComplete: () => bolt.destroy() });
    decal(this, x, y + 3, 'fx-scorch', { scale: def.radius / 72, life: 1800 });
    particles(this, x, y, { count: 18, speed: [60, 200], life: 420, tint: [0xfff6c8, 0xffffff, 0x8fd3ff] });
    this.burst(x, y, def.radius, 0xfff6c8);
    this.cameras.main.shake(90, 0.003);
    sfx('ring');
    if (import.meta.env.DEV) console.log(`[item] Blitzring trifft ${n} Gegner`);
  }

  // Trojanisches Pferd: steht auf dem Weg; die Gegner davor staunen, dann springen Krieger heraus
  placeTrojanHorse(slot, tx, ty) {
    const hero = this.hero;
    const p = hero.potions[slot];
    if (!p || p.id !== 'trojan' || hero.dead) return false;
    const def = POTIONS.trojan;
    const d = Math.hypot(tx - hero.x, ty - hero.y);
    const k = Math.min(1, def.castRange / (d || 1));
    const spot = this.nearestOnPaths(hero.x + (tx - hero.x) * k, hero.y + (ty - hero.y) * k);
    this.consumePotion(slot);
    // Das Pferd rollt von oben herein und setzt mit einer Staubwolke auf
    const horse = this.add.image(spot.x, spot.y - 120, 'fx-trojan').setOrigin(0.5, 0.9).setDepth(11).setAlpha(0);
    this.tweens.add({
      targets: horse,
      y: spot.y,
      alpha: 1,
      duration: 380,
      ease: 'Bounce.easeOut',
      onComplete: () => {
        sfx('knock');
        particles(this, spot.x, spot.y, {
          texture: 'fx-smoke', count: 14, speed: [30, 90], life: 600, tint: [0xc9b08a, 0xa08a6a], scale: [1, 1.8], alpha: [0.7, 0], depth: 14,
        });
      },
    });
    const ring = this.add.ellipse(spot.x, spot.y, def.radius * 2, def.radius * 1.5).setStrokeStyle(2, 0xe9c25a, 0.5).setDepth(3);
    this.trojanHorses.push({ x: spot.x, y: spot.y, def, timer: def.wonder, horse, ring, band: null, said: false });
    this.floatText(spot.x, spot.y - 70, 'Ein Geschenk?', '#e9c25a');
    if (import.meta.env.DEV) console.log(`[item] Trojanisches Pferd bei ${Math.round(spot.x)},${Math.round(spot.y)}`);
    return true;
  }

  updateTrojanHorses(delta) {
    this.trojanHorses = this.trojanHorses.filter((h) => {
      if (!h.band) {
        h.timer -= delta;
        let staring = 0;
        for (const e of this.enemies) {
          if (!e.targetable || e.stats.boss || e.stats.ghost) continue;
          if (Math.hypot(e.x - h.x, (e.y - h.y) / 0.75) > h.def.radius + e.stats.size / 2) continue;
          e.stun(250, 'wonder');
          staring++;
        }
        if (staring > 0 && !h.said) {
          h.said = true;
          this.floatText(h.x + 30, h.y - 54, 'Ooh!', '#ffffff');
        }
        h.ring.setAlpha(0.5 + 0.3 * Math.sin(h.timer / 120));
        if (h.timer <= 0) this.openTrojanHorse(h);
        return true;
      }
      if (!h.band.done) return true;
      // Die Krieger sind fertig: das Pferd verblasst
      this.tweens.add({ targets: h.horse, alpha: 0, duration: 500, onComplete: () => h.horse.destroy() });
      return false;
    });
  }

  openTrojanHorse(h) {
    h.ring.destroy();
    h.horse.setTexture('fx-trojan-open');
    const band = new WarBand(this, { ...h.def, hoplites: true }, { x: h.x, y: h.y });
    this.warBands.push(band);
    h.band = band;
    particles(this, h.x, h.y - 20, {
      texture: 'fx-smoke', count: 16, speed: [40, 120], life: 600, tint: [0xc9b08a, 0xe8d8b8], scale: [1, 2], alpha: [0.8, 0], depth: 30,
    });
    particles(this, h.x, h.y - 24, { count: 14, speed: [60, 160], tint: [0xe9c25a, 0xfff4b0], life: 500 });
    this.cameras.main.shake(120, 0.004);
    sfx('horse');
    this.floatText(h.x, h.y - 80, 'Überraschung!', '#e9c25a');
    if (import.meta.env.DEV) console.log('[item] Krieger springen aus dem Pferd');
  }

  // Leier des Orpheus: eine kleine goldene Note steigt über dem Helden auf
  lyreNote(hero) {
    sfx('lyre');
    const note = this.add.image(hero.x + (Math.random() - 0.5) * 24, hero.y - 40, 'fx-note').setDepth(30).setAlpha(0.95);
    this.tweens.add({
      targets: note,
      y: note.y - 34,
      x: note.x + (Math.random() - 0.5) * 20,
      alpha: 0,
      duration: 1100,
      ease: 'Sine.easeOut',
      onComplete: () => note.destroy(),
    });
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

    // Der Topf fliegt im Bogen und dreht sich dabei
    const pot = this.add.image(hero.x, hero.y - 12, 'fx-pot').setDepth(31);
    arcTween(this, pot, hero.x, hero.y - 12, x, y, {
      height: 70,
      duration: 420,
      spin: 540,
      onComplete: () => {
        pot.destroy();
        sfx('fire');
        this.fireZones.push({ x, y, def, timer: def.duration, tick: 0, gfx: this.makeFireZone(x, y, def.radius) });
        this.burst(x, y, def.radius, 0xffa040);
        particles(this, x, y, { texture: 'fx-pebble', count: 10, speed: [60, 160], gravity: 300, life: 500, tint: 0xa0522d });
      },
    });
    return true;
  }

  // Fussangeln: ein Säckchen fliegt zur Stelle, dann liegen dort Eisenspitzen
  throwCaltrops(slot, tx, ty) {
    const hero = this.hero;
    const p = hero.potions[slot];
    if (!p || p.id !== 'caltrops' || hero.dead) return false;
    const def = POTIONS.caltrops;
    const d = Math.hypot(tx - hero.x, ty - hero.y);
    const k = Math.min(1, def.castRange / (d || 1));
    const x = hero.x + (tx - hero.x) * k;
    const y = hero.y + (ty - hero.y) * k;
    this.consumePotion(slot);
    const bag = this.add.image(hero.x, hero.y - 12, 'fx-caltrop').setDepth(31);
    arcTween(this, bag, hero.x, hero.y - 12, x, y, {
      height: 60,
      duration: 380,
      spin: 360,
      onComplete: () => {
        bag.destroy();
        sfx('caltrops');
        // die Spitzen verteilen sich auf dem Boden
        const spikes = [];
        const count = Math.round(def.radius / 4);
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * def.radius * 0.9;
          const s = this.add.image(x, y, 'fx-caltrop').setDepth(2).setAngle(Math.random() * 360).setScale(0.7 + Math.random() * 0.3);
          this.tweens.add({ targets: s, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.75, duration: 200 + Math.random() * 150, ease: 'Quad.easeOut' });
          spikes.push(s);
        }
        this.caltropZones.push({ x, y, def, timer: def.duration, tick: 0, spikes });
        particles(this, x, y, { texture: 'fx-pebble', count: 8, speed: [40, 110], gravity: 300, life: 400, tint: 0x9aa4b4 });
      },
    });
    return true;
  }

  updateCaltropZones(delta) {
    this.caltropZones = this.caltropZones.filter((z) => {
      z.timer -= delta;
      if (z.timer <= 0) {
        this.tweens.add({ targets: z.spikes, alpha: 0, duration: 400, onComplete: () => z.spikes.forEach((s) => s.destroy()) });
        return false;
      }
      z.tick -= delta;
      for (const e of this.enemies) {
        if (!e.targetable || e.flying || Math.hypot(e.x - z.x, (e.y - z.y) / 0.75) > z.def.radius + e.stats.size / 2) continue;
        e.slow(300, z.def.slow);
        if (z.tick <= 0) e.takeDamage(z.def.damage, 'physical');
      }
      if (z.tick <= 0) z.tick = 500;
      return true;
    });
  }

  // Brennender Boden: Brandfleck, flackernde Flammen und aufsteigende Glut
  makeFireZone(x, y, radius) {
    const group = this.add.container(x, y).setDepth(8);
    group.add(this.add.image(0, 0, 'fx-scorch').setScale(radius / 36));
    const count = Math.round(radius / 9);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const r = Math.sqrt(Math.random()) * radius * 0.85;
      const flame = this.add.image(Math.cos(a) * r, Math.sin(a) * r, `fx-flame-${i % 2}`).setOrigin(0.5, 1);
      flame.setScale(0.9 + Math.random() * 0.5);
      group.add(flame);
      // Flackern: Bild wechseln und leicht strecken
      this.time.addEvent({
        delay: 110 + Math.random() * 60,
        loop: true,
        callback: () => {
          if (!flame.active) return;
          flame.setTexture(flame.texture.key === 'fx-flame-0' ? 'fx-flame-1' : 'fx-flame-0');
          flame.setScale(flame.scaleX, flame.scaleX * (0.85 + Math.random() * 0.35));
        },
      });
    }
    const embers = this.add
      .particles(x, y, 'fx-spark', {
        x: { min: -radius * 0.8, max: radius * 0.8 },
        y: { min: -radius * 0.5, max: radius * 0.5 },
        speedY: { min: -70, max: -30 },
        speedX: { min: -10, max: 10 },
        lifespan: 700,
        scale: { start: 0.7, end: 0 },
        tint: [0xff8a1f, 0xffd060, 0xff4a1f],
        frequency: 60,
      })
      .setDepth(27);
    return { group, embers };
  }

  // Feuer ausgehen lassen: Flammen verblassen, Glut hört auf
  endFireZone(z) {
    z.gfx.embers.stop();
    this.time.delayedCall(800, () => z.gfx.embers.destroy());
    this.tweens.add({ targets: z.gfx.group, alpha: 0, duration: 300, onComplete: () => z.gfx.group.destroy() });
  }

  updateFireZones(delta, time) {
    this.fireZones = this.fireZones.filter((z) => {
      z.timer -= delta;
      if (z.timer <= 0) {
        this.endFireZone(z);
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
      sfx('nope');
      return;
    }
    if (power.target === 'none') {
      this.stopAiming();
      if (this.useGodPower(index, 0, 0)) this.guide?.on('godPower', index);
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
        sfx('eagle');
        this.announce('Der Adler des Zeus kreist über dem Schlachtfeld!');
        break;
      }
      case 'fear': {
        sfx('fear');
        this.burst(x, y, power.radius, 0x8b1a1a);
        // dunkler Rauch, der nach aussen quillt
        particles(this, x, y, {
          texture: 'fx-smoke',
          count: 26,
          speed: [40, power.radius * 1.4],
          life: 900,
          tint: [0x3a0a0a, 0x5a1010, 0x1c130d],
          scale: [1.4, 2.6],
          alpha: [0.8, 0],
          depth: 28,
        });
        const hit = inArea(power.radius);
        for (const e of hit) e.fear(e.stats.boss ? power.duration / 2 : power.duration);
        this.floatText(x - 30, y - 20, 'Phobos!', '#ff7a5c');
        this.floatText(x + 30, y + 10, 'Deimos!', '#ff7a5c');
        break;
      }
      case 'warriors': {
        const p = this.nearestOnPaths(x, y);
        this.warBands.push(new WarBand(this, power, p));
        sfx('warcry');
        this.burst(p.x, p.y, power.radius + 20, this.god.color);
        // Die Krieger erscheinen in einer Staubwolke mit roten Funken
        particles(this, p.x, p.y + 6, {
          texture: 'fx-smoke',
          count: 18,
          speed: [30, 110],
          life: 700,
          tint: [0xc9b08a, 0xa08a6a],
          scale: [1, 2],
          alpha: [0.7, 0],
          depth: 14,
        });
        particles(this, p.x, p.y, { count: 14, speed: [60, 160], tint: [0xe0563b, 0xffb08a], life: 500 });
        this.floatText(p.x, p.y - 34, 'Für Ares!', '#ff7a5c');
        break;
      }
      case 'wrath': {
        // Violetter Kreis mit Pfauenaugen, der sich langsam dreht, dazu aufsteigende Funken
        const gfx = this.add.image(x, y, 'fx-zone-wrath').setDepth(8).setScale(power.radius / 60);
        this.tweens.add({ targets: gfx, angle: 360, duration: 12000, repeat: -1 });
        const glow = this.add
          .particles(x, y, 'fx-spark', {
            x: { min: -power.radius * 0.8, max: power.radius * 0.8 },
            y: { min: -power.radius * 0.8, max: power.radius * 0.8 },
            speedY: { min: -40, max: -15 },
            lifespan: 900,
            scale: { start: 0.8, end: 0 },
            tint: [0xb36ad8, 0xe0a0ff, 0x2f6fd8],
            frequency: 70,
          })
          .setDepth(27);
        this.curseZones.push({ x, y, power, timer: power.duration, gfx, glow });
        sfx('curse');
        this.burst(x, y, power.radius, 0xb36ad8);
        break;
      }
      case 'cow': {
        sfx('poof');
        this.burst(x, y, power.radius, 0xffffff);
        let moo = 0;
        for (const e of inArea(power.radius)) {
          if (e.stats.boss) {
            e.slow(power.duration, 0.5);
          } else {
            e.turnIntoCow(power.duration);
            // Puff! Eine weisse Wolke bei der Verwandlung
            particles(this, e.x, e.drawY, {
              texture: 'fx-smoke',
              count: 10,
              speed: [20, 70],
              life: 500,
              tint: 0xffffff,
              scale: [1, 1.8],
              alpha: [0.9, 0],
            });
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
        zone.glow.stop();
        this.time.delayedCall(1000, () => zone.glow.destroy());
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
    this.updateCaltropZones(delta);
    this.updateTrojanHorses(delta);
  }

  // Zeus' Blitz: gezackte Linie vom Himmel, Wackeln, Lichtblitz
  lightning(x, y) {
    sfx('thunder');
    // Pixel-Blitz vom oberen Rand bis zum Ziel, kurz zweimal aufflackernd
    const bolt = this.add.image(x, y, `fx-bolt-${Phaser.Math.Between(0, 2)}`).setOrigin(0.5, 1).setDepth(48);
    bolt.setScale(Phaser.Math.FloatBetween(0.9, 1.2), Math.max(0.3, (y - 30) / bolt.height));
    this.tweens.add({ targets: bolt, alpha: { from: 1, to: 0.2 }, duration: 60, yoyo: true, repeat: 1 });
    this.tweens.add({ targets: bolt, alpha: 0, delay: 260, duration: 200, onComplete: () => bolt.destroy() });
    // heller Blitz über dem ganzen Bild (lässt sich in den Einstellungen ausschalten)
    if (getSetting('flashes')) {
      const flash = this.add.rectangle(640, 360, 1280, 720, 0xfff6c8, 0.35).setDepth(47);
      this.tweens.add({ targets: flash, alpha: 0, duration: 250, onComplete: () => flash.destroy() });
    }
    decal(this, x, y + 4, 'fx-scorch', { scale: 1, life: 3000 });
    decal(this, x, y + 2, 'fx-crack', { scale: 0.9, life: 3000 });
    particles(this, x, y, { count: 26, speed: [80, 260], life: 500, tint: [0xf2d35b, 0xffffff, 0x8fd3ff] });
    particles(this, x, y, { texture: 'fx-pebble', count: 8, speed: [60, 150], gravity: 320, life: 600 });
    this.burst(x, y, 70, 0xf2d35b);
    this.cameras.main.shake(180, 0.006);
  }

  spawnEagle(power) {
    const body = this.add.image(640, 60, 'fx-eagle-0').setDepth(34);
    // Schatten auf dem Boden, damit man sieht, dass der Adler hoch fliegt
    const shadow = this.add.ellipse(640, 120, 30, 9, 0x000000, 0.22).setDepth(9);
    particles(this, 640, 60, { texture: 'fx-feather', count: 8, speed: [30, 90], gravity: 60, life: 900, rotate: [0, 360] });
    this.eagles.push({ power, body, shadow, flap: 0, x: 640, y: 60, angle: -Math.PI / 2, timer: power.duration, cooldown: 400, prey: null });
  }

  // Gibt false zurück, wenn der Adler wieder verschwindet
  updateEagle(eagle, delta) {
    const { power } = eagle;
    eagle.timer -= delta;
    if (eagle.timer <= 0) {
      this.tweens.add({ targets: eagle.body, alpha: 0, y: eagle.y - 60, duration: 600, onComplete: () => eagle.body.destroy() });
      this.tweens.add({ targets: eagle.shadow, alpha: 0, duration: 600, onComplete: () => eagle.shadow.destroy() });
      return false;
    }
    // Flügelschlag (beim Sturzflug angelegte Flügel)
    eagle.flap += delta;
    if (eagle.prey) eagle.body.setTexture('fx-eagle-0');
    else if (eagle.flap > 140) {
      eagle.flap = 0;
      eagle.body.setTexture(eagle.body.texture.key === 'fx-eagle-0' ? 'fx-eagle-1' : 'fx-eagle-0');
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
        sfx('dive');
        this.burst(eagle.x, eagle.y, 26, 0xf2d35b);
        particles(this, eagle.x, eagle.y, { texture: 'fx-feather', count: 6, speed: [40, 100], gravity: 80, life: 700, rotate: [0, 360] });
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
    // Beim Sturzflug kommt der Adler dem Schatten näher
    eagle.shadow.setPosition(eagle.x, eagle.y + (eagle.prey ? 20 : 60));
    return true;
  }

  // ---------- Wellen ----------

  startWave() {
    if (this.state !== 'playing' || this.phase !== 'build') return;
    if (this.waveIndex >= this.waves.length) return;
    if (this.guide && !this.guide.allowWaveStart()) return; // Einführung: erst bauen

    this.menu.close();
    this.shop.close();
    this.rallyMode = null;
    this.hideRange();
    if (!this.testRun) saveGame(this); // auch die Käufe aus der Bauphase festhalten (verliert man die Welle, geht es hier weiter)
    this.phase = 'wave';
    this.updateInventory();

    // Aus den Gruppen der Welle eine Liste machen: welcher Gegner, nach welcher Wartezeit
    const wave = this.waves[this.waveIndex];
    this.hero.headUsed = false; // Medusenhaupt: einmal pro Welle
    this.hero.hornUsed = false; // Horn des Minotaurus: einmal pro Welle
    this.hero.collarUsed = false; // Halsband des Kerberos: einmal pro Welle
    for (const group of wave) {
      // Besondere Ereignisse (z. B. Medusa schaut als Vorbote vorbei) statt Gegnern
      if (group.event) {
        this.spawnQueue.push({ event: group.event, wait: group.gap });
        continue;
      }
      // Schwierigkeit: mehr Gegner pro Gruppe (Bosse bleiben einzeln)
      const count = ENEMIES[group.type].boss ? group.count : Math.max(1, Math.round(group.count * this.diff.count));
      for (let i = 0; i < count; i++) {
        this.spawnQueue.push({ type: group.type, wait: group.gap * (this.diff.gap || 1), path: group.path });
      }
    }
    this.spawnTimer = 0;
    this.waveIndex += 1;
    this.announce(`Welle ${this.waveIndex}: Steuere deinen Helden mit Rechtsklick!`);
    sfx('waveStart');
    this.updateHud();
    this.guide?.on('waveStart');
  }

  updateSpawning(delta) {
    if (this.spawnQueue.length === 0) return;
    this.spawnTimer -= delta;
    if (this.spawnTimer > 0) return;

    const next = this.spawnQueue.shift();
    this.spawnTimer = next.wait;
    if (next.event) {
      this[next.event]();
      return;
    }
    const stats = this.scaledStats(next.type);
    const Kind = { medusa: Medusa, minotaur: Minotaur, kerberos: Kerberos, hades: Hades }[stats.kind] || Enemy;
    // welcher Weg: in der Welle festgelegt, sonst abwechselnd
    const path = this.paths[next.path ?? this.spawnSide++ % this.paths.length];
    this.enemies.push(new Kind(this, stats, path, this.healthFactorNow()));
    if (stats.flying) sfx('wings'); // Flieger kommen mit Flügelschlagen
    if (stats.boss) sfx(stats.kind === 'medusa' ? 'hiss' : stats.kind === 'kerberos' ? 'howl' : stats.kind === 'hades' ? 'laugh' : 'roar'); // ein Boss betritt die Karte
    if (!this.seenTypes.has(next.type)) {
      this.seenTypes.add(next.type);
      if (!this.testRun) markFoeSeen(next.type); // fürs Gegner-Buch in der Hilfe
      if (stats.intro) this.announce(stats.intro, stats.boss);
      this.guide?.on('spawn', stats);
    }
  }

  // Werte eines Gegners mit der Schwierigkeit: mehr Schaden (Nah- und Fernkampf, Gift)
  scaledStats(type) {
    const base = ENEMIES[type];
    const dmg = this.diff.damage;
    return {
      ...base,
      damage: base.damage * dmg,
      ranged: base.ranged && { ...base.ranged, damage: base.ranged.damage * dmg },
      poison: base.poison && { ...base.poison, dps: base.poison.dps * dmg },
    };
  }

  // Wie viel zäher die Gegner in dieser Welle sind (spätere Wellen und Schwierigkeit)
  healthFactorNow() {
    return (1 + (this.diff.growth ?? WAVE_HEALTH_GROWTH) * (this.waveIndex - 1)) * this.diff.health * (this.map.healthBase || 1);
  }

  // Der nächste Punkt auf einem der Wege (bei zwei Wegen der nähere), mit dem Weg dazu
  nearestOnPaths(x, y) {
    let best = null;
    for (const path of this.paths) {
      const p = nearestPointOnPath(path, x, y);
      const d = Math.hypot(p.x - x, p.y - y);
      if (!best || d < best.d) best = { x: p.x, y: p.y, d, path };
    }
    return best;
  }

  // Zusätzliche Gegner mitten auf dem Weg, z. B. Schlangen aus Medusas Haar
  spawnMinions(type, from, count) {
    const stats = this.scaledStats(type);
    for (let i = 0; i < count; i++) {
      const e = new Enemy(this, stats, from.path || this.map.path, this.healthFactorNow());
      e.placeAt(from, 14 + i * 12);
      this.enemies.push(e);
    }
    particles(this, from.x, from.y - 40, {
      texture: 'fx-smoke', count: 8, speed: [20, 60], life: 500, tint: [0x4e9a3e, 0x2f6a2a], alpha: [0.7, 0], depth: 27,
    });
    if (!this.seenTypes.has(type)) {
      this.seenTypes.add(type);
      if (stats.intro) this.announce(stats.intro);
    }
  }

  // Gegner kommen aus allen Eingängen zugleich (Gebrüll des Minotaurus: Stierkrieger zu Hilfe)
  spawnAtEntrances(type, count) {
    this.paths.forEach((_, p) => {
      for (let i = 0; i < count; i++) this.spawnQueue.unshift({ type, wait: 350, path: p });
    });
    this.spawnTimer = Math.min(this.spawnTimer, 350);
  }

  // Vorbote (Welle 5 im Labyrinth): die Erde bebt, ein Brüllen, und der Schatten des Minotaurus
  // rennt durch einen Gang (nur zum Anschauen, er tut nichts)
  minotaurOmen() {
    if (import.meta.env.DEV) console.log('[minotaur] Vorbote');
    this.announce('Die Erde bebt … tief im Labyrinth brüllt etwas Gewaltiges!', true);
    this.cameras.main.shake(1200, 0.007);
    sfx('quake');
    this.time.delayedCall(500, () => sfx('roar'));
    this.floatText(640, 250, 'GRRROOOAAARR!', '#ff6a4a');
    for (let i = 0; i < 7; i++) {
      particles(this, 100 + Math.random() * 1080, 80 + Math.random() * 500, {
        texture: 'fx-pebble', count: 4, speed: [20, 60], angle: [60, 120], gravity: 300, life: 600,
        tint: [0x8a8090, 0x5a5460], rotate: [0, 360],
      });
    }
    const route = this.map.minotaurRun || this.map.path.slice(0, 3);
    const lens = route.slice(1).map((p, i) => Math.hypot(p.x - route[i].x, p.y - route[i].y));
    const total = lens.reduce((a, b) => a + b, 0);
    const shadow = this.add.image(route[0].x, route[0].y, 'enemy-minotaur-charge').setOrigin(0.5, 0.95).setDepth(10);
    shadow.setTint(0x000000).setTintMode(Phaser.TintModes.FILL).setAlpha(0);
    const frames = ['enemy-minotaur-charge', 'enemy-minotaur-w1', 'enemy-minotaur-charge', 'enemy-minotaur-w2'];
    const state = { d: 0 };
    this.tweens.add({ targets: shadow, alpha: 0.55, delay: 700, duration: 300 });
    this.tweens.add({
      targets: state,
      d: total,
      delay: 700,
      duration: (total / 330) * 1000,
      onUpdate: () => {
        let left = state.d;
        let i = 0;
        while (i < lens.length - 1 && left > lens[i]) left -= lens[i++];
        const a = route[i];
        const b = route[i + 1];
        const t = Math.min(1, left / lens[i]);
        shadow.setPosition(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.abs(Math.sin(state.d / 12)) * 2);
        if (Math.abs(b.x - a.x) > 1) shadow.setFlipX(b.x < a.x);
        shadow.setTexture(frames[Math.floor(state.d / 22) % frames.length]);
      },
      onComplete: () => this.tweens.add({ targets: shadow, alpha: 0, duration: 400, onComplete: () => shadow.destroy() }),
    });
  }

  // ---------- Hades ----------

  // Der Thron am Styx: Hades sitzt von Anfang an darauf und schaut zu (Entscheid HA1)
  createHadesThrone() {
    const t = this.map.hadesThrone;
    const depth = 5 + t.y / 1000;
    // schwacher blauer Schein, damit der dunkle Thron sich vom Boden abhebt
    const glow = this.add.image(t.x, t.y - 40, 'm4-glow').setTint(0x4a7aff).setBlendMode(Phaser.BlendModes.ADD);
    glow.setDisplaySize(170, 160).setAlpha(0.35).setDepth(depth - 0.01);
    this.tweens.add({ targets: glow, alpha: 0.2, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const throne = this.add.image(t.x, t.y, 'hades-throne').setOrigin(0.5, 1).setDepth(depth);
    const hades = this.add.image(t.x + 4, t.y + 8, 'enemy-hades-sit').setOrigin(0.5, 1).setDepth(depth + 0.001);
    // er atmet ruhig
    this.tweens.add({ targets: hades, scaleY: 1.012, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // blaue Flammen auf den beiden Pfosten flackern
    for (const dx of [-25, 27]) {
      this.add
        .particles(t.x + dx, t.y - 82, 'fx-spark', {
          speedY: { min: -40, max: -15 },
          speedX: { min: -6, max: 6 },
          lifespan: 500,
          scale: { start: 1, end: 0.1 },
          tint: [0x5a9aff, 0xbae4ff, 0x2a5aff],
          frequency: 90,
          blendMode: 'ADD',
        })
        .setDepth(depth + 0.002);
    }
    this.throne = { x: t.x, y: t.y, throne, hades, timer: ENEMIES.hades.throne.first, gone: false };
  }

  // Ab Welle 6 greift Hades von seinem Thron aus ein: ab und zu lähmt er einen Turm
  updateThrone(delta) {
    const t = this.throne;
    if (!t || t.gone || this.phase !== 'wave') return;
    const def = ENEMIES.hades.throne;
    if (this.waveIndex < def.from || this.waveIndex >= this.waves.length) return;
    t.timer -= delta;
    if (t.timer > 0) return;
    t.timer = def.every;
    this.throneStrike();
  }

  // Wo die Zinken seines Zweizacks sind, während er sitzt
  throneTip() {
    const h = this.throne.hades;
    const tip = HADES_TIP.sit;
    return { x: h.x + tip.dx, y: h.y - h.displayHeight / 2 + tip.dy };
  }

  throneStrike() {
    const ready = this.towers.filter((tw) => typeof tw.daze === 'function' && !(tw.dazeTimer > 0) && !(tw.stoneTimer > 0));
    if (!ready.length) return;
    const tower = ready[Math.floor(Math.random() * ready.length)];
    const from = this.throneTip();
    if (import.meta.env.DEV) console.log('[hades] Thron: lähmt einen Turm');
    // die Zinken leuchten auf, dann zuckt ein dunkler Blitz zum Turm
    const glow = this.add.circle(from.x, from.y, 4, 0xbae4ff, 0.9).setDepth(30).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, radius: 12, alpha: 0, duration: 600, onComplete: () => glow.destroy() });
    this.time.delayedCall(350, () => {
      if (!this.towers.includes(tower)) return;
      sfx('zap');
      const to = { x: tower.x, y: tower.y - 40 };
      const g = this.add.graphics().setDepth(30);
      const pts = [from];
      for (let i = 1; i < 7; i++) {
        const k = i / 7;
        pts.push({ x: from.x + (to.x - from.x) * k + (Math.random() - 0.5) * 18, y: from.y + (to.y - from.y) * k + (Math.random() - 0.5) * 18 });
      }
      pts.push(to);
      g.lineStyle(7, 0x4a2a8a, 0.8).strokePoints(pts);
      g.lineStyle(2, 0xd8c8ff, 1).strokePoints(pts);
      this.tweens.add({ targets: g, alpha: 0, duration: 450, onComplete: () => g.destroy() });
      particles(this, to.x, to.y, {
        texture: 'fx-spark', count: 10, speed: [30, 90], life: 450, tint: [0xd8c8ff, 0x6a4aaa], scale: [1.2, 0.2],
      });
      tower.daze(ENEMIES.hades.throne.daze);
      this.floatText(tower.x, tower.y - 84, 'Von Hades gelähmt!', '#c8a8ff');
      if (!this.throneTipShown) {
        this.throneTipShown = true;
        this.announce('Hades greift von seinem Thron am Styx aus ein: er lähmt einen Turm!');
      }
    });
  }

  // Welle 12: Hades steht von seinem Thron auf und verschwindet in Rauch (er kommt gleich aus der mittleren Höhle)
  hadesRise() {
    const t = this.throne;
    if (import.meta.env.DEV) console.log('[hades] steht auf');
    this.announce('Hades erhebt sich von seinem Thron! Jetzt kämpft er selbst', true);
    this.cameras.main.shake(800, 0.006);
    sfx('quake');
    sfx('laugh');
    if (!t || t.gone) return;
    t.gone = true;
    this.tweens.killTweensOf(t.hades);
    t.hades.setTexture('enemy-hades-cast').setScale(1).setPosition(t.x + 4, t.y + 2);
    this.time.delayedCall(900, () => {
      particles(this, t.x, t.y - 50, {
        texture: 'fx-smoke', count: 18, speed: [20, 70], life: 900, tint: [0x3a2a50, 0x0a0610], scale: [1.2, 2.6], alpha: [0.8, 0], depth: 31,
      });
      this.tweens.add({ targets: t.hades, alpha: 0, duration: 500, onComplete: () => t.hades.destroy() });
    });
  }

  // Totenheer: ein gefallener Gegner steht als Schatten wieder auf (violett, schwächer, bringt kein Gold)
  raiseShadow(f, health, from) {
    const stats = { ...this.scaledStats(f.type), reward: 0, risen: true, intro: null };
    const e = new Enemy(this, stats, f.path, this.healthFactorNow() * health);
    e.x = f.x;
    e.y = f.y;
    e.lastX = f.x;
    e.nextPoint = f.nextPoint;
    e.traveled = f.traveled;
    e.baseTint = 0x9a7ad0;
    e.tintState = null;
    e.draw();
    // steigt aus dem Boden
    sfx('rise');
    e.body.setScale(1, 0.2);
    this.tweens.add({ targets: e.body, scaleY: 1, duration: 450, ease: 'Back.easeOut' });
    particles(this, f.x, f.y, {
      texture: 'fx-smoke', count: 8, speed: [20, 50], angle: [200, 340], life: 600, tint: [0x6a4aaa, 0x2a1a3a], scale: [1, 1.8], alpha: [0.7, 0], depth: 11,
    });
    // ein dünner violetter Strahl vom Zweizack zum Auferstandenen
    const g = this.add.graphics().setDepth(29);
    g.lineStyle(2, 0xb89aff, 0.8).lineBetween(from.x, from.y, f.x, f.y - 14);
    this.tweens.add({ targets: g, alpha: 0, duration: 400, onComplete: () => g.destroy() });
    this.enemies.push(e);
  }

  // Hades ist besiegt: die Höhlen stürzen ein, alle übrigen Gegner zerfallen, warmes Licht flutet die Unterwelt
  underworldEnding() {
    this.endingHold = 6000;
    if (import.meta.env.DEV) console.log('[hades] besiegt');
    this.announce('Hades ist besiegt! Die Unterwelt bricht zusammen …', true);
    this.time.delayedCall(900, () => {
      this.cameras.main.shake(1600, 0.01);
      sfx('quake', { vol: 1.3 });
      this.time.delayedCall(700, () => sfx('quake'));
      for (const cy of this.map.caves || []) {
        for (let i = 0; i < 6; i++) {
          this.time.delayedCall(i * 180, () =>
            particles(this, 10 + Math.random() * 50, cy - 30 + Math.random() * 20, {
              texture: 'fx-pebble', count: 6, speed: [30, 90], angle: [60, 120], gravity: 380, life: 650,
              tint: [0x6a6458, 0x3a3630], rotate: [0, 360], scale: [1.4, 1],
            })
          );
        }
        // Felsbrocken verschliessen die Höhle
        const rubble = this.add.graphics().setDepth(4).setAlpha(0);
        rubble.fillStyle(0x3a3630, 1).fillEllipse(20, cy, 92, 66);
        rubble.fillStyle(0x4e4840, 1).fillEllipse(10, cy - 12, 40, 24).fillEllipse(36, cy + 8, 34, 22).fillEllipse(8, cy + 18, 30, 18);
        rubble.fillStyle(0x6a6458, 1).fillEllipse(6, cy - 16, 16, 8).fillEllipse(32, cy + 4, 14, 7);
        this.tweens.add({ targets: rubble, alpha: 1, duration: 700, delay: 300 });
        particles(this, 30, cy, {
          texture: 'fx-smoke', count: 14, speed: [20, 70], life: 900, tint: [0x8a8070, 0x5a5448], scale: [1.4, 2.8], alpha: [0.7, 0], depth: 6,
        });
      }
    });
    // warmes Licht aus der Oberwelt flutet alles, die übrigen Schatten zerfallen darin
    this.time.delayedCall(2000, () => {
      const light = this.add.rectangle(640, 360, 1280, 720, 0xffe8b0, 0).setDepth(40).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: light, fillAlpha: 0.4, duration: 2500, ease: 'Sine.easeIn' });
      for (const e of this.enemies) {
        if (!e.targetable) continue;
        particles(this, e.x, e.drawY - 12, {
          texture: 'fx-smoke', count: 5, speed: [10, 40], angle: [240, 300], life: 700, tint: [0xfff0c0, 0x8a7a60], alpha: [0.6, 0], depth: 11,
        });
        e.takeDamage(1e9, 'pure');
      }
    });
  }

  // Vorbote (Welle 6 in der Unterwelt): aus der mittleren Höhle bellt es dreimal,
  // und im Dunkeln leuchten drei Paar Augen auf (nur zum Anschauen, er tut nichts)
  kerberosOmen() {
    if (import.meta.env.DEV) console.log('[kerberos] Vorbote');
    const cy = this.map.kerberosCave || 350;
    this.announce('Aus der mittleren Höhle bellt es dreimal … etwas Riesiges wartet dort!', true);
    const eyes = [];
    for (const [x, y] of [[18, cy - 13], [34, cy - 1], [20, cy + 11]]) {
      // ein schwacher roter Schein um jedes Augenpaar, darin zwei helle Augen
      eyes.push(this.add.ellipse(x + 4, y, 22, 12, 0xff5a10, 0).setDepth(3).setBlendMode(Phaser.BlendModes.ADD));
      for (const dx of [0, 8]) eyes.push(this.add.ellipse(x + dx, y, 6, 4, 0xffc030, 0).setDepth(3).setBlendMode(Phaser.BlendModes.ADD));
    }
    eyes.forEach((e, i) => this.tweens.add({ targets: e, fillAlpha: i % 3 === 0 ? 0.22 : 1, delay: 300 + Math.floor(i / 3) * 350, duration: 250 }));
    [0, 450, 900].forEach((ms, i) =>
      this.time.delayedCall(300 + ms, () => {
        this.floatText(80 + i * 16, cy - 30 - i * 6, 'WUFF!', '#ff9a40');
        sfx('bark', { vol: 1.3 });
        this.cameras.main.shake(180, 0.004);
      })
    );
    // die Augen blinzeln einmal und verschwinden dann im Dunkeln
    this.time.delayedCall(2200, () => this.tweens.add({ targets: eyes, scaleY: 0.1, duration: 90, yoyo: true }));
    this.tweens.add({ targets: eyes, alpha: 0, delay: 3600, duration: 700, onComplete: () => eyes.forEach((e) => e.destroy()) });
  }

  // Vorbote (Welle 5 auf dem Bergpass): Medusa erscheint kurz oben, versteinert einen Turm und verschwindet
  medusaOmen() {
    const perch = this.map.medusaPerch || { x: 640, y: 150 };
    const g = ENEMIES.medusa.gaze;
    this.announce('Medusa beobachtet euch …', true);
    const img = this.add.image(perch.x, perch.y, 'enemy-medusa').setDepth(24).setAlpha(0);
    const eyes = this.add.circle(perch.x + 2.5, perch.y - 16, 3, 0x9dff5a, 0).setDepth(26).setBlendMode(Phaser.BlendModes.ADD);
    const smoke = () =>
      particles(this, perch.x, perch.y + 10, {
        texture: 'fx-smoke', count: 12, speed: [20, 70], life: 700, tint: [0x4e9a3e, 0x2f6a2a], scale: [1.2, 2.2], alpha: [0.7, 0], depth: 25,
      });
    smoke();
    sfx('hiss');
    this.tweens.add({ targets: img, alpha: 1, duration: 600 });
    // Augen laden sich auf, dann trifft der Blick den nächsten Turm
    this.tweens.add({ targets: eyes, alpha: 1, radius: 8, delay: 700, duration: g.warn });
    this.time.delayedCall(700 + g.warn, () => {
      let best = null;
      for (const t of this.towers) {
        if (!t.petrify) continue;
        if (!best || Math.hypot(t.x - perch.x, t.y - perch.y) < Math.hypot(best.x - perch.x, best.y - perch.y)) best = t;
      }
      if (best) {
        img.setFlipX(best.x < perch.x);
        sfx('gaze');
        sfx('stone');
        best.petrify(8000);
        this.gazeFlash({ x: eyes.x, y: eyes.y }, { x: best.x, y: best.y - 30 });
        this.floatText(best.x, best.y - 70, 'Versteinert!', '#d8d4c8');
      }
      this.floatText(perch.x, perch.y - 50, 'Hsssss …', '#b8ff80');
    });
    this.time.delayedCall(1500 + g.warn + 900, () => {
      smoke();
      this.tweens.add({ targets: [img, eyes], alpha: 0, duration: 500, onComplete: () => (img.destroy(), eyes.destroy()) });
    });
  }

  // Grüner Strahl des Blicks (beim Spiegeln golden)
  gazeFlash(from, to, color = 0x9dff5a) {
    const g = this.add.graphics().setDepth(29);
    g.lineStyle(6, color, 0.9).lineBetween(from.x, from.y, to.x, to.y);
    g.lineStyle(2, 0xffffff, 1).lineBetween(from.x, from.y, to.x, to.y);
    this.tweens.add({ targets: g, alpha: 0, duration: 400, onComplete: () => g.destroy() });
  }

  // Der Kegel blitzt hell auf, wenn der Blick trifft
  gazeCone(x, y, angle, range, half, color = 0x9dff5a) {
    const g = this.add.graphics().setDepth(8);
    g.fillStyle(color, 0.55).slice(x, y, range, angle - half, angle + half, false).fillPath();
    this.tweens.add({ targets: g, alpha: 0, duration: 450, onComplete: () => g.destroy() });
  }

  // Schlangenbiss: kleine grüne Giftbläschen
  snakeBite(unit) {
    particles(this, unit.x, unit.y - 12, {
      texture: 'fx-spark', count: 4, speed: [10, 40], angle: [240, 300], life: 450, tint: [0x9dff5a, 0x4e9a3e], scale: [0.9, 0.2],
    });
  }

  // ---------- Belohnungen von Bossen ----------

  grantTrophy(id) {
    const hero = this.hero;
    if (hero.trophies.includes(id)) return;
    hero.trophies.push(id);
    const t = TROPHIES[id];
    this.announce(`Du hast das ${t.name} erbeutet! Taste ${t.key}: einmal pro Welle`, true);
    this.time.delayedCall(1800, () => sfx('star'));
    this.updateInventory();
    this.guide?.on('trophy');
  }

  // Medusenhaupt (Taste R): alle Gegner im Kegel vor dem Helden (Richtung Maus) werden zu Stein
  useMedusaHead() {
    if (this.state !== 'playing' || this.paused) return;
    const hero = this.hero;
    if (!hero.trophies.includes('medusaHead')) return;
    const x = this.trophySlots.medusaHead.rect.x;
    if (this.phase !== 'wave') return this.floatText(x, 590, 'Das Medusenhaupt wirkt nur in einer Welle', '#ff8a7a');
    if (hero.headUsed) return this.floatText(x, 590, 'In dieser Welle schon eingesetzt', '#ff8a7a');
    if (hero.dead || hero.stoneTimer > 0 || hero.knockTimer > 0) return;
    const t = TROPHIES.medusaHead;
    const p = this.input.activePointer;
    const angle = Math.atan2(p.worldY - hero.y, p.worldX - hero.x);
    const half = Phaser.Math.DegToRad(t.angle / 2);
    let hit = 0;
    for (const e of this.enemies) {
      if (!e.targetable) continue;
      const d = Math.hypot(e.x - hero.x, e.y - hero.y);
      const diff = Phaser.Math.Angle.Wrap(Math.atan2(e.y - hero.y, e.x - hero.x) - angle);
      if (d > t.range || Math.abs(diff) > half) continue;
      e.petrify(t.stone);
      hit += 1;
    }
    hero.headUsed = true;
    hero.anim.strike(300);
    sfx('gaze');
    if (hit) sfx('stone');
    this.gazeCone(hero.x, hero.y, angle, t.range, half);
    this.floatText(hero.x, hero.y - 50, hit ? `Medusenhaupt! ${hit} zu Stein` : 'Medusenhaupt!', '#b8ff80');
    this.updateInventory();
  }

  // Horn des Minotaurus (Taste G): der Held stürmt los (Richtung Maus) und wirft alle Gegner auf seinem Weg um
  useMinotaurHorn() {
    if (this.state !== 'playing' || this.paused) return;
    const hero = this.hero;
    if (!hero.trophies.includes('minotaurHorn')) return;
    const x = this.trophySlots.minotaurHorn.rect.x;
    if (this.phase !== 'wave') return this.floatText(x, 590, 'Das Horn wirkt nur in einer Welle', '#ff8a7a');
    if (hero.hornUsed) return this.floatText(x, 590, 'In dieser Welle schon eingesetzt', '#ff8a7a');
    if (hero.dead || hero.stoneTimer > 0 || hero.knockTimer > 0 || hero.leaping) return;
    const t = TROPHIES.minotaurHorn;
    const p = this.input.activePointer;
    const d = Math.hypot(p.worldX - hero.x, p.worldY - hero.y) || 1;
    const len = Math.min(t.range, Math.max(80, d));
    const tx = Phaser.Math.Clamp(hero.x + ((p.worldX - hero.x) / d) * len, 20, 1260);
    const ty = Phaser.Math.Clamp(hero.y + ((p.worldY - hero.y) / d) * len, 60, 640);
    const hit = new Set();
    let dust = 0;
    hero.hornUsed = true;
    this.floatText(hero.x, hero.y - 50, 'Horn des Minotaurus!', '#ffb060');
    this.cameras.main.shake(150, 0.003);
    sfx('horn');
    sfx('charge');
    hero.hornCharge(tx, ty, (hx, hy) => {
      if (++dust % 3 === 0) {
        particles(this, hx, hy + 8, {
          texture: 'fx-smoke', count: 2, speed: [10, 30], angle: [180, 360], life: 400,
          tint: [0xd9c08a, 0xb8ae98], scale: [0.8, 1.6], alpha: [0.6, 0], depth: 7,
        });
      }
      for (const e of this.enemies) {
        if (!e.targetable || e.flying || hit.has(e)) continue;
        if (Math.hypot(e.x - hx, e.y - hy) > t.width) continue;
        hit.add(e);
        e.takeDamage(hero.damage * t.damage, 'physical', 'hero');
        e.stun(e.stats.boss ? t.stun / 2 : t.stun);
        this.hitFx(e.x, e.drawY - 12, 'blunt', 1.3);
      }
    });
    this.updateInventory();
  }

  // Halsband des Kerberos (Taste Z): drei Hundeköpfe bellen, alle Gegner in der Nähe des Helden fliehen zurück
  useKerberosCollar() {
    if (this.state !== 'playing' || this.paused) return;
    const hero = this.hero;
    if (!hero.trophies.includes('kerberosCollar')) return;
    const x = this.trophySlots.kerberosCollar.rect.x;
    if (this.phase !== 'wave') return this.floatText(x, 590, 'Das Halsband wirkt nur in einer Welle', '#ff8a7a');
    if (hero.collarUsed) return this.floatText(x, 590, 'In dieser Welle schon eingesetzt', '#ff8a7a');
    if (hero.dead || hero.stoneTimer > 0) return;
    const t = TROPHIES.kerberosCollar;
    hero.collarUsed = true;
    let hit = 0;
    for (const e of this.enemies) {
      if (!e.targetable || Math.hypot(e.x - hero.x, e.y - hero.y) > t.radius) continue;
      e.fear(e.stats.boss ? t.fear / 2 : t.fear);
      hit += 1;
    }
    [-22, 0, 22].forEach((dx, i) =>
      this.time.delayedCall(i * 140, () => {
        this.floatText(hero.x + dx, hero.y - 46 - i * 4, 'WUFF!', '#ff9a40');
        sfx('bark');
      })
    );
    for (let i = 0; i < 3; i++) {
      const ring = this.add.ellipse(hero.x, hero.y + 6, 24, 10).setStrokeStyle(3, 0xff9a40, 0.9).setDepth(8);
      this.tweens.add({
        targets: ring, scaleX: (t.radius * 2) / 24, scaleY: (t.radius * 0.9) / 10, alpha: 0, delay: i * 140, duration: 520,
        ease: 'Quad.easeOut', onComplete: () => ring.destroy(),
      });
    }
    this.cameras.main.shake(200, 0.004);
    if (import.meta.env.DEV) console.log(`[kerberos] Halsband: ${hit} Gegner fliehen`);
    this.updateInventory();
  }

  // Gibt es dieses Ausrüstungsteil schon beim Händler? (manche erst ab einer späteren Karte)
  gearAvailable(id) {
    return (GEAR[id].fromMap || 1) <= this.mapNumber || this.testMedusa;
  }

  potionAvailable(id) {
    return (POTIONS[id].fromMap || 1) <= this.mapNumber || this.testMedusa;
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
    if (!this.testRun) saveGame(this); // nach jeder geschafften Welle speichern
    this.updateHud();
    this.updateInventory();
    this.guide?.on('waveEnd');
  }

  // ---------- Schiessen und Effekte ----------

  // dx: Pfeile fliegen beim Schützen los (ab Stufe III stehen zwei nebeneinander)
  fireProjectile(tower, target, dx = 0) {
    const look = tower.def.projectile;
    const type = tower.def.magic ? 'magic' : 'physical';
    // Pfeile fliegen oben vom Schützen los, Magiekugeln aus der Flamme im Tempel
    const fromY = tower.y + (tower.archer ? -44 - tower.level * 4 : -20);
    // Tempel ab Stufe II: die Magie springt nach dem Treffer auf weitere Gegner
    const jumps = tower.stats.chain || 0;
    const onHit = jumps > 0 ? (t) => this.chainOrb(t, jumps, tower.stats.damage * 0.75, new Set([t]), look) : null;
    this.projectiles.push(new Projectile(this, tower.x + dx, fromY, target, tower.stats.damage, look, type, onHit));
    sfx(tower.def.magic ? 'orb' : 'arrow');
  }

  // Die Magiekugel springt vom getroffenen Gegner zum nächsten in der Nähe (jeder Sprung schwächer)
  chainOrb(from, jumps, damage, hit, look) {
    if (jumps <= 0) return;
    let best = null;
    let bestDist = 120;
    for (const e of this.enemies) {
      if (!e.targetable || hit.has(e)) continue;
      const d = Math.hypot(e.x - from.x, e.y - from.y);
      if (d < bestDist) {
        best = e;
        bestDist = d;
      }
    }
    if (!best) return;
    hit.add(best);
    const jumpLook = { ...look, speed: 520 };
    const next = (t) => this.chainOrb(t, jumps - 1, damage * 0.75, hit, look);
    this.projectiles.push(new Projectile(this, from.x, from.drawY ?? from.y, best, damage, jumpLook, 'magic', next));
  }

  // Athenes Speerwurf (Auto-Angriff)
  fireHeroProjectile(hero, target, damage, onHit) {
    const look = { shape: 'arrow', key: 'fx-hero-spear', speed: 600, src: 'hero' };
    sfx('throw');
    this.projectiles.push(new Projectile(this, hero.x, hero.y - 12, target, damage, look, 'physical', onHit));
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
    const look = { shape: 'arrow', key: enemy.stats.ranged.key || 'fx-javelin', speed: 450, from: enemy };
    sfx('throw', { vol: 0.4 });
    this.projectiles.push(new Projectile(this, enemy.x, enemy.drawY, soldier, damage, look));
  }

  // Alle Hopliten und der Held, solange sie leben (für Speerwürfe und den Ägis-Schild)
  allSoldiers() {
    const result = [];
    // Versteinerte zählen nicht: Sie kämpfen nicht und werden nicht getroffen
    if (this.hero && !this.hero.dead && !(this.hero.stoneTimer > 0)) result.push(this.hero);
    for (const group of [...this.towers, ...this.warBands]) {
      if (!group.soldiers) continue;
      for (const s of group.soldiers) if (!s.dead && !(s.stoneTimer > 0)) result.push(s);
    }
    return result;
  }

  // Herkules' Felsbrocken: fliegt zur Stelle und trifft dort alle Gegner am Boden
  throwBoulder(fromX, fromY, x, y, radius, damage) {
    // Der Fels fliegt hoch im Bogen und dreht sich, sein Schatten wandert am Boden mit
    const rock = this.add.image(fromX, fromY - 20, 'fx-boulder').setDepth(31);
    const mark = this.add.image(x, y, 'fx-target').setDepth(8).setScale(radius / 32).setAlpha(0.6);
    const shadow = this.add.ellipse(fromX, fromY, 26, 9, 0x000000, 0.3).setDepth(9);
    this.tweens.add({ targets: shadow, x, y, duration: 450 });
    sfx('toss');
    arcTween(this, rock, fromX, fromY - 20, x, y - 8, {
      height: 110,
      duration: 450,
      spin: 420,
      onComplete: () => {
        rock.destroy();
        mark.destroy();
        shadow.destroy();
        for (const e of this.enemies) {
          if (e.targetable && !e.flying && Math.hypot(e.x - x, e.y - y) <= radius) e.takeDamage(damage, 'physical', 'hero');
        }
        this.impact(x, y, radius, 0x9e9e9e);
      },
    });
  }

  // Aufprall am Boden: Risse, Staubwolke, fliegende Steinchen, leichtes Wackeln
  impact(x, y, radius, color) {
    sfx('boom');
    decal(this, x, y + 2, 'fx-crack', { scale: radius / 48, life: 2500 });
    particles(this, x, y, {
      texture: 'fx-smoke',
      count: 16,
      speed: [radius * 0.6, radius * 1.6],
      angle: [180, 360],
      life: 650,
      tint: [0xc9b08a, 0xa08a6a],
      scale: [1, 2.2],
      alpha: [0.75, 0],
    });
    particles(this, x, y, { texture: 'fx-pebble', count: 12, speed: [70, 180], angle: [200, 340], gravity: 380, life: 650 });
    this.burst(x, y, radius, color);
    this.cameras.main.shake(120, 0.004);
  }

  // Athenes Speerhagel: mehrere Wellen von Speeren fallen auf die Stelle (treffen auch Flieger)
  spearRain(x, y, radius, damage, volleys) {
    const mark = this.add.image(x, y, 'fx-target').setDepth(8).setScale(radius / 32).setAlpha(0.7);
    for (let v = 0; v < volleys; v++) {
      const last = v === volleys - 1;
      for (let i = 0; i < 7; i++) {
        // zufällige Stelle im Kreis
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * radius * 0.9;
        const sx = x + Math.cos(a) * r;
        const sy = y + Math.sin(a) * r;
        // Speer fällt schräg vom Himmel und bleibt kurz im Boden stecken
        const spear = this.add.image(sx - 30, sy - 110, 'fx-hero-spear').setDepth(31).setAngle(75).setAlpha(0);
        const hits = i === 0; // nur ein Speer pro Welle löst den Schaden aus
        this.tweens.add({
          targets: spear,
          x: sx,
          y: sy - 8,
          alpha: 1,
          duration: 220,
          delay: 150 + v * 300 + i * 25,
          onComplete: () => {
            particles(this, sx, sy, { texture: 'fx-smoke', count: 3, speed: [10, 30], life: 300, tint: 0xd9c08a, scale: [0.6, 1] });
            this.tweens.add({ targets: spear, alpha: 0, delay: 250, duration: 250, onComplete: () => spear.destroy() });
            if (!hits) return;
            sfx('rain');
            for (const e of this.enemies) {
              if (e.targetable && Math.hypot(e.x - x, e.drawY - y) <= radius + e.stats.size / 2) {
                e.takeDamage(damage, 'physical', 'hero');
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
    const b = this.add.image(unit.x, unit.y - 6, 'fx-bubble').setDepth(17).setScale(0.2);
    // Blase springt auf
    this.tweens.add({ targets: b, scale: size / 24, duration: 220, ease: 'Back.easeOut' });
    b.unit = unit;
    this.bubbles.push(b);
    particles(this, unit.x, unit.y - 6, { texture: 'fx-star', count: 5, speed: [20, 50], tint: [0x9fd0ff, 0xffffff], life: 500, scale: [0.8, 0] });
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
      if (d <= width / 2 + e.stats.size / 2) e.takeDamage(damage, type, 'hero');
    }
    // Der Speer fliegt sichtbar die Linie entlang und hinterlässt eine Lichtspur
    const magic = type === 'magic';
    sfx(magic ? 'zap' : 'throw', { vol: magic ? 1 : 1.4 });
    const sy1 = y1 - 12;
    const angle = Math.atan2(y2 - sy1, x2 - x1);
    const trail = this.add.graphics().setDepth(30);
    trail.lineStyle(magic ? width / 2 : 3, color, magic ? 0.45 : 0.35);
    trail.lineBetween(x1, sy1, x2, y2);
    this.tweens.add({ targets: trail, alpha: 0, delay: 150, duration: 400, onComplete: () => trail.destroy() });
    const spear = this.add.image(x1, sy1, magic ? 'fx-wisdom-spear' : 'fx-hero-spear').setDepth(31).setRotation(angle);
    this.tweens.add({
      targets: spear,
      x: x2,
      y: y2,
      duration: 200,
      onComplete: () => this.tweens.add({ targets: spear, alpha: 0, duration: 150, onComplete: () => spear.destroy() }),
    });
    // Funken entlang der Linie
    const steps = Math.max(2, Math.round(Math.sqrt(len2) / 40));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      this.time.delayedCall(200 * t, () =>
        particles(this, x1 + dx * t, sy1 + (y2 - sy1) * t, {
          texture: magic ? 'fx-star' : 'fx-spark',
          count: magic ? 4 : 2,
          speed: [10, 50],
          life: 450,
          tint: magic ? [0xfff3c0, 0xe9c25a, 0xffffff] : [0xe9c25a, 0xffffff],
          scale: [0.9, 0],
        })
      );
    }
  }

  // Kleiner Kreis, der zeigt, wohin geklickt wurde
  clickMarker(x, y, color) {
    const m = this.add.image(x, y, 'fx-ring').setTint(color).setDepth(14).setScale(14 / 64);
    this.tweens.add({ targets: m, scale: 4 / 64, alpha: 0, duration: 450, onComplete: () => m.destroy() });
  }

  // Ein Ring, der sich ausbreitet, mit Funken: zeigt, wo eine Fähigkeit wirkt
  burst(x, y, radius, color) {
    ringBurst(this, x, y, radius, color);
  }

  // ----- Effekte der Heldenfähigkeiten (von Hero.js aufgerufen) -----

  // Herkules' Keulenwirbel: ein Bogen kreist um ihn herum
  clubSpin(hero, radius) {
    sfx('spin');
    const swoosh = this.add.image(hero.x, hero.y - 6, 'fx-swoosh').setDepth(18).setScale(radius / 30);
    this.tweens.add({
      targets: swoosh,
      angle: 720,
      duration: 380,
      onUpdate: () => swoosh.setPosition(hero.x, hero.y - 6),
      onComplete: () => this.tweens.add({ targets: swoosh, alpha: 0, duration: 120, onComplete: () => swoosh.destroy() }),
    });
    particles(this, hero.x, hero.y, { texture: 'fx-smoke', count: 10, speed: [40, 100], life: 500, tint: 0xc9b08a, scale: [0.8, 1.6], alpha: [0.6, 0] });
    this.burst(hero.x, hero.y, radius, 0xd35400);
  }

  // Herkules' Erdstampfer: Boden bricht auf, Steine fliegen
  groundStomp(x, y, radius) {
    this.impact(x, y, radius, 0x8d6e63);
  }

  // Yannicks Verwirrung: Sterne und Spiralen fliegen umher
  confuseBurst(x, y, radius) {
    sfx('confuse');
    particles(this, x, y, { texture: 'fx-star', count: 22, speed: [radius * 0.6, radius * 1.4], life: 700, tint: [0xb36ad8, 0xf2d35b, 0xffffff], rotate: [0, 360] });
    this.burst(x, y, radius, 0x9b59b6);
  }

  // Yannicks Klammern beginnt: grüne Wand rund um ihn (pulsiert), Staub beim Breitmachen
  clinchStart(hero, radius) {
    sfx('clinch');
    const ring = this.add.image(hero.x, hero.y, 'fx-ring').setTint(0x7dcea0).setDepth(8).setScale(0.2);
    this.tweens.add({ targets: ring, scale: radius / 64, duration: 200, ease: 'Back.easeOut' });
    const pulse = this.tweens.add({ targets: ring, alpha: { from: 0.9, to: 0.4 }, duration: 350, yoyo: true, repeat: -1 });
    particles(this, hero.x, hero.y + 8, {
      texture: 'fx-smoke',
      count: 12,
      speed: [30, 90],
      angle: [160, 380],
      life: 500,
      tint: [0xd9c08a, 0xb8ae98],
      scale: [1, 1.8],
      alpha: [0.7, 0],
    });
    return { ring, pulse };
  }

  // Klammern vorbei: Wand verblasst
  clinchEnd(fx) {
    if (!fx) return;
    fx.pulse.stop();
    this.tweens.add({ targets: fx.ring, alpha: 0, scale: fx.ring.scale * 1.2, duration: 250, onComplete: () => fx.ring.destroy() });
  }

  // Ein Gegner an der Wand nimmt Schaden: kleiner grüner Ruck
  clinchHit(enemy) {
    particles(this, enemy.x, enemy.drawY, { count: 4, speed: [20, 50], tint: [0x7dcea0, 0xffffff], life: 300 });
  }

  // Kempa-Trick: Schatten am Boden während des Sprungs, Landung mit Staub
  kempaLand(x, y, radius) {
    this.impact(x, y, radius, 0x16a085);
  }

  // Nachbild während eines Sprungs
  afterimage(sprite) {
    const ghost = this.add
      .image(sprite.x, sprite.y, sprite.texture.key)
      .setFlipX(sprite.flipX)
      .setScale(sprite.scaleX)
      .setDepth(sprite.depth - 0.5)
      .setTint(0x7fe0c0)
      .setAlpha(0.5);
    this.tweens.add({ targets: ghost, alpha: 0, duration: 250, onComplete: () => ghost.destroy() });
  }

  // Stufenaufstieg: goldene Funken steigen auf
  levelUpFx(hero) {
    sfx('levelUp');
    particles(this, hero.x, hero.y, {
      texture: 'fx-star',
      count: 16,
      speed: [30, 80],
      angle: [240, 300],
      gravity: -60,
      life: 900,
      tint: [0xe9c25a, 0xfff3c0],
    });
    this.burst(hero.x, hero.y, 40, 0xe9c25a);
  }

  // Staubwolke (z. B. beim Bauen eines Turms)
  dustPuff(x, y) {
    particles(this, x, y, {
      texture: 'fx-smoke',
      count: 14,
      speed: [30, 90],
      angle: [160, 380],
      life: 600,
      tint: [0xd9c08a, 0xb8ae98],
      scale: [1, 2],
      alpha: [0.8, 0],
      depth: 7,
    });
  }

  // Treffer-Funken je nach Waffe: 'blade' (Speer, Schwert: helle Funken),
  // 'blunt' (Keule, Ball: Sterne und Staub). size: kleiner oder grösser
  hitFx(x, y, kind = 'blade', size = 1) {
    if (kind === 'blunt') {
      particles(this, x, y, {
        texture: 'fx-star', count: Math.round(4 * size) + 1, speed: [40, 100], life: 380,
        tint: [0xfff3c0, 0xe9c25a], scale: [1.1 * size, 0.2], rotate: [0, 360],
      });
      particles(this, x, y + 4, {
        texture: 'fx-smoke', count: Math.round(3 * size), speed: [15, 45], life: 380,
        tint: [0xd9c08a, 0xb8ae98], scale: [0.7, 1.4], alpha: [0.6, 0],
      });
    } else {
      particles(this, x, y, {
        count: Math.round(7 * size) + 1, speed: [70, 170], life: 220,
        tint: [0xffffff, 0xfff3c0, 0xffd27a], scale: [1.1 * size, 0.1],
      });
    }
  }

  // Schadenszahl über einem Gegner (nur bei Treffern des Helden): springt auf, schwebt hoch, verblasst
  damageNumber(x, y, amount) {
    const n = Math.round(amount);
    if (n < 1 || !getSetting('numbers')) return;
    const big = n >= 40;
    const t = this.add
      .text(x + (Math.random() * 14 - 7), y - 4, String(n), {
        fontFamily: FONT,
        fontSize: big ? '20px' : '15px',
        fontStyle: 'bold',
        color: big ? '#ffb347' : '#fff3c0',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(44)
      .setScale(1.6);
    this.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: t.y - 26, alpha: 0, delay: 250, duration: 500, onComplete: () => t.destroy() });
  }

  // ---------- Spielablauf (läuft viele Male pro Sekunde) ----------

  update(time, rawDelta) {
    this.guide?.update(Math.min(rawDelta, 100));
    if (this.state !== 'playing' || this.paused) return;
    // Einführung: alles steht still, bis der Spieler den Schritt gemacht hat (nur die Zielvorschau läuft)
    if (this.guideHold) {
      if (this.aiming !== null) this.drawAim();
      this.updateHeroPanel();
      this.updateGodPanel();
      return;
    }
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
      b.setPosition(b.unit.x, b.unit.y - 6);
      b.setAlpha(b.unit.shieldTimer < 1000 ? 0.5 + 0.5 * Math.sin(time / 60) : 1); // blinkt kurz vor dem Ende
      return true;
    });

    // Besiegte und durchgekommene Gegner wegräumen
    const hero = this.hero;
    this.enemies = this.enemies.filter((enemy) => {
      if (enemy.dead) {
        const dist = hero.dead ? Infinity : Math.hypot(hero.x - enemy.x, hero.y - enemy.y);
        // Legendärer Lorbeerkranz: mehr Gold für Gegner in der Nähe des Helden
        let reward = enemy.stats.reward * (dist <= XP_RADIUS && hero.hasLegendary('laurel') ? 1.25 : 1);
        // Ring des Midas: mehr Gold von jedem Gegner, legendär wird manchmal einer zu Gold
        reward *= 1 + hero.bonus('gold');
        if (hero.hasLegendary('midas') && !enemy.stats.boss && Math.random() < 0.08) {
          reward *= 5;
          this.burst(enemy.x, enemy.y - 10, 40, 0xf0c040);
          this.floatText(enemy.x, enemy.y - 44, 'Zu Gold!', '#ffd860');
          sfx('coin');
        }
        reward = Math.round(reward);
        this.gold += reward;
        this.floatText(enemy.x, enemy.y - 20, `+${reward}`, '#e9c25a');
        // Erfahrung für den Helden, wenn er in der Nähe war
        if (dist <= XP_RADIUS) hero.gainXp(enemy.stats.reward * XP_FACTOR);
        if (dist <= 150) hero.onNearbyKill();
        if (enemy.onDefeat) enemy.onDefeat();
        // für das Totenheer von Hades merken, wer wo gefallen ist (keine Bosse und keine schon Auferstandenen)
        if (!enemy.stats.boss && !enemy.stats.risen && enemy.cowTimer <= 0) {
          this.fallen.push({ type: enemy.stats.sprite, path: enemy.path, x: enemy.x, y: enemy.y, nextPoint: enemy.nextPoint, traveled: enemy.traveled });
          if (this.fallen.length > 20) this.fallen.shift();
        }
        enemy.destroy();
        return false;
      }
      if (enemy.reachedEnd) {
        this.lives -= enemy.stats.livesCost || 1;
        if (import.meta.env.DEV) console.log(`[tor] ${enemy.stats.sprite} kommt durch (Welle ${this.waveIndex})`);
        this.guide?.on('lifeLost');
        sfx('lifeLost');
        enemy.destroy();
        return false;
      }
      return true;
    });

    this.updateThrone(delta);
    if (this.endingHold > 0) this.endingHold -= delta;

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
    if (this.endingHold > 0) return; // das Ende von Hades noch ansehen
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
    stopAmbient();
    if (won) {
      sfx('victory');
      this.showVictory();
      return;
    }
    sfx('defeat');

    // Niederlage: der Stand nach der letzten geschafften Welle bleibt,
    // so kann man auf dem Startbildschirm mit «Weiterspielen» die verlorene Welle nochmals versuchen
    // (auch mit leichterer Schwierigkeit).
    this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setDepth(50);
    this.add
      .text(640, 320, this.map.lostText || (this.mapId === 'map3' ? 'Die Unterwelt hat den Palast gestürmt.' : 'Die Unterwelt hat das Dorf erobert.'), {
        fontFamily: FONT,
        fontSize: '42px',
        color: '#ff8a7a',
      })
      .setOrigin(0.5)
      .setDepth(51);
    this.add
      .text(640, 390, 'Klicken: Auf dem Startbildschirm kannst du die Welle nochmals versuchen', { fontFamily: FONT, fontSize: '22px', color: '#f4e9dc' })
      .setOrigin(0.5)
      .setDepth(51);
    this.add
      .text(640, 428, 'Zu schwer? Dort kannst du auch die Schwierigkeit ändern.', { fontFamily: FONT, fontSize: '18px', color: '#bfae9c' })
      .setOrigin(0.5)
      .setDepth(51);

    // Kurz warten, damit ein Klick im Spiel nicht sofort neu startet
    this.time.delayedCall(400, () => {
      this.input.once('pointerdown', () => this.scene.start('TitleScene'));
    });
  }

  // Sieg: Sterne nach übrigen Leben (S1). Der Held nimmt Stufe, Items und Trophäen mit auf die nächste Karte;
  // gespeichert wird ein Stand «zwischen den Karten», weiter geht es auf der Landkarte.
  showVictory() {
    const stars = starsForLives(this.lives);
    this.stars[this.mapId] = Math.max(stars, this.stars[this.mapId] || 0);
    const campaign = {
      heroId: this.heroId,
      lastMap: this.mapId,
      nextMap: nextMapId(this.mapId),
      stars: { ...this.stars },
      seenTypes: [...this.seenTypes],
      hero: heroProgress(this.hero),
    };
    if (!this.testRun) saveCampaign(campaign);

    const entry = campaignEntry(this.mapId);
    const D = 50;
    makeStarTextures(this);
    makeSoftGlow(this);
    this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.65).setDepth(D);
    // Lichtstrahlen hinter den Sternen
    const glow = this.add.image(640, 290, 'fx-soft-glow').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(560, 300).setAlpha(0).setDepth(D);
    this.tweens.add({ targets: glow, alpha: 0.55, duration: 900 });
    const title = this.add
      .text(640, 170, `Sieg! ${entry ? entry.won : ''}`, {
        fontFamily: BUTTON_FONT,
        fontSize: '46px',
        fontStyle: '700',
        color: '#ffd860',
        stroke: '#3a0a06',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(D + 1)
      .setScale(0.6)
      .setAlpha(0);
    this.tweens.add({ targets: title, scale: 1, alpha: 1, duration: 500, ease: 'Back.easeOut' });

    // Drei Sterne, die geschafften springen nacheinander hinein
    for (let i = 0; i < 3; i++) {
      const x = 640 + (i - 1) * 110;
      const y = i === 1 ? 278 : 296;
      this.add.image(x, y, 'ui-star-empty').setScale(1.4).setDepth(D + 1);
      if (i >= stars) continue;
      const star = this.add.image(x, y, 'ui-star').setScale(0).setDepth(D + 2);
      this.tweens.add({
        targets: star,
        scale: 1.4,
        delay: 600 + i * 380,
        duration: 420,
        ease: 'Back.easeOut',
        onStart: () => {
          sfx('star', { vol: 0.8 });
          particles(this, x, y, {
            texture: 'fx-spark', count: 12, speed: [60, 160], life: 500, tint: [0xffd860, 0xffffff], scale: [1.2, 0.1], depth: D + 3,
          });
        },
      });
    }

    const last = !campaign.nextMap; // letzte Karte: danach kommt der Schluss
    const info = [
      `${this.lives} von ${this.map.startLives} Leben übrig`,
      last
        ? 'Das Tor zur Unterwelt ist für immer verschlossen.'
        : `${HEROES[this.heroId].name} (Stufe ${this.hero.level}) nimmt alle Items mit auf die nächste Karte.`,
    ];
    this.add
      .text(640, 410, info.join('\n'), { fontFamily: FONT, fontSize: '22px', color: '#f4e9dc', align: 'center', lineSpacing: 8 })
      .setOrigin(0.5)
      .setDepth(D + 1);
    if (this.testRun) {
      this.add
        .text(640, 470, '(Testlauf: wird nicht gespeichert)', { fontFamily: FONT, fontSize: '16px', color: '#bfae9c' })
        .setOrigin(0.5)
        .setDepth(D + 1);
    }

    // Kurz warten, damit ein Klick im Spiel nicht sofort weiterführt
    this.time.delayedCall(900, () => {
      goldButton(this, 640, 560, last ? 'Weiter' : 'Zur Landkarte', {
        width: 320,
        pulse: true,
        onClick: () =>
          last
            ? this.scene.start('EndingScene', { heroId: this.heroId, fromGame: !this.testRun })
            : this.scene.start('MapScene', { campaign, arrived: true }),
      }).setDepth(D + 2);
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
  // Nur zum Testen (?fxdemo): alle Effekte immer wieder gleichzeitig abspielen
  fxDemo() {
    const run = () => {
      this.lightning(160, 300);
      this.burst(420, 300, 90, 0x8b1a1a);
      particles(this, 420, 300, { texture: 'fx-smoke', count: 20, speed: [40, 120], life: 900, tint: [0x3a0a0a, 0x5a1010], scale: [1.4, 2.6], alpha: [0.8, 0] });
      this.throwBoulder(560, 470, 760, 330, 70, 0);
      this.spearRain(1060, 330, 85, 0, 3);
      this.spearLine(640, 600, 1000, 560, 30, 0);
      this.clubSpin({ x: 820, y: 130 }, 80);
      this.confuseBurst(1100, 130, 90);
      this.dustPuff(300, 560);
      this.shieldBubble({ x: 640, y: 450, shieldTimer: 99999 }, 24);
    };
    const fire = this.makeFireZone(250, 450, 70);
    const wrath = this.add.image(560, 160, 'fx-zone-wrath').setDepth(8).setScale(2);
    this.spawnEagle(GODS.zeus.powers[1]);
    run();
    this.time.addEvent({ delay: 1400, loop: true, callback: run });
    return { fire, wrath };
  }

  startAutotest() {
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('fxdemo')) this.fxDemo();
    if (!import.meta.env.DEV || !new URLSearchParams(window.location.search).has('autotest')) return;

    // Bauplätze (Nummern aus map1.js): 0 links, 13 Mitte-links, 15 Mitte, 4 oben Mitte,
    // 7 unten rechts, 8 rechts unten, 3 unten Mitte, 9 vor dem Tor, 5 oben rechts
    // Karte 3 (Plätze aus map3.js): zuerst dort, wo sich die zwei Wege treffen (3, 2, 7, 6),
    // dann am gemeinsamen Weg in der Mitte (11, 12, 18), dann an den Eingängen (4, 5)
    const plan3 = [
      ['build', 3, 'archer'],
      ['build', 2, 'archer'],
      ['build', 7, 'barracks'],
      ['build', 6, 'temple'],
      ['build', 11, 'archer'],
      ['upgrade', 3],
      ['upgrade', 2],
      ['build', 12, 'archer'],
      ['upgrade', 7],
      ['upgrade', 6],
      ['build', 18, 'temple'],
      ['upgrade', 11],
      ['upgrade', 12],
      ['build', 4, 'archer'],
      ['build', 5, 'archer'],
      ['upgrade', 3],
      ['upgrade', 2],
      ['upgrade', 18],
      ['upgrade', 6],
      ['upgrade', 7],
      ['upgrade', 11],
      ['upgrade', 12],
      ['build', 14, 'barracks'],
      ['upgrade', 4],
      ['upgrade', 5],
      ['upgrade', 18],
      ['upgrade', 14],
      ['upgrade', 4],
      ['upgrade', 5],
      ['upgrade', 14],
    ];
    // Karte 4 (Plätze aus map4.js): zuerst dort, wo sich die drei Wege treffen (9, 6, 8, 7),
    // dann am gemeinsamen Weg (10, 14, 11, 13, 12), dann zwischen den Wegen (5, 4) und vor den Höhlen (1, 2, 0, 3)
    const plan4 = [
      ['build', 9, 'archer'],
      ['build', 6, 'archer'],
      ['build', 8, 'barracks'],
      ['build', 10, 'temple'],
      ['upgrade', 9],
      ['upgrade', 6],
      ['build', 7, 'archer'],
      ['build', 14, 'archer'],
      ['upgrade', 10],
      ['upgrade', 8],
      ['build', 11, 'archer'],
      ['build', 13, 'temple'],
      ['upgrade', 7],
      ['upgrade', 14],
      ['upgrade', 9],
      ['upgrade', 6],
      ['build', 12, 'archer'],
      ['upgrade', 10],
      ['upgrade', 13],
      ['upgrade', 11],
      ['build', 5, 'archer'],
      ['build', 4, 'archer'],
      ['upgrade', 8],
      ['upgrade', 7],
      ['upgrade', 14],
      ['upgrade', 12],
      ['upgrade', 13],
      ['upgrade', 11],
      ['upgrade', 5],
      ['upgrade', 4],
      ['build', 1, 'temple'],
      ['build', 2, 'temple'],
      ['upgrade', 12],
      ['upgrade', 5],
      ['upgrade', 4],
      ['upgrade', 1],
      ['upgrade', 2],
      ['upgrade', 1],
      ['upgrade', 2],
      ['build', 0, 'archer'],
      ['build', 3, 'archer'],
      ['upgrade', 0],
      ['upgrade', 3],
      ['upgrade', 0],
      ['upgrade', 3],
    ];
    const plan = this.mapId === 'map3' ? plan3 : this.mapId === 'map4' ? plan4 : [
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
    // Testschalter zum Messen der Balance: ?notowers (Held allein), ?nogod, ?noitems,
    // ?nohero (nur Türme: der Held steht herum, keine Fähigkeiten, Götter oder Items),
    // ?casual (normaler Spieler: der Held greift an, aber keine Fähigkeiten, Götter oder Items)
    const q = new URLSearchParams(window.location.search);
    if (q.has('notowers')) plan.length = 0;
    // ?autotest&shop: nur den Händler öffnen (zum Anschauen), der Testspieler spielt nicht
    if (q.has('shop')) {
      this.gold = 5000;
      this.shop.open();
      return;
    }
    // Der Plan ist für Karte 1 gemacht: auf anderen Karten nur Plätze, die es dort gibt
    for (let i = plan.length - 1; i >= 0; i--) if (plan[i][1] >= this.spotCircles.length) plan.splice(i, 1);
    let step = 0;
    const costOf = (action) => {
      const entry = this.spotCircles[action[1]];
      return action[0] === 'build' ? TOWERS[action[2]].levels[0].cost : entry.tower.upgradeCost;
    };
    const anchor = { x: 600, y: 330 }; // hier wartet der Held, wenn nichts los ist
    const skillOrder = [2, 0, 1];
    let buildWait = 0;

    // ?tempo=1: in normaler Geschwindigkeit zuschauen (z. B. um Animationen anzusehen)
    this.speed = Number(new URLSearchParams(window.location.search).get('tempo')) || 4;
    this.tweens.timeScale = this.speed;
    // ?autotest&gold=3000: viel Startgold, um Items bis legendär zu prüfen
    const extraGold = Number(new URLSearchParams(window.location.search).get('gold'));
    if (extraGold) this.gold = extraGold;
    // ?autotest&carry=10: der Held kommt wie im echten Spiel von der letzten Karte, mit Stufe 10,
    // epischer Ausrüstung und den Trophäen der früheren Bosse (sonst beginnt er im Test auf Stufe 1 ohne Items)
    const carry = Number(q.get('carry'));
    if (carry > 1) {
      const h = this.hero;
      Object.assign(h, { level: carry, xp: 0, skillPoints: carry - 1 });
      const itemParam = q.get('items');
      const wish = itemParam ? itemParam.split(',') : ['sword', 'belt', 'string', 'hoplon'];
      wish.slice(0, h.gear.length).forEach((id, i) => {
        h.gear[i] = { id, rarity: 2, spent: GEAR_COSTS[0] + GEAR_COSTS[1] + GEAR_COSTS[2] };
      });
      // Trophäen der Bosse vor dieser Karte (Medusa ab Karte 3, Minotaurus ab Karte 4)
      const earlier = TROPHY_ORDER.slice(0, Math.max(0, Number(this.mapId.slice(3)) - 2));
      for (const id of earlier) if (!h.trophies.includes(id)) h.trophies.push(id);
      h.health = h.maxHealth;
      this.updateHeroPanel();
      this.updateInventory();
      console.log(`[autotest] Held kommt mit Stufe ${carry}, Items ${wish.join(',')} episch, Trophäen ${earlier.join(',') || '-'}`);
    }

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
          if (this.waveIndex >= 2 && !q.has('noitems') && !q.has('nohero') && !q.has('casual')) {
            if (!new URLSearchParams(window.location.search).has('potions') && !h.potions.some((p) => p && p.id === 'nectar') && this.gold >= POTIONS.nectar.cost + 40) {
              this.buyPotion('nectar');
            }
            // ?autotest&potions=caltrops,pomegranate: diese Tränke kaufen (zum Prüfen)
            const potionParam = new URLSearchParams(window.location.search).get('potions');
            for (const id of potionParam ? potionParam.split(',') : []) {
              if (!h.potions.some((p) => p && p.id === id) && this.canAddPotion(id) && this.gold >= POTIONS[id].cost) this.buyPotion(id);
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
        if (h.dead || q.has('nohero')) return;
        const nectar = h.potions.findIndex((p) => p && p.id === 'nectar');
        if (nectar >= 0 && h.health < h.maxHealth * 0.35) this.usePotion(nectar);
        const pom = h.potions.findIndex((p) => p && p.id === 'pomegranate');
        if (pom >= 0 && h.health < h.maxHealth * 0.5 && h.pomTimer <= 0) this.usePotion(pom);
        const spikes = h.potions.findIndex((p) => p && p.id === 'caltrops');
        const near = this.enemies.find((e) => e.targetable && !e.flying && Math.hypot(e.x - h.x, e.y - h.y) < 300);
        if (spikes >= 0 && near && this.caltropZones.length === 0) {
          this.throwCaltrops(spikes, near.x, near.y);
          console.log('[autotest] Fussangeln geworfen');
        }
        const wind = h.potions.findIndex((p) => p && p.id === 'aiolos');
        if (wind >= 0 && near && Math.hypot(near.x - h.x, near.y - h.y) < 200) this.blowAiolos(wind, near.x, near.y);
        const bows = h.potions.findIndex((p) => p && p.id === 'artemis');
        if (bows >= 0 && this.enemies.filter((e) => e.targetable).length >= 6) this.usePotion(bows);
        // Trojanisches Pferd: wenn mindestens 4 täuschbare Gegner in der Nähe sind
        const horse = h.potions.findIndex((p) => p && p.id === 'trojan');
        const fools = this.enemies.filter((e) => e.targetable && !e.stats.boss && !e.stats.ghost && Math.hypot(e.x - h.x, e.y - h.y) < 280);
        if (horse >= 0 && fools.length >= 4 && this.trojanHorses.length === 0) {
          this.placeTrojanHorse(horse, fools[0].x, fools[0].y);
          console.log('[autotest] Trojanisches Pferd gestellt');
        }
        let target = null;
        for (const e of this.enemies) {
          if (!h.canAttack(e) || Math.hypot(e.x - h.x, e.y - h.y) > 350) continue;
          if (!target || e.traveled > target.traveled) target = e;
        }
        if (target) {
          if (h.forcedTarget !== target) h.orderAttack(target);
          if (q.has('casual')) return;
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
            if (front && this.godCooldowns[i] <= 0 && !q.has('nogod')) this.useGodPower(i, front.x, front.y);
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
