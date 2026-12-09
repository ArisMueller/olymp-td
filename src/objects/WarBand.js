import { Soldier } from './Soldier.js';

const BLOCK_RANGE = 75; // wie bei der Kaserne

// Ares' «Ruf zu den Waffen»: Ein Trupp wilder Krieger erscheint auf dem Weg,
// hält Gegner auf und verschwindet nach einer Weile wieder.
// Die Krieger kämpfen genau wie Hopliten, nur ohne Kaserne und ohne Nachschub.
export class WarBand {
  constructor(scene, power, point) {
    this.scene = scene;
    this.x = point.x;
    this.y = point.y;
    this.rally = { x: point.x, y: point.y };
    this.timer = power.duration;
    // Krieger des Ares sind rot; aus dem Trojanischen Pferd springen griechische Elite-Hopliten (power.hoplites)
    this.soldierColor = power.hoplites ? null : 0xe0563b;
    this.level = power.hoplites ? 2 : 0;
    // Werte für die Krieger (gleiche Namen wie bei den Kasernen-Stufen)
    this.stats = {
      health: power.health,
      damage: power.damage,
      attackDelay: power.attackDelay,
      respawn: Infinity, // gefallene Krieger kommen nicht zurück
    };
    this.soldiers = [];
    for (let i = 0; i < power.count; i++) {
      const s = new Soldier(scene, this, i);
      s.x = s.post.x;
      s.y = s.post.y;
      s.draw();
      this.soldiers.push(s);
    }
  }

  get done() {
    return this.timer <= 0 || this.soldiers.every((s) => s.dead);
  }

  update(delta, enemies) {
    this.timer -= delta;
    for (const s of this.soldiers) s.update(delta, enemies);
    // Kurz vor dem Ende blinken sie
    const alpha = this.timer < 2000 ? 0.4 + 0.6 * Math.abs(Math.sin(this.timer / 150)) : 1;
    for (const s of this.soldiers) s.body.setAlpha(alpha);
  }

  findEnemyFor(soldier, enemies) {
    let free = null;
    let busy = null;
    for (const enemy of enemies) {
      if (!enemy.targetable || enemy.flying || enemy.stats.ghost) continue;
      if (Math.hypot(enemy.x - this.rally.x, enemy.y - this.rally.y) > BLOCK_RANGE) continue;
      if (!enemy.blocker) {
        if (!free || enemy.traveled > free.traveled) free = enemy;
      } else if (!busy) {
        busy = enemy;
      }
    }
    if (free) {
      free.blocker = soldier;
      return free;
    }
    return busy;
  }

  isInBlockRange(enemy) {
    return Math.hypot(enemy.x - this.rally.x, enemy.y - this.rally.y) <= BLOCK_RANGE + 30;
  }

  destroy() {
    for (const s of this.soldiers) s.destroy();
  }
}
