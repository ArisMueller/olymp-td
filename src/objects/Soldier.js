import { Animator } from './Animator.js';
import { stoneKey, stoneCrumble } from '../art/stone.js';
import { sfx } from '../audio/sound.js';

// Ein Hoplit aus der Kaserne. Er steht am Sammelplatz, läuft zu Gegnern in der Nähe,
// hält sie auf und kämpft mit ihnen. Fällt er, kommt nach einer Weile ein neuer.

const SPEED = 110; // Bildpunkte pro Sekunde
const REACH = 24; // so nah muss er am Gegner sein, um zuzuschlagen
const WINDUP = 180; // so lange vor dem Stoss holt er aus (Millisekunden)
const STRIDE = 24; // so viele Bildpunkte dauert ein ganzer Schritt
const SCALE = 0.88; // etwas kleiner als Helden und Gegner, damit der Held auffällt

// Aufstellung am Sammelplatz (drei Plätze im Dreieck, ab Stufe II und III je einer mehr an den Seiten)
const POSTS = [
  { x: -20, y: -12 },
  { x: 20, y: -12 },
  { x: 0, y: 16 },
  { x: -28, y: 8 },
  { x: 28, y: 8 },
];

export class Soldier {
  constructor(scene, barracks, index) {
    this.scene = scene;
    this.barracks = barracks;
    this.offset = POSTS[index % POSTS.length];
    this.updatePost();

    this.x = barracks.x;
    this.y = barracks.y;
    this.maxHealth = barracks.stats.health;
    this.health = this.maxHealth;
    this.dead = false;
    this.respawnTimer = 0;
    this.target = null;
    this.cooldown = 0;
    this.shieldTimer = 0; // Athenes Ägis-Schild: weniger Schaden
    this.stoneTimer = 0; // von Medusas Blick versteinert
    this.poisonTimer = 0; // von Medusas Schlangenhaar vergiftet
    this.poisonDps = 0;
    this.knockTimer = 0; // vom Stierkrieger umgeworfen: liegt am Boden
    this.seized = false; // vom Minotaurus gepackt (wird gerade getragen oder geworfen)
    this.fleeTimer = 0; // vom Schrei einer Erinye erschreckt: läuft zur Kaserne zurück

    // Pixel-Figur: Hoplit der Kaserne oder (bei soldierColor) roter Krieger des Ares
    this.shadow = scene.add.ellipse(this.x, this.y + 9, 16, 6, 0x000000, 0.25).setDepth(12);
    this.body = scene.add.image(this.x, this.y, this.lookKey()).setDepth(13).setScale(SCALE);
    this.lastX = this.x;
    this.lastY = this.y;
    this.anim = new Animator(this.body, this.body.texture.key);
    this.walkDist = 0;
    this.windingUp = false;
    this.kickX = 0;
    this.barBack = scene.add.rectangle(this.x - 11, this.y - 16, 22, 4, 0x000000).setOrigin(0, 0.5).setDepth(14);
    this.bar = scene.add.rectangle(this.x - 11, this.y - 16, 22, 4, 0x6fd16f).setOrigin(0, 0.5).setDepth(15);
  }

  // Aussehen: Krieger des Ares, sonst Hoplit je nach Stufe der Kaserne (I Rekrut, II Bronze, III Elite)
  lookKey() {
    if (this.barracks.soldierColor) return 'unit-ares';
    return `unit-hoplite-${Math.min(2, this.barracks.level || 0)}`;
  }

  get stats() {
    return this.barracks.stats;
  }

  // Sein Platz am Sammelplatz der Kaserne
  updatePost() {
    const r = this.barracks.rally;
    this.post = { x: r.x + this.offset.x, y: r.y + this.offset.y };
  }

