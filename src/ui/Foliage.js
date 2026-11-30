import Phaser from 'phaser';

// Richer leafy shapes for trees and bushes (maps with sky.detailed): instead
// of a few flat green circles, a canopy is painted in layers, light from the
// upper left like the characters and the menu art:
//   1. a shadow layer, a little lower and to the right
//   2. the body, mid greens
//   3. lit clusters on the upper left
//   4. small leaf dabs: bright ones on top, dark ones underneath for depth
// A seeded random keeps each tree the same every time the map loads.
export const FOREST_GREENS = { deep: 0x143326, dark: 0x1b4332, mid: 0x2d6a4f, body: 0x40916c, light: 0x52b788, lit: 0x74c69d, glint: 0xb7e4c7 };

export function seeded(seed) {
  let a = Math.floor(seed * 9973) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A canopy centred on (cx, cy), about rx wide and ry tall (half sizes).
// size: the base puff radius. greens: FOREST_GREENS or a palette like it.
export function canopy(g, cx, cy, rx, ry, size, greens = FOREST_GREENS, seed = cx) {
  const rnd = seeded(seed);
  const inside = () => {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd());
    return { x: cx + Math.cos(a) * rx * d, y: cy + Math.sin(a) * ry * d };
  };
  const puffs = Math.round(6 + (rx * ry) / (size * size) * 1.6);
  // 1. shadow
  for (let i = 0; i < puffs; i++) {
    const p = inside();
    g.fillStyle(greens.deep, 1).fillCircle(p.x + size * 0.18, p.y + size * 0.22, size * (0.8 + rnd() * 0.4));
  }
  // 2. body
  for (let i = 0; i < puffs; i++) {
    const p = inside();
    g.fillStyle(rnd() < 0.5 ? greens.mid : greens.body, 1).fillCircle(p.x, p.y, size * (0.7 + rnd() * 0.35));
  }
  // 3. lit clusters, upper left
  for (let i = 0; i < Math.ceil(puffs * 0.55); i++) {
    const p = inside();
    if (p.y > cy + ry * 0.15 || p.x > cx + rx * 0.45) continue;
    g.fillStyle(greens.light, 1).fillCircle(p.x - size * 0.12, p.y - size * 0.15, size * (0.45 + rnd() * 0.3));
  }
  // 4. leaf dabs
  // (few, small and soft, so the canopy reads as leaves, not polka dots)
  const dabs = Math.round((rx * ry) / 75);
  for (let i = 0; i < dabs; i++) {
    const p = inside();
    const upper = p.y < cy - ry * 0.1;
    const color = upper ? (rnd() < 0.15 ? greens.glint : greens.lit) : greens.dark;
    const w = 2 + rnd() * 2.5;
    g.fillStyle(color, upper ? 0.6 : 0.5).fillEllipse(p.x, p.y, w * 1.4, w * (0.45 + rnd() * 0.25));
  }
}

// A tapered trunk from (x, baseY) up `height` px: a lit left side, a shaded
// right side, bark streaks, a root flare, and branches into the canopy.
export function trunk(g, x, baseY, height, width, seed = x, bark = { light: 0x7f5539, dark: 0x582f0e, base: 0x6f4518 }) {
  const rnd = seeded(seed + 7);
  const top = baseY - height;
  const wb = width / 2;
  const wt = width * 0.32;
  g.fillStyle(bark.base, 1).fillPoints([{ x: x - wb, y: baseY }, { x: x - wt, y: top }, { x: x + wt, y: top }, { x: x + wb, y: baseY }], true);
  g.fillStyle(bark.dark, 1).fillPoints([{ x: x + wb * 0.15, y: baseY }, { x: x + wt * 0.1, y: top }, { x: x + wt, y: top }, { x: x + wb, y: baseY }], true);
  g.fillStyle(bark.light, 0.8).fillPoints([{ x: x - wb * 0.85, y: baseY }, { x: x - wt * 0.85, y: top }, { x: x - wt * 0.35, y: top }, { x: x - wb * 0.4, y: baseY }], true);
  // root flare
  g.fillStyle(bark.base, 1).fillTriangle(x - wb - 6, baseY, x - wb + 2, baseY - 10, x - wb + 6, baseY);
  g.fillStyle(bark.dark, 1).fillTriangle(x + wb + 6, baseY, x + wb - 2, baseY - 10, x + wb - 6, baseY);
  // bark streaks
  for (let i = 0; i < Math.round(height / 14); i++) {
    const y = baseY - rnd() * height * 0.9;
    const k = (baseY - y) / height;
    const half = wb + (wt - wb) * k;
    const sx = x + (rnd() - 0.5) * half * 1.2;
    g.lineStyle(1.5, bark.dark, 0.7).lineBetween(sx, y, sx + (rnd() - 0.5) * 2, y - 5 - rnd() * 7);
  }
  // branches
  for (const dir of [-1, 1]) {
    const by = top + height * (0.08 + rnd() * 0.15);
    g.lineStyle(Math.max(2, width * 0.22), bark.base, 1).lineBetween(x + dir * wt * 0.5, by, x + dir * (width * 1.6 + rnd() * width), by - width * (1 + rnd()));
  }
}
