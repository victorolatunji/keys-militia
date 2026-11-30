import { tuneStats } from '../systems/Gravity.js';
import Phaser from 'phaser';
import { PLAYER } from '../data/player.js';
import { STATUS } from '../data/status.js';
import { blendColor } from '../ui/color.js';
import { makeRig } from './rigFactory.js';

const SMOKE_COLOR = 0x9a9a9a;
const HIT_FLASH_MS = 80;

// Emits 'died' (cause) — 'void', 'self', and later enemy kills.
// Movement reads this.cursors (left, right, up, down with isDown). For you
// that's the keyboard; Bot extends Player and swaps in a "virtual controller"
// its AI presses, so bots move with exactly the same rules as you.
export default class Player extends Phaser.GameObjects.Rectangle {
  // color: body color (bots pass their own)
  // stats: movement and health tuning (default: player.js; bots pass a scaled copy)
  constructor(scene, x, y, color = PLAYER.color, stats = PLAYER) {
    super(scene, x, y, PLAYER.width, PLAYER.height, color);
    this.stats = tuneStats(stats, scene.physics.world.gravity.y); // floatier on low-gravity maps

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.baseColor = color;
    this.team = 'players';    // smoke: you and teammates see through your side's smoke
    this.spawnPoint = { x, y };
    this.facing = 1;          // 1 = right, -1 = left
    this.hp = this.stats.maxHp;
    this.fuel = this.stats.fuelMax;
    this.thrusting = false;
    this.typing = false;
    this.aiming = false;
    this.alive = true;
    this.staggerUntil = 0;    // scene time when a blast push stops overriding control
    this.lastHurtAt = 0;      // for health regen
    this.boostUntil = 0;      // Jet Boost: fuel stays full until then
    this.boostRise = 1;
    this.shield = null;       // Riot Shield: { config, hp, sprite }
    this.armor = null;        // Armor Vest: { config, points }

    this.body.setCollideWorldBounds(true);
    this.body.setMaxVelocity(2000, this.stats.maxFallSpeed);

    // White outline shows the typing state (hidden until typing).
    this.setStrokeStyle(3, 0xffffff);
    this.isStroked = false;

    // Placeholder visuals
    this.flame = scene.add.rectangle(x, y, 10, 14, this.stats.flameColor).setVisible(false);
    this.eye = scene.add.rectangle(x, y, 8, 8, this.stats.eyeColor);

    this.cursors = this.createControls(scene);
  }

  // Arrow keys. Bot overrides this with buttons its AI presses.
  createControls(scene) {
    return scene.input.keyboard.createCursorKeys();
  }

  get onGround() {
    return this.body.blocked.down || this.body.touching.down;
  }

  // Nailed in place by a Nail Gun (StatusSystem sets pinnedUntil).
  get pinned() {
    return this.scene.time.now < (this.pinnedUntil ?? 0);
  }

  // Status effects (StatusSystem keeps them in this.statuses).
  hasStatus(type) {
    return (this.statuses?.[type]?.until ?? 0) > this.scene.time.now;
  }

  // Dazed or frozen: everything moves slower (the strongest one wins).
  get moveScale() {
    let scale = 1;
    if (this.hasStatus('dazed')) scale = Math.min(scale, STATUS.dazed.moveScale);
    if (this.hasStatus('frozen')) scale = Math.min(scale, STATUS.frozen.moveScale);
    return scale * (this.speedBoost ?? 1); // melee rushers sprint (BotBrain)
  }

  // Shocked (EMP) or frozen: the jetpack and Jet Boost don't work.
  get jetLocked() {
    return this.hasStatus('shocked') || this.hasStatus('frozen');
  }

  // True right after a blast push: controls are ignored so the push plays out.
  get staggered() {
    return this.scene.time.now < this.staggerUntil;
  }