  update(delta, enemies) {
    this.anim.tick(delta);
    this.windingUp = false;
    if (this.shieldTimer > 0) {
      this.shieldTimer -= delta;
      if (this.shieldTimer <= 0) this.refreshTint();
    }
    if (this.dead) {
      this.respawnTimer -= delta;
      if (this.respawnTimer <= 0) this.revive();
      return;
    }
    // Versteinert: steht als Statue da
    if (this.stoneTimer > 0) {
      this.stoneTimer -= delta;
      if (this.stoneTimer > 0) return this.draw();
      stoneCrumble(this.scene, this.x, this.y - 8, 5);
      this.refreshTint();
    }
    // Umgeworfen: liegt am Boden und steht dann wieder auf
    if (this.knockTimer > 0) {
      this.knockTimer -= delta;
      if (this.knockTimer <= 0) this.standUp();
      return;
    }
    // Erschreckt: rennt zur Kaserne zurück und kämpft nicht
    if (this.fleeTimer > 0) {
      this.fleeTimer -= delta;
      this.moveTowards(this.barracks.x, this.barracks.y + 14, delta, 0);
      if (this.fleeTimer <= 0) this.refreshTint();
      return this.draw();
    }
    // Gift: verliert laufend Leben
    if (this.poisonTimer > 0) {
      this.poisonTimer -= delta;
      this.health -= (this.poisonDps * delta) / 1000;
      if (this.health <= 0) return this.die();
      if (this.poisonTimer <= 0) this.refreshTint();
    }

    // Ziel loslassen, wenn es besiegt ist oder zu weit weg
    if (this.target && (!this.target.targetable || !this.barracks.isInBlockRange(this.target))) {
      if (this.target.blocker === this) this.target.blocker = null;
      this.target = null;
    }
    if (!this.target) this.target = this.barracks.findEnemyFor(this, enemies);
    // Wenn der Hoplit, der den Gegner aufhielt, gefallen ist, übernimmt dieser hier
    if (this.target && !this.target.blocker) this.target.blocker = this;

    if (this.target) {
      const dist = Math.hypot(this.target.x - this.x, this.target.y - this.y);
      if (dist > REACH) {
        this.moveTowards(this.target.x, this.target.y, delta, REACH);
      } else {
        this.cooldown -= delta;
        this.windingUp = this.cooldown <= WINDUP;
        if (this.cooldown <= 0) {
          // Stoss mit dem Speer: Zuschlag-Bild, Ruck nach vorne, Funken
          const left = this.target.x < this.x;
          this.body.setFlipX(left);
          this.anim.strike(160);
          this.kickX = left ? -3 : 3;
          this.scene.hitFx(this.target.x, this.target.drawY - 12, 'blade', 0.7);
          sfx('sword');
          this.target.takeDamage(this.stats.damage, 'physical');
          this.cooldown = this.stats.attackDelay;
        }
      }
    } else {
      this.moveTowards(this.post.x, this.post.y, delta, 0);
    }
    this.draw();
  }

