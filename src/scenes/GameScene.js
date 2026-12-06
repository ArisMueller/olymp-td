import Phaser from 'phaser';
import { MAP1 } from '../data/map1.js';
import { TOWERS, BUILD_ORDER } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { WAVES_MAP1, WAVE_PAUSE } from '../data/waves.js';
import { Enemy } from '../objects/Enemy.js';
import { Tower } from '../objects/Tower.js';
import { Barracks } from '../objects/Barracks.js';
import { Projectile } from '../objects/Projectile.js';
import { TowerMenu } from '../ui/TowerMenu.js';

const FONT = 'Georgia, serif';
const BLOCK_PREVIEW = 75; // Grösse des Kreises, der zeigt, wo Hopliten kämpfen

// Die Spielszene: Hier läuft eine Karte von Anfang bis Ende.
export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.map = MAP1;
    this.waves = WAVES_MAP1;

    this.gold = this.map.startGold;
    this.lives = this.map.startLives;
    this.waveIndex = 0; // wie viele Wellen schon gestartet wurden
    this.spawnQueue = []; // Gegner, die in der aktuellen Welle noch kommen
    this.spawnTimer = 0;
    this.countdown = null; // Zeit bis zur nächsten Welle (null = kein Countdown)
    this.state = 'playing'; // 'playing', 'won' oder 'lost'
    this.paused = false;
    this.speed = 1;

    this.enemies = [];
    this.towers = [];
    this.projectiles = [];

    this.drawMap();
    this.rangePreview = this.add.circle(0, 0, 100).setDepth(30).setVisible(false);
    this.rangePreview.setStrokeStyle(2, 0xffffff, 0.6).setFillStyle(0xffffff, 0.08);
    this.menu = new TowerMenu(this);
    this.createBuildSpots();
    this.createHud();
    this.createControls();
    this.updateHud();

    // Klick ins Leere schliesst das Menü
    this.input.on('pointerdown', (pointer, over) => {
      if (!over.some((obj) => obj.getData && obj.getData('keepMenu'))) {
        this.menu.close();
      }
    });

    this.startAutotest();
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

  // ---------- Bauplätze und Bauen ----------

  createBuildSpots() {
    this.spotCircles = [];
    for (const spot of this.map.buildSpots) {
      const circle = this.add.circle(spot.x, spot.y, 30, this.map.colors.spot).setStrokeStyle(3, 0x4a4030);
      circle.setInteractive({ useHandCursor: true });
      circle.setData('keepMenu', true);
      const entry = { spot, circle, tower: null };
      this.spotCircles.push(entry);

      circle.on('pointerover', () => {
        if (!entry.tower && this.state === 'playing') circle.setStrokeStyle(3, 0xffffff);
      });
      circle.on('pointerout', () => circle.setStrokeStyle(3, 0x4a4030));
      circle.on('pointerdown', () => this.openBuildMenu(entry));
    }
  }

  openBuildMenu(entry) {
    if (entry.tower || this.state !== 'playing') return;
    const { spot } = entry;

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
      if (!this.menu.isOpen) this.hideRange();
    });
    tower.base.on('pointerdown', () => this.openTowerMenu(entry));

    this.updateHud();
  }

  // Zeigt die Reichweite eines Turms oder den Kampfbereich einer Kaserne
  showTowerArea(tower, nextLevel = false) {
    const stats = tower.def.levels[tower.level + (nextLevel ? 1 : 0)];
    if (tower.def.kind === 'barracks') this.showRange(tower.rally.x, tower.rally.y, BLOCK_PREVIEW);
    else this.showRange(tower.x, tower.y, stats.range);
  }

  openTowerMenu(entry) {
    if (this.state !== 'playing') return;
    const tower = entry.tower;
    const options = [];

    if (tower.canUpgrade) {
      const cost = tower.upgradeCost;
      options.push({
        title: `Ausbauen`,
        sub: `${cost} Gold`,
        enabled: true,
        warn: this.gold < cost,
        onClick: () => this.upgrade(tower),
        onHover: (on) => this.showTowerArea(tower, on),
      });
    } else {
      options.push({ title: 'Höchste Stufe', sub: 'III', enabled: false });
    }
    options.push({
      title: 'Verkaufen',
      sub: `+${tower.sellValue} Gold`,
      enabled: true,
      onClick: () => this.sell(entry),
    });

    this.menu.open(tower.x, tower.y, options, () => this.hideRange());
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

  // ---------- Anzeige oben, Wellen-Knopf ----------

  createHud() {
    this.add.rectangle(0, 0, 1280, 44, 0x14100d, 0.75).setOrigin(0, 0).setDepth(40);
    this.hudText = this.add
      .text(16, 10, '', { fontFamily: FONT, fontSize: '22px', color: '#f4e9dc' })
      .setDepth(41);

    this.add
      .text(1264, 13, 'Bauplatz anklicken zum Bauen · Leertaste: Pause · T: Tempo', {
        fontFamily: FONT,
        fontSize: '15px',
        color: '#e9c25a',
      })
      .setOrigin(1, 0)
      .setDepth(41);

    // Knopf «Welle starten» unten rechts
    this.waveButton = this.add
      .rectangle(1105, 680, 330, 52, 0xd8743a)
      .setStrokeStyle(3, 0x14100d)
      .setInteractive({ useHandCursor: true })
      .setDepth(40);
    this.waveButton.setData('keepMenu', false);
    this.waveButtonText = this.add
      .text(1105, 680, '', { fontFamily: FONT, fontSize: '20px', color: '#1c0c02' })
      .setOrigin(0.5)
      .setDepth(41);
    this.waveButton.on('pointerdown', () => this.startNextWave(true));
  }

  updateHud() {
    this.hudText.setText(
      `Gold: ${this.gold}     Leben: ${this.lives}     Welle: ${this.waveIndex} / ${this.waves.length}`
    );

    const spawning = this.spawnQueue.length > 0;
    const moreWaves = this.waveIndex < this.waves.length;
    const canStart = this.state === 'playing' && !spawning && moreWaves;
    this.waveButton.setAlpha(canStart ? 1 : 0.4);
    this.waveButtonText.setAlpha(canStart ? 1 : 0.4);

    let label;
    if (this.waveIndex === 0) label = 'Erste Welle ▶';
    else if (spawning) label = 'Welle läuft …';
    else if (!moreWaves) label = 'Letzte Welle';
    else if (this.countdown !== null) {
      const secs = Math.ceil(this.countdown / 1000);
      label = `Nächste Welle in ${secs} s ▶ +${secs} Gold`;
    } else label = 'Nächste Welle ▶';
    if (this.waveButtonText.text !== label) this.waveButtonText.setText(label);
  }

  // ---------- Pause und Tempo ----------

  createControls() {
    const makeButton = (x, text, onClick) => {
      const rect = this.add
        .rectangle(x, 680, 130, 46, 0x2b1e15, 0.95)
        .setStrokeStyle(2, 0xd8743a)
        .setInteractive({ useHandCursor: true })
        .setDepth(40);
      const label = this.add
        .text(x, 680, text, { fontFamily: FONT, fontSize: '18px', color: '#f4e9dc' })
        .setOrigin(0.5)
        .setDepth(41);
      rect.on('pointerdown', onClick);
      return label;
    };
    this.pauseLabel = makeButton(80, '⏸ Pause', () => this.togglePause());
    this.speedLabel = makeButton(220, 'Tempo 1×', () => this.toggleSpeed());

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
  }

  toggleSpeed() {
    this.speed = this.speed === 1 ? 2 : 1;
    this.speedLabel.setText(`Tempo ${this.speed}×`);
  }

  // ---------- Wellen ----------

  // early = true, wenn der Spieler den Knopf gedrückt hat
  startNextWave(early) {
    if (this.state !== 'playing') return;
    if (this.spawnQueue.length > 0) return; // die aktuelle Welle kommt noch
    if (this.waveIndex >= this.waves.length) return;

    // Bonus-Gold, wenn man früher startet
    if (early && this.countdown !== null) {
      const bonus = Math.ceil(this.countdown / 1000);
      if (bonus > 0) {
        this.gold += bonus;
        this.floatText(1105, 630, `+${bonus} Gold Bonus`, '#e9c25a');
      }
    }
    this.countdown = null;

    // Aus den Gruppen der Welle eine Liste machen: welcher Gegner, nach welcher Wartezeit
    const wave = this.waves[this.waveIndex];
    for (const group of wave) {
      for (let i = 0; i < group.count; i++) {
        this.spawnQueue.push({ type: group.type, wait: group.gap });
      }
    }
    this.spawnTimer = 0;
    this.waveIndex += 1;
    this.updateHud();
  }

  updateSpawning(delta) {
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= delta;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift();
        this.enemies.push(new Enemy(this, ENEMIES[next.type], this.map.path));
        this.spawnTimer = next.wait;
        // Alle Gegner dieser Welle sind unterwegs: Countdown zur nächsten Welle beginnt
        if (this.spawnQueue.length === 0 && this.waveIndex < this.waves.length) {
          this.countdown = WAVE_PAUSE;
        }
      }
    } else if (this.countdown !== null) {
      this.countdown -= delta;
      if (this.countdown <= 0) this.startNextWave(false);
    }
  }

  // ---------- Schiessen ----------

  fireProjectile(tower, target) {
    const look = tower.def.projectile;
    this.projectiles.push(new Projectile(this, tower.x, tower.y, target, tower.stats.damage, look));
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
    for (const p of this.projectiles) p.update(delta);

    // Getroffene Geschosse wegräumen
    this.projectiles = this.projectiles.filter((p) => {
      if (p.done) p.destroy();
      return !p.done;
    });

    // Besiegte und durchgekommene Gegner wegräumen
    this.enemies = this.enemies.filter((enemy) => {
      if (enemy.dead) {
        this.gold += enemy.stats.reward;
        this.floatText(enemy.x, enemy.y - 20, `+${enemy.stats.reward}`, '#e9c25a');
        enemy.destroy();
        return false;
      }
      if (enemy.reachedEnd) {
        this.lives -= 1;
        enemy.destroy();
        return false;
      }
      return true;
    });

    this.updateHud();
    this.checkEnd();
  }

  checkEnd() {
    if (this.lives <= 0) {
      this.lives = 0;
      this.endGame(false);
      return;
    }
    const allWavesSent = this.waveIndex >= this.waves.length && this.spawnQueue.length === 0;
    if (allWavesSent && this.enemies.length === 0) {
      this.endGame(true);
    }
  }

  endGame(won) {
    this.state = won ? 'won' : 'lost';
    this.menu.close();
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
      this.input.once('pointerdown', () => this.scene.restart());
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
  // Adresse mit ?autotest öffnen: Das Spiel baut selbst Türme, startet die Wellen
  // und meldet jede Sekunde den Zustand in der Browser-Konsole.
  startAutotest() {
    if (!import.meta.env.DEV || !new URLSearchParams(window.location.search).has('autotest')) return;

    this.gold = 1000;
    const plan = [
      [1, 'barracks'],
      [0, 'archer'],
      [2, 'temple'],
      [3, 'archer'],
    ];
    for (const [i, type] of plan) this.build(this.spotCircles[i], type);
    this.upgrade(this.spotCircles[0].tower);
    this.toggleSpeed();
    this.startNextWave(true);

    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        const barracks = this.towers.find((t) => t.def.kind === 'barracks');
        const alive = barracks ? barracks.soldiers.filter((s) => !s.dead).length : 0;
        const blocked = this.enemies.filter((e) => e.blocker).length;
        console.log(
          `[autotest] Welle ${this.waveIndex}, Gegner ${this.enemies.length} (aufgehalten ${blocked}), ` +
            `Hopliten am Leben ${alive}, Gold ${this.gold}, Leben ${this.lives}, ` +
            `Countdown ${this.countdown === null ? '-' : Math.ceil(this.countdown / 1000)}, Zustand ${this.state}`
        );
        if (this.countdown !== null && this.countdown < WAVE_PAUSE - 3000) this.startNextWave(true);
      },
    });
  }
}
