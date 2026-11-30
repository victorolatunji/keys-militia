import Phaser from 'phaser';
import { MARKERS } from '../data/markers.js';

// Enemy markers (README section 4): arrows on the screen's edge for enemies
// off screen, so a big map never feels empty and nobody sneaks up on you.
// Drawn in screen space (the game is always 1280x720 inside, scaled to the
// window), so windowed, fullscreen and the CrazyGames frame all match.
// One arrow per direction (8 sectors), at most MARKERS.max, nearest first.

export function markersOn() {
  try {
    return window.localStorage.getItem(MARKERS.storageKey) !== '0';
  } catch {
    return true;
  }
}

export function setMarkers(on) {
  try {
    if (on) window.localStorage.removeItem(MARKERS.storageKey);
    else window.localStorage.setItem(MARKERS.storageKey, '0');
  } catch {
    // storage blocked: stays on for this visit
  }
}

export default class MarkerSystem {
  constructor(scene) {
    this.scene = scene;
    this.enabled = markersOn();
    this.lastSeen = scene.time.now; // when an enemy was last on screen
    this.approachUntil = new Map(); // bot -> time its "approaching" mark lasts to
    this.lastPos = new Map();       // bot -> { x, y } a frame ago (closing speed)
    this.pool = [];
    for (let i = 0; i < MARKERS.max; i++) this.pool.push(this.makeArrow());
    scene.events.once('shutdown', () => {
      this.approachUntil.clear();
      this.lastPos.clear();
    });
  }

