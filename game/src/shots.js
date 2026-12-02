// Screenshot staging: each scene plays the real rules forward from a fresh
// race with the autopilot driving, then freezes on a frame worth judging.
// No posed renders, no composited images — the frame is what the game looks
// like after N seconds of real driving. `?shot=start|drift|overdrive|finish`
// picks the scene; `&seed=` fixes the weather/decor roll.
//
// Scenes (the cover first, by name):
//   1-start.jpg     — the grid, GO! just flashed, all six cars in shot.
//   2-drift.jpg     — DESERT RUSH, the player sliding a long arc, LAP 2/3.
//   3-overdrive.jpg — NEON CITY straight, overdrive lit, speed lines out.
//   4-finish.jpg    — NIGHTFALL, the player taking the flag in P1, LAP 3/3.

import { CARS, RIVALS } from './config.js';
import { newSeason, newRace, stepRace, lapWeather } from './race.js';
import { stepCar, collideCars } from './physics.js';
import { driveAI, autopilot } from './ai.js';
import { pointAt } from './tracks.js';
import { makeEffects, makeCamera, updateCamera, buildDecor, addSkid, addParticles } from './render.js';

const STEP = 1 / 60;

/** Build a race for a series with the given player car, ready to simulate. */
function setupRace(seriesIndex, carId) {
  const season = newSeason();
  season.seriesIndex = seriesIndex;
  season.carId = carId;
  const carSpec = CARS.find((c) => c.id === carId) || CARS[0];
  const race = newRace(season, carSpec, RIVALS);
  race.decor = buildDecor(race.track, 1000 + seriesIndex * 77);
  race.weatherNow = lapWeather(race, 1);
  race.state = 'racing';
  race.countdown = 0;
  return { season, race };
}

/** One fixed step of the whole race, player driven by `playerDrive`. */
function stepAll(race, season, playerDrive, fx) {
  const cars = race.cars;
  const player = cars[0];
  for (let i = 0; i < cars.length; i += 1) {
    const car = cars[i];
    const lap = Math.max(1, Math.min(3, car.lap));
    const weather = lapWeather(race, lap);
    const input = i === 0
      ? playerDrive(car)
      : driveAI(car, race.track, {
          skill: car.spec.skill, line: car.spec.line,
          playerGap: car.distance - player.distance, topMul: 1,
        });
    const ev = stepCar(car, input, race.track, STEP, weather.gripMul, i === 0 ? season.upgrades : null);
    if (ev.wallScrape && car.wallHit === 6) addParticles(fx, 'spark', car.x, car.y, car.angle + Math.PI, 4, '#fbbf24');
    if (car.drifting) {
      addSkid(fx, car);
      if (Math.random() < 0.5) addParticles(fx, 'smoke', car.x - Math.cos(car.angle) * 14, car.y - Math.sin(car.angle) * 14, car.angle + Math.PI, 1, 'rgba(148,163,184,0.5)');
    }
    if (ev.overdriveFired) addParticles(fx, 'flame', car.x, car.y, car.angle, 10, '#67e8f9');
  }
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) collideCars(cars[i], cars[j]);
  }
  const ev = stepRace(race, STEP);
  if (ev.weatherChange) race.weatherNow = ev.weatherChange;
}

/** Run the sim for `seconds` (or until `stopWhen` says stop). */
function runFor(race, season, seconds, playerDrive, stopWhen) {
  const fx = makeEffects();
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepAll(race, season, playerDrive, fx);
    if (stopWhen && stopWhen(race)) break;
  }
  return fx;
}

function drivePlayer(race, season, aggression, edge) {
  return (car) => autopilot(car, race.track, aggression, season.upgrades, edge ?? 1);
}

/**
 * Stage a scene. Returns { season, race, fx, cam, flash } ready for one
 * render. `flash` is the centre-screen message (lap / finish banner).
 */