  moveTowards(tx, ty, delta, stopAt) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);
    const remaining = dist - stopAt;
    if (remaining <= 0) return;
    const step = Math.min((SPEED * delta) / 1000, remaining);
    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
  }

  // Medusas Blick: wird zu Stein, lässt seinen Gegner los
  petrify(ms) {
    if (this.dead || this.seized) return;
    if (this.target && this.target.blocker === this) this.target.blocker = null;
    this.target = null;
    this.stoneTimer = Math.max(this.stoneTimer, ms);
    this.poisonTimer = 0;
    if (this.knockTimer > 0) {
      this.knockTimer = 0;
      this.scene.tweens.killTweensOf(this.body);
      this.body.setAngle(0);
    }
    this.body.clearTint();
    stoneCrumble(this.scene, this.x, this.y - 8, 4);
    this.draw();
  }

  // Vom Stierkrieger umgeworfen: fliegt weg vom Stier, liegt ms am Boden, lässt seinen Gegner los.
  // push: wohin er fliegt (vom Ansturm des Minotaurus zur Seite), sonst 10 Bildpunkte weg vom Stier
  knockDown(ms, fromX, push = null) {
    if (this.dead || this.stoneTimer > 0 || this.seized) return;
    if (this.target && this.target.blocker === this) this.target.blocker = null;
    this.target = null;
    this.knockTimer = ms;
    const away = this.x < fromX ? -1 : 1;
    this.x += push ? push.x : away * 10;
    this.y += push ? push.y : 0;
    this.body.setFlipX(away > 0); // schaut zum Stier zurück
    this.scene.tweens.killTweensOf(this.body);
    this.body.setAngle(0);
    this.scene.tweens.add({ targets: this.body, x: this.x, y: this.y + 4, angle: -away * 90, duration: 220, ease: 'Quad.easeOut' });
    this.placeParts();
    this.lastX = this.x;
    this.lastY = this.y;
  }

  standUp() {
    this.knockTimer = 0;
    this.scene.tweens.killTweensOf(this.body);
    this.scene.tweens.add({ targets: this.body, angle: 0, duration: 180, ease: 'Back.easeOut' });
  }

  // Schatten und Lebensbalken an seine Stelle setzen (wenn er am Boden liegt, zeichnet er sich nicht selbst)
  placeParts() {
    this.shadow.setPosition(this.x, this.y + 10);
    this.barBack.setPosition(this.x - 11, this.y - 19);
    this.bar.setPosition(this.x - 11, this.y - 19);
    this.bar.setScale(Math.max(0, this.health / this.maxHealth), 1);
  }

  // Der Minotaurus packt ihn: lässt los, tut nichts mehr, bis er wieder landet (das Bild bewegt der Minotaurus)
  seize() {
    if (this.target && this.target.blocker === this) this.target.blocker = null;
    this.target = null;
    this.seized = true;
    this.knockTimer = 60000;
    this.scene.tweens.killTweensOf(this.body);
    for (const part of [this.shadow, this.barBack, this.bar]) part.setVisible(false);
  }

  // Landet nach dem Wurf bei (x, y) und bleibt ms betäubt liegen
  land(x, y, ms) {
    this.seized = false;
    if (this.dead) return;
    this.x = x;
    this.y = y;
    this.lastX = x;
    this.lastY = y;
    this.knockTimer = ms;
    this.body.setPosition(x, y + 2).setAngle(this.body.flipX ? 90 : -90);
    for (const part of [this.shadow, this.barBack, this.bar]) part.setVisible(true);
    this.placeParts();
  }

  // Der Schrei einer Erinye: lässt seinen Gegner los und flieht ms lang
  scare(ms) {
    if (this.dead || this.stoneTimer > 0 || this.seized || this.knockTimer > 0) return;
    if (this.target && this.target.blocker === this) this.target.blocker = null;
    this.target = null;
    this.fleeTimer = Math.max(this.fleeTimer, ms);
    this.refreshTint();
  }

  // fire: brennt (Feuer von Kerberos) statt vergiftet: gleich viel Schaden, nur orange statt grün
  poison(ms, dps, fire = false) {
    if (this.dead || this.stoneTimer > 0) return;
    this.poisonTimer = Math.max(this.poisonTimer, ms);
    this.poisonDps = dps;
    this.poisonFire = fire;
    this.refreshTint();
  }

  refreshTint() {
    if (this.shieldTimer > 0) this.body.setTint(0x9fd0ff);
    else if (this.fleeTimer > 0) this.body.setTint(0xd8c8ff);
    else if (this.poisonTimer > 0) this.body.setTint(this.poisonFire ? 0xffa070 : 0xa8f090);
    else this.body.clearTint();
  }

  applyShield(ms) {
    this.shieldTimer = Math.max(this.shieldTimer, ms);
    this.body.setTint(0x9fd0ff);
  }

  takeDamage(amount) {
    if (this.dead || this.stoneTimer > 0) return;
    this.health -= this.shieldTimer > 0 ? amount * 0.3 : amount;
    this.kickX = this.body.flipX ? 2 : -2; // kleiner Ruck nach hinten
    if (this.health <= 0) this.die();
    else this.draw();
  }

  die() {
    this.dead = true;
    this.seized = false;
    this.stoneTimer = 0;
    this.knockTimer = 0;
    this.poisonTimer = 0;
    this.fleeTimer = 0;
    this.body.clearTint();
    this.respawnTimer = this.stats.respawn;
    if (this.target && this.target.blocker === this) this.target.blocker = null;
    this.target = null;
    // kippt nach hinten um und verblasst
    this.barBack.setVisible(false);
    this.bar.setVisible(false);
    const body = this.body;
    const back = body.flipX ? 1 : -1;
    this.scene.tweens.killTweensOf(body);
    this.fallTween = this.scene.tweens.chain({
      targets: body,
      tweens: [
        { angle: back * 90, x: body.x + back * 6, y: body.y + 6, duration: 280, ease: 'Quad.easeIn' },
        {
          alpha: 0,
          delay: 400,
          duration: 350,
          onComplete: () => {
            body.setVisible(false);
            this.shadow.setVisible(false);
          },
        },
      ],
    });
  }

  revive() {
    this.dead = false;
    this.health = this.maxHealth;
    this.x = this.barracks.x;
    this.y = this.barracks.y;
    this.lastX = this.x;
    this.lastY = this.y;
    this.cooldown = 0;
    if (this.fallTween) this.fallTween.stop();
    this.fallTween = null;
    this.scene.tweens.killTweensOf(this.body);
    this.body.setAngle(0).setAlpha(1);
    this.setVisible(true);
    this.draw();
  }

  // Beim Ausbauen der Kaserne werden die Hopliten stärker und geheilt
  applyLevel() {
    this.anim.setKey(this.lookKey());
    this.maxHealth = this.stats.health;
    if (!this.dead) this.health = this.maxHealth;
    this.draw();
  }

  draw() {
    const dx = this.x - this.lastX;
    if (dx > 0.05) this.body.setFlipX(false);
    else if (dx < -0.05) this.body.setFlipX(true);
    const step = Math.hypot(dx, this.y - this.lastY);
    const moving = step > 0.05;
    if (moving) this.walkDist += step;
    this.lastX = this.x;
    this.lastY = this.y;
    const bob = moving ? -Math.abs(Math.sin((this.walkDist * Math.PI * 2) / STRIDE)) * 1 : 0;
    if (this.stoneTimer > 0) {
      const k = stoneKey(this.scene, this.anim.key);
      if (this.body.texture.key !== k) this.body.setTexture(k);
    } else this.anim.show({ moving, phase: this.walkDist / STRIDE, windup: this.windingUp });
    this.kickX *= 0.8;
    if (Math.abs(this.kickX) < 0.2) this.kickX = 0;
    this.body.setPosition(this.x + this.kickX, this.y - 2 + bob); // Füsse bleiben auf dem Boden
    this.shadow.setPosition(this.x, this.y + 10);
    this.barBack.setPosition(this.x - 11, this.y - 19);
    this.bar.setPosition(this.x - 11, this.y - 19);
    this.bar.setScale(Math.max(0, this.health / this.maxHealth), 1);
  }

  setVisible(visible) {
    this.shadow.setVisible(visible);
    this.body.setVisible(visible);
    this.barBack.setVisible(visible);
    this.bar.setVisible(visible);
  }

  destroy() {
    if (this.target && this.target.blocker === this) this.target.blocker = null;
    if (this.fallTween) this.fallTween.stop();
    this.scene.tweens.killTweensOf(this.body);
    this.shadow.destroy();
    this.body.destroy();
    this.barBack.destroy();
    this.bar.destroy();
  }
}
