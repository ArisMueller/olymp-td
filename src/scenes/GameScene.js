import Phaser from 'phaser';
import { MAP1 } from '../data/map1.js';
import { TOWERS } from '../data/towers.js';
import { ENEMIES } from '../data/enemies.js';
import { WAVES_MAP1 } from '../data/waves.js';
import { Enemy } from '../objects/Enemy.js';
import { Tower } from '../objects/Tower.js';
import { Arrow } from '../objects/Arrow.js';

const FONT = 'Georgia, serif';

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
    this.state = 'playing'; // 'playing', 'won' oder 'lost'

    this.enemies = [];
    this.towers = [];
    this.arrows = [];

    this.drawMap();
    this.createBuildSpots();
    this.createHud();
    this.updateHud();

    // Testmodus (nur auf dem eigenen PC): Adresse mit ?autotest öffnen,
    // dann baut das Spiel selbst zwei Türme und startet die erste Welle.
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('autotest')) {
      this.spotCircles.slice(0, 2).forEach(({ spot, circle }) => this.tryBuild(spot, circle));
      this.startNextWave();
      this.time.addEvent({
        delay: 1000,
        loop: true,
        callback: () =>
          console.log(
            `[autotest] Gegner: ${this.enemies.length}, noch zu kommen: ${this.spawnQueue.length}, ` +
              `Gold: ${this.gold}, Leben: ${this.lives}, Welle: ${this.waveIndex}`
          ),
      });
    }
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

  createBuildSpots() {
    const tower = TOWERS.archer;
    this.rangePreview = this.add.circle(0, 0, tower.range).setStrokeStyle(2, 0xffffff, 0.6).setVisible(false);
    this.rangePreview.setFillStyle(0xffffff, 0.08).setDepth(30);

    this.spotCircles = [];
    for (const spot of this.map.buildSpots) {
      const circle = this.add.circle(spot.x, spot.y, 30, this.map.colors.spot).setStrokeStyle(3, 0x4a4030);
      circle.setInteractive({ useHandCursor: true });
      spot.used = false;
      this.spotCircles.push({ spot, circle });

      circle.on('pointerover', () => {
        if (spot.used || this.state !== 'playing') return;
        circle.setStrokeStyle(3, 0xffffff);
        this.rangePreview.setPosition(spot.x, spot.y).setVisible(true);
      });
      circle.on('pointerout', () => {
        circle.setStrokeStyle(3, 0x4a4030);
        this.rangePreview.setVisible(false);
      });
      circle.on('pointerdown', () => this.tryBuild(spot, circle));
    }
  }

  tryBuild(spot, circle) {
    if (spot.used || this.state !== 'playing') return;
    const stats = TOWERS.archer;

    if (this.gold < stats.cost) {
      this.floatText(spot.x, spot.y - 40, 'Zu wenig Gold', '#ff8a7a');
      return;
    }

    this.gold -= stats.cost;
    spot.used = true;
    circle.disableInteractive();
    circle.setStrokeStyle(3, 0x4a4030);
    this.rangePreview.setVisible(false);
    this.towers.push(new Tower(this, stats, spot.x, spot.y));
    this.updateHud();
  }

  // ---------- Anzeige oben und Knopf ----------

  createHud() {
    this.add.rectangle(0, 0, 1280, 44, 0x14100d, 0.75).setOrigin(0, 0).setDepth(40);
    this.hudText = this.add
      .text(16, 10, '', { fontFamily: FONT, fontSize: '22px', color: '#f4e9dc' })
      .setDepth(41);

    this.add
      .text(1264, 12, `Bogenschützen-Turm: ${TOWERS.archer.cost} Gold · Bauplatz anklicken`, {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#e9c25a',
      })
      .setOrigin(1, 0)
      .setDepth(41);

    // Knopf «Welle starten» unten rechts
    this.waveButton = this.add
      .rectangle(1150, 680, 220, 52, 0xd8743a)
      .setStrokeStyle(3, 0x14100d)
      .setInteractive({ useHandCursor: true })
      .setDepth(40);
    this.waveButtonText = this.add
      .text(1150, 680, '', { fontFamily: FONT, fontSize: '22px', color: '#1c0c02' })
      .setOrigin(0.5)
      .setDepth(41);
    this.waveButton.on('pointerdown', () => this.startNextWave());
  }

  updateHud() {
    this.hudText.setText(
      `Gold: ${this.gold}     Leben: ${this.lives}     Welle: ${this.waveIndex} / ${this.waves.length}`
    );

    const canStart = this.state === 'playing' && this.spawnQueue.length === 0 && this.waveIndex < this.waves.length;
    this.waveButton.setAlpha(canStart ? 1 : 0.4);
    this.waveButtonText.setAlpha(canStart ? 1 : 0.4);
    this.waveButtonText.setText(this.waveIndex === 0 ? 'Erste Welle ▶' : 'Nächste Welle ▶');
  }

  // ---------- Wellen ----------

  startNextWave() {
    if (this.state !== 'playing') return;
    if (this.spawnQueue.length > 0) return; // die aktuelle Welle kommt noch
    if (this.waveIndex >= this.waves.length) return;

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
    if (this.spawnQueue.length === 0) return;
    this.spawnTimer -= delta;
    if (this.spawnTimer > 0) return;

    const next = this.spawnQueue.shift();
    this.enemies.push(new Enemy(this, ENEMIES[next.type], this.map.path));
    this.spawnTimer = next.wait;

    if (this.spawnQueue.length === 0) this.updateHud();
  }

  // ---------- Schiessen ----------

  fireArrow(tower, target) {
    const s = tower.stats;
    this.arrows.push(new Arrow(this, tower.x, tower.y, target, s.damage, s.arrowSpeed));
  }

  // ---------- Spielablauf (läuft viele Male pro Sekunde) ----------

  update(time, delta) {
    if (this.state !== 'playing') return;

    this.updateSpawning(delta);

    for (const enemy of this.enemies) enemy.update(delta);
    for (const tower of this.towers) tower.update(delta, this.enemies);
    for (const arrow of this.arrows) arrow.update(delta);

    // Getroffene Pfeile wegräumen
    this.arrows = this.arrows.filter((arrow) => {
      if (arrow.done) arrow.destroy();
      return !arrow.done;
    });

    // Besiegte und durchgekommene Gegner wegräumen
    let changed = false;
    this.enemies = this.enemies.filter((enemy) => {
      if (enemy.dead) {
        this.gold += enemy.stats.reward;
        this.floatText(enemy.x, enemy.y - 20, `+${enemy.stats.reward}`, '#e9c25a');
        enemy.destroy();
        changed = true;
        return false;
      }
      if (enemy.reachedEnd) {
        this.lives -= 1;
        enemy.destroy();
        changed = true;
        return false;
      }
      return true;
    });
    if (changed) this.updateHud();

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
    this.updateHud();
    this.rangePreview.setVisible(false);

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
}