  update(delta) {
    if (!this.alive) return;
    if (this.waiting) {
      // Not in the match yet (intro and countdown): held out of sight.
      this.body.setVelocity(0, 0);
      this.body.setAllowGravity(false);
      this.updateVisuals();
      return;
    }

    const dt = delta / 1000;
    const { left, right, up, down } = this.cursors;

    this.regenerate(dt);
    this.updateCrouch(down);

    if (this.staggered) {
      this.updateStaggered(dt);        // flying from a blast, no control
    } else if (this.pinned) {
      this.updatePinned(dt);           // nailed in place: no running or jetpack
    } else if (this.typing) {
      this.updateTyping(dt);           // hold still, slow fall
    } else if (this.aiming) {
      this.updateHorizontal(left, right);
      this.updateAimingAir(dt);        // run, but Up/Down aim instead of jetpack
    } else {
      this.updateHorizontal(left, right);
      this.updateJetpack(up, down, dt);
    }

    this.updateFloat(left, right, up, down, delta);
    this.updateDropIn();
    this.updateVisuals();
  }

  // The start of a match: you come down slowly on your jetpack (dropIn),
  // until you land, take the controls with Up, or the time runs out.
  dropIn(ms, fallSpeed) {
    this.waiting = false;
    this.body.setAllowGravity(true);
    this.droppingIn = true;
    this.dropInUntil = this.scene.time.now + ms;
    this.dropInSpeed = fallSpeed;
  }

  updateDropIn() {
    if (!this.droppingIn) return;
    if (this.onGround || this.body.blocked.down || this.thrusting || this.scene.time.now > this.dropInUntil) {
      this.droppingIn = false;
      return;
    }
    if (this.body.velocity.y > this.dropInSpeed) this.body.setVelocityY(this.dropInSpeed);
  }

  // Jet Boost: floating. Gravity is off and you sink slowly instead. The
  // arrows glide you in any direction (Up rises, Down dives), easing into
  // each new speed so it feels smooth but stays quick enough to dodge.
  // Let go and you drift to a stop sideways and keep sinking slowly.
  // While typing or aiming you just sink slowly. A nail pin or a blast wins.
  updateFloat(left, right, up, down, delta) {
    const floating = this.boosted && !this.pinned && !this.staggered && !this.jetLocked;
    this.body.setAllowGravity(!floating);
    if (!floating) {
      this.floatVel = null;
      return;
    }

    const cfg = this.boostConfig;
    const steering = !this.typing && !this.aiming;
    const slow = this.moveScale;
    let tx = 0;
    let ty = cfg.sinkSpeed;
    if (steering) {
      if (left.isDown && !right.isDown) tx = -cfg.glideSpeed * slow;
      else if (right.isDown && !left.isDown) tx = cfg.glideSpeed * slow;
      if (up.isDown) ty = -cfg.riseSpeed * slow;
      else if (down.isDown) ty = cfg.diveSpeed * slow;
    }

    // Ease from the current float speed toward the target (same feel at any frame rate).
    this.floatVel ??= { x: this.body.velocity.x, y: this.body.velocity.y };
    const k = 1 - Math.exp(-delta / cfg.easeMs * 3);
    this.floatVel.x += (tx - this.floatVel.x) * k;
    this.floatVel.y += (ty - this.floatVel.y) * k;

    this.body.setAccelerationY(0);
    this.body.setVelocity(this.floatVel.x, this.floatVel.y);
    if (tx !== 0) this.facing = Math.sign(tx);
    this.thrusting = true; // the jet stays lit while you float
  }

  // ---- Health ----

  // Armor Vest: takes its share of a hit (by kind) out of its points; the
  // rest still reaches you (blunt force). Gone when its points run out.
  // Returns the damage that gets through to your HP.
  armorAbsorb(amount, kind) {
    const a = this.armor;
    if (!a) return amount;
    const share = a.config.absorb[kind] ?? 0;
    const soaked = Math.min(a.points, amount * share);
    a.points -= soaked;
    if (a.points <= 0) {
      this.armor = null;
      this.emit('armorBroke');
    }
    return amount - soaked;
  }

  equipArmor(config) {
    this.armor = { config, points: config.points };
  }

  // Health Pack: straight back up by `amount`, never above max.
  heal(amount) {
    const before = this.hp;
    this.hp = Math.min(this.stats.maxHp, this.hp + amount);
    if (this.hp > before) this.scene.blastFx?.healed(this);
    return Math.round(this.hp - before);
  }

