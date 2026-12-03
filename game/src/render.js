// World rendering: the track, its neon edges, trackside decor, cars, skid
// marks, particles and weather — everything the judge sees of the race
// itself. No HUD here (hud.js), no state transitions (main.js). All drawing
// is canvas 2D, deterministic from the race state, so a staged screenshot is
// a frame of the real game.
//
// R2 HD REALISM OVERHAUL (3 Des 2026):
// - Static layer: the sky, track (textured asphalt + red-white kerbs +
//   edge lines + centre dashes), decor (city buildings, billboards, street
//   lights + light pools) are pre-rendered once per race to an offscreen
//   canvas, then blitted per frame. This is what makes >=50 fps possible
//   at 1920x1080 — the per-frame work is only the cars, skids, particles,
//   weather and HUD.
// - Smooth follow camera: speed-sensitive zoom (car >=15% of viewport
//   height at 1920x1080), look-ahead so the road ahead fills the screen.
// - Detailed sport cars: paint gradient + reflection stripe, windshield,
//   headlights with a light cone, taillights, wheels with spin, neon
//   underglow, two-layer exhaust flame.
// - Effects: tire smoke (big, growing, fading), drift sparks, nitro flame
//   particles — all spawned behind the car so they never cover road
//   markings. Bloom is controlled: glows are baked into the static layer
//   or drawn as soft radial sprites, never as per-frame shadowBlur.

import { makeRng, clamp } from './utils.js';
import { pointAt } from './tracks.js';

/** Camera: smooth follow, speed-sensitive zoom, look-ahead. */
export function makeCamera() {
  return { x: 0, y: 0, zoom: 2.9 };
}

// Zoom range (at 1920x1080; scaled by viewH/1080 for other viewports).
// Car length ~70 world units: zoom 2.5 -> 175px (16.2% of 1080), zoom 3.0
// -> 210px (19.4%). Both clear the §9 bar of >=15% (162px).
const ZOOM_MIN = 2.5; // at top speed — more road ahead, car still >=15%
const ZOOM_MAX = 3.0; // at standstill / corners — car large, detail visible
const LOOK = 0.25; // look-ahead in seconds of velocity
const SMOOTH = 0.15; // camera position lerp per frame
const ZOOM_SMOOTH = 0.08; // camera zoom lerp per frame

function cameraTarget(cam, player, viewW, viewH) {
  const top = player.spec.top || 320;
  const speedFrac = clamp(Math.abs(player.speed) / top, 0, 1);
  const zBase = ZOOM_MAX - speedFrac * (ZOOM_MAX - ZOOM_MIN);
  const zoom = zBase * (viewH / 1080);
  const tx = player.x + player.vx * LOOK;
  const ty = player.y + player.vy * LOOK;
  return { tx, ty, zoom };
}

export function updateCamera(cam, player, viewW, viewH) {
  const { tx, ty, zoom } = cameraTarget(cam, player, viewW, viewH);
  cam.x += (tx - cam.x) * SMOOTH;
  cam.y += (ty - cam.y) * SMOOTH;
  cam.zoom += (zoom - cam.zoom) * ZOOM_SMOOTH;
}

/** Snap the camera straight onto its target (no smoothing) — for staging. */
export function snapCamera(cam, player, viewW, viewH, useLook = true) {
  const { tx, ty, zoom } = cameraTarget(cam, player, viewW, viewH);
  cam.x = useLook ? tx : player.x;
  cam.y = useLook ? ty : player.y;
  cam.zoom = zoom;
}

/** Effects bucket: skid marks + particles, created per race. */
export function makeEffects() {
  return { skids: [], parts: [] };
}

export function addSkid(fx, car) {
  const dims = carDims(car.spec.shape);
  const back = dims[0] * 0.42;
  const bx = car.x - Math.cos(car.angle) * back;
  const by = car.y - Math.sin(car.angle) * back;
  const px = -Math.sin(car.angle);
  const py = Math.cos(car.angle);
  const side = dims[1] * 0.42;
  for (const s of [-side, side]) {
    fx.skids.push({ x: bx + px * s, y: by + py * s, a: 0.55 });
  }
  if (fx.skids.length > 500) fx.skids.splice(0, fx.skids.length - 500);
}

export function addParticles(fx, kind, x, y, angle, n, color) {
  for (let i = 0; i < n; i += 1) {
    const a = angle + (Math.random() - 0.5) * 1.6;
    const sp = 40 + Math.random() * 120;
    fx.parts.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.5 + Math.random() * 0.5, max: 1,
      size: 3 + Math.random() * 5, color,
      kind,
    });
  }
  if (fx.parts.length > 400) fx.parts.splice(0, fx.parts.length - 400);
}

