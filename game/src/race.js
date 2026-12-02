// Race and season state: laps, checkpoints, positions, results, tuning
// points, records. Pure state + transitions; rendering lives in render.js
// and hud.js, input in main.js. A race is 3 laps; a season is 3 series, one
// per circuit, each with its own goal and stakes.

import { LAPS_PER_RACE, SERIES, TRACKS, UPGRADES } from './config.js';
import { buildTrack, gridSlot, projectOnto } from './tracks.js';
import { makeCar } from './physics.js';
import { fmtTime } from './utils.js';

/** Fresh season state: records start empty, tuning at zero. */
export function newSeason() {
  return {
    seriesIndex: 0,
    tuningPoints: 0,
    upgrades: { top: 0, grip: 0, drift: 0, nitro: 0 },
    carId: 'velocity-one',
    results: [], // one { series, position, time, bestLap, driftScore, passed } per finished series
    records: {
      bestLap: {}, // trackId -> seconds
      driftBest: {}, // trackId -> drift score
      wins: {}, // carId -> count
    },
    champion: false,
    over: false,
  };
}

/** Start a race: build the track, place 6 cars on the grid, reset timers. */
export function newRace(season, carSpec, rivals) {
  const series = SERIES[season.seriesIndex];
  const trackDef = TRACKS[series.track];
  const track = buildTrack(trackDef);
  const cars = [];
  const entries = [{ spec: carSpec, isPlayer: true }, ...rivals.map((r) => ({ spec: r, isPlayer: false }))];
  entries.forEach((e, i) => {
    const slot = gridSlot(track, i);
    const car = makeCar(e.spec, slot.x, slot.y, slot.angle);
    car.isPlayer = e.isPlayer;
    car.name = e.isPlayer ? 'YOU' : e.spec.name;
    car.lap = 1;
    car.nextGate = 1; // gate 0 (start/finish) is behind us at the grid
    car.finished = false;
    car.finishTime = 0;
    car.lastLapStart = 0;
    car.lapTimes = [];
    // Seed progress from the grid slot itself: starting at 0 would make the
    // first step look like a teleport across the line (and a phantom gate).
    const proj = projectOnto(track, slot.x, slot.y, 0);
    car.progress = proj.s;
    car.prevProgress = proj.s;
    // Distance from the start line (negative behind it): the grid stagger
    // is a real positional advantage, so it seeds the position sort.
    car.distance = proj.s - track.length;
    cars.push(car);
  });
  return {
    series, trackDef, track, cars,
    state: 'countdown', // countdown -> racing -> finished
    countdown: 3.6, // 3, 2, 1, GO
    time: 0,
    positions: cars.map((_, i) => i), // car indices sorted best-first
    weatherLap: 1,
    finishedCars: 0,
    playerFinished: false,
    result: null,
  };
}

/** Weather for the current lap of this race (grip + name for the HUD). */
export function lapWeather(race, lap) {
  const w = race.trackDef.weather;
  return w[Math.min(Math.max(lap, 1), LAPS_PER_RACE) - 1];
}

/**
 * Step the race: timers, lap/gate validation, positions, finish detection.
 * Call after the cars have been stepped. Returns events for sound/particles.
 */
