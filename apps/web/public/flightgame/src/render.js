// Frame composition for the flight view and the instrument panel style HUD: airspeed, compass
// ribbon, score/rings/lanterns/fuel/hull, altimeter, objective bar, toasts and the landing guide.

import { VIEW, PHYS, FONT } from './config.js';
import { clamp, rgba, mixHex, roundRect, spacedText, measureSpaced, headingDeg, wrapAngle, TAU, pad, formatScore, deg } from './util.js';
import { makeCamera, project } from './camera.js';
import { drawSky, drawSea } from './paint-terrain.js';
import { drawWorld } from './paint-world.js';
import { drawPlayerCraft, drawCraftShadow, drawCraftTrails } from './paint-craft.js';

// Chữ trên canvas điện thoại bị thu nhỏ theo khung, nên phóng riêng phần chữ quanh một điểm.
function zoomAt(ctx, x, y, k) {
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-x, -y);
}

export function drawVignette(ctx, th) {
  const g = ctx.createRadialGradient(VIEW.cx, VIEW.cy - 20, 230, VIEW.cx, VIEW.cy, 780);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.62, 'rgba(0,0,0,0)');
  g.addColorStop(1, th.vignette);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

// Draws sky, sea, world, craft and effects into the current 1280x800 stage. Returns the camera.
export function drawFlightScene(ctx, flight, world, t, opts = {}) {
  const th = world.theme;
  const cam = makeCamera(flight, opts.cam);
  ctx.save();
  if (flight.shake > 0.01 && !opts.noShake) {
    ctx.translate(Math.sin(t * 67) * flight.shake * 13, Math.cos(t * 83) * flight.shake * 9);
  }
  drawSky(ctx, cam, world, t);
  drawSea(ctx, cam, world, t);
  drawCraftShadow(ctx, cam, flight);
  drawWorld(ctx, cam, world, flight, t);
  drawCraftTrails(ctx, cam, flight, t);
  if (flight.boostOn && !opts.noCraft) drawSpeedLines(ctx, flight, th, t);
  if (!opts.noCraft) drawPlayerCraft(ctx, flight, t, opts.craft);
  ctx.restore();
  if (!opts.noVignette) drawVignette(ctx, th);
  return cam;
}

function drawSpeedLines(ctx, flight, th, t) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + (i % 2) * 0.12;
    const phase = (t * 3.4 + i * 0.61) % 1;
    const r0 = 310 + phase * 320;
    const r1 = r0 + 60 + (i % 3) * 30;
    const x0 = VIEW.cx + Math.cos(a) * r0 * 1.12;
    const y0 = VIEW.cy + 30 + Math.sin(a) * r0 * 0.78;
    const x1 = VIEW.cx + Math.cos(a) * r1 * 1.12;
    const y1 = VIEW.cy + 30 + Math.sin(a) * r1 * 0.78;
    ctx.strokeStyle = rgba(th.hudCream, 0.16 * Math.sin(phase * Math.PI));
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ HUD primitives

function glass(ctx, x, y, w, h, th, r = 16, strong = false) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = strong ? th.hudPanelDeep : th.hudPanel;
  ctx.fill();
  ctx.strokeStyle = th.hudStroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  const g = ctx.createLinearGradient(0, y, 0, y + h * 0.6);
  g.addColorStop(0, 'rgba(255,255,255,0.075)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, r - 1);
  ctx.fillStyle = g;
  ctx.fill();
}