  // HP slowly comes back after a while without taking damage.
  regenerate(dt) {
    const { regenPerSec, regenDelayMs, maxHp } = this.stats;
    if (!regenPerSec || this.hp >= maxHp) return;
    if (this.scene.time.now - this.lastHurtAt < regenDelayMs) return;
    this.hp = Math.min(maxHp, this.hp + regenPerSec * dt);
  }

  // kind: what hit you, for the Armor Vest: 'bullet' (guns, pellets),
  // 'melee', 'blast' (grenades, rockets) or 'fire' (burning: armor can't help).
  takeDamage(amount, cause, kind = 'bullet') {
    if (!this.alive) return;
    if (this === this.scene.player && this.scene.ending) return; // the match is decided: you can't be hurt in the ending beat

    amount = this.armorAbsorb(amount, kind);
    this.lastHurtAt = this.scene.time.now;
    this.lastHitKind = kind;
    this.scene.effects?.hit(this, amount, kind); // blood, sparks or ash
    if (this.hp - amount > 0) this.scene.sfx?.hurt(this, kind, this.hp - amount); // a killing hit: only the death cry, right on time
    this.scene.stats?.onDamage(this, Math.min(this.hp, amount), cause); // the end-of-match numbers
    this.hp = Math.max(0, this.hp - amount);
    this.flash();

    if (this.hp === 0) this.kill(cause);
  }

  flash() {
    this.flashing = true;
    if (this.rig) {
      this.scene.time.delayedCall(HIT_FLASH_MS, () => (this.flashing = false));
      return;
    }
    this.setFillStyle(0xffffff);
    this.scene.time.delayedCall(HIT_FLASH_MS, () => {
      this.flashing = false;
      this.setFillStyle(this.displayColor ?? this.baseColor);
    });
  }

  // A cloud tints the body while you're in it (smoke: orange-red, gas: a
  // choking blue-purple). null = back to your own color. strength 0..1.
  setEnvTint(color, strength = 0.7) {
    const shown = color == null ? this.baseColor : blendColor(this.baseColor, color, strength);
    if (shown === this.displayColor) return;
    this.displayColor = shown;
    this.envTint = color == null ? null : { color, strength }; // the rig tints its parts
    if (this.rig) return;
    if (!this.flashing) this.setFillStyle(shown);
  }

  // Blast push (WeaponSystem decides direction and strength).
  applyKnockback(vx, vy) {
    if (!this.alive) return;

    this.thrusting = false;
    this.body.setAcceleration(0, 0);
    this.body.setVelocity(vx, vy);
    this.staggerUntil = this.scene.time.now + this.stats.knockbackStaggerMs;
  }

  // Any death goes through here, so the scene hears about it once.
  kill(cause) {
    if (!this.alive) return;
    this.scene.effects?.death(this, cause); // gibs (nothing for the void)
    if (cause === 'void') this.scene.sfx?.fallCry(this); // thin, echoing away below
    else this.scene.sfx?.death(this);
    this.die();
    this.emit('died', cause);
  }

  // ---- States ----

  setTyping(on) {
    this.typing = on;
    this.isStroked = on;

    if (on) {
      this.thrusting = false;
      this.body.setAccelerationY(0);
      if (!this.staggered) this.body.setVelocityX(0); // don't cancel a blast push
    }
  }

  setAiming(on) {
    this.aiming = on;

    if (on) {
      this.thrusting = false;
      this.body.setAccelerationY(0);
    }
  }

  // Auto-face a target (called while typing at it).
  faceToward(x) {
    this.facing = x < this.x ? -1 : 1;
  }

  // Typo feedback: a few grey smoke puffs from the gun.
  jamPuff() {
    const x = this.x + this.facing * 18;
    const y = this.y - 4;

    for (let i = 0; i < 4; i++) {
      const puff = this.scene.add
        .circle(x, y, Phaser.Math.Between(4, 7), SMOKE_COLOR, 0.8)
        .setDepth(41);

      this.scene.tweens.add({
        targets: puff,
        x: x + this.facing * Phaser.Math.Between(4, 16),
        y: y - Phaser.Math.Between(10, 24),
        alpha: 0,
        scale: 1.8,
        duration: 400 + i * 60,
        onComplete: () => puff.destroy(),
      });
    }
  }