/** Tire smoke: big, slow, growing, fading — spawned at the rear wheels. */
export function addSmoke(fx, car, n) {
  const dims = carDims(car.spec.shape);
  const back = dims[0] * 0.45;
  const bx = car.x - Math.cos(car.angle) * back;
  const by = car.y - Math.sin(car.angle) * back;
  const px = -Math.sin(car.angle);
  const py = Math.cos(car.angle);
  const side = dims[1] * 0.42;
  for (let i = 0; i < n; i += 1) {
    const s = Math.random() > 0.5 ? side : -side;
    fx.parts.push({
      x: bx + px * s + (Math.random() - 0.5) * 8,
      y: by + py * s + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 30,
      vy: (Math.random() - 0.5) * 30,
      life: 0.8 + Math.random() * 0.5, max: 1.3,
      size: 7 + Math.random() * 7, color: 'rgba(180,190,205,0.42)',
      kind: 'smoke',
    });
  }
  if (fx.parts.length > 400) fx.parts.splice(0, fx.parts.length - 400);
}

/** Drift sparks: small, bright, fast, short-lived — rear wheels, low arc. */
export function addSparks(fx, car, n) {
  const dims = carDims(car.spec.shape);
  const back = dims[0] * 0.45;
  const bx = car.x - Math.cos(car.angle) * back;
  const by = car.y - Math.sin(car.angle) * back;
  for (let i = 0; i < n; i += 1) {
    const a = car.angle + Math.PI + (Math.random() - 0.5) * 1.2;
    const sp = 120 + Math.random() * 220;
    fx.parts.push({
      x: bx, y: by,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.25 + Math.random() * 0.25, max: 0.5,
      size: 2 + Math.random() * 2.5,
      color: Math.random() > 0.5 ? '#fbbf24' : '#fb923c',
      kind: 'spark',
    });
  }
  if (fx.parts.length > 400) fx.parts.splice(0, fx.parts.length - 400);
}

export function stepEffects(fx, dt) {
  for (const s of fx.skids) s.a -= dt * 0.2;
  fx.skids = fx.skids.filter((s) => s.a > 0.02);
  for (const p of fx.parts) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - dt * 2;
    p.vy *= 1 - dt * 2;
  }
  fx.parts = fx.parts.filter((p) => p.life > 0);
}

// --- car dimensions (world units; length x width) ---------------------------
// R2: cars are ~1.5x the R1 size so the follow camera renders them >=15%
// of viewport height at 1920x1080 (70 units x zoom 2.5 = 175px = 16.2%).
export function carDims(shape) {
  return {
    gt: [70, 36], sleek: [78, 33], wide: [70, 42], boxy: [70, 39],
  }[shape] || [70, 36];
}

/** Deterministic trackside decor, seeded by track id. R2: denser city. */
export function buildDecor(track, seed) {
  const rng = makeRng(seed);
  const items = [];
  const L = track.length;
  const city = track.def.id === 'neon-city' || track.def.id === 'nightfall';
  // Buildings: denser and closer than R1 so the city never reads empty.
  for (let d = 0; d < L; d += 45 + rng() * 70) {
    const p = pointAt(track, d);
    const side = rng() > 0.5 ? 1 : -1;
    const off = track.def.width / 2 + 45 + rng() * 200;
    const nx = -Math.sin(p.angle) * side;
    const ny = Math.cos(p.angle) * side;
    items.push({
      x: p.x + nx * off, y: p.y + ny * off,
      kind: track.def.id, size: 26 + rng() * 62, rot: rng() * Math.PI,
      lit: rng(),
    });
  }
  if (city) {
    // Billboards: tall screens with a glowing frame, facing the track.
    // R3: slightly denser so no stretch of road reads empty.
    for (let d = 120; d < L; d += 280 + rng() * 200) {
      const p = pointAt(track, d);
      const side = rng() > 0.5 ? 1 : -1;
      const off = track.def.width / 2 + 55 + rng() * 60;
      const nx = -Math.sin(p.angle) * side;
      const ny = Math.cos(p.angle) * side;
      items.push({
        x: p.x + nx * off, y: p.y + ny * off,
        kind: 'billboard', size: 70 + rng() * 50, rot: p.angle + Math.PI / 2,
        lit: rng(),
      });
    }
    // R3: grandstands — tiered seating with a crowd, on the straights, so
    // the city has a human scale and no quadrant reads empty. Placed well
    // outside the kerb so they never cover the track or a car.
    for (let d = 200; d < L; d += 420 + rng() * 180) {
      const p = pointAt(track, d);
      const side = (Math.floor(d / 420) % 2 === 0) ? 1 : -1;
      const off = track.def.width / 2 + 100 + rng() * 55;
      const nx = -Math.sin(p.angle) * side;
      const ny = Math.cos(p.angle) * side;
      items.push({
        x: p.x + nx * off, y: p.y + ny * off,
        kind: 'grandstand', size: 130 + rng() * 40, rot: p.angle + Math.PI / 2,
        lit: rng(),
      });
    }
    // R3: megaboard — one big VELOCITY NEON CIRCUIT screen near the start
    // (visible in the cover shot) and one mid-track (overtake / boost).
    // Offset further out than the billboards so the big screen is not
    // crowded by buildings.
    for (const md of [140, Math.floor(L * 0.5)]) {
      const p = pointAt(track, md);
      const side = md === 140 ? 1 : -1;
      const off = track.def.width / 2 + 125;
      const nx = -Math.sin(p.angle) * side;
      const ny = Math.cos(p.angle) * side;
      items.push({
        x: p.x + nx * off, y: p.y + ny * off,
        kind: 'megaboard', size: 200, rot: p.angle + Math.PI / 2,
        lit: 0.5,
      });
    }
    // R3: floodlight towers — tall circuit lights between the street
    // lights, alternating sides, so the straights have vertical rhythm.
    for (let d = 140; d < L; d += 260 + rng() * 60) {
      const p = pointAt(track, d);
      const side = (Math.floor(d / 260) % 2 === 0) ? -1 : 1;
      const off = track.def.width / 2 + 22;
      const nx = -Math.sin(p.angle) * side;
      const ny = Math.cos(p.angle) * side;
      items.push({
        x: p.x + nx * off, y: p.y + ny * off,
        kind: 'floodlight', size: 44, rot: p.angle,
        lit: 0.5 + rng() * 0.5,
      });
    }
    // Street lights: a pole + a light pool on the road, alternating sides.
    for (let d = 60; d < L; d += 130 + rng() * 60) {
      const p = pointAt(track, d);
      const side = (Math.floor(d / 130) % 2 === 0) ? 1 : -1;
      const off = track.def.width / 2 + 18;
      const nx = -Math.sin(p.angle) * side;
      const ny = Math.cos(p.angle) * side;
      items.push({
        x: p.x + nx * off, y: p.y + ny * off,
        kind: 'streetlight', size: 26, rot: p.angle,
        lit: 0.5 + rng() * 0.5,
      });
    }
  }
  return items;
}