function label(ctx, text, x, y, color, size = 11, spacing = 1.8, align = 'left') {
  ctx.font = `700 ${size}px ${FONT.sans}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  if (align === 'left') {
    spacedText(ctx, text, x, y, spacing);
  } else if (align === 'right') {
    const w = measureSpaced(ctx, text, spacing);
    spacedText(ctx, text, x - w, y, spacing);
  } else {
    const w = measureSpaced(ctx, text, spacing);
    spacedText(ctx, text, x - w / 2, y, spacing);
  }
}

// ------------------------------------------------------------------ HUD

export function drawHud(ctx, flight, world, t, ui) {
  const th = world.theme;
  const tt = t + flight.time * 0; // HUD animations use scene time
  const hdg = headingDeg(flight.heading);
  const ringsTotal = world.rings.length;
  const onFinal = flight.ringIndex >= ringsTotal;
  const rwy = world.runway;
  const target = onFinal ? { x: rwy.x, y: rwy.y, z: rwy.z0 } : world.rings[flight.ringIndex];
  const bearing = Math.atan2(target.x - flight.x, target.z - flight.z);
  const dist = Math.round(Math.hypot(target.x - flight.x, target.y - flight.y, target.z - flight.z));

  // Soft scrims so the instruments read over any sky.
  const topG = ctx.createLinearGradient(0, 0, 0, 170);
  topG.addColorStop(0, 'rgba(6,8,26,0.44)');
  topG.addColorStop(1, 'rgba(6,8,26,0)');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, VIEW.w, 170);
  const botG = ctx.createLinearGradient(0, 630, 0, VIEW.h);
  botG.addColorStop(0, 'rgba(6,8,26,0)');
  botG.addColorStop(1, 'rgba(6,8,26,0.5)');
  ctx.fillStyle = botG;
  ctx.fillRect(0, 630, VIEW.w, 170);

  const landed = flight.state === 'rollout' || flight.state === 'finished';
  drawCompassRibbon(ctx, flight, th, tt, hdg, target, onFinal, bearing);
  if (!ui.compact) {
    drawAirspeed(ctx, flight, world, th, tt);
    drawStatusPanel(ctx, flight, world, th, tt, ringsTotal);
    drawAltimeter(ctx, flight, world, th, tt, hdg);
    drawObjectiveBar(ctx, flight, world, th, tt, onFinal, target, dist, bearing, landed);
    drawTopButtons(ctx, th, ui, tt);
  }
  ctx.save();
  if (ui.compact) zoomAt(ctx, VIEW.cx, 126, 1.4);
  drawToasts(ctx, flight, th, tt);
  ctx.restore();
  if (!landed) drawGuideArrow(ctx, flight, th, target, onFinal, bearing, ui);
  if (onFinal && !landed) drawFinalGuide(ctx, flight, world, th, tt, ui);

  // Boresight + subtle centre ticks.
  ctx.strokeStyle = rgba(th.hudCream, 0.4);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(VIEW.cx, 392, 7, 0, TAU);
  ctx.moveTo(VIEW.cx - 26, 392);
  ctx.lineTo(VIEW.cx - 12, 392);
  ctx.moveTo(VIEW.cx + 12, 392);
  ctx.lineTo(VIEW.cx + 26, 392);
  ctx.stroke();

  // Fuel-low and impact tinting.
  if (flight.flash > 0.01) {
    ctx.fillStyle = `rgba(255,84,80,${clamp(flight.flash, 0, 0.7) * 0.4})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (flight.fuel < 20 && !flight.engineOut) {
    const pulse = 0.18 + 0.14 * Math.sin(t * 6);
    ctx.strokeStyle = rgba(th.hudCoral, pulse);
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, VIEW.w - 6, VIEW.h - 6);
  }
  if (flight.engineOut) {
    ctx.fillStyle = `rgba(255,120,100,${0.12 + 0.06 * Math.sin(t * 8)})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}

function drawAirspeed(ctx, flight, world, th) {
  const x = 24;
  const y = 22;
  const w = 222;
  const h = 112;
  glass(ctx, x, y, w, h, th);
  label(ctx, 'TỐC ĐỘ', x + 18, y + 26, rgba(th.hudGold, 0.95), 11, 1.9);
  const kt = Math.round(flight.speed * 1.94384);
  ctx.font = `700 46px ${FONT.mono}`;
  ctx.fillStyle = th.hudCream;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(pad(kt, 3), x + 16, y + 78);
  ctx.font = `700 13px ${FONT.sans}`;
  ctx.fillStyle = rgba(th.hudCream, 0.62);
  ctx.fillText('KT', x + 122, y + 66);

  // Mode chips to the right of the readout.
  const chips = [];
  if (flight.boostOn) chips.push({ text: 'TĂNG TỐC', col: th.hudGold });
  else if (flight.brakeOn) chips.push({ text: 'GIẢM TỐC', col: th.hudTeal });
  else chips.push({ text: 'BAY ĐỀU', col: th.hudDim });
  if (flight.engineOut) chips.push({ text: 'HẾT XĂNG', col: th.hudCoral });
  chips.forEach((c, i) => {
    ctx.font = `700 10px ${FONT.sans}`;
    const tw = measureSpaced(ctx, c.text, 1.4) + 14;
    const cx = x + w - 14 - tw;
    const cy = y + 16 + i * 20;
    roundRect(ctx, cx, cy, tw, 16, 8);
    ctx.fillStyle = rgba(c.col.startsWith('#') ? c.col : th.hudGold, 0.16);
    ctx.fill();
    ctx.strokeStyle = rgba(c.col.startsWith('#') ? c.col : th.hudGold, 0.5);
    ctx.lineWidth = 1;
    ctx.stroke();
    label(ctx, c.text, cx + 7, cy + 12, c.col, 10, 1.4);
  });

  // Speed tape.
  const bx = x + 18;
  const by = y + 92;
  const bw = w - 36;
  const maxKt = 310;
  roundRect(ctx, bx, by, bw, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.fill();
  // Glide/landing band.
  const landKt = PHYS.landingMaxSpeed * 1.94384;
  roundRect(ctx, bx, by, (bw * landKt) / maxKt, 8, 4);
  ctx.fillStyle = rgba(th.hudTeal, 0.42);
  ctx.fill();
  // Cruise and boost notches.
  for (const [ktv, col, hh] of [[PHYS.cruiseSpeed * 1.94384, th.hudGold, 14], [PHYS.boostSpeed * 1.94384, th.hudCoral, 14]]) {
    const nx = bx + (bw * clamp(ktv, 0, maxKt)) / maxKt;
    ctx.fillStyle = rgba(col, 0.8);
    ctx.fillRect(nx - 1, by - 3, 2, hh - 2);
  }
  const mx = bx + (bw * clamp(kt, 0, maxKt)) / maxKt;
  ctx.fillStyle = th.hudCream;
  ctx.beginPath();
  ctx.moveTo(mx, by - 12);
  ctx.lineTo(mx - 6, by - 20);
  ctx.lineTo(mx + 6, by - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(mx - 1.2, by - 12, 2.4, 26);
  label(ctx, 'VÙNG CHẬM', bx + 2, by + 26, rgba(th.hudTeal, 0.75), 9, 1.2);
  label(ctx, '153', bx + (bw * landKt) / maxKt - 12, by + 26, rgba(th.hudTeal, 0.75), 9, 0.8, 'right');
  label(ctx, 'KT', bx + bw, by + 26, rgba(th.hudCream, 0.4), 9, 1.2, 'right');
}

function drawCompassRibbon(ctx, flight, th, t, hdg, target, onFinal, bearing) {
  const x = 420;
  const y = 22;
  const w = 440;
  const h = 86;
  glass(ctx, x, y, w, h, th);
  const cx = x + w / 2;
  const ppd = 4.2;
  const half = 46;
  ctx.save();
  // Clip tape ticks to the ribbon.
  roundRect(ctx, x + 10, y + 6, w - 20, 52, 10);
  ctx.clip();
  const start = Math.floor((hdg - half) / 5) * 5;
  for (let d = start; d <= hdg + half; d += 5) {
    const px = cx + (d - hdg) * ppd;
    const a = clamp(1 - Math.abs(d - hdg) / 50, 0, 1);
    if (d % 90 === 0 || d % 45 === 0 && d % 90 !== 0) {
      // cardinal / intercardinal handled below by label
    }
    const dd = ((d % 360) + 360) % 360;
    const card = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[dd];
    if (card) {
      ctx.strokeStyle = rgba(th.hudGold, 0.85 * a);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, y + 16);
      ctx.lineTo(px, y + 32);
      ctx.stroke();
      ctx.font = `700 ${card.length > 1 ? 12 : 14}px ${FONT.sans}`;
      ctx.fillStyle = rgba(th.hudCream, 0.95 * a);
      ctx.textAlign = 'center';
      ctx.fillText(card, px, y + 48);
    } else if (d % 10 === 0) {
      ctx.strokeStyle = rgba(th.hudCream, 0.42 * a);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, y + 22);
      ctx.lineTo(px, y + 32);
      ctx.stroke();
      if (d % 30 === 0) {
        ctx.font = `600 10px ${FONT.mono}`;
        ctx.fillStyle = rgba(th.hudCream, 0.55 * a);
        ctx.textAlign = 'center';
        ctx.fillText(pad(Math.round(dd / 10) * 10 % 360, 2), px, y + 47);
      }
    } else {
      ctx.strokeStyle = rgba(th.hudCream, 0.24 * a);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, y + 25);
      ctx.lineTo(px, y + 31);
      ctx.stroke();
    }
  }
  ctx.restore();
  // Centre bug.
  ctx.fillStyle = th.hudGold;
  ctx.beginPath();
  ctx.moveTo(cx, y + 53);
  ctx.lineTo(cx - 6, y + 42);
  ctx.lineTo(cx + 6, y + 42);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 0.8, y + 52, 1.6, 12);

  // Target marker on the tape.
  let diff = deg(wrapAngle(bearing - flight.heading));
  diff = ((diff + 540) % 360) - 180;
  const clamped = clamp(diff, -half + 3, half - 3);
  const tx = cx + clamped * ppd;
  ctx.fillStyle = onFinal ? th.hudTeal : th.ringGlow || th.hudGold;
  ctx.save();
  ctx.translate(tx, y + 18);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();
  ctx.font = `700 9px ${FONT.sans}`;
  ctx.fillStyle = onFinal ? th.hudTeal : th.hudGold;
  ctx.textAlign = 'center';
  ctx.fillText(onFinal ? 'RW' : `R${flight.ringIndex + 1}`, tx, y + 10.5);

  // Digital heading pill under the ribbon.
  roundRect(ctx, cx - 46, y + h - 15, 92, 26, 13);
  ctx.fillStyle = th.hudPanelDeep;
  ctx.fill();
  ctx.strokeStyle = th.hudStroke;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = `700 15px ${FONT.mono}`;
  ctx.fillStyle = th.hudCream;
  ctx.textAlign = 'center';
  ctx.fillText(`HƯỚNG ${pad(Math.round(hdg) % 360, 3)}°`, cx, y + h + 3);
  ctx.textAlign = 'left';
}

function drawStatusPanel(ctx, flight, world, th, t, ringsTotal) {
  const x = 1030;
  const y = 22;
  const w = 226;
  const h = 204;
  glass(ctx, x, y, w, h, th);
  label(ctx, 'ĐIỂM', x + 18, y + 26, rgba(th.hudGold, 0.95), 11, 1.9);
  ctx.font = `700 32px ${FONT.mono}`;
  ctx.fillStyle = th.hudCream;
  ctx.textAlign = 'right';
  ctx.fillText(formatScore(flight.score), x + w - 16, y + 58);
  ctx.textAlign = 'left';
  ctx.strokeStyle = rgba(th.hudCream, 0.12);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 70);
  ctx.lineTo(x + w - 16, y + 70);
  ctx.stroke();

  // Rings row.
  label(ctx, 'VÒNG', x + 18, y + 94, rgba(th.hudCream, 0.72), 10, 1.6);
  const rp = 9.5;
  const rStep = 17;
  const rStart = x + w - 16 - (ringsTotal - 1) * rStep;
  for (let i = 0; i < ringsTotal; i++) {
    const px = rStart + i * rStep;
    const py = y + 90;
    const passed = i < flight.ringsPassed;
    const active = i === flight.ringIndex;
    ctx.beginPath();
    ctx.arc(px, py, rp * 0.62, 0, TAU);
    if (passed) {
      ctx.fillStyle = th.hudGold;
      ctx.fill();
      ctx.strokeStyle = rgba(th.hudCream, 0.8);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (active) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 4.2);
      ctx.strokeStyle = rgba(th.hudGold, 0.65 + 0.35 * pulse);
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = rgba(th.hudGold, 0.25 * pulse);
      ctx.fill();
    } else {
      ctx.strokeStyle = rgba(th.hudCream, 0.3);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // Lanterns row.
  label(ctx, 'ĐÈN', x + 18, y + 118, rgba(th.hudCream, 0.72), 10, 1.6);
  const total = world.lanterns.length;
  const step = Math.min(15, 120 / Math.max(1, total));
  const lStart = x + w - 16 - (total - 1) * step;
  for (let i = 0; i < total; i++) {
    const px = lStart + i * step;
    const py = y + 114;
    const got = world.lanterns[i].taken;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.PI / 4);
    if (got) {
      ctx.fillStyle = th.hudGold;
      ctx.fillRect(-4.2, -4.2, 8.4, 8.4);
    } else {
      ctx.strokeStyle = rgba(th.hudCream, 0.32);
      ctx.lineWidth = 1.3;
      ctx.strokeRect(-3.8, -3.8, 7.6, 7.6);
    }
    ctx.restore();
  }

  // Fuel bar.
  label(ctx, 'XĂNG', x + 18, y + 146, rgba(th.hudCream, 0.72), 10, 1.6);
  const fbX = x + 76;
  const fbY = y + 137;
  const fbW = w - 76 - 16;
  roundRect(ctx, fbX, fbY, fbW, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  const frac = clamp(flight.fuel / flight.maxFuel, 0, 1);
  const low = frac < 0.26;
  const fuelCol = flight.engineOut ? th.hudCoral : low ? mixHex(th.hudCoral, '#ffb36a', 0.5 + 0.5 * Math.sin(t * 6)) : th.hudGold;
  if (frac > 0.01) {
    roundRect(ctx, fbX, fbY, Math.max(8, fbW * frac), 10, 5);
    ctx.fillStyle = fuelCol;
    ctx.fill();
  }
  ctx.font = `700 10px ${FONT.mono}`;
  ctx.fillStyle = rgba(th.hudCream, 0.82);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(frac * 100)}%`, x + w - 16, y + 162);
  ctx.textAlign = 'left';

  // Hull pips.
  label(ctx, 'THÂN', x + 18, y + 186, rgba(th.hudCream, 0.72), 10, 1.6);
  for (let i = 0; i < PHYS.maxHull; i++) {
    const px = x + 82 + i * 28;
    const py = y + 180;
    const alive = i < flight.hull;
    drawHullPip(ctx, px, py, alive, th);
  }
  if (flight.hull < PHYS.maxHull) {
    ctx.font = `700 10px ${FONT.mono}`;
    ctx.fillStyle = rgba(th.hudCoral, 0.9);
    ctx.textAlign = 'right';
    ctx.fillText(`-${PHYS.maxHull - flight.hull}`, x + w - 16, y + 185);
    ctx.textAlign = 'left';
  }
}

