import Phaser from 'phaser';
import { CAST } from '../data/cast.js';
import { Music } from '../systems/Music.js';
import Unstuck from '../systems/Unstuck.js';
import TerrainArt from '../systems/TerrainArt.js';
import { TRAINING } from '../data/training.js';
import { SPRITES } from '../data/spriteManifest.js';
import Player from '../entities/Player.js';
import Dummy from '../entities/Dummy.js';
import EffectsSystem from '../systems/EffectsSystem.js';
import SoundSystem from '../systems/SoundSystem.js';
import BlastFx from '../systems/BlastFx.js';
import { JUICE } from '../data/effects.js';
import Bot from '../entities/Bot.js';
import Hud from '../ui/Hud.js';
import MarkerSystem from '../systems/MarkerSystem.js';
import VoidSystem from '../systems/VoidSystem.js';
import TypingSystem from '../systems/TypingSystem.js';
import WeaponSystem from '../systems/WeaponSystem.js';
import AirdropSystem from '../systems/AirdropSystem.js';
import CollisionSystem from '../systems/CollisionSystem.js';
import PickupSystem from '../systems/PickupSystem.js';
import BotCombat from '../systems/BotCombat.js';
import EnemySpawner from '../systems/EnemySpawner.js';
import { isSolid, groundBelow } from '../systems/Terrain.js';
import HazardSystem from '../systems/HazardSystem.js';
import BackdropSystem from '../systems/BackdropSystem.js';
import { MAPS, MAP_SELECT, TILE_FAMILY } from '../data/maps.js';
const BREAKS = new Set(['thin', 'crumble']); // tiles that give way under you: never a spawn
import { PLAYER } from '../data/player.js';
import { MODES, MODE_SELECT, FIRST_FIGHT } from '../data/modes.js';
import { makeButton } from '../ui/Button.js';
import { callout } from '../ui/Callout.js';
import MatchSystem from '../systems/MatchSystem.js';
import StatsSystem from '../systems/StatsSystem.js';
import TrainingSystem from '../systems/TrainingSystem.js';
import PartnerSystem from '../systems/PartnerSystem.js';
import { PARTNER } from '../data/partner.js';

// Testing mode: ?dev=1, or an address that opens a match straight away
// (?mode=, ?map=, ?partner=, ?character=).
const devMode = () => {
  const q = new URLSearchParams(window.location.search);
  return ['dev', 'mode', 'map', 'partner', 'character'].some((k) => q.has(k));
};

const BOT_DROP_Y = 40;     // bots drop in from no higher than this...
const BOT_DROP_PX = 600;   // ...and at most this far above their spawn point
// Match start: the first enemy drops in this long after FIGHT, then one every everyMs;
// jetpack enemies start this much higher than your own drop.
// The ending beat: how long before the results, and how slow the world runs meanwhile.
const ENDING = { ms: 2400, slowMo: 3 };
// You and your partner at FIGHT: come down this slowly (px/s), for up to ms,
// from this much higher than a normal spawn.
const DROP_IN = { ms: 3500, fallSpeed: 150, extraPx: 160 };
const START = { firstMs: 1200, everyMs: 900, extraDropPx: 120 };
const WALKER_MIN_GAP = 220; // walkers drop in at least this far from you
const WALKER_DROP_PX = 120; // ...from this high above the ground

// What the death message says for each cause.
const DEATH_MESSAGES = {
  void: 'Fell into the void',
  self: 'Blew yourself up',
  lava: 'Melted in lava',
  drown: 'Drowned',
  geyser: 'Caught by a fire geyser',
  env: 'Burned to death',
  quicksand: 'Swallowed by quicksand',
  cactus: 'Pricked to death by a cactus',
  boulder: 'Crushed by a boulder',
  hands: 'Dragged under by the dead',
  rockfall: 'Hit by falling rock',
  toxic: 'Poisoned by toxic waste',
  radiation: 'Radiation poisoning',
  acid: 'Burned by acid rain',
  meteor: 'Hit by a meteor',
  icicle: 'Speared by an icicle',
};

