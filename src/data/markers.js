// Enemy markers: small arrows on the screen's edge pointing at enemies you
// can't see (README section 4). Kept few on purpose: one per direction, at
// most `max`, and only when they matter:
//   - approaching: an enemy within `nearScreens` screens coming your way
//     (red, pulses faster the closer it gets);
//   - quiet: no enemy on screen for `quietMs`: the nearest one, however far
//     (amber, calm), so you never have to hunt the map.
// Settings: "ENEMY MARKERS" ON/OFF (on by default).
export const MARKERS = {
  storageKey: 'keys-militia.markers', // '0' = off
  max: 3,                 // arrows on screen at once (one per direction)
  sectors: 8,             // directions: left, right, up, down and the corners
  nearScreens: 1.5,       // "approaching" range, in screen widths from you
  closingPx: 25,          // px/s towards you to count as approaching
  stickyMs: 1200,         // once approaching, it stays marked this long (no flicker)
  quietMs: 4000,          // no enemy on screen this long: point at the nearest
  size: 13,               // arrow size (px)
  line: 2.5,              // outline thickness (px); the inside is see-through
  // Where arrows may sit (screen px, 1280x720): clear of the HUD bars (top
  // left), the timer (top middle), the gun list (top right) and the bottom tags.
  inset: { left: 26, right: 1254, top: 110, bottom: 640 },
  avoid: [
    { x0: 930, y0: 0, x1: 1280, y1: 270 },  // gun list
    { x0: 400, y0: 600, x1: 880, y1: 720 }, // pickup panel / typing tag
  ],
  colors: { approaching: 0xff4d6d, quiet: 0xffb703 },
  alpha: { far: 0.45, near: 1 },  // faint when far, solid when close
  fadeMs: 220,            // fade in / out
  depth: 99,              // under the HUD (100)
};
