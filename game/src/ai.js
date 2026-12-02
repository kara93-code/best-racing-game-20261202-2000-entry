// Rival AI and the autopilot. Both drive through the same inputs the player
// uses (throttle, steer, drift, nitro) — the AI never teleports, never takes
// a shortcut, and never reads anything the player cannot see. The autopilot
// is the AI with a human's car: the screenshot stager steers the player car
// with it, so staged frames are frames of real driving.

import { clamp, angleDelta } from './utils.js';
import { PHYS } from './config.js';
import { pointAt, cornerSpeed } from './tracks.js';

/**
 * Drive one car toward the racing line. `car` is a physics car, `track` the
 * built track, `skill` 0..1 scales the top speed the driver dares, `line`
 * is a fixed lateral offset (each rival holds their own line), `playerGap`
 * is (rival progress - player progress) for the catch-up rule, `topMul` an
 * external multiplier (catch-up, weather). Returns the input object.
 */
export function driveAI(car, track, opts) {
  const skill = opts.skill ?? 1;
  const line = opts.line ?? 0;
  const playerGap = opts.playerGap ?? 0;
  const topMul = opts.topMul ?? 1;
  const upgrades = opts.upgrades ?? null;

  const speed = Math.abs(car.speed);
  const lookAhead = 130 + speed * 0.55;
  const target = pointAt(track, car.progress + lookAhead);
  // Aim at the racing line, offset laterally, with a little look-ahead.
  const nx = -Math.sin(target.angle);
  const ny = Math.cos(target.angle);
  const tx = target.x + nx * line;
  const ty = target.y + ny * line;
  const wantAngle = Math.atan2(ty - car.y, tx - car.x);
  const turn = angleDelta(car.angle, wantAngle);
  const steer = clamp(turn * 2.4, -1, 1);

  // Target speed: the slowest corner in the next stretch decides, plus a
  // small margin so rivals brake early — the way the brief asks corners to
  // reward early braking. Never below a crawl, never above the car's top.
  let targetSpeed = Infinity;
  for (const d of [140, 300, 520]) {
    const ahead = pointAt(track, car.progress + d);
    const cs = cornerSpeed(ahead.curv, car.spec.grip);
    if (cs < targetSpeed) targetSpeed = cs;
  }
  let top = car.spec.top * skill * topMul;
  if (upgrades) top *= 1 + 0.04 * (upgrades.top || 0);
  targetSpeed = Math.min(targetSpeed, top);
  targetSpeed = Math.max(targetSpeed, top * 0.42);

  // Catch-up: a rival far behind the player gets a nudge, one far ahead a
  // small cut — the field stays close for a whole race, without cheating.
  if (playerGap < -PHYS.catchUpGap) targetSpeed *= PHYS.catchUpBehind;
  else if (playerGap > PHYS.catchUpGap * 1.4) targetSpeed *= PHYS.catchUpAhead;

  const throttle = car.speed < targetSpeed ? 1 : (car.speed > targetSpeed + 26 ? -1 : 0.15);

  // Drift on long fast curves when the car can hold it: rivals show the same
  // readable slide the player is asked to master. Once a slide is going
  // (slip past ~13 degrees), keep holding it through the corner exit.
  const near = pointAt(track, car.progress + 90);
  const drift = (Math.abs(near.curv) > 0.0006 || Math.abs(car.slip) > 0.22)
    && speed > top * 0.55 && car.spec.drift >= 0.9;

  // Nitro on a straight when the bar is full and the road ahead is clear.
  const far = pointAt(track, car.progress + 700);
  const straight = Math.abs(far.curv) < 0.0004 && Math.abs(near.curv) < 0.0006;
  const nitro = straight && car.energy >= 100 && car.overdrive <= 0 && car.overdriveCd <= 0;

  return { throttle, steer, drift, nitro };
}

/**
 * The autopilot: driveAI tuned for the player's car, used by the screenshot
 * stager. `aggression` 0..1 scales how hard it pushes (the finish shot runs
 * hot so the player actually wins; the drift shot runs cool and slides).
 * `edge` is a staging-only top-speed multiplier for the hero scene.
 */
export function autopilot(car, track, aggression, upgrades, edge) {
  const input = driveAI(car, track, {
    skill: 0.9 + aggression * 0.1,
    line: 0,
    playerGap: 0,
    topMul: edge ?? 1,
    upgrades: upgrades ?? null,
  });
  // The autopilot drifts more eagerly than a rival: it is staging a drift.
  if (aggression < 0.5) input.drift = input.drift || (Math.abs(car.slip) > 0.2 && car.speed > 150);
  return input;
}
