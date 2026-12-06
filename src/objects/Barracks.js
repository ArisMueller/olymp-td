import { Building } from './Building.js';
import { Soldier } from './Soldier.js';

// So nah müssen Gegner am Sammelplatz sein, damit die Hopliten sie angreifen
const BLOCK_RANGE = 75;

// Die Hoplitenkaserne schickt Hopliten auf den Weg.
// Sie stehen an einem Sammelplatz (der nächste Punkt auf dem Weg) und halten Gegner auf.
export class Barracks extends Building {
  constructor(scene, type, def, x, y, path) {
    super(scene, type, def, x, y);
    this.rally = nearestPointOnPath(path, x, y);
    this.flag = scene.add.triangle(this.rally.x + 4, this.rally.y - 30, 0, 0, 0, 14, 14, 7, 0xb5523a).setDepth(4);
    this.pole = scene.add.rectangle(this.rally.x, this.rally.y - 24, 2, 26, 0x3a2a1a).setDepth(4);

    this.soldiers = [];
    for (let i = 0; i < this.stats.soldiers; i++) {
      this.soldiers.push(new Soldier(scene, this, i));
    }
  }

  update(delta, enemies) {
    for (const soldier of this.soldiers) soldier.update(delta, enemies);
  }

  // Sucht einen Gegner für einen Hopliten:
  // zuerst einen, der noch von niemandem aufgehalten wird, sonst hilft er bei einem Kampf mit.
  findEnemyFor(soldier, enemies) {
    let free = null;
    let busy = null;
    for (const enemy of enemies) {
      if (!enemy.targetable || enemy.flying) continue; // Flieger erreichen Hopliten nicht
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

  // Neuer Sammelplatz (in der Bauphase vom Spieler gewählt)
  setRally(point) {
    this.rally = { x: point.x, y: point.y };
    this.flag.setPosition(point.x + 4, point.y - 30);
    this.pole.setPosition(point.x, point.y - 24);
    for (const soldier of this.soldiers) soldier.updatePost();
  }

  onUpgrade() {
    for (const soldier of this.soldiers) soldier.applyLevel();
  }

  destroy() {
    super.destroy();
    this.flag.destroy();
    this.pole.destroy();
    for (const soldier of this.soldiers) soldier.destroy();
  }
}

// Findet den Punkt auf dem Weg, der am nächsten bei (x, y) liegt
export function nearestPointOnPath(path, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len2 = abx * abx + aby * aby;
    let t = ((x - a.x) * abx + (y - a.y) * aby) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = a.x + abx * t;
    const py = a.y + aby * t;
    const d = Math.hypot(px - x, py - y);
    if (d < bestDist) {
      bestDist = d;
      best = { x: px, y: py };
    }
  }
  return best;
}
