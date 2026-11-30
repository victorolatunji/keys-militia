import { TITLE } from '../data/menu.js';

// Big on-screen messages in the menu's style (VICTORY, NICE WORK ROOKIE,
// the mode banner, death notices): the EARTH RESPOND font with wide letter
// spacing, a gradient fill, a dark plate across the screen with thin rules
// in the tone's colour, and short rules either side of the title.
// Tones: win (gold), lose (rust red), draw (steel), info (gold, lighter plate).
export const CALLOUT_TONES = {
  win: { fill: ['#ffe9a8', '#d2a35f'], rule: 0xd2a35f },
  lose: { fill: ['#ffb199', '#c8553d'], rule: 0xc8553d },
  draw: { fill: ['#f1f5f8', '#9fb6c4'], rule: 0x9fb6c4 },
  info: { fill: ['#ffe9a8', '#d2a35f'], rule: 0xd2a35f },
};
const PLATE = 0x0d1114;
const SUB_COLOR = '#dcd1bf';

// opts: { title, sub, tone, y, size, depth, speed (>1 when the scene's tweens
// run slowed, so this still pops at normal speed), plate (0..1) }
// Returns { container, hide(ms) }.
export function callout(scene, opts) {
  const tone = CALLOUT_TONES[opts.tone ?? 'win'];
  const size = opts.size ?? 64;
  const speed = opts.speed ?? 1;
  const W = scene.scale.width;
  const c = scene.add.container(W / 2, opts.y ?? 250).setScrollFactor(0).setDepth(opts.depth ?? 140);

  const title = scene.add
    .text(0, 0, opts.title, { fontFamily: TITLE.tagline.font, fontSize: `${size}px`, fontStyle: 'bold', color: '#ffffff', stroke: '#0d1114', strokeThickness: Math.max(4, Math.round(size / 9)) })
    .setOrigin(0.5)
    .setLetterSpacing(Math.round(size * 0.12))
    .setShadow(0, Math.round(size / 16), '#000000', Math.round(size / 10), true, true);
  const grad = title.context.createLinearGradient(0, 0, 0, title.height);
  grad.addColorStop(0.15, tone.fill[0]);
  grad.addColorStop(0.85, tone.fill[1]);
  title.setFill(grad);

  const sub = opts.sub
    ? scene.add.text(0, size * 0.62, opts.sub, { fontFamily: TITLE.tagline.font, fontSize: `${Math.round(size * 0.32)}px`, fontStyle: 'bold', color: SUB_COLOR, stroke: '#0d1114', strokeThickness: 4 }).setOrigin(0.5, 0).setLetterSpacing(2)
    : null;

  const top = -size * 0.75;
  const bottom = sub ? sub.y + sub.height + size * 0.25 : size * 0.75;
  const plate = scene.add.rectangle(0, (top + bottom) / 2, W, bottom - top, PLATE, opts.plate ?? 0.7);
  const rules = scene.add.graphics();
  rules.lineStyle(2, tone.rule, 0.85).lineBetween(-W / 2, top, W / 2, top).lineBetween(-W / 2, bottom, W / 2, bottom);
  const half = title.width / 2;
  rules.lineStyle(2, tone.rule, 0.7).lineBetween(-half - 110, 0, -half - 24, 0).lineBetween(half + 24, 0, half + 110, 0);

  c.add([plate, rules, title, ...(sub ? [sub] : [])]);

  // In: the plate opens from a line, the title settles from a little larger.
  plate.setScale(1, 0);
  rules.setAlpha(0);
  title.setAlpha(0).setScale(1.15);
  sub?.setAlpha(0);
  scene.tweens.add({ targets: plate, scaleY: 1, duration: 180 / speed, ease: 'Cubic.easeOut' });
  scene.tweens.add({ targets: rules, alpha: 1, duration: 260 / speed, delay: 80 / speed });
  scene.tweens.add({ targets: title, alpha: 1, scale: 1, duration: 320 / speed, delay: 90 / speed, ease: 'Back.easeOut' });
  if (sub) scene.tweens.add({ targets: sub, alpha: 1, duration: 300 / speed, delay: 260 / speed });

  return {
    container: c,
    hide(ms = 300) {
      if (!c.active) return;
      scene.tweens.add({ targets: c, alpha: 0, duration: ms / speed, onComplete: () => c.destroy() });
    },
    destroy() {
      if (c.active) c.destroy();
    },
  };
}

// Just the title, in the Callout's lettering, for screens with their own
// frame (the results screen, Training complete). Origin: centre top.
export function calloutTitle(scene, x, y, str, tone = 'win', size = 46) {
  const t = CALLOUT_TONES[tone] ?? CALLOUT_TONES.win;
  const title = scene.add
    .text(x, y, str, { fontFamily: TITLE.tagline.font, fontSize: `${size}px`, fontStyle: 'bold', color: '#ffffff', stroke: '#0d1114', strokeThickness: Math.max(4, Math.round(size / 9)) })
    .setOrigin(0.5, 0)
    .setLetterSpacing(Math.round(size * 0.12))
    .setShadow(0, Math.round(size / 16), '#000000', Math.round(size / 10), true, true);
  const grad = title.context.createLinearGradient(0, 0, 0, title.height);
  grad.addColorStop(0.15, t.fill[0]);
  grad.addColorStop(0.85, t.fill[1]);
  title.setFill(grad);
  return title;
}
