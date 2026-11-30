import Phaser from 'phaser';
import { MODES } from '../data/modes.js';
import { MAPS } from '../data/maps.js';
import { MODE_INTRO, INTRO } from '../data/menu.js';
import { makeButton, buttonRow } from '../ui/Button.js';
import { uiSound } from '../systems/AudioSettings.js';
import { Music } from '../systems/Music.js';

// Drawn over the (paused) match:
//   kind 'start': the mode's intro pop-up (its goal and the keys that
//     matter; "don't show again" with D), then a ring timer counting 11 ... 0,
//     then the match runs. With the intro turned off: just the countdown.
//   kind 'pause' (Esc in a match): leave for the main menu, or keep playing.
const FONT = 'monospace';
const GOLD = '#d2a35f';

const hidden = (mode) => {
  try {
    return Boolean(window.localStorage.getItem(INTRO.hideKey + mode));
  } catch {
    return false;
  }
};

export default class IntroScene extends Phaser.Scene {
  constructor() {
    super('Intro');
  }

  preload() {
    for (const k of INTRO.banners) if (!this.textures.exists(`banner-${k}`)) this.load.image(`banner-${k}`, `assets/ui/banner-${k}.webp`);
  }

  create(data) {
    // The same scene object is reused for every match: reset what a
    // previous run left behind (B-025: Enter/START did nothing the 2nd time).
    this.started = false;
    this.ticker = null;
    this.kind = data.kind ?? 'start';
    this.mode = MODES[data.modeKey] ?? MODES.free;
    this.map = MAPS[data.mapKey];
    const { width: W, height: H } = this.scale;
    this.shade = this.add.rectangle(W / 2, H / 2, W, H, 0x0d1114, 0.55);
    this.parts = [];
    const k = this.input.keyboard;
    if (this.kind === 'pause') {
      // Paused (Esc, the HUD's pause button, or another browser tab).
      uiSound(this, 'ui-pause');
      Music.duck(true);
      const game = this.scene.get('Game');
      const training = Boolean(game?.training);
      this.parts.push(this.add.rectangle(W / 2, H / 2, 560, 300, 0x0d1114, 0.96).setStrokeStyle(2, 0xd2a35f));
      this.parts.push(this.add.text(W / 2, H / 2 - 110, 'PAUSED', { fontFamily: FONT, fontSize: '32px', fontStyle: 'bold', color: GOLD }).setOrigin(0.5));
      this.parts.push(this.add.text(W / 2, H / 2 - 74, `${this.mode.name}${game?.map ? `  ·  ${game.map.name}` : ''}`, { fontFamily: FONT, fontSize: '17px', color: '#a49d95' }).setOrigin(0.5));
      this.parts.push(makeButton(this, W / 2, H / 2 - 22, 'RESUME', () => this.resume(), { key: 'ESC', keyLabel: 'Esc', size: 20, color: GOLD, width: 300, sound: 'ui-pause' }));
      this.parts.push(...buttonRow(this, W / 2, H / 2 + 38, [
        ['SETTINGS', () => this.openSettings(), 'ONE', '1'],
        ['RESTART', () => this.restart(), 'TWO', '2'],
      ], { size: 16 }));
      this.parts.push(...buttonRow(this, W / 2, H / 2 + 92, [
        ...(training || game?.mode?.firstFight ? [] : [['LOBBY', () => this.toLobby(), 'THREE', '3']]), // (Training and the First fight have no lobby)
        ['QUIT TO MENU', () => this.toMenu(), 'FOUR', '4'],
      ], { size: 16 }));
      return;
    }
    if (data.countdownOnly || hidden(this.mode.key)) {
      this.countdown();
      return;
    }
    this.intro();
  }

  // A small box with a title line and a few quieter lines.
  panel(titles, lines) {
    const { width: W, height: H } = this.scale;
    this.parts.push(this.add.rectangle(W / 2, H / 2, 520, 200, 0x0d1114, 0.96).setStrokeStyle(2, 0xd2a35f));
    titles.forEach((t, i) => this.parts.push(this.add.text(W / 2, H / 2 - 50 + i * 34, t, { fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: GOLD }).setOrigin(0.5)));
    lines.forEach((t, i) => this.parts.push(this.add.text(W / 2, H / 2 + 10 + i * 30, t, { fontFamily: FONT, fontSize: '18px', color: '#dcd1bf' }).setOrigin(0.5)));
  }

  // ---- The mode intro ----

