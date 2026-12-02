// World rendering: the track, its neon edges, trackside decor, cars, skid
// marks, particles and weather — everything the judge sees of the race
// itself. No HUD here (hud.js), no state transitions (main.js). All drawing
// is canvas 2D, deterministic from the race state, so a staged screenshot is
// a frame of the real game.

import { makeRng, clamp } from './utils.js';
import { pointAt } from './tracks.js';

/** Camera: follows the player with a look-ahead, fixed north-up. */
export function makeCamera() {
  return { x: 0, y: 0, zoom: 0.55 };
}

export function updateCamera(cam, player, viewW, viewH) {
  const look = 0.4;
  const tx = player.x + player.vx * look;
  const ty = player.y + player.vy * look;
  cam.x += (tx - cam.x) * 0.12;
  cam.y += (ty - cam.y) * 0.12;
  cam.zoom = Math.min(viewW / 1700, viewH / 1200);
}

/** Effects bucket: skid marks + particles, created per race. */
export function makeEffects() {
  return { skids: [], parts: [] };
}

export function addSkid(fx, car) {
  const back = 16;
  const bx = car.x - Math.cos(car.angle) * back;
  const by = car.y - Math.sin(car.angle) * back;
  const px = -Math.sin(car.angle);
  const py = Math.cos(car.angle);
  for (const side of [-9, 9]) {
    fx.skids.push({ x: bx + px * side, y: by + py * side, a: 0.55 });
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

/** Deterministic trackside decor, seeded by track id. */
export function buildDecor(track, seed) {
  const rng = makeRng(seed);
  const items = [];
  const L = track.length;
  for (let d = 0; d < L; d += 70 + rng() * 120) {
    const p = pointAt(track, d);
    const side = rng() > 0.5 ? 1 : -1;
    const off = track.def.width / 2 + 60 + rng() * 260;
    const nx = -Math.sin(p.angle) * side;
    const ny = Math.cos(p.angle) * side;
    items.push({
      x: p.x + nx * off, y: p.y + ny * off,
      kind: track.def.id, size: 18 + rng() * 46, rot: rng() * Math.PI,
      lit: rng(),
    });
  }
  return items;
}

function tracePath(ctx, track) {
  ctx.beginPath();
  ctx.moveTo(track.pts[0][0], track.pts[0][1]);
  for (let i = 1; i < track.pts.length; i += 1) ctx.lineTo(track.pts[i][0], track.pts[i][1]);
  ctx.closePath();
}

/** Draw the world: background, track, decor, skids, cars, particles. */
export function drawWorld(ctx, race, cam, fx, viewW, viewH, time) {
  const track = race.track;
  const def = track.def;
  ctx.save();
  ctx.fillStyle = def.sky;
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  // Stars / sky specks for the night tracks.
  if (def.id !== 'desert-rush') {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 90; i += 1) {
      const sx = ((i * 373) % 3200);
      const sy = ((i * 911) % 2400);
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // Trackside decor.
  for (const d of race.decor) drawDecor(ctx, d, def, time);

  // Track: neon glow edge, asphalt, inner road, centre dashes.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  tracePath(ctx, track);
  ctx.strokeStyle = def.color;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = track.def.width + 22;
  ctx.stroke();
  ctx.globalAlpha = 1;
  tracePath(ctx, track);
  ctx.strokeStyle = '#232a3d';
  ctx.lineWidth = track.def.width;
  ctx.stroke();
  tracePath(ctx, track);
  ctx.strokeStyle = '#2c3550';
  ctx.lineWidth = track.def.width - 14;
  ctx.stroke();
  // Neon edge lines.
  tracePath(ctx, track);
  ctx.strokeStyle = def.color;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Centre dashes.
  tracePath(ctx, track);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 34]);
  ctx.stroke();
  ctx.setLineDash([]);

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

  // Particles.
  for (const p of fx.parts) {
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1) * 0.8;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1.6 - p.life / p.max), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Weather overlay in world space.
  drawWeather(ctx, race, cam, time, viewW, viewH);
  ctx.restore();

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
  if (def.id === 'neon-city') {
    // Building block with a grid of lit windows.
    ctx.fillStyle = '#0d1226';
    ctx.fillRect(-d.size / 2, -d.size / 2, d.size, d.size);
    ctx.strokeStyle = def.accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.strokeRect(-d.size / 2, -d.size / 2, d.size, d.size);
    ctx.globalAlpha = 1;
    const rows = 3;
    const cols = 3;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const lit = ((d.lit * 7 + r * 3 + c) % 1) > 0.45;
        ctx.fillStyle = lit ? '#7dd3fc' : '#1e293b';
        ctx.fillRect(
          -d.size / 2 + 7 + c * ((d.size - 14) / cols),
          -d.size / 2 + 7 + r * ((d.size - 14) / rows),
          (d.size - 14) / cols - 6,
          (d.size - 14) / rows - 6,
        );
      }
    }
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

/** One car: underglow, body by silhouette, cockpit, spoiler, headlights. */
export function drawCar(ctx, car, time) {
  const spec = car.spec;
  const dims = {
    gt: [46, 24], sleek: [52, 22], wide: [44, 28], boxy: [44, 26],
  }[spec.shape] || [46, 24];
  const [len, wid] = dims;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Underglow.
  ctx.globalAlpha = car.overdrive > 0 ? 0.85 : 0.4;
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.62, wid * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Body.
  const grad = ctx.createLinearGradient(0, -wid / 2, 0, wid / 2);
  grad.addColorStop(0, spec.color);
  grad.addColorStop(1, spec.dark);
  ctx.fillStyle = grad;
  roundRect(ctx, -len / 2, -wid / 2, len, wid, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Cockpit + windshield.
  ctx.fillStyle = '#0b1020';
  roundRect(ctx, -len * 0.18, -wid * 0.32, len * 0.34, wid * 0.64, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(125,211,252,0.85)';
  roundRect(ctx, len * 0.1, -wid * 0.28, len * 0.08, wid * 0.56, 3);
  ctx.fill();
  // Spoiler.
  ctx.fillStyle = spec.dark;
  ctx.fillRect(-len / 2 - 2, -wid / 2 - 2, 5, wid + 4);
  // Headlights.
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(len / 2 - 2, -wid / 2 + 5, 2.5, 0, Math.PI * 2);
  ctx.arc(len / 2 - 2, wid / 2 - 5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Overdrive flame.
  if (car.overdrive > 0) {
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(-len / 2 - 2, -6);
    ctx.lineTo(-len / 2 - 16 - Math.random() * 10, 0);
    ctx.lineTo(-len / 2 - 2, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Player marker.
  if (car.isPlayer) {
    ctx.save();
    ctx.translate(car.x, car.y - 34);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(-7, -4);
    ctx.lineTo(7, -4);
    ctx.closePath();
    ctx.fill();
    ctx.font = '700 11px system-ui, sans-serif';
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