export function stepRace(race, dt) {
  const ev = { lapDone: null, finished: null, weatherChange: null };
  if (race.state === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) race.state = 'racing';
    return ev;
  }
  if (race.state !== 'racing') return ev;
  race.time += dt;
  const lap = Math.max(1, Math.min(LAPS_PER_RACE, race.cars[0].lap));
  if (lap !== race.weatherLap) {
    race.weatherLap = lap;
    ev.weatherChange = lapWeather(race, lap);
  }
  const L = race.track.length;
  for (const car of race.cars) {
    if (car.finished) continue;
    // Wrapped forward step this frame. A genuine step is a few units; a
    // projection flip across the line is hundreds — never a gate or a lap.
    // (The flip happens when the nearest-segment window straddles the line
    // and cars nudge each other there; counting it hands out free gates —
    // the start scene showed rivals at nextGate 2-3 before moving at all.)
    const prev = car.prevProgress ?? car.progress;
    let delta = car.progress - prev;
    if (delta > L / 2) delta -= L;
    else if (delta < -L / 2) delta += L;
    if (delta <= 0 || delta >= 200) continue;
    // Gate validation: the next gate must be crossed in order. Crossing the
    // start/finish line (gate 0) only counts a lap when gates 1..7 are done —
    // cutting the course can never complete a lap.
    if (car.nextGate < 8) {
      const gateDist = race.track.gates[car.nextGate];
      const fwdToGate = (gateDist - prev + L) % L;
      if (fwdToGate <= delta) car.nextGate += 1;
    }
    // Start/finish crossing with all gates done = a lap. Only a FORWARD
    // crossing counts: the car must travel forward over the line.
    const fwdToLine = (L - prev) % L;
    if (fwdToLine > 0 && fwdToLine <= delta && car.nextGate >= 8) {
      const lapTime = race.time - car.lastLapStart;
      car.lapTimes.push(lapTime);
      car.lastLapStart = race.time;
      car.nextGate = 1;
      car.lap += 1;
      if (car.isPlayer) ev.lapDone = { lap: car.lap - 1, time: lapTime };
      if (car.lap > LAPS_PER_RACE) {
        car.finished = true;
        car.finishTime = race.time;
        race.finishedCars += 1;
        if (car.isPlayer) {
          race.playerFinished = true;
          ev.finished = { position: 0 }; // position filled below
        }
      }
    }
  }
  // Positions: finished cars first (by finish time), then by total distance
  // travelled since the grid. Never by raw progress (it wraps at the line)
  // and never by raw distance to another car.
  const order = [...race.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.distance - a.distance;
  });
  race.positions = order.map((c) => race.cars.indexOf(c));
  if (race.playerFinished) {
    const pos = race.positions.indexOf(0) + 1;
    ev.finished.position = pos;
  }
  // The race ends when the player finishes, or when every car finishes.
  if (race.playerFinished || race.finishedCars >= race.cars.length) {
    race.state = 'finished';
  }
  return ev;
}

/** Player's current position (1-based) and lap, for the HUD. */
export function playerStanding(race) {
  const pos = race.positions.indexOf(0) + 1;
  const player = race.cars[0];
  return { position: pos, lap: Math.min(player.lap, LAPS_PER_RACE), total: race.cars.length };
}

/** Build the result of a finished race and apply it to the season. */
export function finishRace(season, race) {
  const player = race.cars[0];
  const pos = race.positions.indexOf(0) + 1;
  const bestLap = player.lapTimes.length ? Math.min(...player.lapTimes) : 0;
  const goal = race.trackDef.goal;
  let passed = false;
  if (goal.kind === 'position') passed = pos <= goal.target;
  else if (goal.kind === 'drift') passed = player.driftScore >= goal.target;
  else passed = pos <= goal.target; // win
  const points = pos === 1 ? 3 : pos === 2 ? 2 : pos === 3 ? 1 : 0;
  season.tuningPoints += points;
  const trackId = race.trackDef.id;
  if (bestLap > 0 && (!season.records.bestLap[trackId] || bestLap < season.records.bestLap[trackId])) {
    season.records.bestLap[trackId] = bestLap;
  }
  if (player.driftScore > (season.records.driftBest[trackId] || 0)) {
    season.records.driftBest[trackId] = Math.round(player.driftScore);
  }
  if (pos === 1) season.records.wins[season.carId] = (season.records.wins[season.carId] || 0) + 1;
  const result = {
    series: season.seriesIndex,
    track: race.trackDef.name,
    position: pos,
    total: race.cars.length,
    time: fmtTime(race.time),
    bestLap,
    driftScore: Math.round(player.driftScore),
    nitroUsed: Math.round(player.nitroUsed * 10) / 10,
    points,
    passed,
    goalText: goal.text,
    standings: race.positions.map((i) => race.cars[i].name),
  };
  season.results.push(result);
  race.result = result;
  if (!passed) {
    season.over = true; // season ends here; the player may retry the series
  } else if (season.seriesIndex >= SERIES.length - 1) {
    season.champion = true;
    season.over = true;
  } else {
    season.seriesIndex += 1;
  }
  return result;
}

/** Retry the failed series: back one step, keep tuning and records. */
export function retrySeries(season) {
  season.over = false;
  season.results.pop();
}

/** Cost (tuning points) of the next level of an upgrade. */
export function upgradeCost(season, id) {
  const level = season.upgrades[id];
  const def = UPGRADES.find((u) => u.id === id);
  if (!def || level >= def.max) return null;
  return level + 1; // level 1 costs 1, level 2 costs 2, level 3 costs 3
}

/** Buy one level if affordable; returns true on success. */
export function buyUpgrade(season, id) {
  const cost = upgradeCost(season, id);
  if (cost === null || season.tuningPoints < cost) return false;
  season.tuningPoints -= cost;
  season.upgrades[id] += 1;
  return true;
}
