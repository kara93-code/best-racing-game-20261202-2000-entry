// Track geometry: a closed Catmull-Rom loop sampled into a dense polyline,
// with length tables, nearest-point projection, gates and curvature. Every
// other system (physics, AI, race, render) reads the track through this one
// module, so the geometry stays consistent everywhere.

import { clamp, wrapAngle } from './utils.js';

const SAMPLES_PER_SEGMENT = 24;

/** Sample a closed Catmull-Rom spline through `pts` into a dense polyline. */
export function sampleLoop(pts) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s += 1) {
      const t = s / SAMPLES_PER_SEGMENT;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  return out;
}

/**
 * Build a track from a config entry. Returns the polyline, cumulative
 * lengths, total length, gates (8 checkpoints incl. start/finish) and a
 * curvature sample per point (signed, radians per unit — the AI and the
 * racing line both read it).
 */
export function buildTrack(def) {
  const pts = sampleLoop(def.points);
  const n = pts.length;
  const cum = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const length = cum[n];
  // Curvature: angle change between neighbouring chords, per unit length.
  const curv = new Array(n).fill(0);
  for (let i = 0; i < n; i += 1) {
    const a = pts[(i - 2 + n) % n];
    const b = pts[i];
    const c = pts[(i + 2) % n];
    const angA = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const angB = Math.atan2(c[1] - b[1], c[0] - b[0]);
    const chord = Math.max(1, Math.hypot(c[0] - a[0], c[1] - a[1]));
    curv[i] = wrapAngle(angB - angA) / chord;
  }
  // 8 gates evenly spaced by distance; gate 0 is the start/finish line.
  const gates = [];
  for (let g = 0; g < 8; g += 1) gates.push((g / 8) * length);
  return { def, pts, cum, length, curv, gates, n };
}

/** Point + tangent on the loop at distance `s` (wraps). */
export function pointAt(track, s) {
  const L = track.length;
  let d = ((s % L) + L) % L;
  // Binary search the segment.
  let lo = 0;
  let hi = track.n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (track.cum[mid + 1] < d) lo = mid + 1;
    else hi = mid;
  }
  const i = Math.min(lo, track.n - 1);
  const segLen = Math.max(1e-6, track.cum[i + 1] - track.cum[i]);
  const t = clamp((d - track.cum[i]) / segLen, 0, 1);
  const a = track.pts[i];
  const b = track.pts[(i + 1) % track.n];
  return {
    x: a[0] + (b[0] - a[0]) * t,
    y: a[1] + (b[1] - a[1]) * t,
    angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
    index: i,
    curv: track.curv[i],
  };
}

/**
 * Project (x, y) onto the loop. Returns distance along the loop, lateral
 * offset (positive = left of travel), distance to the centreline and the
 * nearest segment index. `hint` seeds the search near the last known segment
 * so a car moving forward only scans a window; a full scan is the fallback.
 */
export function projectOnto(track, x, y, hint) {
  const n = track.n;
  const pts = track.pts;
  let best = { d2: Infinity, s: 0, index: 0, x: 0, y: 0 };
  const scan = (i) => {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const abx = b[0] - a[0];
    const aby = b[1] - a[1];
    const len2 = abx * abx + aby * aby;
    let t = len2 === 0 ? 0 : ((x - a[0]) * abx + (y - a[1]) * aby) / len2;
    t = clamp(t, 0, 1);
    const px = a[0] + abx * t;
    const py = a[1] + aby * t;
    const d2 = (x - px) * (x - px) + (y - py) * (y - py);
    if (d2 < best.d2) {
      best = { d2, s: track.cum[i] + t * Math.sqrt(len2), index: i, x: px, y: py };
    }
  };
  if (Number.isFinite(hint)) {
    for (let k = -6; k <= 40; k += 1) scan(((hint + k) % n + n) % n);
    // If the window found nothing close, fall back to the whole loop.
    if (best.d2 > track.def.width * track.def.width) {
      best.d2 = Infinity;
      for (let i = 0; i < n; i += 1) scan(i);
    }
  } else {
    for (let i = 0; i < n; i += 1) scan(i);
  }
  const p = pointAt(track, best.s);
  // Lateral offset: cross product of tangent and (car - nearest point).
  const lat = (x - best.x) * -Math.sin(p.angle) + (y - best.y) * Math.cos(p.angle);
  return { s: best.s, lat, dist: Math.sqrt(best.d2), index: best.index, x: best.x, y: best.y };
}

/** Max cornering speed (world units/s) for a curvature, given grip.
 *  The binding limit is steering: the turn rate a corner demands (v * c)
 *  must not exceed the max steer rate, 2.7 / (1 + 0.0042 v). Solving
 *  0.0042*c*v^2 + c*v - 2.7 = 0 gives that speed; take 85% so rivals and
 *  the autopilot brake early instead of arriving at the limit. */
export function cornerSpeed(curv, grip) {
  const c = Math.abs(curv);
  if (c < 0.00012) return Infinity;
  const a = 0.0042 * c;
  const b = c;
  const v = (-b + Math.sqrt(b * b + 4 * a * 2.7)) / (2 * a);
  return v * 0.85;
}

/** Grid slot for position `slot` (0 = pole) behind the start line. */
export function gridSlot(track, slot) {
  const row = Math.floor(slot / 2);
  const side = slot % 2 === 0 ? -1 : 1;
  // Two per row; the pole side of each row sits 24 units ahead, so the pole
  // sitter is genuinely P1 when the lights go out.
  let back = 46 + row * 64 + (side === 1 ? 24 : 0);
  // A lateral offset changes the projected distance on a corner (the inside
  // line is shorter), so a slot placed by centreline distance can project
  // ahead of the car in front of it — the pole sitter started P2. Shift
  // `back` until the projected s matches the intended grid slot.
  for (let k = 0; k < 3; k++) {
    const p = pointAt(track, -back);
    const nx = -Math.sin(p.angle);
    const ny = Math.cos(p.angle);
    const proj = projectOnto(track, p.x + nx * side * 52, p.y + ny * side * 52, 0);
    const intended = ((track.length - back) % track.length + track.length) % track.length;
    let err = proj.s - intended;
    if (err > track.length / 2) err -= track.length;
    else if (err < -track.length / 2) err += track.length;
    if (Math.abs(err) < 1) break;
    back += err;
  }
  const p = pointAt(track, -back);
  const nx = -Math.sin(p.angle);
  const ny = Math.cos(p.angle);
  return {
    x: p.x + nx * side * 52,
    y: p.y + ny * side * 52,
    angle: p.angle,
  };
}