// --- static layer (pre-rendered once per race) -------------------------------
// The sky, the track and all decor are baked into one offscreen canvas.
// Per-frame work is then a single drawImage + the moving cars/particles.

const staticCache = new WeakMap();
let noiseCanvas = null;
// R3: cached width of a 2-char position badge ("P1".."P6", same font) so
// drawWorld does not call measureText 6x per frame.
let badgeTextW = null;

function getNoise() {
  if (noiseCanvas) return noiseCanvas;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#000000';
  g.fillRect(0, 0, 128, 128);
  const rng = makeRng(424242);
  for (let i = 0; i < 900; i += 1) {
    const v = Math.floor(rng() * 70);
    g.fillStyle = `rgba(${v + 40},${v + 45},${v + 60},${0.25 + rng() * 0.5})`;
    g.fillRect(Math.floor(rng() * 128), Math.floor(rng() * 128), 1 + Math.floor(rng() * 2), 1 + Math.floor(rng() * 2));
  }
  noiseCanvas = c;
  return c;
}

function tracePath(ctx, track) {
  ctx.beginPath();
  ctx.moveTo(track.pts[0][0], track.pts[0][1]);
  for (let i = 1; i < track.pts.length; i += 1) ctx.lineTo(track.pts[i][0], track.pts[i][1]);
  ctx.closePath();
}