  makeArrow() {
    const g = this.scene.add.graphics();
    const count = this.scene.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color: '#ffffff', stroke: '#0b0d12', strokeThickness: 3 }).setOrigin(0.5);
    const root = this.scene.add.container(0, 0, [g, count]).setScrollFactor(0).setDepth(MARKERS.depth).setAlpha(0).setVisible(false);
    return { root, g, count, bot: null, shown: false, tween: null };
  }

  // Which enemies get an arrow this frame: [{ bot, approaching, dist, angle, n }]
  pick(dt) {
    const scene = this.scene;
    const now = scene.time.now;
    const player = scene.player;
    const cam = scene.cameras.main;
    const view = cam.worldView;
    const near = MARKERS.nearScreens * view.width;
    const live = (scene.bots ?? []).filter((b) => b.alive && b.active && !b.hidden);

    const onScreen = live.some((b) => view.contains(b.x, b.y));
    if (onScreen) this.lastSeen = now;
    const quiet = now - this.lastSeen >= MARKERS.quietMs;

    // Screen spot of the player: arrows point from there.
    const px = (player.x - view.x) * cam.zoom;
    const py = (player.y - view.y) * cam.zoom;
    const sectors = new Map();
    let nearest = null;
    for (const b of live) {
      const prev = this.lastPos.get(b);
      this.lastPos.set(b, { x: b.x, y: b.y });
      if (view.contains(b.x, b.y)) {
        this.approachUntil.delete(b);
        continue;
      }
      const dx = b.x - player.x;
      const dy = b.y - player.y;
      const dist = Math.hypot(dx, dy) || 1;
      // Closing speed: how fast the gap shrank since last frame.
      if (prev && dt > 0) {
        const before = Math.hypot(prev.x - player.x, prev.y - player.y);
        const closing = ((before - dist) / dt) * 1000;
        if (dist <= near && closing >= MARKERS.closingPx) this.approachUntil.set(b, now + MARKERS.stickyMs);
      }
      if (dist > near) this.approachUntil.delete(b);
      const approaching = (this.approachUntil.get(b) ?? 0) > now;
      const angle = Math.atan2((b.y - view.y) * cam.zoom - py, (b.x - view.x) * cam.zoom - px);
      const entry = { bot: b, approaching, dist, angle, n: 1 };
      if (!nearest || dist < nearest.dist) nearest = entry;
      if (!approaching) continue;
      const k = Math.round((angle / (Math.PI * 2)) * MARKERS.sectors + MARKERS.sectors) % MARKERS.sectors;
      const cur = sectors.get(k);
      if (!cur) sectors.set(k, entry);
      else {
        cur.n += 1;
        if (dist < cur.dist) Object.assign(cur, { bot: b, dist, angle });
      }
    }
    const list = [...sectors.values()].sort((a, b) => a.dist - b.dist).slice(0, MARKERS.max);
    // Nothing on screen for a while: the nearest enemy, wherever it is.
    if (quiet && nearest && !list.some((e) => e.bot === nearest.bot)) {
      if (list.length >= MARKERS.max) list.pop();
      list.push(nearest);
    }
    // Forget bots that left the field (died for good, the match was restarted).
    for (const b of this.lastPos.keys()) if (!live.includes(b)) this.lastPos.delete(b);
    return { list, px, py, near };
  }

  update(dt) {
    const scene = this.scene;
    const off = !this.enabled || scene.matchOver || scene.ending || !scene.player?.alive || scene.mode?.training || scene.started === false;
    const { list, px, py, near } = off ? { list: [] } : this.pick(dt);

    // Keep each bot on the same arrow (no jumping between slots).
    const free = this.pool.filter((a) => !list.some((e) => e.bot === a.bot));
    for (const e of list) {
      let a = this.pool.find((p) => p.bot === e.bot);
      if (!a) {
        a = free.shift();
        if (!a) continue;
        a.bot = e.bot;
      }
      a.used = true;
      this.place(a, e, px, py, near);
    }
    for (const a of this.pool) {
      if (!a.used) this.hide(a);
      a.used = false;
    }
  }

  place(a, e, px, py, near) {
    const { inset } = MARKERS;
    // Where the line from you to the enemy leaves the safe area.
    const c = Math.cos(e.angle);
    const s = Math.sin(e.angle);
    const sx = Phaser.Math.Clamp(px, inset.left, inset.right);
    const sy = Phaser.Math.Clamp(py, inset.top, inset.bottom);
    const tx = c > 0 ? (inset.right - sx) / c : c < 0 ? (inset.left - sx) / c : Infinity;
    const ty = s > 0 ? (inset.bottom - sy) / s : s < 0 ? (inset.top - sy) / s : Infinity;
    const t = Math.min(tx, ty);
    let x = sx + c * t;
    let y = sy + s * t;
    // Slide out of the HUD's way along the edge.
    for (const r of MARKERS.avoid) {
      if (x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) {
        if (r.y0 === 0) y = r.y1 + 12; // under the gun list
        else y = r.y0 - 12;            // above the bottom panel
      }
    }
    const k = Phaser.Math.Clamp(1 - e.dist / (near * 1.6), 0, 1); // 0 far .. 1 close
    const color = e.approaching ? MARKERS.colors.approaching : MARKERS.colors.quiet;
    a.root.setPosition(x, y);
    a.g.setRotation(e.angle);
    a.g.setScale(e.approaching ? 1 + 0.12 * Math.sin(this.scene.time.now / (90 + 160 * (1 - k))) : 1);
    this.tint(a, color);
    a.count.setText(e.n > 1 ? `×${e.n}` : '').setPosition(-Math.cos(e.angle) * 24, -Math.sin(e.angle) * 24);
    const alpha = MARKERS.alpha.far + (MARKERS.alpha.near - MARKERS.alpha.far) * k;
    if (!a.shown) {
      a.shown = true;
      a.tween?.stop();
      a.root.setVisible(true);
      a.tween = this.scene.tweens.add({ targets: a.root, alpha, duration: MARKERS.fadeMs });
    } else if (!a.tween?.isPlaying()) a.root.setAlpha(alpha);
  }

  tint(a, color) {
    if (a.color === color) return;
    a.color = color;
    // A thin triangle outline pointing right (rotated to the enemy), hollow
    // so the game shows through; longer than wide, so the direction reads.
    const s = MARKERS.size;
    a.g.clear();
    a.g.lineStyle(MARKERS.line, color, 1);
    a.g.strokeTriangle(s * 1.4, 0, -s * 0.8, -s * 0.58, -s * 0.8, s * 0.58);
  }

  hide(a) {
    a.bot = null;
    if (!a.shown) return;
    a.shown = false;
    a.tween?.stop();
    a.tween = this.scene.tweens.add({ targets: a.root, alpha: 0, duration: MARKERS.fadeMs, onComplete: () => { if (!a.shown) a.root.setVisible(false); } });
  }
}
