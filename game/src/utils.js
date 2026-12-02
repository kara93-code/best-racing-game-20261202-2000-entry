// Small math helpers and a deterministic seeded RNG shared by every system.
// Nothing here knows about racing: pure numbers, so tests and the screenshot
// stager can reuse it without pulling the whole game in.

/** Clamp v into [lo, hi]. */
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Linear interpolation between a and b. */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Wrap an angle to (-PI, PI]. */
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

/** Shortest signed turn from angle `from` to angle `to`, in (-PI, PI]. */
export function angleDelta(from, to) {
  return wrapAngle(to - from);
}

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

/**
 * Mulberry32: a tiny seeded PRNG. Same seed, same stream — the screenshot
 * stager and the race both lean on it so a staged frame is reproducible.
 */
export function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a value in [lo, hi) from the rng. */
export function rngRange(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

/** Format seconds as M:SS.mmm for race times. */
export function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '--:--.---';
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

/** Format a lap time as SS.mmm (laps are under a minute). */
export function fmtLap(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '--.---';
  return `${sec.toFixed(3)}s`;
}