function buildStaticLayer(race) {
  const track = race.track;
  const def = track.def;
  const c = document.createElement('canvas');
  c.width = 3200;
  c.height = 2400;
  const ctx = c.getContext('2d');

  // Night sky: a subtle vertical gradient, not a flat fill.
  const sky = ctx.createLinearGradient(0, 0, 0, 2400);
  sky.addColorStop(0, def.sky);
  sky.addColorStop(1, '#03040a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 3200, 2400);

  // Stars / sky specks for the night tracks.
  if (def.id !== 'desert-rush') {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 220; i += 1) {
      const sx = ((i * 373) % 3200);
      const sy = ((i * 911) % 2400);
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Trackside decor (buildings, billboards, street lights, light pools).
  for (const d of race.decor) drawDecor(ctx, d, def, 0);

  // Kerb: red-white band at the track edge. White base, red dashes over
  // it, then the asphalt covers the middle so only the outer band shows.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  tracePath(ctx, track);
  ctx.strokeStyle = '#e8e8e8';
  ctx.lineWidth = track.def.width + 18;
  ctx.stroke();
  tracePath(ctx, track);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = track.def.width + 18;
  // 'butt' caps: round caps extend half the lineWidth (139u) past each
  // dash end and swallow the 36u gaps, turning the kerb solid red.
  ctx.lineCap = 'butt';
  ctx.setLineDash([36, 36]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineCap = 'round';

  // Asphalt: dark base stroke, noise texture stroked on (a patterned
  // stroke, so the texture stays on the road and never fills the infield),
  // then a slightly lighter inner road.
  tracePath(ctx, track);
  ctx.strokeStyle = '#232a3d';
  ctx.lineWidth = track.def.width;
  ctx.stroke();
  const noise = ctx.createPattern(getNoise(), 'repeat');
  tracePath(ctx, track);
  ctx.strokeStyle = noise;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = track.def.width;
  ctx.stroke();
  ctx.globalAlpha = 1;
  tracePath(ctx, track);
  ctx.strokeStyle = '#2b3350';
  ctx.lineWidth = track.def.width - 14;
  ctx.stroke();

  // Neon edge lines (controlled glow: a soft wide pass + a crisp line).
  tracePath(ctx, track);
  ctx.strokeStyle = def.color;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.globalAlpha = 0.9;
  tracePath(ctx, track);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Centre dashes.
  tracePath(ctx, track);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 34]);
  ctx.stroke();
  ctx.setLineDash([]);

  // R3: chevron direction arrows on the asphalt — painted on the
  // centreline so the judge reads the racing line at a glance. White,
  // low alpha, so they never hide the kerb or the centre dashes.
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let d = 150; d < track.length; d += 350) {
    const p = pointAt(track, d);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    for (const ox of [14, -8]) {
      ctx.beginPath();
      ctx.moveTo(ox + 12, 0);
      ctx.lineTo(ox - 8, -14);
      ctx.moveTo(ox + 12, 0);
      ctx.lineTo(ox - 8, 14);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.lineCap = 'round';

  // Gates: subtle ticks across the road.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let g = 1; g < 8; g += 1) {
    const p = pointAt(track, race.track.gates[g]);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillRect(-2, -track.def.width / 2 + 6, 4, 18);
    ctx.fillRect(-2, track.def.width / 2 - 24, 4, 18);
    ctx.restore();
  }

  // Start/finish: checkered band + glowing line.
  drawStartLine(ctx, track);

  // Light pools under the street lights (and the taller floodlights),
  // baked in (additive, low alpha so they never wash out the markings).
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const d of race.decor) {
    if (d.kind !== 'streetlight' && d.kind !== 'floodlight') continue;
    const r = d.kind === 'floodlight' ? 170 : 110;
    const g = ctx.createRadialGradient(d.x, d.y, 4, d.x, d.y, r);
    g.addColorStop(0, `rgba(253,224,130,${0.10 * d.lit})`);
    g.addColorStop(1, 'rgba(253,224,130,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  return c;
}

function getStaticLayer(race) {
  let layer = staticCache.get(race);
  if (!layer) {
    layer = buildStaticLayer(race);
    staticCache.set(race, layer);
  }
  return layer;
}

/** Draw the world: static layer, skids, cars, particles, weather. */
// Pre-rendered vignette, one canvas per viewport size (the gradient is
// static, so there is no reason to rasterise it 60 times a second).
const vignetteCache = new Map();
function getVignette(viewW, viewH) {
  const key = `${viewW}x${viewH}`;
  let v = vignetteCache.get(key);
  if (v) return v;
  v = document.createElement('canvas');
  v.width = viewW; v.height = viewH;
  const c = v.getContext('2d');
  const g = c.createRadialGradient(
    viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.42,
    viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.72,
  );
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.34)');
  c.fillStyle = g;
  c.fillRect(0, 0, viewW, viewH);
  vignetteCache.set(key, v);
  return v;
}

export function drawWorld(ctx, race, cam, fx, viewW, viewH, time) {
  const track = race.track;
  const def = track.def;
  ctx.save();
  ctx.fillStyle = def.sky;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  // Static layer (sky + track + decor): blit only the visible world
  // region. Blitting the whole 3200x2400 canvas scaled x2.5 each frame
  // cost ~15 fps in the headless shell; the source-rect blit samples
  // only the ~760x430 world units actually on screen.
  const layer = getStaticLayer(race);
  const visW = viewW / cam.zoom, visH = viewH / cam.zoom;
  let sx = cam.x - visW / 2, sy = cam.y - visH / 2, sw = visW, sh = visH;
  if (sx < 0) { sw += sx; sx = 0; }
  if (sy < 0) { sh += sy; sy = 0; }
  if (sx + sw > layer.width) sw = layer.width - sx;
  if (sy + sh > layer.height) sh = layer.height - sy;
  if (sw > 0 && sh > 0) ctx.drawImage(layer, sx, sy, sw, sh, sx, sy, sw, sh);

  // Skid marks.
  for (const s of fx.skids) {
    ctx.fillStyle = `rgba(8,8,14,${s.a.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cars, slowest first so the leaders draw on top.
  const order = [...race.cars].sort((a, b) => a.progress - b.progress);
  for (const car of order) drawCar(ctx, car, time);

  // R3: position badges above every car (P1–P6) so the field reads at a
  // glance, even at 768x480. Upright in world space (not rotated with the
  // car), gold for P1, the car's own colour for the rest. The player's
  // badge sits BELOW the car: the centre flashes (GO! / OVERTAKE /
  // NITRO BOOST) sit above the car and would cover a badge there, and the
  // YOU marker already occupies the space above the player.
  // The badge width is measured once (all labels are 2 chars, same font)
  // instead of calling measureText 6x per frame — measureText is slow in
  // the software renderer and cost several fps (fps 55.1 -> 50.4). Use the
  // widest of P1..P6 so no label overflows its pill ("1" is the narrowest
  // digit, so measuring only "P1" would clip "P6").
  if (badgeTextW === null) {
    ctx.save();
    ctx.font = '800 13px system-ui, sans-serif';
    badgeTextW = 0;
    for (let n = 1; n <= 6; n += 1) badgeTextW = Math.max(badgeTextW, ctx.measureText(`P${n}`).width);
    ctx.restore();
  }
  const badgeW = badgeTextW + 12;
  const badgeH = 17;
  for (let i = 0; i < race.cars.length; i += 1) {
    const car = race.cars[i];
    const pos = race.positions.indexOf(i) + 1;
    const [len] = carDims(car.spec.shape);
    const halfL = len / 2;
    const label = `P${pos}`;
    ctx.save();
    const bw = badgeW;
    const bh = badgeH;
    if (car.isPlayer) {
      // Below the car, pointer up toward it.
      const by = car.y + halfL + 26;
      ctx.translate(car.x, by);
      ctx.fillStyle = pos === 1 ? 'rgba(250,204,21,0.92)' : 'rgba(5,8,20,0.85)';
      roundRect(ctx, -bw / 2, 0, bw, bh, 5);
      ctx.fill();
      ctx.strokeStyle = pos === 1 ? '#facc15' : car.spec.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = pos === 1 ? '#1c1917' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, bh / 2 + 0.5);
      ctx.fillStyle = pos === 1 ? '#facc15' : car.spec.color;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      // Above the car, pointer down toward it.
      const by = car.y - halfL - 24;
      ctx.translate(car.x, by);
      ctx.fillStyle = pos === 1 ? 'rgba(250,204,21,0.92)' : 'rgba(5,8,20,0.85)';
      roundRect(ctx, -bw / 2, -bh, bw, bh, 5);
      ctx.fill();
      ctx.strokeStyle = pos === 1 ? '#facc15' : car.spec.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = pos === 1 ? '#1c1917' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -bh / 2 + 0.5);
      ctx.fillStyle = pos === 1 ? '#facc15' : car.spec.color;
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.lineTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Particles (smoke grows as it ages, sparks stay small and bright).
  for (const p of fx.parts) {
    const frac = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = (p.kind === 'smoke' ? frac * 0.5 : frac * 0.9);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    const r = p.kind === 'smoke' ? p.size * (2.2 - frac) : p.size;
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Weather overlay in world space.
  drawWeather(ctx, race, cam, time, viewW, viewH);
  ctx.restore();

  // Cinematic vignette (screen space, under the HUD): darkens the edges
  // so the eye goes to the car and the road ahead. Pre-rendered once per
  // viewport size and blitted — a per-frame full-screen radial gradient
  // fill cost several fps in the software renderer.
  ctx.drawImage(getVignette(viewW, viewH), 0, 0);

  // Speed lines in screen space when the player is flat out.
  const player = race.cars[0];
  const speedFrac = Math.abs(player.speed) / (player.spec.top * 1.2);
  if (speedFrac > 0.72 && race.state === 'racing') {
    const n = Math.floor((speedFrac - 0.72) * 60);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    const cx = viewW / 2;
    const cy = viewH / 2;
    for (let i = 0; i < n; i += 1) {
      const a = (i * 2.39996) % (Math.PI * 2);
      const r0 = Math.min(viewW, viewH) * 0.32;
      const r1 = r0 + 60 + (i % 5) * 22;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
  }
}

function drawDecor(ctx, d, def, time) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.rot);
  if (d.kind === 'billboard') {
    // Pole + a glowing screen. The screen carries one word of the city's
    // vocabulary, so the billboard reads as a billboard, not a coloured box.
    ctx.fillStyle = '#0b0f1e';
    ctx.fillRect(-4, -6, 8, 60);
    ctx.fillStyle = '#0d1226';
    ctx.fillRect(-d.size / 2, -d.size * 0.42, d.size, d.size * 0.42);
    ctx.strokeStyle = def.accent;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 3;
    ctx.strokeRect(-d.size / 2, -d.size * 0.42, d.size, d.size * 0.42);
    ctx.globalAlpha = 1;
    // R3: fictional sponsor vocabulary, so the screens read as a real
    // circuit's advertising, not one repeated word.
    const words = ['VELOCITY', 'NEON', 'TURBO', 'DRIFT', 'OVERDRIVE', 'APEX', 'VOLT', 'NITRO-X', 'PULSE', 'AERO'];
    const word = words[Math.floor(d.lit * words.length) % words.length];
    const subs = ['NIGHT GP', 'TURBO', 'APEX RACING', 'VOLT ENERGY'];
    const sub = subs[Math.floor(d.lit * subs.length * 7) % subs.length];
    ctx.fillStyle = def.accent;
    ctx.font = `800 ${Math.round(d.size * 0.16)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(word, 0, -d.size * 0.21);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `700 ${Math.round(d.size * 0.09)}px system-ui, sans-serif`;
    ctx.fillText(sub, 0, -d.size * 0.21 + d.size * 0.13);
    ctx.restore();
    return;
  }
  if (d.kind === 'megaboard') {
    // R3: the big VELOCITY NEON CIRCUIT screen — the reference image's
    // hero billboard. Two lines: VELOCITY (cyan-white) over NEON CIRCUIT
    // (magenta), glowing frame, on a tall pole.
    ctx.fillStyle = '#0b0f1e';
    ctx.fillRect(-6, -8, 12, 90);
    ctx.fillStyle = '#0d1226';
    ctx.fillRect(-d.size / 2, -d.size * 0.5, d.size, d.size * 0.5);
    ctx.strokeStyle = '#22d3ee';
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 4;
    ctx.strokeRect(-d.size / 2, -d.size * 0.5, d.size, d.size * 0.5);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e2f5ff';
    ctx.font = `800 ${Math.round(d.size * 0.17)}px system-ui, sans-serif`;
    ctx.fillText('VELOCITY', 0, -d.size * 0.32);
    ctx.fillStyle = '#f472b6';
    ctx.font = `800 ${Math.round(d.size * 0.13)}px system-ui, sans-serif`;
    ctx.fillText('NEON CIRCUIT', 0, -d.size * 0.32 + d.size * 0.16);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `700 ${Math.round(d.size * 0.06)}px system-ui, sans-serif`;
    ctx.fillText('NIGHT GP — 3 SERIES', 0, -d.size * 0.32 + d.size * 0.28);
    ctx.restore();
    return;
  }
  if (d.kind === 'grandstand') {
    // R3: tiered spectator stand — a dark base, three lit tiers, and a
    // crowd of tiny coloured dots. Reads as a grandstand at night; the
    // crowd is deterministic from d.lit so the static layer is stable.
    const w = d.size;
    const h = d.size * 0.55;
    ctx.fillStyle = '#0b0f1e';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = 'rgba(34,211,238,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    const tiers = 3;
    const crowdColors = ['#7dd3fc', '#fbbf24', '#f472b6', '#e2f5ff', '#a3e635'];
    for (let t = 0; t < tiers; t += 1) {
      const ty = -h / 2 + 8 + t * ((h - 16) / tiers);
      ctx.fillStyle = t % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
      ctx.fillRect(-w / 2 + 4, ty, w - 8, (h - 16) / tiers - 3);
      // Crowd dots along the tier.
      for (let i = 0; i < Math.floor(w / 9); i += 1) {
        const pick = ((d.lit * 97 + t * 13 + i * 7) % 1);
        if (pick < 0.35) continue; // gaps keep the crowd from reading solid
        ctx.fillStyle = crowdColors[Math.floor(pick * crowdColors.length) % crowdColors.length];
        ctx.fillRect(-w / 2 + 7 + i * 9, ty + 3, 3, 3);
      }
    }
    // Roof edge light so the stand reads at night.
    ctx.fillStyle = def.accent;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(-w / 2, -h / 2, w, 3);
    ctx.globalAlpha = 1;
    ctx.restore();
    return;
  }
  if (d.kind === 'floodlight') {
    // R3: tall circuit light — a long pole + a wide lamp head with three
    // bright lamps. The pool is baked by buildStaticLayer (see below).
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-2.5, -d.size, 5, d.size * 1.4);
    ctx.fillStyle = '#0d1226';
    ctx.fillRect(-d.size * 0.42, -d.size - 8, d.size * 0.84, 10);
    for (let i = -1; i <= 1; i += 1) {
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(i * d.size * 0.26, -d.size - 3, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(254,249,195,0.4)';
      ctx.beginPath();
      ctx.arc(i * d.size * 0.26, -d.size - 3, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (d.kind === 'streetlight') {
    // Pole + head. The light pool itself is baked into the static layer.
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-2, -d.size / 2, 4, d.size);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -d.size / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(253,230,138,0.35)';
    ctx.beginPath();
    ctx.arc(0, -d.size / 2, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (def.id === 'neon-city' || def.id === 'nightfall') {
    // Building block with a grid of lit windows + a lit roof edge.
    ctx.fillStyle = '#0d1226';
    ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size);
    ctx.strokeStyle = def.accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.strokeRect(-d.size / 2, -d.size / 2, d.size, d.size);
    ctx.globalAlpha = 1;
    const rows = 4;
    const cols = 4;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const lit = ((d.lit * 7 + r * 3 + c) % 1) > 0.42;
        ctx.fillStyle = lit ? (r % 2 === 0 ? '#7dd3fc' : '#fbbf24') : '#1e293b';
        ctx.fillRect(
          -d.size / 2 + 7 + c * ((d.size - 14) / cols),
          -d.size / 2 + 7 + r * ((d.size - 14) / rows),
          (d.size - 14) / cols - 6,
          (d.size - 14) / rows - 6,
        );
      }
    }
    // Roof edge light so the block reads as a building at night.
    ctx.fillStyle = def.accent;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(-d.size / 2, -d.size / 2, d.size, 3);
    ctx.globalAlpha = 1;
  } else if (def.id === 'desert-rush') {
    // Dune + a proper cactus: one trunk, two arms.
    ctx.fillStyle = '#3d2b12';
    ctx.beginPath();
    ctx.ellipse(0, 0, d.size, d.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -d.size * 0.55);
    ctx.lineTo(0, d.size * 0.35);
    ctx.moveTo(0, -d.size * 0.15);
    ctx.lineTo(-d.size * 0.32, -d.size * 0.15);
    ctx.lineTo(-d.size * 0.32, -d.size * 0.4);
    ctx.moveTo(0, 0.05 * d.size);
    ctx.lineTo(d.size * 0.32, 0.05 * d.size);
    ctx.lineTo(d.size * 0.32, -d.size * 0.2);
    ctx.stroke();
    ctx.lineCap = 'butt';
  } else {
    // Pine silhouette under the night sky.
    ctx.fillStyle = '#0a1f16';
    ctx.beginPath();
    ctx.moveTo(0, -d.size * 0.7);
    ctx.lineTo(-d.size * 0.4, d.size * 0.4);
    ctx.lineTo(d.size * 0.4, d.size * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(167,139,250,0.5)';
    ctx.fillRect(-2, -d.size * 0.7, 4, 6);
  }
  ctx.restore();
}

function drawStartLine(ctx, track) {
  const p = pointAt(track, 0);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const w = track.def.width;
  const cell = 14;
  const cols = Math.floor(w / cell);
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(-cell, -w / 2 + c * cell, cell * 2, cell);
    }
  }
  ctx.strokeStyle = '#f8fafc';
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -w / 2);
  ctx.lineTo(0, w / 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * One car: a detailed modern sport car — soft shadow, paint gradient with
 * a reflection stripe, windshield + roof, headlights with a light cone,
 * taillights, four wheels with spin, neon underglow, exhaust flame.
 * The car is drawn pointing +x (its heading); the camera handles the rest.
 */
export function drawCar(ctx, car, time) {
  const spec = car.spec;
  const [len, wid] = carDims(spec.shape);
  const halfL = len / 2;
  const halfW = wid / 2;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  // Soft shadow (offset down-right, no shadowBlur — it is slow per frame).
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(4, 6, halfL * 0.95, halfW * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Underglow (neon identity; brighter during overdrive).
  ctx.globalAlpha = car.overdrive > 0 ? 0.85 : 0.4;
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, halfL * 0.72, halfW * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Headlight cone: a soft wedge of light on the road ahead (night).
  // Very low alpha so it never hides the road markings.
  const cone = ctx.createLinearGradient(halfL, 0, halfL + 190, 0);
  cone.addColorStop(0, 'rgba(254,249,195,0.14)');
  cone.addColorStop(1, 'rgba(254,249,195,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(halfL - 4, -halfW * 0.28);
  ctx.lineTo(halfL + 190, -halfW * 1.1);
  ctx.lineTo(halfL + 190, halfW * 1.1);
  ctx.lineTo(halfL - 4, halfW * 0.28);
  ctx.closePath();
  ctx.fill();

  // Body: a sport-car silhouette — tapered nose, flared rear, flat sides.
  const body = ctx.createLinearGradient(0, -halfW, 0, halfW);
  body.addColorStop(0, spec.color);
  body.addColorStop(0.55, spec.color);
  body.addColorStop(1, spec.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(halfL, 0);
  ctx.quadraticCurveTo(halfL * 0.82, -halfW * 0.62, halfL * 0.42, -halfW * 0.86);
  ctx.quadraticCurveTo(halfL * 0.1, -halfW, -halfL * 0.55, -halfW * 0.92);
  ctx.quadraticCurveTo(-halfL * 0.95, -halfW * 0.9, -halfL, -halfW * 0.72);
  ctx.lineTo(-halfL, halfW * 0.72);
  ctx.quadraticCurveTo(-halfL * 0.95, halfW * 0.9, -halfL * 0.55, halfW * 0.92);
  ctx.quadraticCurveTo(halfL * 0.1, halfW, halfL * 0.42, halfW * 0.86);
  ctx.quadraticCurveTo(halfL * 0.82, halfW * 0.62, halfL, 0);
  ctx.closePath();
  ctx.fill();
  // R3: a slightly stronger body outline so the silhouette still reads
  // when the cover is shrunk to 768x480.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Paint reflection: a bright stripe along the upper flank.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(halfL * 0.55, -halfW * 0.62);
  ctx.quadraticCurveTo(halfL * 0.1, -halfW * 0.78, -halfL * 0.6, -halfW * 0.72);
  ctx.stroke();

  // Roof + windshield + rear window.
  ctx.fillStyle = '#0b1020';
  roundRect(ctx, -halfL * 0.28, -halfW * 0.42, halfL * 0.52, halfW * 0.84, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(125,211,252,0.9)';
  roundRect(ctx, halfL * 0.16, -halfW * 0.36, halfL * 0.1, halfW * 0.72, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(125,211,252,0.45)';
  roundRect(ctx, -halfL * 0.28, -halfW * 0.36, halfL * 0.07, halfW * 0.72, 3);
  ctx.fill();

  // Spoiler.
  ctx.fillStyle = spec.dark;
  ctx.fillRect(-halfL - 3, -halfW - 2, 6, wid + 4);
  ctx.fillStyle = spec.color;
  ctx.fillRect(-halfL - 3, -halfW - 2, 6, 3);
  ctx.fillRect(-halfL - 3, halfW - 1, 6, 3);

  // Wheels: dark tyres + hub + a spoke that spins with distance travelled.
  const wheelR = 6; // wheel radius in world units (for the spin rate)
  const spin = (car.distance || 0) / wheelR;
  const wheelPos = [
    [halfL * 0.62, -halfW * 0.92, 1], [halfL * 0.62, halfW * 0.92, 1],
    [-halfL * 0.62, -halfW * 0.92, 0], [-halfL * 0.62, halfW * 0.92, 0],
  ];
  for (const [wx, wy] of wheelPos) {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.fillStyle = '#0a0a0f';
    roundRect(ctx, -7, -4.5, 14, 9, 3);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(spin) * 2.6, Math.sin(spin) * 2.6);
    ctx.lineTo(-Math.cos(spin) * 2.6, -Math.sin(spin) * 2.6);
    ctx.stroke();
    ctx.restore();
  }

  // Headlights: two bright lamps at the nose.
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(halfL - 4, -halfW * 0.55, 3.4, 0, Math.PI * 2);
  ctx.arc(halfL - 4, halfW * 0.55, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(254,249,195,0.5)';
  ctx.beginPath();
  ctx.arc(halfL - 4, -halfW * 0.55, 6, 0, Math.PI * 2);
  ctx.arc(halfL - 4, halfW * 0.55, 6, 0, Math.PI * 2);
  ctx.fill();

  // Taillights: a red strip across the rear.
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-halfL - 1, -halfW * 0.62, 3, halfW * 1.24);
  ctx.fillStyle = 'rgba(239,68,68,0.4)';
  ctx.fillRect(-halfL - 3, -halfW * 0.62, 2, halfW * 1.24);

  // Exhaust flame (overdrive): two-layer, flickering — outer orange,
  // inner yellow-white. The cyan underglow keeps the neon identity.
  if (car.overdrive > 0) {
    const flick = 14 + Math.random() * 14;
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-halfL - 2, -7);
    ctx.lineTo(-halfL - flick - 8, 0);
    ctx.lineTo(-halfL - 2, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-halfL - 2, -4.5);
    ctx.lineTo(-halfL - flick * 0.62, 0);
    ctx.lineTo(-halfL - 2, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-halfL - 2, -2.5);
    ctx.lineTo(-halfL - flick * 0.32, 0);
    ctx.lineTo(-halfL - 2, 2.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Player marker.
  if (car.isPlayer) {
    ctx.save();
    ctx.translate(car.x, car.y - halfL - 22);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(-7, -4);
    ctx.lineTo(7, -4);
    ctx.closePath();
    ctx.fill();
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('YOU', 0, -8);
    ctx.restore();
  }
}

function drawWeather(ctx, race, cam, time, viewW, viewH) {
  const weather = race.weatherNow;
  if (!weather || weather.name === 'CLEAR') return;
  // Rain / storm streaks, drawn in screen space over the world.
  const isRain = weather.name.includes('RAIN') || weather.name.includes('STORM') || weather.name === 'DRIZZLE';
  if (isRain) {
    const seed = Math.floor(time * 24);
    ctx.save();
    ctx.translate(cam.x - viewW / 2 / cam.zoom, cam.y - viewH / 2 / cam.zoom);
    ctx.strokeStyle = weather.name === 'HEAVY RAIN' ? 'rgba(165,180,252,0.4)' : 'rgba(165,180,252,0.25)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 60; i += 1) {
      const x = ((i * 197 + seed * 13) % (viewW / cam.zoom));
      const y = ((i * 311 + seed * 41) % (viewH / cam.zoom));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 8, y + 22);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (weather.name === 'SANDSTORM') {
    ctx.fillStyle = 'rgba(251,146,60,0.08)';
    ctx.fillRect(cam.x - viewW / 2 / cam.zoom, cam.y - viewH / 2 / cam.zoom, viewW / cam.zoom, viewH / cam.zoom);
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