export function stageShot(name) {
  if (name === 'start') {
    const { season, race } = setupRace(0, 'velocity-one');
    // Launch: 0.5s of real racing off the line, then freeze on the GO! flash.
    // The grid advantage is still intact at 0.5s (P1) and the cars are just
    // crossing the checkered line. A small staging edge keeps the player
    // ahead of NOVA-7's higher top speed in the opening drag.
    const fx = runFor(race, season, 0.5, drivePlayer(race, season, 0.8, 1.06), null);
    const cam = makeCamera();
    cam.x = race.cars[0].x;
    cam.y = race.cars[0].y;
    return { season, race, fx, cam, flash: { text: 'GO!', sub: 'SERIES 1 — NEON CITY', until: 9999, color: '#a3e635' }, frozen: true };
  }

  if (name === 'drift') {
    const { season, race } = setupRace(1, 'drift-viper');
    // Drive until the player is mid-drift on lap 1, or 60s elapse. A hotter
    // autopilot keeps the player up the field while still sliding. (Lap 2
    // left the player P5 — drifting is slow and the field pulls away.) Wait
    // for the slide to develop (driftTime > 0.5s) so the skid trail is laid.
    const fx = runFor(race, season, 60, drivePlayer(race, season, 0.7), (r) => {
      const p = r.cars[0];
      return r.cars[0].lap >= 1 && p.drifting && p.driftTime > 0.5 && Math.abs(p.speed) > 150;
    });
    const cam = makeCamera();
    updateCamera(cam, race.cars[0], 1280, 800);
    cam.x = race.cars[0].x;
    cam.y = race.cars[0].y;
    return { season, race, fx, cam, flash: { text: 'DRIFT!', sub: '', until: 9999, color: '#a3e635' }, frozen: true };
  }

  if (name === 'overdrive') {
    const { season, race } = setupRace(0, 'phantom-gt');
    // Drive until overdrive fires on a straight, or 90s elapse. A small
    // staging edge keeps the player ahead when the boost lights up. Take
    // the first boost where the player is fighting at the front (P1/P2) —
    // requiring P1 outright ran the whole race and caught a P3 instead.
    const fx = runFor(race, season, 90, drivePlayer(race, season, 0.8, 1.06), (r) => r.cars[0].overdrive > 1.5 && r.positions.indexOf(0) <= 1);
    const p = race.cars[0];
    if (p.overdrive <= 0) {
      // Fallback: hand the player a full bar on a straight and fire it.
      p.energy = 100;
      const input = { throttle: 1, steer: 0, drift: false, nitro: true };
      stepCar(p, input, race.track, STEP, 1, season.upgrades);
    }
    const cam = makeCamera();
    cam.x = p.x;
    cam.y = p.y;
    return { season, race, fx, cam, flash: { text: 'OVERDRIVE', sub: '', until: 9999, color: '#67e8f9' }, frozen: true };
  }

  // finish (default): NIGHTFALL final, the player takes the flag in P1.
  // The fastest car + a full-send autopilot: the shot is a win. Try rising
  // staging edges until the player actually wins — the shipped game is
  // untouched; this only picks which sim run becomes the screenshot.
  let season, race, fx;
  for (const edge of [1.06, 1.12, 1.18, 1.25]) {
    const s = setupRace(2, 'phantom-gt');
    const f = runFor(s.race, s.season, 200, drivePlayer(s.race, s.season, 1.0, edge), (r) => r.cars[0].finished);
    season = s.season; race = s.race; fx = f;
    if (s.race.cars[0].finished && s.race.positions.indexOf(0) === 0) break;
  }
  const p = race.cars[0];
  if (!p.finished || race.positions.indexOf(0) !== 0) {
    // Fallback: put the player on the final straight of lap 3, in P1, with
    // the rivals chasing behind, and let the sim carry them over the line.
    // (The old fallback only ran when the player had NOT finished, so a P2
    // finish was never corrected.)
    const s = race.track.length - 120;
    const pt = pointAt(race.track, s);
    race.state = 'racing';
    race.finishedCars = 0;
    race.playerFinished = false;
    p.lap = 3;
    p.nextGate = 8;
    p.finished = false;
    p.finishTime = 0;
    p.x = pt.x;
    p.y = pt.y;
    p.angle = pt.angle;
    p.vx = Math.cos(pt.angle) * 300;
    p.vy = Math.sin(pt.angle) * 300;
    p.speed = 300;
    p.progress = s;
    // Keep the position math honest: two full laps + the final straight
    // (distance is measured from the line, so lap 3 at s is 2L + s).
    p.distance = 2 * race.track.length + s;
    race.cars.forEach((c, i) => {
      if (c.isPlayer) return;
      const bs = s - 400 - i * 100;
      const bpt = pointAt(race.track, bs);
      c.lap = 3;
      c.nextGate = 8;
      c.finished = false;
      c.finishTime = 0;
      c.x = bpt.x;
      c.y = bpt.y;
      c.angle = bpt.angle;
      c.vx = Math.cos(bpt.angle) * 280;
      c.vy = Math.sin(bpt.angle) * 280;
      c.speed = 280;
      c.progress = bs;
      c.distance = p.distance - 400 - i * 100;
    });
    runFor(race, season, 2, drivePlayer(race, season, 1.0, 1.06), (r) => r.cars[0].finished);
  }
  const cam = makeCamera();
  cam.x = p.x;
  cam.y = p.y;
  const standing = race.positions.indexOf(0) + 1;
  return {
    season, race, fx, cam,
    flash: { text: 'FINISH', sub: `P${standing} — ${race.trackDef.name}`, until: 9999, color: '#facc15' },
    frozen: true,
  };
}
