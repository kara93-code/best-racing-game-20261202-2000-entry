// Every number the game balances on: cars, circuits, the season, tuning.
// One file, so a balance pass touches exactly one place. All speeds are in
// world units per second; the HUD shows km/h = speed * KMH.
//
// Naming vocabulary (one theme, everywhere): VELOCITY / NEON / CIRCUIT /
// OVERDRIVE / DRIFT / SERIES / LAP / GRID. Cars are named for speed, rivals
// for storms and stars — nothing borrowed from a commercial game.

export const KMH = 0.85;
export const WORLD = { w: 3200, h: 2400 };
export const LAPS_PER_RACE = 3;
export const RIVAL_COUNT = 5;

// --- physics tuning -------------------------------------------------------
export const PHYS = {
  steerMax: 2.7, // rad/s at standstill, falls with speed
  steerFalloff: 0.0042, // steering authority lost per unit of speed
  offTrackDrag: 1.9, // extra drag multiplier off the asphalt
  offTrackCap: 0.55, // top-speed fraction allowed off track
  wallBounce: 0.35, // speed kept after scraping a wall
  carPush: 0.6, // how hard two cars shove each other apart
  driftGrip: 0.28, // grip multiplier while the drift key is held
  driftMinSpeedFrac: 0.6, // drift only counts above this of top speed
  driftMinSlipDeg: 15, // drift only counts past this slip angle
  driftMinTime: 0.25, // seconds of valid drift before energy flows
  driftEnergyPerSec: 40, // energy gained per second of valid drift
  overdriveTopMul: 1.35, // top-speed multiplier during overdrive
  overdriveSecs: 3, // overdrive duration
  overdriveCooldown: 5, // seconds after overdrive before it can fire again
  catchUpBehind: 1.045, // rival top-speed bonus while far behind the player
  catchUpAhead: 0.97, // rival top-speed cut while far ahead of the player
  catchUpGap: 600, // progress gap (world units) where catch-up kicks in
};

// --- the four cars ---------------------------------------------------------
// top: top speed. accel: units/s^2. grip: how fast velocity aligns to the
// nose (higher = stickier). drift: multiplier on drift energy and slip.
// Every stat changes how the car plays; the select screen prints them all.
export const CARS = [
  { id: 'velocity-one', name: 'VELOCITY ONE', tag: 'Balanced handling', color: '#22d3ee', dark: '#0e7490', top: 320, accel: 280, grip: 6.0, drift: 1.0, shape: 'gt' },
  { id: 'phantom-gt', name: 'PHANTOM GT', tag: 'High top speed', color: '#f472b6', dark: '#9d174d', top: 345, accel: 250, grip: 5.2, drift: 0.9, shape: 'sleek' },
  { id: 'drift-viper', name: 'DRIFT VIPER', tag: 'Superior drift control', color: '#a3e635', dark: '#4d7c0f', top: 305, accel: 265, grip: 4.6, drift: 1.35, shape: 'wide' },
  { id: 'titan-xr', name: 'TITAN XR', tag: 'High stability', color: '#fbbf24', dark: '#92400e', top: 310, accel: 270, grip: 7.0, drift: 0.85, shape: 'boxy' },
];

// --- the five rivals -------------------------------------------------------
// skill: fraction of their car's top speed they can reach. line: lateral
// offset from the racing line, so the field spreads instead of conga-lining.
export const RIVALS = [
  { name: 'NOVA-7', color: '#e879f9', dark: '#86198f', top: 322, accel: 272, grip: 5.8, drift: 1.0, skill: 0.985, line: -52 },
  { name: 'IRONCLAD', color: '#94a3b8', dark: '#475569', top: 318, accel: 278, grip: 6.1, drift: 0.95, skill: 0.97, line: 46 },
  { name: 'ZEPHYR', color: '#34d399', dark: '#065f46', top: 326, accel: 262, grip: 5.5, drift: 1.1, skill: 0.975, line: -24 },
  { name: 'ORION', color: '#f87171', dark: '#991b1b', top: 314, accel: 285, grip: 6.3, drift: 0.9, skill: 0.96, line: 70 },
  { name: 'VORTEX', color: '#818cf8', dark: '#3730a3', top: 330, accel: 258, grip: 5.4, drift: 1.05, skill: 0.99, line: 8 },
];

