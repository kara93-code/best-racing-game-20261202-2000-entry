// Arcade vehicle physics: one car, one step. A car has a heading and a
// velocity that is not always aligned with it — the gap between them is the
// slip angle, and drifting is the art of keeping that gap big on purpose.
//
// The step is pure: (car, input, track, dt) in, car mutated, events out.
// No rendering, no input polling, no globals — the screenshot stager drives
// the same step the live game does.

import { clamp, lerp, wrapAngle, angleDelta, dist } from './utils.js';
import { PHYS } from './config.js';
import { projectOnto } from './tracks.js';

/** Create a car state from a car spec, at a grid slot. */
export function makeCar(spec, x, y, angle) {
  return {
    spec,
    x, y, angle,
    vx: 0, vy: 0,
    speed: 0, // forward speed along the heading
    slip: 0, // radians between velocity and heading
    steer: 0,
    drifting: false,
    driftTime: 0, // seconds of continuous valid drift
    energy: 0, // drift energy 0..100
    overdrive: 0, // seconds of overdrive left
    overdriveCd: 0, // seconds until overdrive can fire again
    offTrack: false,
    progress: 0, // distance along the loop (for race position)
    prevProgress: 0, // progress before this step (gate + distance math)
    distance: 0, // total distance travelled since the grid (positions sort)
    lat: 0,
    seg: 0,
    wallHit: 0, // frames since last wall scrape (for sparks/sound)
    driftScore: 0,
    nitroUsed: 0,
  };
}

/** Effective top speed of a car after tuning + overdrive. */
export function topSpeedOf(car, upgrades) {
  const up = upgrades ?? { top: 0, nitro: 0 };
  let top = car.spec.top * (1 + 0.04 * (up.top || 0));
  if (car.overdrive > 0) top *= PHYS.overdriveTopMul;
  return top;
}

/**
 * Step one car. `input` = { throttle: -1..1, steer: -1..1, drift: bool,
 * nitro: bool }. `track` is the built track, `gripMul` the weather factor,
 * `upgrades` the player's tuning (null for rivals). Returns events:
 * { driftTick, overdriveFired, wallScrape } for sound/particles.
 */
