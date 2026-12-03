// Bootstrap + state machine + game loop. Screens: menu, cars, garage, plan,
// race, results, champion, seasonover. The loop is one rAF: read input,
// step the race, draw the world, draw the screen on top. Shot mode
// (?shot=name) stages a deterministic scene instead and freezes it for the
// screenshot tool — the same render path, the same game.

import { CARS, RIVALS, SERIES } from './config.js';
import {
  newSeason, newRace, stepRace, finishRace, retrySeries, buyUpgrade,
  playerStanding, lapWeather,
} from './race.js';
import { stepCar, collideCars } from './physics.js';
import { driveAI, autopilot } from './ai.js';
import { makeInput, raceInput, endFrame } from './input.js';
import { makeAudio } from './audio.js';
import {
  makeCamera, updateCamera, makeEffects, buildDecor, drawWorld,
  stepEffects, addSkid, addParticles, addSmoke, addSparks,
} from './render.js';
import {
  drawHUD, drawCountdown, drawMenu, drawCarSelect, drawGarage, drawPlan,
  drawResults, drawChampion, drawSeasonOver, drawPaused,
} from './hud.js';
import { stageShot } from './shots.js';

const SAVE_KEY = 'velocity-neon-circuit-v1';
const STEP_MAX = 1 / 30;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = window.innerWidth;
let H = window.innerHeight;
let dpr = 1;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
}
window.addEventListener('resize', resize);
resize();

const input = makeInput(canvas);
const audio = makeAudio();

function loadSeason() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return newSeason();
    const s = JSON.parse(raw);
    if (typeof s.seriesIndex !== 'number' || !s.upgrades || !s.records) return newSeason();
    return s;
  } catch {
    return newSeason();
  }
}

function saveSeason() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(season));
  } catch {
    // Private mode or blocked storage: the season just lives in memory.
  }
}

let season = loadSeason();
let screen = 'menu';
let race = null;
let cam = makeCamera();
let fx = makeEffects();
let flash = null;
let paused = false;
let zones = [];
let carSelectIndex = Math.max(0, CARS.findIndex((c) => c.id === season.carId));
let lastLabel = '';
let paints = 0;
let frozen = false;

function carSpec() {
  return CARS.find((c) => c.id === season.carId) || CARS[0];
}

function createRace() {
  race = newRace(season, carSpec(), RIVALS);
  race.decor = buildDecor(race.track, 900 + season.seriesIndex * 131);
  race.weatherNow = lapWeather(race, 1);
  cam = makeCamera();
  cam.x = race.cars[0].x;
  cam.y = race.cars[0].y;
  fx = makeEffects();
  flash = null;
  paused = false;
  lastLabel = '';
}

function setFlash(text, sub, color, secs) {
  flash = { text, sub: sub || '', color: color || '#facc15', until: (race ? race.time : 0) + secs };
}

function doAction(action, data) {
  if (action === 'race') {
    if (season.champion || season.over) {
      season = newSeason();
      saveSeason();
    }
    createRace();
    screen = 'plan';
  } else if (action === 'start-race') {
    screen = 'race';
    audio.resume();
  } else if (action === 'garage') {
    screen = 'garage';
  } else if (action === 'cars') {
    carSelectIndex = Math.max(0, CARS.findIndex((c) => c.id === season.carId));
    screen = 'cars';
  } else if (action === 'menu') {
    screen = 'menu';
  } else if (action === 'pick-car') {
    season.carId = data;
    carSelectIndex = CARS.findIndex((c) => c.id === data);
    saveSeason();
    screen = 'menu';
  } else if (action === 'buy-upgrade') {
    if (buyUpgrade(season, data)) saveSeason();
  } else if (action === 'plan') {
    createRace();
    screen = 'plan';
  } else if (action === 'retry') {
    retrySeries(season);
    saveSeason();
    createRace();
    screen = 'plan';
  } else if (action === 'champion') {
    screen = 'champion';
  } else if (action === 'race-again') {
    season = newSeason();
    saveSeason();
    screen = 'menu';
  } else if (action === 'resume') {
    paused = false;
  } else if (action === 'restart-race') {
    createRace();
    screen = 'race';
  }
}

function primaryAction() {
  if (screen === 'menu') return ['race'];
  if (screen === 'plan') return ['start-race'];
  if (screen === 'cars') return ['pick-car', season.carId];
  if (screen === 'results') {
    if (season.champion) return ['champion'];
    if (season.over) return ['retry'];
    return ['plan'];
  }
  if (screen === 'champion') return ['race-again'];
  if (screen === 'seasonover') return ['retry'];
  if (screen === 'garage') return ['menu'];
  return null;
}

// --- shot mode -----------------------------------------------------------------
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
// Test hook (fps measurement only): ?autodrive=1 starts a race at once with
// the autopilot driving the player. Never set by the shipped game.
const autoDrive = params.get('autodrive') === '1';
if (shotName) {
  const staged = stageShot(shotName);
  season = staged.season;
  race = staged.race;
  fx = staged.fx;
  cam = staged.cam;
  flash = staged.flash;
  frozen = true;
  screen = 'race';
}

// --- autodrive test mode -------------------------------------------------------
// (see above) — start a race at once, autopilot on the wheel.
if (autoDrive && !shotName) {
  createRace();
  screen = 'race';
}