// --- the three circuits ----------------------------------------------------
// Control points for a closed Catmull-Rom loop. Each circuit has its own
// width, palette, weather timeline and series goal — they play differently.
export const TRACKS = [
  {
    id: 'neon-city', name: 'NEON CITY', sub: 'Downtown lights, fast sweepers',
    color: '#22d3ee', accent: '#f472b6', width: 240, sky: '#070a1c',
    points: [[420, 620], [900, 420], [1600, 380], [2200, 430], [2680, 620], [2840, 1020], [2700, 1420], [2380, 1700], [1980, 1520], [1700, 1820], [1200, 1920], [700, 1820], [450, 1420], [380, 1000]],
    weather: [
      { lap: 1, name: 'CLEAR', gripMul: 1.0, desc: 'Dry neon night' },
      { lap: 2, name: 'NEON STORM', gripMul: 0.88, desc: 'Ion rain, grip -12%' },
      { lap: 3, name: 'CLEAR', gripMul: 1.0, desc: 'Storm passes' },
    ],
    goal: { kind: 'position', text: 'Finish TOP 3 to advance', target: 3 },
    tirePlan: [34, 33, 33], fuelPlan: [6.2, 6.1, 6.0],
  },
  {
    id: 'desert-rush', name: 'DESERT RUSH', sub: 'Long arcs built for drifting',
    color: '#fb923c', accent: '#facc15', width: 260, sky: '#160b04',
    points: [[520, 520], [1200, 450], [1900, 600], [2400, 920], [2600, 1420], [2300, 1820], [1700, 2020], [1100, 1920], [700, 1620], [600, 1120], [650, 800]],
    weather: [
      { lap: 1, name: 'CLEAR', gripMul: 1.0, desc: 'Still desert air' },
      { lap: 2, name: 'HEAT WIND', gripMul: 0.92, desc: 'Crosswind, grip -8%' },
      { lap: 3, name: 'SANDSTORM', gripMul: 0.85, desc: 'Blowing sand, grip -15%' },
    ],
    goal: { kind: 'drift', text: 'Score 800+ DRIFT to advance', target: 800 },
    tirePlan: [36, 33, 31], fuelPlan: [6.4, 6.2, 5.9],
  },
  {
    id: 'nightfall', name: 'NIGHTFALL', sub: 'Technical, narrow, unforgiving',
    color: '#a78bfa', accent: '#34d399', width: 200, sky: '#05030f',
    points: [[620, 620], [1120, 450], [1700, 500], [2100, 700], [2400, 1120], [2300, 1620], [1900, 1920], [1400, 1760], [1500, 1300], [1100, 1200], [800, 1520], [700, 1000]],
    weather: [
      { lap: 1, name: 'CLEAR', gripMul: 1.0, desc: 'Cold dry tarmac' },
      { lap: 2, name: 'DRIZZLE', gripMul: 0.9, desc: 'Light rain, grip -10%' },
      { lap: 3, name: 'HEAVY RAIN', gripMul: 0.82, desc: 'Standing water, grip -18%' },
    ],
    goal: { kind: 'win', text: 'WIN the final or the season is lost', target: 1 },
    tirePlan: [33, 33, 34], fuelPlan: [6.0, 6.0, 6.1],
  },
];

// --- the season ------------------------------------------------------------
export const SERIES = [
  { track: 0, name: 'SERIES 1 — NEON CITY', stakes: 'Top 3 advances. The season starts under the lights.' },
  { track: 1, name: 'SERIES 2 — DESERT RUSH', stakes: 'Drift score decides. Slide or go home.' },
  { track: 2, name: 'SERIES 3 — NIGHTFALL', stakes: 'FINAL. Win it or the season is lost.' },
];

// --- tuning ----------------------------------------------------------------
// Four upgrades, three levels each, bought with tuning points earned by
// finishing (P1 = 3, P2 = 2, P3 = 1). Effects are shown on the garage screen.
export const UPGRADES = [
  { id: 'top', name: 'TOP SPEED', desc: '+4% top speed per level', max: 3 },
  { id: 'grip', name: 'GRIP', desc: '+5% grip per level', max: 3 },
  { id: 'drift', name: 'DRIFT FLOW', desc: '+20% drift energy per level', max: 3 },
  { id: 'nitro', name: 'OVERDRIVE', desc: '+0.5s overdrive per level', max: 3 },
];

export function upgradeEffect(id, level) {
  if (id === 'top') return 1 + 0.04 * level;
  if (id === 'grip') return 1 + 0.05 * level;
  if (id === 'drift') return 1 + 0.2 * level;
  if (id === 'nitro') return 0.5 * level;
  return 0;
}