// Deaths to the map itself (not a weapon). A bot you hurt badly just before
// counts as your kill, like a fall into the void.
const MAP_DEATHS = new Set(['void', 'lava', 'drown', 'geyser', 'env', 'quicksand', 'cactus', 'boulder', 'hands', 'rockfall', 'toxic', 'radiation', 'acid', 'meteor', 'icicle']);

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  init(data) {
    this.map = MAPS[data.mapKey] ?? MAPS[MAP_SELECT.default];
    this.mode = MODES[data.modeKey] ?? MODES[this.mode?.key] ?? MODES[MODE_SELECT.default];
    // A mode only plays on maps that fit it (Zombies can't fly).
    if (this.mode.maps && !this.mode.maps.includes(this.map.key)) this.map = MAPS[this.mode.maps[0]];
    // Training's camp is only for Training.
    if (this.map.trainingOnly && !this.mode.training) this.map = MAPS[MAP_SELECT.default];
    this.matchOver = false;
    this.ending = false;
    this.pausedAt = null;
    this.partnerKey = data.partnerKey !== undefined ? data.partnerKey : (this.partnerKey ?? null);
    // Who you play (the lobby's pick, a sprite folder): you're tagged ROOKIE whoever it is.
    this.characterKey = data.characterKey ?? this.characterKey ?? 'player';
    if (this.mode.training) this.characterKey = TRAINING.character; // Training is always Victor, the hero
    if (CAST.find((c) => c.key === this.characterKey)?.playable === false) this.characterKey = 'player'; // the Drone and the K9 aren't playable
    this.skipIntro = Boolean(data.skipIntro) || Boolean(this.mode.firstFight); // (the First fight never has an intro box, restarts too)
    this.replay = Boolean(data.replay); // PLAY AGAIN: just the countdown, no intro pop-up
    this.deaths = 0;
    this.suicides = 0;
    this.kills = 0;
  }

  create() {
    this.tweens.timeScale = 1; // (a previous match may have ended in slow motion)
    Music.play(this, 'battle'); // the lobby's track ends here (a match is silent until a battle track is added)
    this.cameras.main.setBackgroundColor(this.map.background);

    const { width, height, spawn, dummySpawns, botSpawns } = this.buildTilemap();
    this.spawnPoints = [spawn, ...dummySpawns, ...botSpawns]; // bots drop in above one of these

    // Water, lava, geysers, vents, bushes (before bots and crates: they keep
    // out of water and lava), and the sky, hills and decor behind it all.
    // The ground drawn the readable way (organic shapes, stone rims, surfaces); the tiles stay underneath for collisions.
    this.terrainArt = new TerrainArt(this, this.map, this.tilemap, this.groundLayer);
    this.hazards = new HazardSystem(this, this.tilemap, this.map, this.groundLayer);
    this.backdrop = new BackdropSystem(this, this.map, this.tilemap, this.groundLayer, { width, height });
    // Testing shortcuts (F6 map, F8 mode, ` partner, the readout): the menus
    // do this now, so they're only on with ?dev=1 (or a testing address).
    if (devMode()) {
      this.input.keyboard.on(`keydown-${MAP_SELECT.key}`, () => this.nextMap());
      this.input.keyboard.on(`keydown-${MODE_SELECT.key}`, () => this.nextMode());
      this.input.keyboard.addCapture(MODE_SELECT.key); // keep the browser from using the key
      this.input.keyboard.on(`keydown-${PARTNER.select.key}`, () => this.nextPartner());
      this.input.keyboard.addCapture(PARTNER.select.key);
    }

    // World bounds: walls left, right and top. No floor: below is the void
    // (maps with no void, like Catacombs and Graveyard, get a floor too).
    this.physics.world.setBounds(0, 0, width, height, true, true, true, !this.map.void);
    this.physics.world.gravity.y = this.map.gravity ?? 800; // Space: very low

    // You drop in at one of three spots (left, middle or right of the map),
    // a different one at random each time (Training puts you at its lessons).
    this.playerSpawns = this.mode.training ? [spawn] : this.threeSpawns(width);
    const start = Phaser.Utils.Array.GetRandom(this.playerSpawns);
    this.player = new Player(this, start.x, start.y);
    this.player.setRig(SPRITES.characters[this.characterKey] ? this.characterKey : 'player'); // drawn from its body parts (the lobby's pick)
    this.player.showTag(PLAYER.callsign); // ROOKIE: which one is you
    this.physics.add.collider(this.player, this.groundLayer);
    this.player.on('died', (cause) => this.handlePlayerDeath(cause));

    // Blood, sparks, splats and gibs (looks only). F2 cycles the gore level.
    this.effects = new EffectsSystem(this, this.groundLayer);
    // Explosions, tactical bursts and heat vision in clouds.
    this.blastFx = new BlastFx(this, this.groundLayer, this.effects);
    // Sounds made in code (no files). F4 turns sound on/off.
    this.sfx = new SoundSystem(this);

    // Object-vs-object collisions (characters, crates, grenades).
    this.collisions = new CollisionSystem(this);
    this.collisions.addCharacter(this.player);

    // Typing and weapons need each other; the arrow functions run later,
    // once both exist.
    this.typing = new TypingSystem(this, this.player, this.groundLayer, {
      onFire: (target) => this.weapons.fire(target),
      getWordList: () => this.weapons.current?.wordList ?? null,
      getReach: () => this.weapons.reach,
    });
    this.weapons = new WeaponSystem(
      this,
      this.player,
      this.typing,
      this.groundLayer,
      height,
      this.collisions
    );

    // Glacier's icicles are word targets too.
    this.hazards.registerTargets(this.typing);

    // Practice targets from the Tiled "dummy" points.
    this.dummies = dummySpawns.map((p) => new Dummy(this, p.x, p.y));
    for (const dummy of this.dummies) {
      this.typing.addTarget(dummy);
      this.collisions.addCharacter(dummy);
      dummy.on('died', () => {
        this.kills += 1;
        this.hitStop();
      });
    }

    // Enemies: one bot per spawn slot in the map config; types picked at random.
    // A mode with a clock (You vs Military) sets who comes and how many.
    const ramp = this.mode.ramp?.[0];
    const waves = Boolean(this.mode.waves);
    const settings = ramp ? { slots: { main: ramp.bots }, families: [this.mode.family], allowed: ramp.types } : waves || this.mode.training ? { slots: {} } : this.map.enemies;
    this.spawner = new EnemySpawner(this, settings);
    // Everyone's numbers for the end-of-match screen (before anyone spawns).
    this.stats = new StatsSystem(this);
    this.match = ramp || waves ? new MatchSystem(this, this.mode) : null;
    if (this.mode.firstFight) this.setUpFirstFight();
    // The field starts empty: the enemies only come once the match starts
    // (after the countdown), dropping in one by one (startMatch).
    this.bots = [];
    this.started = false;
    this.botCombat = new BotCombat(
      this, this.groundLayer, this.player, this.bots, this.weapons, this.collisions, height
    );
    if (ramp) this.botCombat.maxTurns = ramp.turns;

    // Crates parachute in on a timer; get near a landed one to pick up its item.
    this.airdrops = new AirdropSystem(this, this.groundLayer, { width, height }, this.collisions);
    this.pickups = new PickupSystem(this, this.player, this.weapons, this.airdrops);
    if (ramp) this.airdrops.difficulty = ramp.drops;

    // Duo: your AI partner (the character picked with the ` key).
    this.partner = this.partnerKey && !this.mode.training ? new PartnerSystem(this, this.partnerKey) : null; // Training is solo

    this.voidSystem = this.map.void
      ? new VoidSystem(this, this.map, { width, height }, (player) => player.kill('void'))
      : null;

    // Camera follows the player smoothly and stays inside the map.
    this.cameras.main.setBounds(0, 0, width, height);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    this.hud = new Hud(this);
    this.markers = new MarkerSystem(this); // arrows to enemies off screen
    this.unstuck = new Unstuck(this);

    // Center-screen death notice (a Callout, made when you die).
    this.message = null;

    // Debug readout, pinned to the screen.
    this.debugText = this.add
      .text(16, 92, '', { fontFamily: 'monospace', fontSize: '14px', color: '#aaaacc' })
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(devMode());

    // Training: the lessons on the camp map (after the HUD and debug text).
    this.training = this.mode.training ? new TrainingSystem(this) : null;

    // Before the match: the mode's intro and the 11 ... 0 countdown (paused
    // until then). Esc in a match: leave for the menu, or keep playing.
    if (!this.mode.training && !this.skipIntro) {
      // You and your partner stay out of sight during the intro and the
      // countdown, then come down at FIGHT (startMatch).
      this.player.waiting = true;
      if (this.partner) this.partner.bot.waiting = true;
      // (after one frame, so everyone is drawn from their sprites, not boxes)
      this.events.once('postupdate', () => {
        this.scene.launch('Intro', { kind: 'start', modeKey: this.mode.key, mapKey: this.map.key, countdownOnly: this.replay });
        this.scene.pause();
        // (on the first frame after the resume: the paused clock catches up then)
        this.events.once('resume', () => this.events.once('update', () => this.startMatch()));
      });
    } else {
      this.startMatch();
    }
    // The game clock runs on while the scene is paused (intro, Esc): push the
    // match's and the airdrops' deadlines back by the time it was paused.
    this.events.on('pause', () => (this.pausedAt = this.game.loop.time));
    this.events.on('resume', () => {
      const d = this.game.loop.time - (this.pausedAt ?? this.game.loop.time);
      this.match?.shiftTime(d);
      this.airdrops?.shiftTime(d);
    });
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.training) return; // (Training: Esc leaves; its pause is the HUD button)
      this.openPause();
    });
    // Switching to another browser tab mid-match: the match pauses (the
    // Esc box, so you choose when it goes on). The browser stops the game
    // while you're away and its clock jumps ahead when you're back, which
    // used to skip timers and end moves early (B-028). Training just waits.
    const onHidden = () => {
      if (!this.scene.isActive() || this.matchOver || !this.started) return; // already paused (intro, Esc) or over
      this.openPause();
    };
    const onVisible = () => {
      if (!this.hiddenPause) return;
      this.hiddenPause = false;
      this.scene.resume();
    };
    this.hiddenPause = false;
    this.game.events.on('hidden', onHidden);
    this.game.events.on('visible', onVisible);
    // Leaving fullscreen mid-match pauses too. In fullscreen the browser uses
    // Esc to leave it and the game never sees the key, so without this you'd
    // press Esc twice to pause. Our own fullscreen sends 'leavefullscreen';
    // a site's fullscreen around the game (CrazyGames) only shrinks the
    // window, so a big drop in window size counts as leaving it too.
    const onLeaveFullscreen = () => {
      if (!this.scene.isActive() || this.matchOver || !this.started) return;
      this.openPause();
    };
    // Only a drop FROM (nearly) the whole screen counts: a site moving its
    // own layout around the game (panels, ads) is not leaving fullscreen,
    // and used to pop the pause box up mid-word (B-031).
    const area = () => window.innerWidth * window.innerHeight;
    const screenArea = () => (window.screen?.width || 0) * (window.screen?.height || 0);
    let lastArea = area();
    const onResize = () => {
      const now = area();
      const wasFull = screenArea() > 0 && lastArea >= screenArea() * 0.85;
      if (wasFull && now < lastArea * 0.75) onLeaveFullscreen();
      lastArea = now;
    };
    this.scale.on('leavefullscreen', onLeaveFullscreen);
    window.addEventListener('resize', onResize);
    this.events.once('shutdown', () => {
      this.game.events.off('hidden', onHidden);
      this.game.events.off('visible', onVisible);
      this.scale.off('leavefullscreen', onLeaveFullscreen);
      window.removeEventListener('resize', onResize);
    });
  }

  // The match begins (after the countdown): the starting enemies drop in
  // from the sky one after another, away from you.
  startMatch() {
    if (this.started) return;
    this.started = true;
    // You (and your partner beside you) come down slowly on your jetpacks,
    // from a little higher than a normal spawn when there's sky for it.
    const p = this.player;
    if (!this.mode.training) {
      const up = this.map.enclosed ? 0 : DROP_IN.extraPx;
      let y = p.y;
      for (let k = 0; k < up && y > 40 && !isSolid(this.groundLayer, p.x, y - 40); k += 16) y -= 16;
      p.body.reset(p.x, y);
      p.dropIn(DROP_IN.ms, DROP_IN.fallSpeed);
      const q = this.partner?.bot;
      if (q) {
        // Beside you, on the side where it lands on the same ground as you
        // (not off the end of a ledge you're about to land on).
        const mine = groundBelow(this.groundLayer, p.x, y);
        const sides = [-p.facing, p.facing].flatMap((d) => [d * PARTNER.behindPx, d * PARTNER.behindPx * 0.5]);
        const off = sides.find((dx) => mine !== null && groundBelow(this.groundLayer, p.x + dx, y) === mine) ?? 0;
        q.body.reset(p.x + off, y - 10);
        q.dropIn(DROP_IN.ms, DROP_IN.fallSpeed);
        q.facing = p.facing;
      }
    }
    const slots = this.spawner.startingSlots();
    slots.forEach((slot, i) => {
      this.time.delayedCall(START.firstMs + i * START.everyMs, () => {
        if (this.matchOver) return;
        this.bots.push(this.spawnBot(slot)); // (the bot reports its own spawn to the stats)
      });
    });
  }

  // The match is decided: a beat before the results. The fight plays on in
  // slow motion under a big banner (VICTORY, DEFEAT...), nobody can be hurt,
  // then the world stops and then() shows the result screen. Every mode
  // and Training end this way.
  // tone: 'win', 'lose' or 'draw' (the Callout's colours). sub: a line under the title.
  endSequence(title, tone, then, sub = null) {
    if (this.ending) return;
    this.matchOver = true; // stats, typing and partners stop counting
    this.ending = true;
    this.message?.destroy();
    this.message = null;
    // The music: a short win or lose sting (when added), else it fades out.
    if (tone === 'win' || tone === 'lose') Music.play(this, tone, { once: true });
    else Music.stop();
    this.physics.world.timeScale = ENDING.slowMo; // >1 = slower
    this.tweens.timeScale = 1 / ENDING.slowMo; // (blood, sparks, flashes too)
    const banner = callout(this, { title, sub, tone, y: 250, size: 64, depth: 140, speed: ENDING.slowMo }); // (tweens run slowMo times slower: this makes it pop at full speed)
    this.cameras.main.flash(180, 255, 255, 255, false);
    this.time.delayedCall(ENDING.ms, () => {
      this.ending = false;
      this.physics.world.timeScale = 1;
      this.tweens.timeScale = 1;
      this.physics.world.pause();
      banner.hide(200);
      then();
    });
  }

  // The pause box (Esc, the HUD's pause button, leaving the browser tab):
  // Resume, Settings, Restart, Lobby, Quit to menu.
  openPause() {
    if (this.matchOver || !this.started || !this.scene.isActive()) return;
    this.scene.launch('Intro', { kind: 'pause', modeKey: this.mode.key });
    this.scene.pause();
  }

  // The First fight: remembered as seen (a returning player goes to the
  // menu), and a SKIP button bottom right that leaves for the menu any time.
  setUpFirstFight() {
    try {
      window.localStorage.setItem(FIRST_FIGHT.storageKey, '1');
    } catch {
      // storage blocked: it just shows again next time
    }
    makeButton(this, 1210, 694, 'SKIP  ▸', () => this.toMenu(), { size: 16, fixed: true, depth: 120, sound: 'ui-back' });
  }

  // Back to the main menu.
  toMenu() {
    this.scene.stop('Intro');
    this.scene.start('Menu');
  }

  // Back to this mode's lobby (change character, partner or map).
  toLobby() {
    this.scene.stop('Intro');
    this.scene.start(this.training ? 'Menu' : 'Lobby', { modeKey: this.mode.key });
  }

  // Hit-stop: everything with physics freezes for a moment when you land a
  // kill, with a small shake, so kills feel heavy. (Real-time timer: the
  // game's own clock keeps running so nothing else gets out of step.)
  hitStop() {
    const { hitStopMs, killShake } = JUICE;
    this.cameras.main.shake(killShake.ms, killShake.power);
    if (this.hitStopping) return;
    this.hitStopping = true;
    this.physics.world.pause();
    window.setTimeout(() => {
      this.hitStopping = false;
      if (this.sys.isActive()) this.physics.world.resume();
    }, hitStopMs);
  }

  // Your three drop-in spots, left, middle and right (shares in
  // PLAYER.spawnAt). Maps open to the sky: you drop in from the air onto the
  // top level, at a spot that's solid and flat under you (a player's width
  // either side, so you don't slide off an edge) and away from hazards
  // (lava, water, geysers, falls...). Enclosed maps (Catacombs: no sky):
  // the map's own spawn points nearest those spots.
  threeSpawns(width) {
    // Each spot stays in its own third of the map.
    const pick = (want, lo, hi) => (this.map.enclosed ? this.nearestSpawn(want) : this.airSpawn(want, lo, hi) ?? this.nearestSpawn(want));
    const spots = [];
    PLAYER.spawnAt.forEach((share, i, all) => {
      const spot = pick(width * share, (width * i) / all.length, (width * (i + 1)) / all.length);
      if (spot && !spots.some((o) => Math.abs(o.x - spot.x) < 64)) spots.push(spot);
    });
    return spots.length ? spots : [this.spawnPoints[0]];
  }

  nearestSpawn(x) {
    return [...this.spawnPoints].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  }

  // Nearest good column to x on the top level, and a point in the air above it.
  airSpawn(want, lo = 0, hi = Infinity) {
    const layer = this.groundLayer;
    const { tileWidth: tw, tileHeight: th, widthInPixels: W } = layer.tilemap;
    const S = PLAYER.spawnDrop;
    const hazards = (this.tilemap.getObjectLayer('hazards')?.objects ?? []).filter((o) => !S.everywhere.includes(o.name)).map((o) => {
      const pad = o.width ? S.hazardPx : S.hazardPx / 2; // pools and falls: wide berth; geysers, vents: a little
      return { x1: o.x - pad, x2: o.x + (o.width ?? 0) + pad, y1: o.y - pad, y2: o.y + (o.height ?? 0) + pad };
    });
    // The top of the first solid tile down from the sky at x, or null if
    // there's none or it hits water / lava first.
    const top = (x) => {
      for (let y = th / 2; y < layer.tilemap.heightInPixels; y += th) {
        if (layer.unsafeAt?.(x, y)) return null;
        const tile = layer.getTileAtWorldXY(x, y);
        if (tile?.collides) return BREAKS.has(TILE_FAMILY[tile.index]) ? null : Math.floor(y / th) * th; // not onto thin ice or crumbling rock
      }
      return null;
    };
    // The top level: a column that's open down to a lower floor (a gap or a
    // shaft, with ground much higher either side of it) isn't it. If no
    // spot passes that, any safe spot will do.
    const inGap = (x, y) => [-S.gapPx, S.gapPx].some((d) => {
      const t = top(x + d);
      return t !== null && y - t > S.heightPx;
    });
    for (const strict of [true, false]) {
    for (let off = 0; off < W / 3; off += tw / 2) {
      for (const x of off ? [want - off, want + off] : [want]) {
        if (x < Math.max(lo, S.edgePx) || x > Math.min(hi, W - S.edgePx)) continue;
        const y = top(x);
        if (y === null || (strict && (inGap(x, y) || y < S.heightPx + th * 2))) continue; // (and not a rooftop at the very top of the map: no room to drop in)
        // A hazard near where you'd fall or land (not one deep under the map).
        if (hazards.some((h) => x >= h.x1 && x <= h.x2 && h.y2 >= y - S.heightPx && h.y1 <= y + th * 2)) continue;
        const l = top(x - S.flatPx);
        const r = top(x + S.flatPx);
        if (l === null || r === null || Math.abs(l - y) > th || Math.abs(r - y) > th) continue; // ground both sides (a gentle slope is fine)
        return { x, y: Math.max(th, y - S.heightPx) };
      }
    }
    }
    return null;
  }

  spawnBot(slot, given = null) {
    const config = given ?? this.tuned(this.spawner.pick(slot));
    const point = this.botSpawnPoint(config);
    const bot = new Bot(this, point.x, point.y, config, this.groundLayer, () => this.player, slot);

    this.physics.add.collider(bot, this.groundLayer);
    this.collisions.addCharacter(bot);
    this.typing.addTarget(bot);
    bot.on('died', (cause) => this.handleBotDeath(bot, cause));
    return bot;
  }

  // Drop in above a spawn point far from you. Walkers can't fly across
  // gaps, so they drop onto the ground you're on, at its far end.
  botSpawnPoint(config) {
    const walks = config && (config.movement === 'walker' || config.movement === 'leaper');
    if (walks) {
      const point = this.walkerSpawnPoint();
      if (point) return point;
    }

    // The First fight: they drop in a screen away from you (left or right),
    // not across the map where a wide gap would keep them from reaching you.
    if (this.mode.firstFight && !this.map.enclosed) {
      const W = this.groundLayer.tilemap.widthInPixels;
      const [near, far] = FIRST_FIGHT.spawnPx;
      const sides = Phaser.Utils.Array.Shuffle([1, -1]);
      for (const dir of sides) {
        const lo = Phaser.Math.Clamp(this.player.x + dir * (dir > 0 ? near : far), 64, W - 64);
        const hi = Phaser.Math.Clamp(this.player.x + dir * (dir > 0 ? far : near), 64, W - 64);
        if (hi - lo < 128) continue;
        const spot = this.airSpawn(Phaser.Math.Between(lo, hi), lo, hi);
        if (spot) return { x: spot.x, y: Math.max(40, spot.y - START.extraDropPx) };
      }
    }

    // Military (and anything that flies with a jetpack) drop in from the sky
    // like you: over the top level, in a third of the map away from you.
    if (!this.map.enclosed && config && (config.family === 'military' || !config.movement || config.movement === 'jetpack')) {
      const W = this.groundLayer.tilemap.widthInPixels;
      const thirds = [0, 1, 2].map((i) => ({ lo: (W * i) / 3, hi: (W * (i + 1)) / 3, mid: (W * (i + 0.5)) / 3 }));
      const away = thirds.filter((t) => Math.abs(t.mid - this.player.x) > W / 4);
      const t = Phaser.Utils.Array.GetRandom(away.length ? away : thirds);
      const spot = this.airSpawn(Phaser.Math.Between(t.lo + 64, t.hi - 64), t.lo, t.hi);
      if (spot) return { x: spot.x, y: Math.max(40, spot.y - START.extraDropPx) };
    }

    // One of the three points farthest from you, at random (so they don't
    // all pile in at the same spot).
    const far = (p) => Phaser.Math.Distance.Between(p.x, p.y, this.player.x, this.player.y);
    const farthest = [...this.spawnPoints].sort((a, b) => far(b) - far(a)).slice(0, 3);
    const best = Phaser.Utils.Array.GetRandom(farthest);
    return { x: best.x, y: this.dropY(best) };
  }

  // How high above a spawn point a bot drops in from: up to BOT_DROP_PX,
  // but never through a ceiling (points under the map drop from just under it).
  dropY(p) {
    const step = this.groundLayer.tilemap.tileHeight / 2;
    let y = p.y - 40;
    // (checks the whole width and height of a body, so it never drops in inside ragged rock)
    const clear = (yy) => [-22, 0, 22].every((dx) => [-30, 0, 30].every((dy) => !isSolid(this.groundLayer, p.x + dx, yy + dy)));
    // A point buried in the ground (the map's floors changed around it):
    // rise out of the rock first. Starting inside a tile, the physics would
    // push it out the bottom and it would fall through the floor.
    while (!clear(y) && y > BOT_DROP_Y) y -= step;
    while (y - step > Math.max(BOT_DROP_Y, p.y - BOT_DROP_PX) && clear(y - step)) y -= step;
    return y;
  }

  // An enemy type, tuned for the match's current stage (if a mode has one).
  tuned(config) {
    return this.match ? this.match.tune(config) : config;
  }

  // F7 (testing, until the menus): the next mode, remembered in this browser.
  nextMode() {
    const order = MODE_SELECT.order;
    const next = order[(order.indexOf(this.mode.key) + 1) % order.length];
    try {
      window.localStorage.setItem(MODE_SELECT.storageKey, next);
    } catch {
      // storage blocked
    }
    const maps = MODES[next].maps;
    const mapKey = !maps || maps.includes(this.map.key) ? this.map.key : maps[0];
    this.scene.restart({ mapKey, modeKey: next, partnerKey: this.partnerKey });
  }

  // ` (testing, until the menus): Solo → each character as your partner → Solo.
  nextPartner() {
    const order = [null, ...PARTNER.select.order];
    const next = order[(order.indexOf(this.partnerKey) + 1) % order.length];
    try {
      window.localStorage.setItem(PARTNER.select.storageKey, next ?? '');
    } catch {
      // storage blocked
    }
    this.scene.restart({ mapKey: this.map.key, modeKey: this.mode.key, partnerKey: next });
  }

  // F6 (testing): the next map in MAP_SELECT.order, remembered in this browser.
  nextMap() {
    // Only the maps that fit the mode (all of them in Free play).
    const order = this.mode.maps ?? MAP_SELECT.order;
    const next = order[(order.indexOf(this.map.key) + 1) % order.length];
    try {
      window.localStorage.setItem(MAP_SELECT.storageKey, next);
    } catch {
      // storage blocked: still switch, just not remembered
    }
    this.scene.restart({ mapKey: next, modeKey: this.mode.key, partnerKey: this.partnerKey });
  }

  // The far end of the ground under you that it can walk to you from
  // (stops at edges and walls), or null (you're over the void, or it's too short).
  walkerSpawnPoint() {
    const layer = this.groundLayer;
    const p = this.player;
    const below = groundBelow(layer, p.x, p.body.bottom);
    if (below === null) return null;

    const surfaceY = p.body.bottom + below + 2; // inside the top row of tiles
    const step = layer.tilemap.tileWidth;
    let left = p.x;
    let right = p.x;
    // Walk the ground both ways until it ends or a wall blocks the way.
    const open = (x) => isSolid(layer, x, surfaceY) && !isSolid(layer, x, surfaceY - 24);
    while (open(left - step)) left -= step;
    while (open(right + step)) right += step;

    const x = p.x - left > right - p.x ? left + 24 : right - 24;
    if (Math.abs(x - p.x) < WALKER_MIN_GAP) return null;

    // Drop from a little above the ground, unless something is in the way.
    const top = surfaceY - 4;
    const clear = groundBelow(layer, x, top - WALKER_DROP_PX) >= WALKER_DROP_PX - layer.tilemap.tileHeight;
    return { x, y: clear ? top - WALKER_DROP_PX : top - 40 };
  }

  handleBotDeath(bot, cause) {
    // Your kill: you finished it, or it fell into the void soon after you hurt it.
    const yours = cause === 'player' || (MAP_DEATHS.has(cause) && bot.fallCredited);
    if (yours) this.kills += 1;
    this.stats.onBotDeath(bot, yours ? 'player' : cause === 'partner' ? 'partner' : null);
    if (cause === 'player') this.hitStop(); // your kill: a split-second freeze

    // Only Military enemies (the ones that swap weapons) drop their gear,
    // like you. Everyone else vanishes with theirs: a cleaner battlefield.
    if (cause !== 'void' && cause !== 'lava' && bot.gear.smart && bot.config.dropsGear !== false) {
      this.airdrops.dropItems(bot.x, bot.y, bot.gear.items());
    }

    // Training: its enemies don't come back.
    if (this.training) return;

    // Waves: no respawn (the wave sends the next one).
    if (this.match?.waves) {
      this.match.onBotDeath(bot);
      return;
    }

    // A new random enemy takes its slot after a moment.
    this.time.delayedCall(bot.config.respawnDelay, () => {
      if (this.matchOver) return;
      const next = this.tuned(this.spawner.pick(bot.slot));
      bot.respawn(this.botSpawnPoint(next), next);
    });
  }

  // Builds the level from the Tiled file. Needs a tile layer "ground"
  // and an object layer "spawns" with a point named "player".
  // Optional: points named "dummy" (placed at the dummy's feet).
  buildTilemap() {
    const { key, tilemapKey, tilesetName, tilesetKey } = this.map;

    const tilemap = this.make.tilemap({ key: tilemapKey });
    this.tilemap = tilemap;
    const tileset = tilemap.addTilesetImage(tilesetName, tilesetKey);

    this.groundLayer = tilemap.createLayer('ground', tileset, 0, 0);
    if (!this.groundLayer) {
      throw new Error(`Map "${key}" needs a tile layer named "ground".`);
    }
    this.groundLayer.setCollisionByExclusion([-1]); // every painted tile is solid

    const spawn = tilemap.findObject('spawns', (obj) => obj.name === 'player');
    if (!spawn) {
      throw new Error(`Map "${key}" needs an object layer "spawns" with a point named "player".`);
    }

    const dummySpawns = tilemap.filterObjects('spawns', (obj) => obj.name === 'dummy') ?? [];
    const botSpawns = tilemap.filterObjects('spawns', (obj) => obj.name === 'bot') ?? [];

    return {
      width: tilemap.widthInPixels,
      height: tilemap.heightInPixels,
      spawn: { x: spawn.x, y: spawn.y },
      dummySpawns: dummySpawns.map((obj) => ({ x: obj.x, y: obj.y })),
      botSpawns: botSpawns.map((obj) => ({ x: obj.x, y: obj.y })),
    };
  }

  // Every player death (void, own grenade, later enemies) lands here.
  handlePlayerDeath(cause) {
    this.typing.reset();      // clears your lock and progress
    this.weapons.cancelAim(); // and any throw in progress

    // Your gear spills out where you died (not in the void: it would just fall).
    if (cause !== 'void' && cause !== 'lava') {
      this.airdrops.dropItems(this.player.x, this.player.y, this.weapons.loadoutItems());
    }
    this.deaths += 1;
    if (cause === 'self') this.suicides += 1;

    this.cameras.main.shake(250, 0.01);
    this.cameras.main.flash(250, 120, 0, 40);

    let message = (cause === 'void' && this.map.void?.deathMessage) || DEATH_MESSAGES[cause] || 'You died';
    const attacker = this.player.lastAttacker;
    if (cause === 'bot' && attacker) {
      attacker.kills += 1;
      message = `Killed by a ${attacker.config.name}`;
    }
    this.message?.destroy();
    this.message = callout(this, { title: message.toUpperCase(), tone: 'lose', y: 300, size: 34, depth: 100, plate: 0.6 });
    this.stats.onPlayerDeath(cause === 'bot' ? attacker : null);
    this.match?.onPlayerDeath(cause, cause === 'bot' ? attacker : null);

    this.time.delayedCall(PLAYER.respawnDelay, () => {
      if (this.matchOver) return;
      this.message?.hide(250);
      this.message = null;
      if (!this.training) this.player.spawnPoint = Phaser.Utils.Array.GetRandom(this.playerSpawns);
      this.player.respawn();
      this.stats.onPlayerRespawn();
      this.weapons.resetLoadout(); // back to the default guns and grenades
    });
  }

  update(time, realDelta) {
    // The ending beat's slow motion: physics, tweens and every animation
    // (rigs, effects, flames) run slowed together, so nothing moves at full
    // speed on a slowed body (B-027).
    const delta = this.ending ? realDelta / ENDING.slowMo : realDelta;
    this.match?.update();
    this.training?.update(delta);
    if (this.matchOver && !this.ending) return; // the result is up: everything stops (during the ending beat it plays on, slowed)
    this.player.update(delta);
    for (const dummy of this.dummies) dummy.update();
    if (!this.ending) this.spawner.update();
    for (const bot of this.bots) bot.update(delta);
    this.partner?.update(delta);
    this.hazards.update(); // after everyone moved: water slows, lava burns
    this.backdrop.update(delta);
    if (!this.ending) this.botCombat.update(delta); // nobody gets hurt after the match is decided
    this.typing.update();
    this.weapons.update(delta);
    this.airdrops.update(delta);
    this.pickups.update();
    this.effects.update(delta);
    this.sfx.updateJet(this.player.alive && this.player.thrusting, this.player.boosted);
    this.sfx.endFrame(); // loops nobody held this frame fade out
    this.sfx.updateHeartbeat(this.player); // low HP: your heartbeat
    this.sfx.updateDrowning(this.player); // out of breath under water or sand
    this.voidSystem?.update(this.player);
    for (const bot of this.bots) this.voidSystem?.update(bot);
    if (this.partner) this.voidSystem?.update(this.partner.bot);
    this.unstuck.update(time, [this.player, this.partner?.bot, ...this.bots]); // nobody stays inside the ground (B-020)
    this.hud.update(this.player, this.typing, this.weapons);
    this.markers.update(realDelta);

    const b = this.player.body;
    const lock = this.typing.lock;
    const shot = this.weapons.lastShot;
    this.debugText.setText([
      `map: ${this.map.name} (F6 next)  mode: ${this.mode.name} (F8)  ${this.partner ? `ally: ${this.partner.config.name} kills ${this.partner.kills}` : 'solo'} (key left of 1)  x: ${Math.round(this.player.x)}  y: ${Math.round(this.player.y)}  ${this.player.hidden ? 'HIDDEN' : ''}${this.player.submerged ? ` breath ${Math.ceil(this.player.hazard.breath / 1000)}s` : ''}`,
      `vx: ${Math.round(b.velocity.x)}  vy: ${Math.round(b.velocity.y)}`,
      `onGround: ${this.player.onGround}  fuel: ${Math.round(this.player.fuel)}  hp: ${Math.round(this.player.hp)}`,
      `alive: ${this.player.alive}  deaths: ${this.deaths}  suicides: ${this.suicides}`,
      `lock: ${lock ? `${lock.word} (${this.typing.progress}/${lock.word.length})` : '-'}`,
      `shots: ${this.weapons.shots}  kills: ${this.kills}  typos: ${this.typing.typos}`,
      `last shot: ${shot ? `${shot.distance}px  x${shot.multiplier.toFixed(2)}` : '-'}  staggered: ${this.player.staggered}`,
      `thrown: ${this.weapons.thrown}  grenades in air: ${this.weapons.grenades.length}`,
      `words: ${this.dummies.map((d) => d.word ?? '-').join(', ')}`,
      `family: ${this.spawner.family}  attacking you: ${this.botCombat.turnsTaken}  shots: ${this.botCombat.shotsFired}  hit you: ${this.botCombat.hits}`,
      ...this.bots.map((bot) => `  ${bot.config.name}: ${bot.alive ? bot.brain.mode : 'dead'} hp${bot.hp} ${bot.gear.current.name}${bot.gear.smart && bot.gear.active !== 'melee' ? ` ${bot.gear.guns[bot.gear.active]?.ammo}` : ''}${bot.gear.smart ? ` g${bot.gear.throwableCount}` : ''}`),
      `crates: ${this.airdrops.crates.map((c) => `${c.item.picksLeft} picks (${c.state})`).join(', ') || '-'}  next drop: ${Math.ceil(this.airdrops.timeToNextDrop / 1000)}s  drops: ${this.airdrops.drops.length}  pickups: ${this.pickups.pickups}`,
    ]);
  }
}