// --- race step -------------------------------------------------------------------
function stepRaceFrame(dt) {
  if (!race) return;
  const ev = stepRace(race, dt);
  if (race.state === 'countdown') {
    const n = Math.ceil(race.countdown);
    const label = race.countdown > 0.6 ? String(Math.max(1, n - 1)) : 'GO!';
    if (label !== lastLabel) {
      audio.beep(label === 'GO!');
      lastLabel = label;
    }
    updateCamera(cam, race.cars[0], W, H);
    return;
  }
  if (race.state !== 'racing') return;
  const cars = race.cars;
  const player = cars[0];
  const pInput = autoDrive ? autopilot(player, race.track, 0.8, season.upgrades) : raceInput(input);
  for (let i = 0; i < cars.length; i += 1) {
    const car = cars[i];
    const lap = Math.max(1, Math.min(3, car.lap));
    const weather = lapWeather(race, lap);
    const inputForCar = i === 0 ? pInput : driveAI(car, race.track, {
      skill: car.spec.skill,
      line: car.spec.line,
      playerGap: car.distance - player.distance,
      topMul: 1,
    });
    const cev = stepCar(car, inputForCar, race.track, dt, weather.gripMul, i === 0 ? season.upgrades : null);
    if (cev.wallScrape) addParticles(fx, 'spark', car.x, car.y, car.angle + Math.PI, 4, '#fbbf24');
    if (car.drifting) {
      addSkid(fx, car);
      addSmoke(fx, car, 2);
      addSparks(fx, car, 2);
    }
    if (cev.overdriveFired) {
      addParticles(fx, 'flame', car.x, car.y, car.angle, 12, '#fb923c');
      if (i === 0) audio.overdrive();
    }
  }
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) collideCars(cars[i], cars[j]);
  }
  stepEffects(fx, dt);
  updateCamera(cam, player, W, H);
  if (ev.lapDone) setFlash(`LAP ${ev.lapDone.lap + 1 > 3 ? 'FINAL' : ev.lapDone.lap + 1}`, `Lap time ${ev.lapDone.time.toFixed(3)}s`, '#a5f3fc', 2.2);
  if (ev.weatherChange) {
    race.weatherNow = ev.weatherChange;
    setFlash(ev.weatherChange.name, ev.weatherChange.desc, '#fbbf24', 2.4);
  }
  if (ev.finished) {
    const pos = ev.finished.position;
    setFlash('FINISH', `P${pos} — ${race.trackDef.name}`, '#facc15', 3);
  }
  if (race.state === 'finished' && !race.resultApplied) {
    race.resultApplied = true;
    finishRace(season, race);
    saveSeason();
    audio.silence();
    screen = 'results';
  }
  const speedFrac = Math.abs(player.speed) / (player.spec.top * 1.35);
  audio.setEngine(speedFrac, player.drifting, player.overdrive);
}

// --- per-frame input ---------------------------------------------------------------
function handleKeys() {
  if (input.pressed.has('Escape')) {
    if (screen === 'race') paused = !paused;
    else if (screen !== 'menu') screen = 'menu';
  }
  if (input.pressed.has('Enter')) {
    const act = primaryAction();
    if (act) doAction(act[0], act[1]);
  }
  if (screen === 'cars') {
    if (input.pressed.has('ArrowLeft') || input.pressed.has('a')) {
      carSelectIndex = (carSelectIndex + CARS.length - 1) % CARS.length;
      season.carId = CARS[carSelectIndex].id;
    }
    if (input.pressed.has('ArrowRight') || input.pressed.has('d')) {
      carSelectIndex = (carSelectIndex + 1) % CARS.length;
      season.carId = CARS[carSelectIndex].id;
    }
  }
  if (input.anyGesture) audio.resume();
}

function handleClick() {
  if (!input.mouse.clicked) return;
  const { clickX, clickY } = input.mouse;
  for (const z of zones) {
    if (clickX >= z.x && clickX <= z.x + z.w && clickY >= z.y && clickY <= z.y + z.h) {
      doAction(z.action, z.data);
      return;
    }
  }
}

// --- render ------------------------------------------------------------------------
function render(nowSec) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  zones = [];
  if (screen === 'race' || screen === 'results') {
    drawWorld(ctx, race, cam, fx, W, H, nowSec);
    if (race.state === 'countdown') drawCountdown(ctx, race, W, H);
    else drawHUD(ctx, race, season, W, H, race.time, flash);
    if (screen === 'results') zones = drawResults(ctx, season, race, W, H);
    if (paused) zones = drawPaused(ctx, W, H);
  } else if (screen === 'menu') {
    zones = drawMenu(ctx, season, W, H);
  } else if (screen === 'cars') {
    zones = drawCarSelect(ctx, season, W, H);
  } else if (screen === 'garage') {
    zones = drawGarage(ctx, season, W, H);
  } else if (screen === 'plan') {
    zones = drawPlan(ctx, season, race, W, H);
  } else if (screen === 'champion') {
    zones = drawChampion(ctx, season, W, H);
  } else if (screen === 'seasonover') {
    zones = drawSeasonOver(ctx, season, race, W, H);
  }
  const status = document.getElementById('status');
  if (status && race && screen === 'race') {
    const st = playerStanding(race);
    status.textContent = `Lap ${st.lap} of 3, position ${st.position} of ${st.total}, ${Math.round(Math.abs(race.cars[0].speed) * 0.85)} kilometres per hour.`;
  }
}

// --- main loop -----------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const nowSec = now / 1000;
  const dt = Math.min(STEP_MAX, Math.max(0.001, (now - last) / 1000));
  last = now;
  if (frozen) {
    render(nowSec);
    paints += 1;
    if (paints >= 2) window.__shotReady = true;
    // Keep the loop alive: the screenshot tool needs a second paint, and
    // the frame must be re-rendered to count as one.
    requestAnimationFrame(frame);
    return;
  }
  handleKeys();
  handleClick();
  if (screen === 'race' && !paused) stepRaceFrame(dt);
  render(nowSec);
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