function drawHullPip(ctx, x, y, alive, th) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-12, -1, -9, -9, 0, -3.5);
  ctx.bezierCurveTo(9, -9, 12, -1, 0, 8);
  ctx.closePath();
  if (alive) {
    ctx.fillStyle = th.hudGold;
    ctx.fill();
    ctx.strokeStyle = rgba(th.hudCream, 0.75);
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else {
    ctx.strokeStyle = rgba(th.hudCream, 0.3);
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.restore();
}

function drawAltimeter(ctx, flight, world, th, t, hdg) {
  const x = 24;
  const y = 684;
  const w = 222;
  const h = 94;
  glass(ctx, x, y, w, h, th);
  label(ctx, 'ĐỘ CAO', x + 18, y + 26, rgba(th.hudGold, 0.95), 11, 1.9);
  const ft = Math.round(flight.y * 3.28084);
  ctx.font = `700 38px ${FONT.mono}`;
  ctx.fillStyle = th.hudCream;
  ctx.fillText(pad(ft, 4), x + 16, y + 72);
  ctx.font = `700 12px ${FONT.sans}`;
  ctx.fillStyle = rgba(th.hudCream, 0.6);
  ctx.fillText('FT', x + 118, y + 62);
  // Vertical speed.
  const vs = flight.vy;
  const arrow = vs > 0.6 ? '▲' : vs < -0.6 ? '▼' : '•';
  ctx.font = `700 13px ${FONT.mono}`;
  ctx.fillStyle = vs > 0.6 ? th.hudTeal : vs < -0.6 ? th.hudCoral : th.hudDim;
  ctx.textAlign = 'right';
  ctx.fillText(`${arrow} ${Math.abs(vs).toFixed(1)}`, x + w - 16, y + 56);
  ctx.textAlign = 'left';
  ctx.font = `600 9px ${FONT.sans}`;
  ctx.fillStyle = rgba(th.hudCream, 0.45);
  ctx.textAlign = 'right';
  ctx.fillText('M/S DỌC', x + w - 16, y + 70);
  ctx.textAlign = 'left';
  // Altitude ribbon across the bottom.
  const bx = x + 18;
  const by = y + 82;
  const bw = w - 36;
  roundRect(ctx, bx, by - 4, bw, 5, 2.5);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  const fx = bx + bw * clamp(flight.y / 180, 0, 1);
  ctx.fillStyle = th.hudGold;
  ctx.fillRect(fx - 1.5, by - 8, 3, 13);
  label(ctx, 'BIỂN', bx, by + 12, rgba(th.hudCream, 0.4), 8, 1.2);
  label(ctx, '600', bx + bw, by + 12, rgba(th.hudCream, 0.4), 8, 1.2, 'right');
  void hdg;
}

function drawObjectiveBar(ctx, flight, world, th, t, onFinal, target, dist, bearing, landed) {
  const x = 344;
  const y = 700;
  const w = 592;
  const h = 78;
  glass(ctx, x, y, w, h, th, 18);
  const diff = ((deg(wrapAngle(bearing - flight.heading)) + 540) % 360) - 180;
  let title;
  let sub;
  if (landed) {
    title = 'ĐÃ CHẠM ĐẤT';
    sub = `ĐANG GIẢM TỐC ${Math.round(flight.speed * 1.94384)} KT`;
  } else if (onFinal) {
    const aligned = Math.abs(flight.x - world.runway.x) < 26 && Math.abs(diff) < 26;
    const slow = flight.speed <= PHYS.landingMaxSpeed;
    title = `ĐƯỜNG BĂNG ${world.runway.name}`;
    if (!slow) sub = `${dist} M · QUÁ NHANH · GIẢM TỐC`;
    else if (!aligned) sub = `${dist} M · CĂN THẲNG ĐƯỜNG BĂNG`;
    else sub = `${dist} M · HẠ XUỐNG NHẸ`;
  } else {
    title = `VÒNG ${flight.ringIndex + 1}/${world.rings.length}`;
    sub = `${dist} M · XUYÊN VÒNG VÀNG`;
  }
  // Objective line.
  ctx.save();
  ctx.translate(x + 24, y + 25);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = onFinal ? th.hudTeal : th.hudGold;
  ctx.fillRect(-5, -5, 10, 10);
  ctx.restore();
  label(ctx, title, x + 40, y + 30, th.hudCream, 13, 1.7);
  ctx.font = `700 13px ${FONT.mono}`;
  ctx.fillStyle = onFinal ? (flight.speed <= PHYS.landingMaxSpeed ? th.hudTeal : th.hudCoral) : rgba(th.hudGold, 0.92);
  ctx.textAlign = 'right';
  ctx.fillText(sub, x + w - 22, y + 30);
  ctx.textAlign = 'left';

  // Throttle bar.
  label(ctx, 'GA', x + 24, y + 59, rgba(th.hudCream, 0.55), 10, 1.5);
  const tbX = x + 62;
  const tbY = y + 49;
  const segs = 12;
  const segW = 12;
  const segGap = 3;
  const thr = flight.engineOut ? 0 : flight.boostOn ? 1 : flight.brakeOn ? 0.28 : clamp(0.5 + (flight.speed - PHYS.cruiseSpeed) / 110, 0.2, 0.86);
  for (let i = 0; i < segs; i++) {
    const on = i / segs < thr;
    roundRect(ctx, tbX + i * (segW + segGap), tbY, segW, 12, 3);
    ctx.fillStyle = on ? (flight.boostOn ? th.hudGold : th.hudTeal) : 'rgba(255,255,255,0.12)';
    ctx.fill();
  }
  ctx.font = `700 12px ${FONT.mono}`;
  ctx.fillStyle = rgba(th.hudCream, 0.85);
  ctx.fillText(`${Math.round(thr * 100)}%`, tbX + segs * (segW + segGap) + 4, tbY + 11);

  // Controls legend on the right.
  ctx.textAlign = 'right';
  label(ctx, 'SPACE TĂNG · Z GIẢM · ↑↓ ĐỘ CAO', x + w - 22, y + 60, rgba(th.hudCream, 0.62), 10, 1.3, 'right');
  ctx.textAlign = 'left';
  // Corner hint.
  label(ctx, 'P DỪNG · M ÂM THANH · R BAY LẠI', 1256, 794, rgba(th.hudCream, 0.5), 10, 1.4, 'right');
}

function drawTopButtons(ctx, th, ui) {
  const defs = [
    { id: 'pause', x: 976, y: 22, icon: 'pause' },
    { id: 'mute', x: 926, y: 22, icon: 'mute' },
  ];
  for (const b of defs) {
    const hover = ui && ui.hoverId === b.id;
    roundRect(ctx, b.x, b.y, 42, 42, 13);
    ctx.fillStyle = hover ? rgba(th.hudGold, 0.24) : th.hudPanel;
    ctx.fill();
    ctx.strokeStyle = hover ? th.hudGold : th.hudStroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawIcon(ctx, b.icon, b.x + 21, b.y + 21, th.hudCream, ui && ui.muted);
    if (ui) ui.hots.push({ id: b.id, x: b.x, y: b.y, w: 42, h: 42 });
  }
}

export function drawIcon(ctx, icon, cx, cy, color, muted) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  if (icon === 'pause') {
    ctx.fillRect(cx - 7, cy - 8, 4.6, 16);
    ctx.fillRect(cx + 2.4, cy - 8, 4.6, 16);
  } else if (icon === 'mute' || icon === 'sound') {
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 3.5);
    ctx.lineTo(cx - 4.5, cy - 3.5);
    ctx.lineTo(cx + 1, cy - 8);
    ctx.lineTo(cx + 1, cy + 8);
    ctx.lineTo(cx - 4.5, cy + 3.5);
    ctx.lineTo(cx - 9, cy + 3.5);
    ctx.closePath();
    ctx.fill();
    if (muted) {
      ctx.beginPath();
      ctx.moveTo(cx + 5, cy - 4);
      ctx.lineTo(cx + 11, cy + 4);
      ctx.moveTo(cx + 11, cy - 4);
      ctx.lineTo(cx + 5, cy + 4);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx + 2, cy, 6, -0.8, 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 2, cy, 10.5, -0.8, 0.8);
      ctx.stroke();
    }
  } else if (icon === 'play') {
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 9);
    ctx.lineTo(cx + 9, cy);
    ctx.lineTo(cx - 6, cy + 9);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'restart') {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, -1.2, 4.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 7, cy - 10);
    ctx.lineTo(cx + 9, cy - 2.5);
    ctx.lineTo(cx + 1.5, cy - 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawToasts(ctx, flight, th) {
  const toasts = flight.toasts;
  if (!toasts.length) return;
  let yy = 126;
  ctx.textAlign = 'center';
  for (const toast of toasts) {
    const a = clamp(Math.min(toast.age / 0.16, (toast.life - toast.age) / 0.4), 0, 1);
    const rise = (1 - Math.min(1, toast.age / 0.22)) * 10;
    ctx.font = `700 17px ${FONT.sans}`;
    const tw = ctx.measureText(toast.text).width + 44;
    const x = VIEW.cx - tw / 2;
    const y = yy + rise;
    const col = toast.tone === 'coral' ? th.hudCoral : toast.tone === 'teal' ? th.hudTeal : th.hudGold;
    ctx.globalAlpha = a;
    roundRect(ctx, x, y, tw, 34, 17);
    ctx.fillStyle = th.hudPanelDeep;
    ctx.fill();
    ctx.strokeStyle = rgba(col, 0.6);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x + 18, y + 17, 4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = th.hudCream;
    ctx.textBaseline = 'middle';
    ctx.fillText(toast.text, VIEW.cx + 5, y + 17.5);
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 1;
    yy += 42;
  }
  ctx.textAlign = 'left';
}

function drawGuideArrow(ctx, flight, th, target, onFinal, bearing, ui) {
  if (!ui || !ui.cam) return;
  const p = project(ui.cam, target.x, target.y, target.z);
  const margin = ui.portrait ? 400 : 150;
  const onScreen = p && p.x > margin && p.x < VIEW.w - margin && p.y > 150 && p.y < 600;
  if (onScreen) return;
  const diff = wrapAngle(bearing - flight.heading);
  const px = clamp(VIEW.cx + diff * 400, margin, VIEW.w - margin);
  const py = 112;
  ctx.save();
  ctx.translate(px, py);
  if (ui.compact) ctx.scale(1.4, 1.4);
  ctx.fillStyle = th.hudPanelDeep;
  roundRect(ctx, -34, -15, 68, 30, 15);
  ctx.fill();
  ctx.strokeStyle = rgba(th.hudGold, 0.55);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = onFinal ? th.hudTeal : th.hudGold;
  ctx.beginPath();
  if (Math.abs(diff) > 1.9) {
    // Behind: diamond + turn arrow
    ctx.moveTo(0, -7);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-7, 0);
    ctx.closePath();
  } else if (diff > 0) {
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -7);
    ctx.lineTo(-5, 7);
    ctx.closePath();
  } else {
    ctx.moveTo(-8, 0);
    ctx.lineTo(5, -7);
    ctx.lineTo(5, 7);
    ctx.closePath();
  }
  ctx.fill();
  ctx.font = `700 11px ${FONT.sans}`;
  ctx.fillStyle = th.hudCream;
  ctx.textAlign = 'center';
  ctx.fillText(Math.abs(diff) > 1.9 ? 'SAU' : onFinal ? 'RWY' : `R${flight.ringIndex + 1}`, diff >= 0 ? 6 : -6, 4);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawFinalGuide(ctx, flight, world, th, t, ui) {
  const rw = world.runway;
  const thp = project(ui.cam, rw.x, rw.y + 1.5, rw.z0);
  if (!thp) return;
  const okSpeed = flight.speed <= PHYS.landingMaxSpeed;
  const alignedX = Math.abs(flight.x - rw.x) < 26;
  const alignedH = Math.abs(deg(wrapAngle(flight.heading))) < 26;
  const aligned = alignedX && alignedH;
  let sx = clamp(thp.x, ui.portrait ? 495 : 150, VIEW.w - (ui.portrait ? 495 : 150));
  let sy = clamp(thp.y - 76, 150, 640);
  const chipW = 208;
  const chipH = 86;
  const x = sx - chipW / 2;
  const y = sy - chipH / 2;
  ctx.save();
  if (ui.compact) zoomAt(ctx, sx, y + chipH, 1.35);
  roundRect(ctx, x, y, chipW, chipH, 14);
  ctx.fillStyle = th.hudPanelDeep;
  ctx.fill();
  ctx.strokeStyle = rgba(okSpeed && aligned ? th.hudTeal : th.hudGold, 0.7);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  label(ctx, `Đ.BĂNG ${rw.name}`, x + 14, y + 22, th.hudCream, 10, 1.1);
  ctx.font = `700 12px ${FONT.mono}`;
  ctx.fillStyle = okSpeed ? th.hudTeal : th.hudCoral;
  ctx.textAlign = 'right';
  ctx.fillText(okSpeed ? 'ĐỦ CHẬM' : 'QUÁ NHANH', x + chipW - 14, y + 22);
  ctx.textAlign = 'left';
  // Three landing checks.
  const rows = [
    { name: 'TỐC', ok: okSpeed, hint: okSpeed ? 'đủ chậm' : 'giảm tốc' },
    { name: 'HƯỚNG', ok: aligned, hint: aligned ? 'đã căn giữa' : 'căn đường băng' },
    { name: 'HẠ', ok: flight.vy > -PHYS.landingMaxSink && flight.vy < 2, hint: flight.vy <= -PHYS.landingMaxSink ? 'quá dốc' : 'hạ nhẹ' },
  ];
  rows.forEach((r, i) => {
    const yy = y + 44 + i * 15;
    ctx.fillStyle = r.ok ? th.hudTeal : th.hudCoral;
    ctx.beginPath();
    ctx.arc(x + 20, yy - 3.5, 3.4, 0, TAU);
    ctx.fill();
    ctx.font = `700 10px ${FONT.sans}`;
    ctx.fillStyle = rgba(th.hudCream, 0.85);
    ctx.fillText(r.name, x + 30, yy);
    ctx.font = `600 11px ${FONT.sans}`;
    ctx.fillStyle = r.ok ? rgba(th.hudTeal, 0.9) : rgba(th.hudCoral, 0.95);
    ctx.fillText(r.hint, x + 82, yy);
  });
  ctx.restore();
  // Small chase line to the threshold.
  ctx.strokeStyle = rgba(okSpeed && aligned ? th.hudTeal : th.hudGold, 0.55);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(sx, y + chipH);
  ctx.lineTo(thp.x, Math.max(thp.y - 4, y + chipH));
  ctx.stroke();
  void t;
}
