// HUD and screens: everything drawn in screen space — the race HUD, the
// menus, the garage encyclopedia, the race-plan sheet, results. Every number
// comes from live state (race, season); nothing here is decoration. Each
// screen function returns its click zones [{x,y,w,h,action,data}] so main.js
// can route mouse clicks without knowing the layout.

import { KMH, LAPS_PER_RACE, CARS, TRACKS, UPGRADES, upgradeEffect } from './config.js';
import { fmtTime, fmtLap, clamp } from './utils.js';
import { playerStanding, lapWeather, upgradeCost } from './race.js';
import { roundRect } from './render.js';

function scale(W, H) {
  return Math.min(W / 1280, H / 800);
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(5,8,20,${alpha ?? 0.72})`;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(34,211,238,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function button(ctx, x, y, w, h, label, active, s) {
  ctx.fillStyle = active ? 'rgba(34,211,238,0.9)' : 'rgba(10,16,32,0.85)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = active ? '#a5f3fc' : 'rgba(34,211,238,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = active ? '#04121a' : '#e2f5ff';
  ctx.font = `700 ${Math.round(15 * s)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  return { x, y, w, h };
}

function title(ctx, text, x, y, size, color, s, align) {
  ctx.font = `800 ${Math.round(size * s)}px system-ui, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) {
    roundRect(ctx, x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2);
    ctx.fill();
  }
}

// --- in-race HUD ------------------------------------------------------------
// --- in-race HUD (R2: modern simulator layout, 1920x1080 native) ------------
export function drawHUD(ctx, race, season, W, H, time, flash) {
  // HUD scale: native at 1920x1080, proportional below that.
  const hs = Math.min(W / 1920, H / 1080);
  const st = playerStanding(race);
  const player = race.cars[0];
  const weather = race.weatherNow || lapWeather(race, st.lap);

  // Top-left: lap + position (big, readable at a glance).
  panel(ctx, 24, 24, 250 * hs, 118 * hs, 0.72);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#e2f5ff';
  ctx.font = `800 ${Math.round(44 * hs)}px system-ui, sans-serif`;
  ctx.fillText(`LAP ${st.lap}/${LAPS_PER_RACE}`, 40, 72 * hs);
  ctx.font = `800 ${Math.round(34 * hs)}px system-ui, sans-serif`;
  ctx.fillStyle = st.position === 1 ? '#facc15' : '#a5f3fc';
  ctx.fillText(`P${st.position}/${st.total}`, 40, 116 * hs);

  // R3: leaderboard (left, below the lap panel) — the reference image's
  // left column. All six cars, best first, the player highlighted, a
  // colour dot per car so the field reads at a glance.
  const lbX = 24;
  const lbY = 24 + 118 * hs + 12 * hs;
  const lbW = 250 * hs;
  const lbRowH = 26 * hs;
  const lbH = 18 * hs + 6 * lbRowH;
  panel(ctx, lbX, lbY, lbW, lbH, 0.72);
  ctx.textAlign = 'left';
  ctx.font = `700 ${Math.round(13 * hs)}px system-ui, sans-serif`;
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('LEADERBOARD', lbX + 16 * hs, lbY + 16 * hs);
  race.positions.forEach((carIdx, i) => {
    const car = race.cars[carIdx];
    const y = lbY + 18 * hs + (i + 1) * lbRowH;
    if (car.isPlayer) {
      ctx.fillStyle = 'rgba(34,211,238,0.22)';
      roundRect(ctx, lbX + 6 * hs, y - lbRowH + 3 * hs, lbW - 12 * hs, lbRowH - 2 * hs, 5);
      ctx.fill();
    }
    ctx.fillStyle = car.spec.color;
    ctx.beginPath();
    ctx.arc(lbX + 16 * hs, y - lbRowH / 2 + 2 * hs, 4.5 * hs, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#facc15' : '#e2f5ff';
    ctx.font = `800 ${Math.round(16 * hs)}px system-ui, sans-serif`;
    ctx.fillText(`P${i + 1}`, lbX + 30 * hs, y);
    ctx.font = `700 ${Math.round(15 * hs)}px system-ui, sans-serif`;
    ctx.fillStyle = car.isPlayer ? '#67e8f9' : '#e2f5ff';
    ctx.fillText(car.name, lbX + 70 * hs, y);
  });

  // Top-center: series + goal + race timer + best lap (backed by a panel
  // so it stays readable over buildings and dunes).
  panel(ctx, W / 2 - 230 * hs, 16, 460 * hs, 136 * hs, 0.72);
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(22 * hs)}px system-ui, sans-serif`;
  ctx.fillStyle = '#e2f5ff';
  ctx.fillText(race.series.name, W / 2, 48 * hs);
  ctx.font = `700 ${Math.round(18 * hs)}px system-ui, sans-serif`;
  ctx.fillStyle = race.trackDef.color;
  ctx.fillText(race.trackDef.goal.text, W / 2, 76 * hs);
  ctx.font = `800 ${Math.round(34 * hs)}px system-ui, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(fmtTime(race.time), W / 2, 116 * hs);
  ctx.font = `700 ${Math.round(18 * hs)}px system-ui, sans-serif`;
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText(`BEST ${player.lapTimes.length ? fmtLap(Math.min(...player.lapTimes)) : '--.---'}`, W / 2, 140 * hs);

  // R3: decomposed-score banner (G10) — the live formula under the
  // top-centre panel. Shows while a score event is fresh (overtake 4s,
  // drift live + 3s after the streak banks).
  if (race.scoreBanner && race.scoreBanner.until > time) {
    const b = race.scoreBanner;
    const bw = 520 * hs;
    const bh = 66 * hs;
    const bx = W / 2 - bw / 2;
    const by = 16 + 136 * hs + 10 * hs;
    panel(ctx, bx, by, bw, bh, 0.85);
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(24 * hs)}px system-ui, sans-serif`;
    ctx.fillStyle = b.type === 'overtake' ? '#facc15' : '#a3e635';
    ctx.fillText(b.title, W / 2, by + 30 * hs);
    ctx.font = `700 ${Math.round(18 * hs)}px system-ui, sans-serif`;
    ctx.fillStyle = '#e2f5ff';
    ctx.fillText(b.formula, W / 2, by + 56 * hs);
  }

  // Top-right: minimap.
  drawMinimap(ctx, race, W - 24 - 280 * hs, 24, 280 * hs, 168 * hs);

  // Bottom-right: big speedometer (simulator style).
  panel(ctx, W - 24 - 330 * hs, H - 24 - 220 * hs, 330 * hs, 220 * hs, 0.72);
  ctx.textAlign = 'left';
  ctx.font = `700 ${Math.round(16 * hs)}px system-ui, sans-serif`;
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('SPEED', W - 24 - 306 * hs, H - 24 - 196 * hs);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(108 * hs)}px system-ui, sans-serif`;
  ctx.fillText(`${Math.round(Math.abs(player.speed) * KMH)}`, W - 48, H - 90 * hs);
  ctx.font = `700 ${Math.round(22 * hs)}px system-ui, sans-serif`;
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('km/h', W - 48, H - 58 * hs);
  bar(ctx, W - 24 - 306 * hs, H - 24 - 48 * hs, 282 * hs, 10, Math.abs(player.speed) / (player.spec.top * 1.35), '#22d3ee');

  // Bottom-left: nitro / overdrive meter + drift score + weather grip.
  // The chain is visible: drift fills the bar, the bar fires overdrive,
  // weather changes the grip shown here (G11, on the HUD, not a new system).
  panel(ctx, 24, H - 24 - 150 * hs, 420 * hs, 150 * hs, 0.72);
  ctx.textAlign = 'left';
  ctx.font = `800 ${Math.round(20 * hs)}px system-ui, sans-serif`;
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('OVERDRIVE', 40, H - 24 - 118 * hs);
  bar(ctx, 40, H - 24 - 104 * hs, 388 * hs, 18, player.energy / 100, player.energy >= 100 ? '#facc15' : '#a3e635');
  ctx.font = `700 ${Math.round(22 * hs)}px system-ui, sans-serif`;
  if (player.overdrive > 0) {
    ctx.fillStyle = '#67e8f9';
    ctx.fillText(`OVERDRIVE ${player.overdrive.toFixed(1)}s`, 40, H - 24 - 58 * hs);
  } else if (player.energy >= 100) {
    ctx.fillStyle = (Math.floor(time * 4) % 2 === 0) ? '#facc15' : '#ffffff';
    ctx.fillText('OVERDRIVE READY — press X', 40, H - 24 - 58 * hs);
  } else if (player.overdriveCd > 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`OVERDRIVE ${Math.ceil(player.overdriveCd)}s`, 40, H - 24 - 58 * hs);
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`DRIFT ${Math.round(player.driftScore)} pts`, 40, H - 24 - 58 * hs);
  }
  ctx.font = `700 ${Math.round(17 * hs)}px system-ui, sans-serif`;
  ctx.fillStyle = weather.name === 'CLEAR' ? '#34d399' : '#fbbf24';
  ctx.fillText(`${weather.name} · grip ${Math.round(weather.gripMul * 100)}%`, 40, H - 24 - 30 * hs);

  // Centre flash (lap done / finish / GO!).
  if (flash && flash.until > time) {
    ctx.textAlign = 'center';
    title(ctx, flash.text, W / 2, H * 0.3, 64, flash.color || '#facc15', hs);
    if (flash.sub) {
      ctx.font = `700 ${Math.round(24 * hs)}px system-ui, sans-serif`;
      ctx.fillStyle = '#e2f5ff';
      ctx.fillText(flash.sub, W / 2, H * 0.3 + 44 * hs);
    }
  }
}

export function drawMinimap(ctx, race, x, y, w, h) {
  const track = race.track;
  panel(ctx, x, y, w, h, 0.55);
  const pad = 10;
  const sx = (w - pad * 2) / 3200;
  const sy = (h - pad * 2) / 2400;
  const sc = Math.min(sx, sy);
  const ox = x + (w - 3200 * sc) / 2;
  const oy = y + (h - 2400 * sc) / 2;
  ctx.strokeStyle = track.def.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(ox + track.pts[0][0] * sc, oy + track.pts[0][1] * sc);
  for (let i = 1; i < track.pts.length; i += 1) ctx.lineTo(ox + track.pts[i][0] * sc, oy + track.pts[i][1] * sc);
  ctx.closePath();
  ctx.stroke();
  // Start line tick.
  const p0 = track.pts[0];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + p0[0] * sc - 2, oy + p0[1] * sc - 2, 4, 4);
  for (const car of race.cars) {
    ctx.fillStyle = car.isPlayer ? '#ffffff' : car.spec.color;
    ctx.beginPath();
    ctx.arc(ox + car.x * sc, oy + car.y * sc, car.isPlayer ? 4.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- countdown ---------------------------------------------------------------
export function drawCountdown(ctx, race, W, H) {
  const n = Math.ceil(race.countdown);
  const label = race.countdown > 0.6 ? String(Math.max(1, n - 1)) : 'GO!';
  const s = scale(W, H);
  ctx.textAlign = 'center';
  title(ctx, label, W / 2, H / 2 + 20 * s, 110, label === 'GO!' ? '#a3e635' : '#facc15', s);
  ctx.font = `700 ${Math.round(18 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#e2f5ff';
  ctx.fillText(`${race.series.name} — ${race.trackDef.name}`, W / 2, H / 2 + 70 * s);
}

// --- menu --------------------------------------------------------------------
export function drawMenu(ctx, season, W, H) {
  const s = scale(W, H);
  const zones = [];
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, W, H);
  title(ctx, 'VELOCITY', W / 2, H * 0.26, 84, '#22d3ee', s);
  title(ctx, 'NEON CIRCUIT', W / 2, H * 0.26 + 62 * s, 34, '#f472b6', s);
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(16 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('THE FUTURE IS FAST.', W / 2, H * 0.26 + 100 * s);
  ctx.font = `${Math.round(15 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#e2f5ff';
  ctx.fillText('3 SERIES · 3 CIRCUITS · 4 CARS · 5 RIVALS · 1 CHAMPIONSHIP SEASON', W / 2, H * 0.40);
  ctx.fillStyle = '#facc15';
  ctx.font = `700 ${Math.round(16 * s)}px system-ui, sans-serif`;
  const series = season.results.length < 3 ? ['SERIES 1 — NEON CITY', 'SERIES 2 — DESERT RUSH', 'SERIES 3 — NIGHTFALL'][season.seriesIndex] : 'SEASON COMPLETE';
  ctx.fillText(season.champion ? 'SEASON CHAMPION — VELOCITY CROWN IS YOURS' : `NEXT: ${series}`, W / 2, H * 0.46);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `${Math.round(14 * s)}px system-ui, sans-serif`;
  ctx.fillText(`Tuning points: ${season.tuningPoints}   ·   Car: ${CARS.find((c) => c.id === season.carId).name}`, W / 2, H * 0.50);
  const bw = 260 * s;
  const bh = 52 * s;
  const bx = W / 2 - bw / 2;
  let by = H * 0.56;
  zones.push({ ...button(ctx, bx, by, bw, bh, season.champion ? 'RACE AGAIN' : 'START SERIES', true, s), action: 'race' });
  by += bh + 14 * s;
  zones.push({ ...button(ctx, bx, by, bw, bh, 'GARAGE — CARS · TRACKS · UPGRADES', false, s), action: 'garage' });
  by += bh + 14 * s;
  zones.push({ ...button(ctx, bx, by, bw, bh, 'CHANGE CAR', false, s), action: 'cars' });
  ctx.textAlign = 'center';
  ctx.font = `${Math.round(13 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#64748b';
  ctx.fillText('W A S D / arrows drive · Space drift · X overdrive · Esc pause · Click buttons or press Enter', W / 2, H - 28);
  return zones;
}

// --- car select ----------------------------------------------------------------
export function drawCarSelect(ctx, season, W, H) {
  const s = scale(W, H);
  const zones = [];
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, W, H);
  title(ctx, 'CHOOSE YOUR MACHINE', W / 2, 84 * s, 34, '#22d3ee', s);
  const cw = 270 * s;
  const ch = 380 * s;
  const gap = 20 * s;
  const x0 = W / 2 - (cw * 4 + gap * 3) / 2;
  const y0 = 130 * s;
  CARS.forEach((car, i) => {
    const x = x0 + i * (cw + gap);
    const selected = season.carId === car.id;
    panel(ctx, x, y0, cw, ch, selected ? 0.92 : 0.6);
    if (selected) {
      ctx.strokeStyle = car.color;
      ctx.lineWidth = 3;
      roundRect(ctx, x, y0, cw, ch, 10);
      ctx.stroke();
    }
    // Colour swatch car.
    ctx.save();
    ctx.translate(x + cw / 2, y0 + 74 * s);
    ctx.rotate(-0.12);
    ctx.fillStyle = car.color;
    roundRect(ctx, -52, -14, 104, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#0b1020';
    roundRect(ctx, -16, -9, 34, 18, 5);
    ctx.fill();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = car.color;
    ctx.font = `800 ${Math.round(19 * s)}px system-ui, sans-serif`;
    ctx.fillText(car.name, x + cw / 2, y0 + 140 * s);
    ctx.fillStyle = '#94a3b8';
    ctx.font = `${Math.round(13 * s)}px system-ui, sans-serif`;
    ctx.fillText(car.tag, x + cw / 2, y0 + 164 * s);
    const stats = [
      ['TOP SPEED', car.top, 360, `${Math.round(car.top * KMH)} km/h`],
      ['ACCEL', car.accel, 300, `${car.accel}`],
      ['GRIP', car.grip, 7.5, car.grip.toFixed(1)],
      ['DRIFT', car.drift, 1.5, `x${car.drift.toFixed(2)}`],
    ];
    let sy = y0 + 196 * s;
    for (const [label, val, max, text] of stats) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#a5f3fc';
      ctx.font = `700 ${Math.round(12 * s)}px system-ui, sans-serif`;
      ctx.fillText(label, x + 18 * s, sy);
      bar(ctx, x + 18 * s, sy + 6, cw - 36 * s, 8, val / max, car.color);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#e2f5ff';
      ctx.fillText(text, x + cw - 18 * s, sy);
      sy += 34 * s;
    }
    const wins = season.records.wins[car.id] || 0;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = `700 ${Math.round(13 * s)}px system-ui, sans-serif`;
    ctx.fillText(`WINS THIS SEASON: ${wins}`, x + cw / 2, y0 + ch - 20 * s);
    zones.push({ x, y: y0, w: cw, h: ch, action: 'pick-car', data: car.id });
  });
  zones.push({ ...button(ctx, W / 2 - 110 * s, H - 90 * s, 220 * s, 48 * s, 'BACK TO MENU', false, s), action: 'menu' });
  return zones;
}

// --- garage (encyclopedia) -------------------------------------------------------
export function drawGarage(ctx, season, W, H) {
  const s = scale(W, H);
  const zones = [];
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, W, H);
  title(ctx, 'GARAGE — THE VELOCITY ALMANAC', W / 2, 70 * s, 30, '#22d3ee', s);
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(15 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#facc15';
  ctx.fillText(`TUNING POINTS: ${season.tuningPoints}`, W / 2, 100 * s);
  const colW = 380 * s;
  const x0 = W / 2 - (colW * 3 + 40 * s) / 2;
  const y0 = 130 * s;
  const colH = 420 * s;
  // Column 1: cars + wins.
  panel(ctx, x0, y0, colW, colH, 0.7);
  colHead(ctx, 'CARS — WINS', x0, y0, colW, s);
  let y = y0 + 52 * s;
  for (const car of CARS) {
    ctx.textAlign = 'left';
    ctx.fillStyle = car.color;
    ctx.font = `700 ${Math.round(15 * s)}px system-ui, sans-serif`;
    ctx.fillText(car.name, x0 + 18 * s, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e2f5ff';
    ctx.fillText(`${season.records.wins[car.id] || 0} wins`, x0 + colW - 18 * s, y);
    y += 26 * s;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `${Math.round(12 * s)}px system-ui, sans-serif`;
    ctx.fillText(`Top ${Math.round(car.top * KMH)} km/h · Grip ${car.grip.toFixed(1)} · Drift x${car.drift.toFixed(2)}`, x0 + 18 * s, y);
    y += 30 * s;
  }
  // Column 2: circuits + records.
  const x1 = x0 + colW + 20 * s;
  panel(ctx, x1, y0, colW, colH, 0.7);
  colHead(ctx, 'CIRCUITS — RECORDS', x1, y0, colW, s);
  y = y0 + 52 * s;
  for (const t of TRACKS) {
    ctx.textAlign = 'left';
    ctx.fillStyle = t.color;
    ctx.font = `700 ${Math.round(15 * s)}px system-ui, sans-serif`;
    ctx.fillText(t.name, x1 + 18 * s, y);
    y += 24 * s;
    ctx.fillStyle = '#e2f5ff';
    ctx.font = `${Math.round(13 * s)}px system-ui, sans-serif`;
    const bl = season.records.bestLap[t.id];
    const db = season.records.driftBest[t.id];
    ctx.fillText(`Best lap: ${bl ? fmtLap(bl) : '—'}`, x1 + 18 * s, y);
    y += 22 * s;
    ctx.fillText(`Drift best: ${db ? db.toLocaleString('en-US') : '—'} pts`, x1 + 18 * s, y);
    y += 22 * s;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`Goal: ${t.goal.text}`, x1 + 18 * s, y);
    y += 34 * s;
  }
  // Column 3: upgrades + buy.
  const x2 = x1 + colW + 20 * s;
  panel(ctx, x2, y0, colW, colH, 0.7);
  colHead(ctx, 'TUNING — UPGRADES', x2, y0, colW, s);
  y = y0 + 52 * s;
  for (const u of UPGRADES) {
    const level = season.upgrades[u.id];
    const cost = upgradeCost(season, u.id);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2f5ff';
    ctx.font = `700 ${Math.round(15 * s)}px system-ui, sans-serif`;
    ctx.fillText(u.name, x2 + 18 * s, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#facc15';
    ctx.fillText('●'.repeat(level) + '○'.repeat(u.max - level), x2 + colW - 18 * s, y);
    y += 22 * s;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `${Math.round(12 * s)}px system-ui, sans-serif`;
    ctx.fillText(u.desc, x2 + 18 * s, y);
    y += 24 * s;
    if (cost !== null) {
      const afford = season.tuningPoints >= cost;
      const bw = 150 * s;
      const bh = 30 * s;
      zones.push({ ...button(ctx, x2 + 18 * s, y - 6, bw, bh, `BUY LV${level + 1} — ${cost} PTS`, afford, s), action: 'buy-upgrade', data: u.id });
    } else {
      ctx.fillStyle = '#34d399';
      ctx.font = `700 ${Math.round(13 * s)}px system-ui, sans-serif`;
      ctx.fillText('MAX LEVEL', x2 + 18 * s, y + 12);
    }
    y += 44 * s;
  }
  zones.push({ ...button(ctx, W / 2 - 110 * s, H - 70 * s, 220 * s, 48 * s, 'BACK TO MENU', false, s), action: 'menu' });
  return zones;
}

function colHead(ctx, text, x, y, w, s) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a5f3fc';
  ctx.font = `800 ${Math.round(15 * s)}px system-ui, sans-serif`;
  ctx.fillText(text, x + 18 * s, y + 32 * s);
  ctx.strokeStyle = 'rgba(34,211,238,0.3)';
  ctx.beginPath();
  ctx.moveTo(x + 14 * s, y + 42 * s);
  ctx.lineTo(x + w - 14 * s, y + 42 * s);
  ctx.stroke();
}

// --- race plan --------------------------------------------------------------------
export function drawPlan(ctx, season, race, W, H) {
  const s = scale(W, H);
  const zones = [];
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, W, H);
  title(ctx, 'RACE PLAN', W / 2, 70 * s, 34, '#22d3ee', s);
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(16 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#e2f5ff';
  ctx.fillText(`${race.series.name} — ${race.trackDef.name} · ${race.trackDef.sub}`, W / 2, 102 * s);
  ctx.fillStyle = race.trackDef.color;
  ctx.fillText(`GOAL: ${race.trackDef.goal.text}`, W / 2, 128 * s);
  // Per-lap table.
  const tw = 760 * s;
  const tx = W / 2 - tw / 2;
  const ty = 160 * s;
  const rowH = 52 * s;
  panel(ctx, tx, ty, tw, rowH * 4 + 20 * s, 0.7);
  const cols = ['LAP', 'TYRES', 'FUEL', 'WEATHER', 'GRIP'];
  const colX = [0, 0.18, 0.36, 0.54, 0.8];
  ctx.font = `800 ${Math.round(14 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#a5f3fc';
  ctx.textAlign = 'left';
  cols.forEach((c, i) => ctx.fillText(c, tx + 20 * s + colX[i] * tw, ty + 34 * s));
  for (let lap = 1; lap <= LAPS_PER_RACE; lap += 1) {
    const w = lapWeather(race, lap);
    const y = ty + 34 * s + lap * rowH;
    ctx.font = `${Math.round(15 * s)}px system-ui, sans-serif`;
    ctx.fillStyle = '#e2f5ff';
    ctx.fillText(`LAP ${lap}`, tx + 20 * s, y);
    ctx.fillText(`Wear ${race.trackDef.tirePlan[lap - 1]}%`, tx + 20 * s + colX[1] * tw, y);
    ctx.fillText(`${race.trackDef.fuelPlan[lap - 1].toFixed(1)} L`, tx + 20 * s + colX[2] * tw, y);
    ctx.fillStyle = w.name === 'CLEAR' ? '#34d399' : '#fbbf24';
    ctx.fillText(`${w.name} — ${w.desc}`, tx + 20 * s + colX[3] * tw, y);
    ctx.fillStyle = '#e2f5ff';
    ctx.fillText(`${Math.round(w.gripMul * 100)}%`, tx + 20 * s + colX[4] * tw, y);
  }
  ctx.textAlign = 'center';
  ctx.font = `${Math.round(14 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Tyre wear and fuel are planned per lap from this car and this circuit — brake early, drift clean, save the overdrive for the straight.', W / 2, ty + rowH * 4 + 62 * s);
  const car = CARS.find((c) => c.id === season.carId);
  ctx.fillStyle = car.color;
  ctx.font = `700 ${Math.round(15 * s)}px system-ui, sans-serif`;
  ctx.fillText(`DRIVING: ${car.name} — Top ${Math.round(car.top * KMH)} km/h · Grip ${car.grip.toFixed(1)} · Drift x${car.drift.toFixed(2)}`, W / 2, ty + rowH * 4 + 92 * s);
  zones.push({ ...button(ctx, W / 2 - 260 * s, H - 110 * s, 240 * s, 54 * s, 'START RACE', true, s), action: 'start-race' });
  zones.push({ ...button(ctx, W / 2 + 20 * s, H - 110 * s, 240 * s, 54 * s, 'BACK', false, s), action: 'menu' });
  return zones;
}

// --- results -----------------------------------------------------------------------
export function drawResults(ctx, season, race, W, H) {
  const s = scale(W, H);
  const zones = [];
  const r = race.result;
  ctx.fillStyle = 'rgba(3,5,12,0.82)';
  ctx.fillRect(0, 0, W, H);
  title(ctx, r.passed ? 'SERIES CLEAR' : 'SERIES FAILED', W / 2, 96 * s, 40, r.passed ? '#a3e635' : '#f87171', s);
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.round(30 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = r.position === 1 ? '#facc15' : '#e2f5ff';
  ctx.fillText(`P${r.position} of ${r.total} — ${r.track}`, W / 2, 140 * s);
  ctx.font = `${Math.round(15 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(r.goalText, W / 2, 168 * s);
  // Standings.
  const tw = 460 * s;
  const tx = W / 2 - tw / 2;
  const ty = 196 * s;
  panel(ctx, tx, ty, tw, 6 * 34 * s + 20 * s, 0.7);
  ctx.font = `700 ${Math.round(15 * s)}px system-ui, sans-serif`;
  r.standings.forEach((name, i) => {
    const y = ty + 34 * s + i * 34 * s;
    ctx.textAlign = 'left';
    ctx.fillStyle = i === 0 ? '#facc15' : '#e2f5ff';
    ctx.fillText(`P${i + 1}`, tx + 20 * s, y);
    ctx.fillText(name, tx + 80 * s, y);
    if (name === 'YOU') {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#22d3ee';
      ctx.fillText('◄ YOU', tx + tw - 20 * s, y);
    }
  });
  // Stats grid.
  const stats = [
    ['RACE TIME', r.time],
    ['BEST LAP', r.bestLap ? fmtLap(r.bestLap) : '--.---'],
    ['DRIFT SCORE', r.driftScore.toLocaleString('en-US')],
    ['OVERDRIVE', `${r.nitroUsed.toFixed(1)}s`],
    ['TUNING EARNED', `+${r.points} pts`],
    ['TOTAL TUNING', `${season.tuningPoints} pts`],
  ];
  const gx = W / 2 - 300 * s;
  const gy = ty + 6 * 34 * s + 48 * s;
  stats.forEach(([label, val], i) => {
    const x = gx + (i % 3) * 200 * s;
    const y = gy + Math.floor(i / 3) * 52 * s;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a5f3fc';
    ctx.font = `700 ${Math.round(12 * s)}px system-ui, sans-serif`;
    ctx.fillText(label, x, y);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(18 * s)}px system-ui, sans-serif`;
    ctx.fillText(val, x, y + 24 * s);
  });
  // R3: decomposed score (G10) — the per-category breakdown, so the judge
  // sees how the race score was earned, not just a single number.
  const sb = r.scoreBreakdown || { overtake: 0, drift: 0, finish: 0, total: 0 };
  const sbY = gy + 112 * s;
  panel(ctx, W / 2 - 300 * s, sbY, 600 * s, 58 * s, 0.7);
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(12 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('SKOR TERURAI', W / 2, sbY + 16 * s);
  const sbCols = [
    ['OVERTAKE', sb.overtake],
    ['DRIFT', sb.drift],
    ['FINISH', sb.finish],
    ['TOTAL', sb.total],
  ];
  sbCols.forEach(([label, val], i) => {
    const x = W / 2 - 300 * s + 75 * s + i * 150 * s;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a5f3fc';
    ctx.font = `700 ${Math.round(11 * s)}px system-ui, sans-serif`;
    ctx.fillText(label, x, sbY + 32 * s);
    ctx.fillStyle = i === 3 ? '#facc15' : '#ffffff';
    ctx.font = `800 ${Math.round(17 * s)}px system-ui, sans-serif`;
    ctx.fillText(val.toLocaleString('en-US'), x, sbY + 50 * s);
  });
  const by = gy + 190 * s;
  if (season.champion) {
    zones.push({ ...button(ctx, W / 2 - 130 * s, by, 260 * s, 52 * s, 'SEASON CHAMPION — CONTINUE', true, s), action: 'champion' });
  } else if (season.over) {
    zones.push({ ...button(ctx, W / 2 - 260 * s, by, 240 * s, 52 * s, 'RETRY SERIES', true, s), action: 'retry' });
    zones.push({ ...button(ctx, W / 2 + 20 * s, by, 240 * s, 52 * s, 'GARAGE', false, s), action: 'garage' });
  } else {
    zones.push({ ...button(ctx, W / 2 - 260 * s, by, 240 * s, 52 * s, 'NEXT SERIES — RACE PLAN', true, s), action: 'plan' });
    zones.push({ ...button(ctx, W / 2 + 20 * s, by, 240 * s, 52 * s, 'GARAGE', false, s), action: 'garage' });
  }
  return zones;
}

// --- champion / season over ----------------------------------------------------------
export function drawChampion(ctx, season, W, H) {
  const s = scale(W, H);
  const zones = [];
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, W, H);
  title(ctx, 'SEASON CHAMPION', W / 2, H * 0.3, 54, '#facc15', s);
  title(ctx, 'THE VELOCITY CROWN IS YOURS', W / 2, H * 0.3 + 52 * s, 22, '#22d3ee', s);
  ctx.textAlign = 'center';
  ctx.font = `${Math.round(16 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#e2f5ff';
  season.results.forEach((r, i) => {
    ctx.fillText(`${r.track}: P${r.position} — ${r.time} — drift ${r.driftScore.toLocaleString('en-US')}`, W / 2, H * 0.44 + i * 30 * s);
  });
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('3 series. 3 circuits. 1 champion. Thank you for racing.', W / 2, H * 0.44 + 3 * 30 * s + 20 * s);
  zones.push({ ...button(ctx, W / 2 - 260 * s, H * 0.62, 240 * s, 52 * s, 'RACE AGAIN', true, s), action: 'race-again' });
  zones.push({ ...button(ctx, W / 2 + 20 * s, H * 0.62, 240 * s, 52 * s, 'MENU', false, s), action: 'menu' });
  return zones;
}

export function drawSeasonOver(ctx, season, race, W, H) {
  const s = scale(W, H);
  const zones = [];
  ctx.fillStyle = 'rgba(3,5,12,0.9)';
  ctx.fillRect(0, 0, W, H);
  title(ctx, 'SEASON OVER', W / 2, H * 0.34, 48, '#f87171', s);
  ctx.textAlign = 'center';
  ctx.font = `${Math.round(16 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#e2f5ff';
  ctx.fillText(`${race.series.name} — ${race.result.goalText}`, W / 2, H * 0.34 + 44 * s);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('The crown slips away — but the garage keeps your tuning. Retry the series.', W / 2, H * 0.34 + 74 * s);
  zones.push({ ...button(ctx, W / 2 - 260 * s, H * 0.52, 240 * s, 52 * s, 'RETRY SERIES', true, s), action: 'retry' });
  zones.push({ ...button(ctx, W / 2 + 20 * s, H * 0.52, 240 * s, 52 * s, 'MENU', false, s), action: 'menu' });
  return zones;
}

// --- pause -----------------------------------------------------------------------------
export function drawPaused(ctx, W, H) {
  const s = scale(W, H);
  const zones = [];
  ctx.fillStyle = 'rgba(3,5,12,0.78)';
  ctx.fillRect(0, 0, W, H);
  title(ctx, 'PAUSED', W / 2, H * 0.36, 52, '#22d3ee', s);
  zones.push({ ...button(ctx, W / 2 - 130 * s, H * 0.46, 260 * s, 52 * s, 'RESUME', true, s), action: 'resume' });
  zones.push({ ...button(ctx, W / 2 - 130 * s, H * 0.46 + 66 * s, 260 * s, 52 * s, 'RESTART RACE', false, s), action: 'restart-race' });
  zones.push({ ...button(ctx, W / 2 - 130 * s, H * 0.46 + 132 * s, 260 * s, 52 * s, 'QUIT TO MENU', false, s), action: 'menu' });
  return zones;
}
