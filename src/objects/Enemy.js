import Phaser from 'phaser';

// Ein Gegner läuft den Weg entlang, bis er besiegt wird oder das Stadttor erreicht.
// Er ist eine Pixel-Figur (art/units.js) mit Lebensbalken.
// Seine Werte und Fähigkeiten stehen in data/enemies.js.

const FLY_HEIGHT = 22; // so hoch über dem Weg fliegen fliegende Gegner
const REVIVE_TIME = 1500; // so lange liegt ein Skelett am Boden, bevor es aufsteht

export class Enemy {
  // healthFactor: spätere Wellen schicken zähere Gegner (z. B. 1.3 = 30 % mehr Leben)
  constructor(scene, stats, path, healthFactor = 1) {
    this.scene = scene;
    this.stats = stats;
    this.path = path;

    this.maxHealth = stats.health * healthFactor;
    this.health = this.maxHealth;
    this.nextPoint = 1; // zu welchem Wegpunkt er gerade läuft
    this.traveled = 0; // wie weit er schon gelaufen ist (für die Zielwahl der Türme)
    this.x = path[0].x;
    this.y = path[0].y;

    this.dead = false;
    this.reachedEnd = false;
    this.flying = !!stats.flying;
    this.revivesLeft = stats.revives || 0;
    this.downed = false; // liegt am Boden (Skelett vor dem Aufstehen)
    this.downTimer = 0;

    this.blocker = null; // der Hoplit (oder Held), der ihn gerade aufhält
    this.attackCooldown = 0;
    this.rangedCooldown = 0;

    // Zustände durch Heldenfähigkeiten
    this.stunTimer = 0; // betäubt oder festgehalten: kann nichts tun
    this.stunKind = 'stun'; // 'stun' (betäubt) oder 'held' (festgehalten)
    this.confuseTimer = 0; // verwirrt: greift andere Gegner an

    // Zustände durch Götterkräfte
    this.fearTimer = 0; // Ares: rennt den Weg zurück
    this.slowTimer = 0; // läuft langsamer (Faktor slowFactor)
    this.slowFactor = 1;
    this.curseTimer = 0; // Hera: nimmt mehr Schaden (Faktor curseFactor)
    this.curseFactor = 1;
    this.cowTimer = 0; // Hera: ist eine Kuh
    this.burnTimer = 0; // brennt (legendäres Schwert): verliert laufend Leben
    this.burnDps = 0;

    this.createShapes();
  }

  // Kann ein Turm ihn gerade anvisieren?
  get targetable() {
    return !this.dead && !this.reachedEnd && !this.downed;
  }

  // Wo er gezeichnet wird (Flieger etwas höher als ihr Schatten)
  get drawY() {
    return this.flying ? this.y - FLY_HEIGHT : this.y;
  }