  // ---- Movement ----

  updateTyping(dt) {
    // Hold position horizontally, no jetpack.
    this.body.setVelocityX(0);
    this.body.setAccelerationY(0);

    // In the air: gravity still pulls, but the fall is capped to a slow drift.
    if (!this.onGround && this.body.velocity.y > this.stats.typingFallSpeed) {
      this.body.setVelocityY(this.stats.typingFallSpeed);
    }

    this.refillFuel(dt);
  }

  // Pinned: can't run, jump or use the jetpack. In the air it drops
  // straight down (no rising), then stays where it lands.
  updatePinned(dt) {
    this.thrusting = false;
    this.body.setVelocityX(0);
    this.body.setAccelerationY(0);
    if (this.body.velocity.y < 0) this.body.setVelocityY(0);
    this.refillFuel(dt);
  }

  // Knocked back: gravity and the push only. Fuel still refills on the ground.
  updateStaggered(dt) {
    this.thrusting = false;
    this.body.setAccelerationY(0);
    this.refillFuel(dt);
  }

  // Aiming: no jetpack, normal gravity (risky over the void).
  updateAimingAir(dt) {
    this.thrusting = false;
    this.body.setAccelerationY(0);
    this.glide(dt); // aiming a throw mid-air floats down too
    this.refillFuel(dt);
  }

  // Glide: in the air with a working jetpack (fuel or not) and not thrusting
  // or diving. A short hang at the top of a flight (gravity eased), then the
  // fall is held to a float. Walkers and leapers (no jetpack) fall as before.
  glide(dt) {
    if (this.onGround || this.body.blocked.down || !(this.stats.fuelMax > 0) || this.jetLocked) return;
    const s = this.stats;
    const vy = this.body.velocity.y;
    if (Math.abs(vy) < s.glideHangSpeed) {
      this.body.setAccelerationY(-this.scene.physics.world.gravity.y * s.glideHangLift);
    }
    if (vy >= s.glideFallSpeed * 0.9) {
      // At glide speed: gravity no longer adds speed, and a faster fall
      // (a blast, a dive you let go of) eases down to it.
      this.body.setAccelerationY(-this.scene.physics.world.gravity.y);
      if (vy > s.glideFallSpeed) {
        const k = 1 - Math.pow(1 - s.glideEase, dt * 60); // same feel at any frame rate
        this.body.setVelocityY(vy + (s.glideFallSpeed - vy) * k);
      }
    }
  }

  // Down on the ground: crouch. A smaller target (the hitbox shrinks from
  // the top), and you shuffle slowly. Let go (or leave the ground) to stand.
  updateCrouch(down) {
    const want = this.onGround && down.isDown && !this.staggered && !this.pinned && !this.aiming;
    if (want === Boolean(this.crouching)) return;
    this.crouching = want;
    const h = this.height * (want ? PLAYER.crouch.height : 1);
    this.body.setSize(this.width, h, false);
    this.body.setOffset(0, this.height - h);
  }

  updateHorizontal(left, right) {
    const speed = (this.onGround ? this.stats.runSpeed : this.stats.airSpeed) * this.moveScale * (this.crouching ? PLAYER.crouch.speed : 1);

    if (left.isDown && !right.isDown) {
      this.body.setVelocityX(-speed);
      this.facing = -1;
    } else if (right.isDown && !left.isDown) {
      this.body.setVelocityX(speed);
      this.facing = 1;
    } else {
      this.body.setVelocityX(0);
    }
  }