export function stepCar(car, input, track, dt, gripMul, upgrades) {
  const ev = { driftTick: false, overdriveFired: false, wallScrape: false };
  const spec = car.spec;
  const gripBase = spec.grip * (1 + 0.05 * ((upgrades && upgrades.grip) || 0)) * gripMul;
  const top = topSpeedOf(car, upgrades);

  // --- steering: authority falls as speed rises --------------------------
  const steerRate = PHYS.steerMax / (1 + Math.abs(car.speed) * PHYS.steerFalloff);
  const targetSteer = clamp(input.steer, -1, 1);
  car.steer = lerp(car.steer, targetSteer, Math.min(1, dt * 10));
  const turn = car.steer * steerRate * (car.speed >= 0 ? 1 : -1) * clamp(Math.abs(car.speed) / 40, 0, 1);
  car.angle = wrapAngle(car.angle + turn * dt);

  // --- longitudinal: throttle, brake, drag --------------------------------
  const accel = spec.accel;
  if (input.throttle > 0) car.speed += accel * input.throttle * dt;
  else if (input.throttle < 0) {
    // S / Down: brake hard while moving forward, reverse once stopped.
    if (car.speed > 8) car.speed -= 520 * dt;
    else car.speed = Math.max(car.speed - 190 * dt, -120);
  }
  // Drag + rolling resistance, heavier off track.
  const drag = car.offTrack ? PHYS.offTrackDrag : 1;
  car.speed -= car.speed * 0.28 * drag * dt;
  if (car.offTrack) car.speed = Math.min(car.speed, top * PHYS.offTrackCap);
  else if (car.speed > top) car.speed = Math.max(top, car.speed - 320 * dt);
  if (car.speed < -120) car.speed = -120;

  // --- velocity: heading * speed + a lateral slide that grip decays -------
  // The old velocity, re-expressed against the NEW heading, splits into a
  // forward part (replaced by the driven speed) and a lateral part (kept,
  // decayed by grip). Low grip while drifting lets the lateral part live,
  // which is exactly the slip angle the drift system measures.
  const grip = input.drift ? gripBase * PHYS.driftGrip : gripBase;
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const fwdV = car.vx * fx + car.vy * fy;
  let latX = car.vx - fwdV * fx;
  let latY = car.vy - fwdV * fy;
  const decay = Math.exp(-grip * dt);
  latX *= decay;
  latY *= decay;
  car.vx = fx * car.speed + latX;
  car.vy = fy * car.speed + latY;
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Slip angle: how far velocity points from the nose.
  const vMag = Math.hypot(car.vx, car.vy);
  car.slip = vMag > 20 ? wrapAngle(Math.atan2(car.vy, car.vx) - car.angle) : 0;

  // --- drift: valid only fast, sideways, and held -------------------------
  const slipDeg = Math.abs(car.slip) * 180 / Math.PI;
  const validDrift = input.drift && car.speed > top * PHYS.driftMinSpeedFrac && slipDeg > PHYS.driftMinSlipDeg;
  car.drifting = validDrift;
  if (validDrift) {
    car.driftTime += dt;
    if (car.driftTime >= PHYS.driftMinTime) {
      const gain = PHYS.driftEnergyPerSec * spec.drift * (1 + 0.2 * ((upgrades && upgrades.drift) || 0)) * dt;
      car.energy = Math.min(100, car.energy + gain);
      car.driftScore += gain * 2; // drift score counts double the energy
      ev.driftTick = true;
    }
  } else {
    car.driftTime = 0;
  }

  // --- overdrive -----------------------------------------------------------
  if (car.overdrive > 0) {
    car.overdrive -= dt;
    car.nitroUsed += dt;
  } else if (car.overdriveCd > 0) {
    car.overdriveCd -= dt;
  }
  if (input.nitro && car.energy >= 100 && car.overdrive <= 0 && car.overdriveCd <= 0) {
    car.overdrive = PHYS.overdriveSecs + 0.5 * ((upgrades && upgrades.nitro) || 0);
    car.overdriveCd = PHYS.overdriveSecs + PHYS.overdriveCooldown;
    car.energy = 0;
    ev.overdriveFired = true;
  }

  // --- track: projection, walls, off-track --------------------------------
  // Remember the pre-step progress: the race manager compares it with the
  // new one to detect gate crossings and laps.
  car.prevProgress = car.progress;
  const proj = projectOnto(track, car.x, car.y, car.seg);
  car.progress = proj.s;
  car.lat = proj.lat;
  car.seg = proj.index;
  // Total distance travelled: the wrapped step delta, so crossing the
  // start/finish line adds distance instead of resetting it. Positions sort
  // on this, never on raw progress (which wraps L -> 0 at the line and
  // would rank a car still behind the line above one that just crossed it).
  const rawDelta = proj.s - car.prevProgress;
  const halfL = track.length / 2;
  const delta = rawDelta > halfL ? rawDelta - track.length : rawDelta < -halfL ? rawDelta + track.length : rawDelta;
  car.distance += delta;
  const halfW = track.def.width / 2;
  car.offTrack = Math.abs(proj.lat) > halfW - 14;
  if (Math.abs(proj.lat) > halfW - 8) {
    // Scrape: push back toward the centreline, bleed speed, spark.
    const push = Math.abs(proj.lat) - (halfW - 8);
    const ang = Math.atan2(car.y - proj.y, car.x - proj.x);
    car.x -= Math.cos(ang) * push;
    car.y -= Math.sin(ang) * push;
    car.speed *= 1 - PHYS.wallBounce * 0.12;
    car.vx *= 0.94;
    car.vy *= 0.94;
    car.wallHit = 6;
    ev.wallScrape = true;
  }
  if (car.wallHit > 0) car.wallHit -= 1;
  return ev;
}

/** Circle collision between two cars: shove apart, trade a little speed. */
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 44;
  if (d >= min || d === 0) return;
  const push = (min - d) / 2 * PHYS.carPush;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const avg = (a.speed + b.speed) / 2;
  a.speed = lerp(a.speed, avg, 0.12);
  b.speed = lerp(b.speed, avg, 0.12);
  a.vx = Math.cos(a.angle) * a.speed;
  a.vy = Math.sin(a.angle) * a.speed;
  b.vx = Math.cos(b.angle) * b.speed;
  b.vy = Math.sin(b.angle) * b.speed;
}

/** Distance helper re-export for systems that only need one import. */
export { dist };
