// A clickable button with its shortcut key: "[R] PLAY AGAIN".
// Works in any scene: the mouse (hover lights it up, click runs it) and the
// key both run the same action, once.
//   opts: key (Phaser key name, e.g. 'R', 'ENTER', 'ESC'), keyLabel (what the
//   label shows for the key), size, fixed (stays on screen while the camera
//   moves), depth, color, width, sound ('ui-select' by default, 'ui-back'
//   for Esc buttons, null for none).
// A letter shortcut ([R], [M] ...) only works LETTER_ARM_MS after the button
// appears: this is a typing game, so a word still being typed when a box
// pops up (the pause box, the results) must not press its buttons (B-031).
import { uiSound } from '../systems/AudioSettings.js';

const GOLD = 0xd2a35f;
const LETTER_ARM_MS = 800;
const EDGE = 0x30353b;

export function makeButton(scene, x, y, label, action, opts = {}) {
  const size = opts.size ?? 18;
  const keyLabel = opts.keyLabel ?? opts.key;
  const str = keyLabel ? `[${keyLabel}] ${label}` : label;
  const text = scene.add.text(0, 0, str, { fontFamily: 'monospace', fontSize: `${size}px`, fontStyle: 'bold', color: opts.color ?? '#ffffff' }).setOrigin(0.5);
  const w = Math.max(opts.width ?? 0, text.width + 28);
  const h = text.height + 14;
  const bg = scene.add.rectangle(0, 0, w, h, 0x1a1f24, 0.95).setStrokeStyle(2, EDGE);
  const box = scene.add.container(x, y, [bg, text]).setSize(w, h).setDepth(opts.depth ?? 0);
  if (opts.fixed) box.setScrollFactor(0);
  let done = false;
  const run = () => {
    if (done && opts.once !== false) return;
    done = true;
    const sound = opts.sound !== undefined ? opts.sound : opts.key === 'ESC' ? 'ui-back' : 'ui-select';
    if (sound) uiSound(scene, sound);
    action();
  };
  box.setInteractive({ useHandCursor: true });
  box.on('pointerover', () => {
    uiSound(scene, 'ui-move', 0.8);
    bg.setStrokeStyle(2, GOLD);
    text.setColor('#d2a35f');
  });
  box.on('pointerout', () => {
    bg.setStrokeStyle(2, EDGE);
    text.setColor(opts.color ?? '#ffffff');
  });
  box.on('pointerdown', (ptr, lx, ly, e) => {
    e?.stopPropagation?.();
    run();
  });
  if (opts.key) {
    const ev = `keydown-${opts.key}`;
    const letter = /^[A-Z]$/.test(opts.key);
    const armedAt = scene.time.now + (letter ? (opts.armMs ?? LETTER_ARM_MS) : 0);
    const onKey = () => {
      if (scene.time.now < armedAt) return; // (just appeared: a typed letter, not a choice)
      run();
    };
    scene.input.keyboard.on(ev, onKey);
    box.once('destroy', () => scene.input.keyboard?.off(ev, onKey));
  }
  box.run = run;
  return box;
}

// A row of buttons centred on x: [[label, action, key, keyLabel?], ...]
export function buttonRow(scene, x, y, buttons, opts = {}) {
  const made = buttons.map(([label, action, key, keyLabel]) => makeButton(scene, 0, y, label, action, { ...opts, key, keyLabel }));
  const gap = opts.gap ?? 18;
  const total = made.reduce((s, b) => s + b.width, 0) + gap * (made.length - 1);
  let cx = x - total / 2;
  for (const b of made) {
    b.x = cx + b.width / 2;
    cx += b.width + gap;
  }
  return made;
}