  updateJetpack(up, down, dt) {
    if (this.boosted) this.fuel = this.stats.fuelMax; // Jet Boost: tank stays full
    this.thrusting = up.isDown && this.fuel > 0 && !this.jetLocked;

    if (this.thrusting) {
      this.body.setAccelerationY(-this.stats.jetThrust);
      if (!this.boosted) this.fuel = Math.max(0, this.fuel - this.stats.fuelDrain * dt);
    } else if (down.isDown && !this.onGround) {
      this.body.setAccelerationY(this.stats.descendBoost);
    } else {
      this.body.setAccelerationY(0);
      this.glide(dt);
    }

    // Cap upward speed so the jetpack feels controlled (a bit higher when boosted).
    let maxRise = this.stats.maxRiseSpeed * (this.boosted ? this.boostRise : 1);
    if (this.hasStatus('dazed')) maxRise *= STATUS.dazed.riseScale; // weak jetpack
    if (this.body.velocity.y < -maxRise) {
      this.body.setVelocityY(-maxRise);
    }

    if (!this.thrusting) this.refillFuel(dt);
  }

  // Fuel refills only on the ground.
  refillFuel(dt) {
    if (this.onGround) {
      this.fuel = Math.min(this.stats.fuelMax, this.fuel + this.stats.fuelRefill * dt);
    }
  }