  createShapes() {
    const { size } = this.stats;
    const scene = this.scene;
    const depth = this.flying ? 25 : 10;

    // Schatten am Boden (bei Fliegern weiter unten, damit man sieht, dass sie fliegen)
    this.shadow = scene.add
      .ellipse(this.x, this.y, size * 1.1, size * 0.4, 0x000000, this.flying ? 0.3 : 0.25)
      .setDepth(9);

    // Pixel-Figur (schaut nach rechts, nach links wird sie gespiegelt)
    this.texKey = `enemy-${this.stats.sprite}`;
    this.body = scene.add.image(this.x, this.y, this.texKey).setDepth(depth);
    this.flashTimer = 0; // kurz weiss aufblitzen, wenn er getroffen wird
    this.walkPhase = Math.random() * Math.PI * 2;
    this.lastX = this.x;

    const barW = size + 6;
    this.barBack = scene.add.rectangle(0, 0, barW, 5, 0x000000).setOrigin(0, 0.5).setDepth(depth + 1);
    this.bar = scene.add.rectangle(0, 0, barW, 5, 0x6fd16f).setOrigin(0, 0.5).setDepth(depth + 2);

    if (this.stats.boss) {
      this.nameText = scene.add
        .text(0, 0, this.stats.name, {
          fontFamily: 'Georgia, serif',
          fontSize: '16px',
          color: '#ffffff',
          stroke: '#000000',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(depth + 2);
    }
    this.draw();
  }

  // Wie schnell er gerade läuft (Kühe trotten, Verlangsamte schleichen)
  get speed() {
    let s = this.stats.speed;
    if (this.cowTimer > 0) s *= 0.4;
    if (this.slowTimer > 0) s *= this.slowFactor;
    return s;
  }

  update(delta) {
    if (this.dead || this.reachedEnd) return;

    // Götter-Zustände laufen ab
    if (this.slowTimer > 0) this.slowTimer -= delta;
    if (this.curseTimer > 0) this.curseTimer -= delta;
    if (this.flashTimer > 0) this.flashTimer -= delta;
    if (this.cowTimer > 0) {
      this.cowTimer -= delta;
      if (this.cowTimer <= 0) this.body.setTexture(this.texKey);
    }
    if (this.burnTimer > 0) {
      this.burnTimer -= delta;
      this.takeDamage((this.burnDps * delta) / 1000, 'magic');
      if (this.dead) return;
    }

    // Skelett liegt am Boden und steht gleich wieder auf
    if (this.downed) {
      this.downTimer -= delta;
      if (this.downTimer <= 0) {
        this.downed = false;
        this.health = this.maxHealth / 2;
        this.body.setAlpha(1).setAngle(0);
        this.draw();
      }
      return;
    }

    // Betäubt oder festgehalten: steht still und tut nichts
    if (this.stunTimer > 0) {
      this.stunTimer -= delta;
      this.draw();
      return;
    }

    // Verwirrt: bleibt stehen und schlägt auf andere Gegner in der Nähe ein
    if (this.confuseTimer > 0) {
      this.confuseTimer -= delta;
      this.attackCooldown -= delta;
      if (this.attackCooldown <= 0) {
        const victim = this.scene.enemies.find(
          (e) => e !== this && e.targetable && !e.flying && Math.hypot(e.x - this.x, e.y - this.y) <= 70
        );
        if (victim) {
          victim.takeDamage(Math.max(this.stats.damage * 2, 8), 'physical');
          this.attackCooldown = this.stats.attackDelay;
        }
      }
      this.draw();
      return;
    }

    // Voller Angst: rennt den Weg zurück
    if (this.fearTimer > 0) {
      this.fearTimer -= delta;
      this.walkBack(delta);
      this.draw();
      return;
    }

    // Wird er von einem Hopliten oder Helden aufgehalten, bleibt er stehen und kämpft
    // (Kühe kämpfen nicht, sie stehen nur da)
    if (this.blocker && this.blocker.dead) this.blocker = null;
    if (this.blocker) {
      const dist = Math.hypot(this.blocker.x - this.x, this.blocker.y - this.y);
      if (dist <= 34 && this.cowTimer <= 0) {
        this.attackCooldown -= delta;
        if (this.attackCooldown <= 0) {
          const foe = this.blocker;
          this.lunge(foe.x);
          foe.takeDamage(this.stats.damage); // danach kann blocker leer sein (falls er fällt)
          this.attackCooldown = this.stats.attackDelay;
        }
      }
      this.draw();
      return;
    }

    // Zentauren werfen im Vorbeilaufen Speere auf Hopliten
    if (this.stats.ranged && this.cowTimer <= 0) this.updateRanged(delta);

    this.walk(delta);
    this.draw();
  }

  walk(delta) {
    let step = (this.speed * delta) / 1000;
    while (step > 0 && this.nextPoint < this.path.length) {
      const target = this.path[this.nextPoint];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= step) {
        this.x = target.x;
        this.y = target.y;
        this.traveled += dist;
        step -= dist;
        this.nextPoint += 1;
      } else {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        this.traveled += step;
        step = 0;
      }
    }
    if (this.nextPoint >= this.path.length) this.reachedEnd = true;
  }

  // Den Weg rückwärts laufen (höchstens bis zum Anfang)
  walkBack(delta) {
    let step = (this.speed * delta) / 1000;
    while (step > 0 && this.nextPoint > 1) {
      const target = this.path[this.nextPoint - 1];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= step) {
        this.x = target.x;
        this.y = target.y;
        this.traveled -= dist;
        step -= dist;
        this.nextPoint -= 1;
      } else {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        this.traveled -= step;
        step = 0;
      }
    }
    // Ganz am Anfang angekommen: nicht weiter zurück als zum ersten Wegpunkt
    if (this.nextPoint <= 1) {
      const start = this.path[0];
      const dx = start.x - this.x;
      const dy = start.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && step > 0) {
        const s = Math.min(step, dist);
        this.x += (dx / dist) * s;
        this.y += (dy / dist) * s;
        this.traveled = Math.max(0, this.traveled - s);
      }
    }
  }

  // Ares: Angst, rennt zurück. Wer ihn aufgehalten hat, lässt ihn los.
  fear(ms) {
    if (!this.targetable) return;
    this.fearTimer = Math.max(this.fearTimer, ms);
    this.blocker = null;
    this.draw();
  }

  slow(ms, factor) {
    if (!this.targetable) return;
    // Wer schon verlangsamt ist, behält die stärkere Verlangsamung
    this.slowFactor = this.slowTimer > 0 ? Math.min(this.slowFactor, factor) : factor;
    this.slowTimer = Math.max(this.slowTimer, ms);
    this.draw();
  }

  curse(ms, factor) {
    if (!this.targetable) return;
    this.curseTimer = Math.max(this.curseTimer, ms);
    this.curseFactor = factor;
    this.draw();
  }

  // Brennt eine Weile (dps = Schaden pro Sekunde)
  burn(ms, dps) {
    if (!this.targetable) return;
    this.burnTimer = Math.max(this.burnTimer, ms);
    this.burnDps = Math.max(this.burnTimer > ms ? this.burnDps : 0, dps);
  }

  // Hera: wird eine Kuh (weiss), läuft langsam, kämpft nicht
  turnIntoCow(ms) {
    if (!this.targetable) return;
    this.cowTimer = Math.max(this.cowTimer, ms);
    this.confuseTimer = 0;
    this.body.setTexture('enemy-cow');
    this.draw();
  }

  updateRanged(delta) {
    const { range, damage, delay } = this.stats.ranged;
    this.rangedCooldown -= delta;
    if (this.rangedCooldown > 0) return;

    let closest = null;
    let closestDist = range;
    for (const soldier of this.scene.allSoldiers()) {
      const d = Math.hypot(soldier.x - this.x, soldier.y - this.y);
      if (d <= closestDist) {
        closest = soldier;
        closestDist = d;
      }
    }
    if (!closest) return;
    this.scene.fireEnemySpear(this, closest, damage);
    this.rangedCooldown = delay;
  }

  // kind: 'stun' (betäubt) oder 'held' (festgehalten)
  stun(ms, kind = 'stun') {
    if (!this.targetable) return;
    this.stunTimer = Math.max(this.stunTimer, ms);
    this.stunKind = kind;
    this.draw();
  }

  confuse(ms) {
    if (!this.targetable) return;
    this.confuseTimer = Math.max(this.confuseTimer, ms);
    this.draw();
  }

  // type: 'physical' (Pfeile, Hopliten) oder 'magic' (Tempel)
  takeDamage(amount, type = 'physical') {
    if (!this.targetable) return;
    const blocked = type === 'magic' ? this.stats.magicResist || 0 : this.stats.armor || 0;
    const cursed = this.curseTimer > 0 ? this.curseFactor : 1;
    this.health -= amount * (1 - blocked) * cursed;
    if (amount >= 3) this.flashTimer = 70; // nicht bei jedem kleinen Brand-Schaden blinken

    if (this.health > 0) {
      this.draw();
      return;
    }

    if (this.revivesLeft > 0) {
      // Skelett fällt um und steht gleich wieder auf
      this.revivesLeft -= 1;
      this.downed = true;
      this.downTimer = REVIVE_TIME;
      this.health = 0;
      if (this.blocker) this.blocker = null;
      this.body.setAlpha(0.5).setAngle(90); // liegt am Boden
      this.draw();
      this.scene.floatText(this.x, this.drawY - 24, 'steht wieder auf …', '#e0d8c0');
      return;
    }
    this.dead = true;
  }

  draw() {
    const size = this.stats.size;
    const y = this.drawY;
    const now = this.scene.time.now;

    // Blickrichtung: nach links gespiegelt, wenn er nach links läuft
    const dx = this.x - this.lastX;
    if (dx > 0.05) this.body.setFlipX(false);
    else if (dx < -0.05) this.body.setFlipX(true);
    this.lastX = this.x;

    // Einfache Bewegung: Läufer wippen beim Gehen, Flieger schweben und schlagen mit den Flügeln
    let bob = 0;
    if (this.flying) {
      bob = Math.sin(now * 0.005 + this.walkPhase) * 3;
      this.body.setScale(1, 1 + Math.sin(now * 0.02 + this.walkPhase) * 0.12);
    } else if (!this.downed) {
      bob = -Math.abs(Math.sin(this.traveled * 0.11 + this.walkPhase)) * 2;
    }
    // Die Füsse stehen ungefähr auf dem Wegpunkt
    const lift = this.downed ? 0 : this.body.displayHeight * 0.5 - size * 0.4;
    this.body.setPosition(this.x, y - lift + bob);
    this.shadow.setPosition(this.x, this.y + size * 0.4);

    // Farbe: weiss beim Treffer, sonst je nach Zustand leicht eingefärbt
    let tint = 'none';
    if (this.flashTimer > 0) tint = 'flash';
    else if (this.burnTimer > 0) tint = 'burn';
    else if (this.curseTimer > 0) tint = 'curse';
    else if (this.slowTimer > 0) tint = 'slow';
    if (tint !== this.tintState) {
      this.tintState = tint;
      if (tint === 'none') this.body.clearTint();
      else if (tint === 'flash') this.body.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      else this.body.setTint({ burn: 0xffb080, curse: 0xe0a0ff, slow: 0xa8d4ff }[tint]).setTintMode(Phaser.TintModes.MULTIPLY);
    }

    const barW = size + 6;
    const barY = this.body.y - this.body.displayHeight / 2 - 6;
    this.barBack.setPosition(this.x - barW / 2, barY);
    this.bar.setPosition(this.x - barW / 2, barY);
    this.bar.setScale(Math.max(0, this.health / this.maxHealth), 1);
    if (this.nameText) this.nameText.setPosition(this.x, barY - 14);

    // Pixel-Zeichen über dem Kopf (art/effects.js): festgehalten, betäubt, Angst, verwirrt,
    // verflucht, langsam, brennt. Kühe brauchen kein Zeichen, man sieht sie ja.
    let icon = '';
    if (this.stunTimer > 0) icon = this.stunKind === 'held' ? 'held' : 'stun';
    else if (this.cowTimer > 0) icon = '';
    else if (this.fearTimer > 0) icon = 'fear';
    else if (this.confuseTimer > 0) icon = 'confuse';
    else if (this.curseTimer > 0) icon = 'curse';
    else if (this.slowTimer > 0) icon = 'slow';
    else if (this.burnTimer > 0) icon = 'burn';
    if (icon && !this.statusIcon) {
      this.statusIcon = this.scene.add.image(0, 0, `st-${icon}`).setDepth(35);
    }
    if (this.statusIcon) {
      this.statusIcon.setVisible(!!icon);
      if (icon && this.statusIcon.texture.key !== `st-${icon}`) this.statusIcon.setTexture(`st-${icon}`);
      // leichtes Schweben; betäubt: Sterne drehen sich
      this.statusIcon.setPosition(this.x + size / 2 + 8, barY - 6 + Math.sin(now * 0.006) * 1.5);
      this.statusIcon.setAngle(icon === 'stun' ? (now * 0.2) % 360 : 0);
    }
  }

  // Kurzer Ruck nach vorne beim Zuschlagen
  lunge(targetX) {
    this.body.setFlipX(targetX < this.x);
    this.scene.tweens.add({ targets: this.body, angle: targetX < this.x ? -12 : 12, duration: 80, yoyo: true });
  }

  destroy() {
    // Besiegt: kippt um und verblasst. Am Tor angekommen: verschwindet einfach.
    if (this.dead) {
      const body = this.body;
      this.scene.tweens.add({
        targets: body,
        alpha: 0,
        angle: body.flipX ? -90 : 90,
        y: body.y + 6,
        duration: 260,
        onComplete: () => body.destroy(),
      });
    } else {
      this.body.destroy();
    }
    this.barBack.destroy();
    this.bar.destroy();
    if (this.shadow) this.shadow.destroy();
    if (this.nameText) this.nameText.destroy();
    if (this.statusIcon) this.statusIcon.destroy();
  }
}