  intro() {
    const { width: W, height: H } = this.scale;
    const text = MODE_INTRO[this.mode.key] ?? MODE_INTRO.free;
    const add = (o) => {
      this.parts.push(o);
      return o;
    };
    add(this.add.rectangle(W / 2, H / 2, 760, 400, 0x0d1114, 0.96).setStrokeStyle(2, 0xd2a35f));
    const banner = `banner-${this.mode.key}`;
    if (this.textures.exists(banner)) {
      // The mode's banner (ChatGPT art) across the top, its name on the dark left part.
      const img = add(this.add.image(W / 2, H / 2 - 150, banner));
      img.setScale(Math.min(744 / img.width, 96 / img.height));
      add(this.add.text(W / 2 - 350, H / 2 - 164, this.mode.name.toUpperCase(), { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: GOLD, stroke: '#0d1114', strokeThickness: 5 }).setOrigin(0, 0.5));
      add(this.add.text(W / 2 - 350, H / 2 - 130, this.map?.name ?? '', { fontFamily: FONT, fontSize: '17px', color: '#dcd1bf', stroke: '#0d1114', strokeThickness: 4 }).setOrigin(0, 0.5));
    } else {
      add(this.add.text(W / 2, H / 2 - 160, this.mode.name.toUpperCase(), { fontFamily: FONT, fontSize: '36px', fontStyle: 'bold', color: GOLD }).setOrigin(0.5));
      add(this.add.text(W / 2, H / 2 - 118, this.map?.name ?? '', { fontFamily: FONT, fontSize: '16px', color: '#a49d95' }).setOrigin(0.5));
    }
    add(this.add.text(W / 2, H / 2 - 72, text.goal, { fontFamily: FONT, fontSize: '19px', color: '#ffffff', align: 'center', wordWrap: { width: 680 } }).setOrigin(0.5));
    text.keys.forEach((line, i) => add(this.add.text(W / 2, H / 2 - 4 + i * 32, line, { fontFamily: FONT, fontSize: '17px', color: '#a49d95' }).setOrigin(0.5)));
    this.hideBox = add(this.add.text(W / 2, H / 2 + 120, '', { fontFamily: FONT, fontSize: '17px', color: '#a49d95' }).setOrigin(0.5).setInteractive({ useHandCursor: true }));
    this.hideBox.on('pointerdown', () => this.toggleHide());
    this.drawHide();
    add(makeButton(this, W / 2, H / 2 + 164, 'START', () => this.start(), { key: 'ENTER', keyLabel: 'Enter', size: 22, color: '#d2a35f' }));
    const k = this.input.keyboard;
    k.on('keydown-D', () => this.toggleHide());
    k.once('keydown-SPACE', () => this.start());
  }

  drawHide() {
    this.hideBox.setText(`[${hidden(this.mode.key) ? 'x' : ' '}] don't show this again (D)   ·   turn intros back on in Controls`);
  }

  toggleHide() {
    try {
      if (hidden(this.mode.key)) window.localStorage.removeItem(INTRO.hideKey + this.mode.key);
      else window.localStorage.setItem(INTRO.hideKey + this.mode.key, '1');
    } catch {
      // storage blocked: fine
    }
    this.drawHide();
  }

  start() {
    if (this.started) return;
    this.started = true;
    this.parts.forEach((o) => o.destroy());
    this.parts = [];
    this.countdown();
  }

  // ---- The countdown: a ring timer, 11 ... 0 ----

  countdown() {
    const { width: W, height: H } = this.scale;
    const cx = W / 2;
    const cy = H / 2;
    const r = INTRO.ring.radius;
    const ring = this.add.graphics();
    const C = INTRO.ring;
    const num = this.add.text(cx, cy, '', { fontFamily: FONT, fontSize: `${C.numberSize}px`, fontStyle: 'bold', color: C.numberColor, stroke: '#000000', strokeThickness: 5 }).setOrigin(0.5);
    const label = this.add.text(cx, cy + r + 24, 'GET READY', { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: C.labelColor, stroke: '#000000', strokeThickness: 4 }).setOrigin(0.5);
    const total = INTRO.countdownFrom * INTRO.stepMs;
    // Counted frame by frame (real time between frames, at most 250 ms
    // each), not from the clock: the clock jumps ahead after you've been
    // in another browser tab, and the countdown used to end at once (B-028).
    let elapsed = 0;
    let shown = null;
    const tick = () => {
      elapsed += Math.min(this.game.loop.rawDelta, 250);
      const left = Math.max(0, total - elapsed);
      const n = Math.ceil(left / INTRO.stepMs);
      if (n !== shown) {
        shown = n;
        num.setText(String(n)).setScale(1.25);
        this.tweens.add({ targets: num, scale: 1, duration: 220, ease: 'Back.easeOut' });
        num.setColor(n <= 3 ? C.lastColor : C.numberColor);
      }
      // The ring empties as the seconds run out.
      ring.clear();
      ring.fillStyle(0x0d1114, 0.6).fillCircle(cx, cy, r);
      ring.lineStyle(C.width, C.track, 0.95).strokeCircle(cx, cy, r);
      ring.lineStyle(C.width, n <= 3 ? C.lastArc : C.arc, 1);
      ring.beginPath();
      ring.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (left / total) * Math.PI * 2, false);
      ring.strokePath();
      if (left <= 0) {
        this.events.off('update', tick);
        ring.clear();
        num.setText('FIGHT!').setColor(C.lastColor).setScale(1);
        label.setVisible(false);
        this.shade.setVisible(false);
        this.resume();
        this.tweens.add({ targets: num, alpha: 0, scale: 1.4, duration: 600, delay: 300, onComplete: () => this.scene.stop() });
      }
    };
    this.ticker = tick;
    this.events.on('update', tick);
    this.events.once('shutdown', () => this.events.off('update', tick));
  }

  resume() {
    Music.duck(false);
    this.scene.resume('Game');
    if (this.kind === 'pause') this.scene.stop();
  }

  // Settings over the paused match (this box waits underneath).
  openSettings() {
    this.scene.launch('Settings', { from: 'pause' });
    this.scene.pause();
    this.scene.bringToTop('Settings');
  }

  // The same match again from its countdown (same mode, map and picks).
  restart() {
    Music.duck(false);
    const game = this.scene.get('Game');
    this.scene.stop();
    if (game?.training) game.scene.restart({ mapKey: 'camp', modeKey: 'training', replay: true });
    else game?.scene.restart({ mapKey: game.map.key, modeKey: game.mode.key, characterKey: game.characterKey, partnerKey: game.partnerKey, replay: true });
  }

  toLobby() {
    Music.duck(false);
    this.scene.get('Game')?.toLobby();
  }

  toMenu() {
    Music.duck(false);
    this.scene.stop('Game');
    this.scene.start('Menu');
  }
}