  // Your name over your head, so you can find yourself in a fight.
  showTag(text) {
    this.tag ??= this.scene.add
      .text(0, 0, '', { fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#4cc9f0', backgroundColor: '#000000aa', padding: { x: 5, y: 1 } })
      .setOrigin(0.5)
      .setDepth(44);
    this.tag.setText(text);
  }

  updateVisuals() {
    this.tag?.setVisible(this.alive && !this.waiting).setPosition(this.x, this.visualTop - 26).setAlpha(Math.max(0.35, this.alpha));
    this.eye.setPosition(this.x + this.facing * 8, this.y - 12);

    // Riot Shield: held on the side you face.
    if (this.shield && !this.shield.sprite.inRig) {
      const c = this.shield.config;
      this.shield.sprite.setPosition(this.x + this.facing * c.offsetX, this.y + (this.shield.sprite.isArt ? c.art.y : 0));
      if (this.shield.sprite.isArt) this.shield.sprite.setFlipX(this.facing < 0).setAlpha(this.rig?.root.alpha ?? 1);
    }

    // Drawn from its body parts (art pass): the rig does the rest.
    if (this.rig) {
      this.eye.setVisible(false);
      this.flame.setVisible(false);
      this.rig.update(this.scene.game.loop.delta);
      return;
    }

    // Flame comes out of the back, flickers while thrusting.
    // Jet Boost: a longer blue flame.
    const boosted = this.boosted && this.boostConfig;
    this.flame.setVisible(this.thrusting);
    if (this.thrusting) {
      const length = boosted ? Phaser.Math.Between(22, 36) : Phaser.Math.Between(10, 18);
      this.flame.setFillStyle(boosted ? this.boostConfig.flameColor : this.stats.flameColor);
      this.flame.height = length;
      this.flame.setPosition(this.x - this.facing * 10, this.y + 24 + length / 2);
    }
  }

  // ---- Jet Boost and Riot Shield ----

  get boosted() {
    return this.scene.time.now < this.boostUntil;
  }

  // Fuel stays full (and you climb faster) for config.durationMs.
  startBoost(config) {
    this.boostUntil = this.scene.time.now + config.durationMs;
    this.boostRise = config.riseScale;
    this.boostConfig = config;
    this.fuel = this.stats.fuelMax;
  }

  // hp: what's left of it (a shield you dropped keeps its wear).
  equipShield(config, hp = config.hp) {
    this.dropShield();
    // The held shield art in front of you (placeholder: a slab).
    const art = 'spr-util-riotShield-held';
    let sprite;
    if (this.rig?.shieldImg) {
      sprite = this.rig.shieldImg; // carried by the rig (CharacterRig: in front, back arm on the grip)
      sprite.isArt = true;
      sprite.inRig = true;
      sprite.clearTint();
    } else if (this.scene.textures.exists(art)) {
      sprite = this.scene.add.image(this.x, this.y, art).setDepth(13); // in front of you
      sprite.setScale(config.art.height / sprite.height);
      sprite.isArt = true;
    } else {
      sprite = this.scene.add
        .rectangle(this.x, this.y, config.width, config.height, config.color)
        .setStrokeStyle(2, config.rimColor)
        .setDepth(5);
    }
    this.shield = { config, hp, sprite };
    this.absorb(0); // rim colour for its wear
  }

  // Does a hit coming from x land on the shield (it's on the side you face)?
  shieldCovers(fromX) {
    return Boolean(this.shield) && Math.sign(fromX - this.x) === this.facing;
  }

  // The shield takes the hit. It turns red as it wears and breaks at 0.
  absorb(amount) {
    const s = this.shield;
    s.hp -= amount;
    const worn = 1 - Math.max(0, s.hp) / s.config.hp;
    if (s.sprite.isArt) {
      const tint = worn > 0.6 ? s.config.damagedColor : 0xffffff; // badly worn: reddened
      s.sprite.baseTint = tint; // (the rig repaints its images from baseTint)
      s.sprite.setTint(tint);
    } else {
      s.sprite.setStrokeStyle(2, worn > 0.6 ? s.config.damagedColor : s.config.rimColor);
    }
    if (s.hp <= 0) {
      this.dropShield();
      this.emit('shieldBroke');
    }
  }

  dropShield() {
    if (!this.shield) return;
    if (this.shield.sprite.inRig) this.shield.sprite.setVisible(false).clearTint();
    else this.shield.sprite.destroy();
    this.shield = null;
  }

  // ---- Art (rig) ----

  // The top of the character as drawn (the rig's head is above the hitbox):
  // HP bars, words, tags and speech bubbles sit above this.
  get visualTop() {
    return this.rig ? this.body.bottom - this.rig.drawHeight : this.y - this.height / 2;
  }

  // Draw this character from its cut body parts (folder in public/assets/sprites),
  // or as the plain square if it has none (null). Rebuilt when it changes.
  setRig(folder) {
    if ((this.rig?.folder ?? null) === folder) return;
    this.rig?.destroy();
    this.rig = folder ? makeRig(this.scene, this, folder) : null;
    this.isFilled = !this.rig;
  }

  // What the rig points the weapon at: what you're typing at, or where
  // you're aiming a throw. (Bot has its own.)
  aimTarget() {
    if (this !== this.scene.player) return null;
    const lock = this.scene.typing?.lock;
    if (lock?.alive) return lock;
    if (this.aiming && this.scene.weapons) {
      const rad = Phaser.Math.DegToRad(this.scene.weapons.aimAngle);
      return { x: this.x + Math.cos(rad) * 100 * this.facing, y: this.y + Math.sin(rad) * 100 };
    }
    return null;
  }

  // The throwable in hand while you aim a throw (a THROWABLES key), for the rig.
  heldThrowable() {
    return this === this.scene.player && this.aiming ? this.scene.weapons?.throwable?.key ?? null : null;
  }

  // The weapon in hand (a WEAPONS key), for the rig.
  heldWeapon() {
    return this === this.scene.player ? this.scene.weapons?.current?.key ?? null : null;
  }

  // ---- Death and respawn ----

  die() {
    if (this.crouching) this.updateCrouch({ isDown: false }); // stand the hitbox back up
    this.alive = false;
    this.staggerUntil = 0;
    this.thrusting = false;
    this.typing = false;
    this.aiming = false;
    this.isStroked = false;
    this.body.setAcceleration(0, 0);
    this.body.stop();               // zero velocity
    this.body.enable = false;       // no physics while dead
    this.setVisible(false);
    this.eye.setVisible(false);
    this.flame.setVisible(false);
    this.rig?.root.setVisible(false);
    this.dropShield();
    this.armor = null;
    this.boostUntil = 0;
  }

  // point: where to drop in (default: your spawn point)
  respawn(point = this.spawnPoint) {
    this.body.enable = true;
    this.body.reset(point.x, point.y); // move + zero velocity
    this.body.setAcceleration(0, 0);
    this.hp = this.stats.maxHp;
    this.fuel = this.stats.fuelMax;
    this.alive = true;
    this.staggerUntil = 0;
    this.body.setAllowGravity(true);
    this.displayColor = this.baseColor;
    this.envTint = null;
    this.setFillStyle(this.baseColor, this.rig ? 0 : 1);
    this.setVisible(true);
    this.eye.setVisible(!this.rig);
  }
}