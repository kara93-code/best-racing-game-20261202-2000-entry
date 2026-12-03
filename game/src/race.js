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
  // Initial positions from the grid stagger (so the first overtake is
  // real, not an artefact of the placeholder order).
  const order0 = [...cars].sort((a, b) => b.distance - a.distance);
  const positions0 = order0.map((c) => cars.indexOf(c));
  return {
    series, trackDef, track, cars,
    state: 'countdown', // countdown -> racing -> finished
    countdown: 3.6, // 3, 2, 1, GO
    time: 0,
    positions: positions0, // car indices sorted best-first
    weatherLap: 1,
    finishedCars: 0,
    playerFinished: false,
    result: null,
    // R3: decomposed score (G10) — every point gain carries its formula.
    // score: running totals per category; scoreEvents: the log the
    // results screen breaks down; scoreBanner: the live HUD banner.
    score: { overtake: 0, drift: 0, finish: 0, total: 0 },
    scoreEvents: [],
    scoreBanner: null,
    prevPlayerPos: positions0.indexOf(0) + 1,
    lastOvertakeTime: -99,
    driftStreak: null, // { startScore, startTime } while a drift runs
    upgrades: season.upgrades, // drift rate needs the drift upgrade level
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

  // R3: decomposed score (G10) — overtake detection + drift streak.
  // OVERTAKE: base 40 x positions gained x combo (1.5 if the last
  // overtake was within 8s, else 1.0). The banner shows the formula.
  const newPos = race.positions.indexOf(0) + 1;
  if (race.time > 0.5 && newPos < race.prevPlayerPos) {
    const gain = race.prevPlayerPos - newPos;
    const combo = (race.time - race.lastOvertakeTime < 8) ? 1.5 : 1.0;
    const pts = Math.round(40 * gain * combo);
    // Koma desimal Indonesia (1,5) seperti contoh brief; durasi drift
    // 2 desimal supaya perkaliannya cocok (108 x 0,25 = 27).
    const comboStr = String(combo).replace('.', ',');
    race.score.overtake += pts;
    race.score.total += pts;
    race.scoreEvents.push({ type: 'overtake', points: pts, formula: `40 × ${gain} × ${comboStr}`, time: race.time });
    race.scoreBanner = { type: 'overtake', title: `OVERTAKE +${pts}`, formula: `40 × ${gain} × ${comboStr}`, until: race.time + 4 };
    race.lastOvertakeTime = race.time;
  }
  race.prevPlayerPos = newPos;
  // DRIFT: the score flows at 80 x spec.drift x (1 + 0.2 x drift level)
  // points per second (energy 40/s, score counts double). While a drift
  // runs, the banner shows the live streak as rate x time; when the drift
  // ends, the streak is banked if it is worth points.
  const player = race.cars[0];
  const driftRate = 80 * player.spec.drift * (1 + 0.2 * ((race.upgrades && race.upgrades.drift) || 0));
  if (player.drifting && player.driftTime >= 0.25) {
    if (!race.driftStreak) race.driftStreak = { startScore: player.driftScore, startTime: race.time };
    const streakPts = Math.round(player.driftScore - race.driftStreak.startScore);
    const dur = race.time - race.driftStreak.startTime;
    if (streakPts >= 15) {
      race.scoreBanner = {
        type: 'drift',
        title: `DRIFT +${streakPts}`,
        formula: `${Math.round(driftRate)}/dtk × ${dur.toFixed(2).replace('.', ',')} dtk`,
        until: race.time + 0.5, // refreshed every frame while drifting
      };
    }
  } else if (race.driftStreak) {
    const streakPts = Math.round(player.driftScore - race.driftStreak.startScore);
    const dur = race.time - race.driftStreak.startTime;
    if (streakPts >= 50) {
      race.score.drift += streakPts;
      race.score.total += streakPts;
      race.scoreEvents.push({ type: 'drift', points: streakPts, formula: `${Math.round(driftRate)}/dtk × ${dur.toFixed(2).replace('.', ',')} dtk`, time: race.time });
      race.scoreBanner = { type: 'drift', title: `DRIFT +${streakPts}`, formula: `${Math.round(driftRate)}/dtk × ${dur.toFixed(2).replace('.', ',')} dtk`, until: race.time + 3 };
    }
    race.driftStreak = null;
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
  // R3: finish points for the decomposed score — P1 300, P2 200, P3 100.
  const finishPts = pos === 1 ? 300 : pos === 2 ? 200 : pos === 3 ? 100 : 0;
  race.score.finish += finishPts;
  race.score.total += finishPts;
  if (finishPts > 0) {
    race.scoreEvents.push({ type: 'finish', points: finishPts, formula: `P${pos} — ${race.trackDef.name}`, time: race.time });
  }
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
    // R3: the decomposed score breakdown for the results screen.
    scoreBreakdown: { ...race.score },
    scoreEvents: race.scoreEvents.slice(-6),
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
