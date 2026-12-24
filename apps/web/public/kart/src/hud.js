// Race HUD: lap counter, timer and best lap (top-left), position badge and running-order chips
// (top-right) with clickable Pause/Mute buttons, route tag, item bubble slot with keycap, speed
// readout with arc gauge, three Spark Charge pips, minimap with coloured kart dots and shortcut
// notches, countdown numbers and big banners (READY, GO!, LAP 2, FINAL LAP).
import { STAGE, PALETTE, TUNING, DRIFT_LEVELS, ITEMS, LAPS } from './config.js';
import { clamp, formatClock, panel, roundRect, TAU, lerp } from './util.js';
import { poseAt } from './track.js';

const INK = PALETTE.ink;
const W = STAGE.W;

export function hudRects() {
  return {
    pause: { x: 1164, y: 22, w: 48, h: 48 },
    mute: { x: 1220, y: 22, w: 48, h: 48 },
    item: { x: 1072, y: 316, w: 176, h: 176 },
  };
}

export function paintItemIcon(ctx, id, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const s = r / 40;
  ctx.scale(s, s);
  const ink = INK;
  if (id === 'conch') {
    // coral-cream conch horn pointing right with spiral tip
    ctx.fillStyle = '#FFF3DC'; ctx.strokeStyle = ink; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-34, 16); ctx.quadraticCurveTo(-30, -20, 2, -24); ctx.quadraticCurveTo(26, -26, 36, -8);
    ctx.quadraticCurveTo(38, 2, 30, 8); ctx.quadraticCurveTo(22, 30, 4, 32); ctx.quadraticCurveTo(-14, 36, -34, 16);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#F0553D'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-22, 10); ctx.quadraticCurveTo(-12, -12, 8, -14); ctx.stroke();
    ctx.strokeStyle = ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(-18, 8, 8, 0.4, 5.2); ctx.stroke();
    ctx.fillStyle = '#FF8A5C'; ctx.beginPath(); ctx.ellipse(33, -2, 7, 12, 0.2, 0, TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#FFD257'; ctx.beginPath(); ctx.arc(-26, -18, 5, 0, TAU); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(38, -16); ctx.lineTo(46, -22); ctx.moveTo(40, -34); ctx.lineTo(44, -42); ctx.stroke();
  } else if (id === 'kelp') {
    // coiled kelp knot with gold glints and leaves
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + 0.3;
      ctx.strokeStyle = ink; ctx.lineWidth = 15;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 15, Math.sin(a) * 9, 20, 13, a * 0.6, 0, TAU); ctx.stroke();
      ctx.strokeStyle = k === 0 ? '#3E9E52' : k === 1 ? '#7FCF5A' : '#C8D94A'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 15, Math.sin(a) * 9, 20, 13, a * 0.6, 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = '#3E9E52'; ctx.strokeStyle = ink; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(-26, -22, 13, 6, -0.6, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(26, 22, 13, 6, 0.6, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD257'; ctx.strokeStyle = ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(22, -24, 5, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (id === 'shield') {
    const g = ctx.createRadialGradient(-10, -12, 4, 0, 0, 34);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.5, '#8FE9FF'); g.addColorStop(1, '#39B8E0');
    ctx.fillStyle = g; ctx.strokeStyle = ink; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 31, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 22, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(13, 12, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFD257'; ctx.strokeStyle = ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-14, 14, 7, 0, TAU); ctx.fill(); ctx.stroke();
  } else {
    // riptide wave crest: golden sun disc + curling aqua wave
    ctx.fillStyle = '#FFD257'; ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(-10, -12, 16, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#58D6C4'; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-34, 20); ctx.quadraticCurveTo(-26, -6, -2, -2); ctx.quadraticCurveTo(16, 2, 14, -14);
    ctx.quadraticCurveTo(34, -6, 32, 12); ctx.quadraticCurveTo(30, 26, 12, 28); ctx.lineTo(-30, 28);
    ctx.quadraticCurveTo(-40, 28, -34, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-20, 16); ctx.quadraticCurveTo(0, 6, 14, 12); ctx.stroke();
    ctx.fillStyle = '#FFF3DC';
    ctx.beginPath(); ctx.arc(-24, 2, 5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-3, -20, 4, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function paintMinimap(ctx, race, animT) {
  const T = race.track, cx = 122, cy = 692, R = 90;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 22, 38, 0.35)'; ctx.beginPath(); ctx.arc(cx + 4, cy + 5, R + 4, 0, TAU); ctx.fill();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#FFF3DC'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,220,0.22)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R - 10, 0, TAU); ctx.stroke();
  // bounds of the main spline
  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
  for (const s of T.samples) { minx = Math.min(minx, s.x); maxx = Math.max(maxx, s.x); minz = Math.min(minz, s.z); maxz = Math.max(maxz, s.z); }
  const span = Math.max(maxx - minx, maxz - minz);
  const sc = (R - 22) / span;
  const mx = (x) => cx + (x - (minx + maxx) / 2) * sc;
  const mz = (z) => cy + (z - (minz + maxz) / 2) * sc;
  const step = Math.max(1, Math.floor(T.n / 72));
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(18,38,58,0.9)'; ctx.lineWidth = 8;
  ctx.beginPath();
  for (let i = 0; i <= T.n; i += step) { const s = T.samples[i % T.n]; const px = mx(s.x), pz = mz(s.z); if (i === 0) ctx.moveTo(px, pz); else ctx.lineTo(px, pz); }
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#FFF3DC'; ctx.lineWidth = 4.2; ctx.stroke();
  // shortcut notches
  ctx.setLineDash([4, 4]); ctx.strokeStyle = '#FFD257'; ctx.lineWidth = 3;
  for (const br of T.branches) {
    ctx.beginPath();
    for (let i = 0; i < br.n; i += Math.max(1, Math.floor(br.n / 16))) { const s = br.samples[i]; const px = mx(s.x), pz = mz(s.z); if (i === 0) ctx.moveTo(px, pz); else ctx.lineTo(px, pz); }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // start / finish tick
  const s0 = T.samples[0];
  ctx.save();
  ctx.translate(mx(s0.x), mz(s0.z)); ctx.rotate(Math.atan2(s0.tz, s0.tx) + Math.PI / 2);
  for (let k = 0; k < 2; k++) { ctx.fillStyle = k === 0 ? '#FFF3DC' : '#F0553D'; ctx.fillRect(-7, -3 + k * 3, 7, 3); ctx.fillStyle = k === 0 ? '#F0553D' : '#FFF3DC'; ctx.fillRect(0, -3 + k * 3, 7, 3); }
  ctx.restore();
  // kart dots in running order (rivals first, player on top)
  for (const k of race.order) {
    const p = k.isPlayer ? poseAt(T, k.dist) : poseAt(T, k.dist);
    const px = mx(p.x), pz = mz(p.z);
    if (k.isPlayer) {
      const pulse = 1 + 0.12 * Math.sin(animT * 6);
      ctx.fillStyle = '#FFD257'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, pz, 8.5 * pulse, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = k.def.body; ctx.beginPath(); ctx.arc(px, pz, 5, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = k.def.body; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(px, pz, 5.6, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}

export function paintSpeedGauge(ctx, race, animT) {
  const p = race.player;
  const x = 992, y = 640, w = 264, h = 136;
  panel(ctx, x, y, w, h, 24, PALETTE.cream, INK, 5);
  // speed arc behind the number
  const kmh = Math.round(Math.abs(p.speed) * TUNING.kmh);
  const frac = clamp(kmh / 155, 0, 1);
  const acx = x + w - 52, acy = y + h - 34, ar = 62;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(18,38,58,0.16)'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(acx, acy, ar, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
  const grad = ctx.createLinearGradient(x + 80, y, x + w, y + h);
  grad.addColorStop(0, '#17A7A0'); grad.addColorStop(0.65, '#FFC93C'); grad.addColorStop(1, '#F0553D');
  ctx.strokeStyle = grad; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.arc(acx, acy, ar, Math.PI * 1.02, Math.PI * (1.02 + 0.96 * frac)); ctx.stroke();
  // needle tip dot
  const na = Math.PI * (1.02 + 0.96 * frac);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(acx + Math.cos(na) * ar, acy + Math.sin(na) * ar, 7, 0, TAU); ctx.fill();
  // number + unit
  ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = '900 62px "Arial Black", "Arial Bold", Impact, sans-serif';
  ctx.fillText(String(kmh), x + 22, y + 84);
  ctx.font = '800 22px "Arial Black", Impact, sans-serif';
  ctx.fillStyle = '#F0553D'; ctx.fillText('km/h', x + 26, y + 112);
  if (p.boostTimer > 0) {
    ctx.fillStyle = p.boostKind === 'riptide' ? '#F0553D' : '#17A7A0';
    const label = p.boostKind === 'riptide' ? 'SÓNG CUỐN' : p.boostKind === 'drift' ? 'TURBO' : 'TĂNG TỐC';
    ctx.font = '900 18px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(label + '!', x + w - 20, y + 30);
  }
  // Spark Charge pips row
  const py0 = y - 50;
  panel(ctx, x, py0, w, 42, 18, PALETTE.cream, INK, 4);
  ctx.fillStyle = INK; ctx.font = '900 16px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TRƯỢT', x + 14, py0 + 22, 62);
  const lvl = p.drift.active ? p.drift.level : 0;
  for (let i = 0; i < 3; i++) {
    const bx = x + 82 + i * 58, by = py0 + 11, bw = 50, bh = 20;
    const col = DRIFT_LEVELS[i + 1].color;
    roundRect(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = 'rgba(18,38,58,0.16)'; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
    if (p.drift.active && i < lvl) {
      roundRect(ctx, bx + 3, by + 3, bw - 6, bh - 6, 8);
      ctx.fillStyle = col; ctx.fill();
      const pulse = 0.55 + 0.45 * Math.sin(animT * 16 + i);
      ctx.fillStyle = `rgba(255,255,255,${0.5 * pulse})`;
      roundRect(ctx, bx + 6, by + 6, bw - 12, 5, 3); ctx.fill();
    } else if (p.drift.active && i === lvl) {
      const target = TUNING.chargeLevels[i];
      const prev = i === 0 ? 0 : TUNING.chargeLevels[i - 1];
      const f = clamp((p.drift.charge - prev) / (target - prev), 0.06, 1);
      roundRect(ctx, bx + 3, by + 3, Math.max(8, (bw - 6) * f), bh - 6, 8);
      ctx.fillStyle = col; ctx.fill();
    }
  }
}

function paintPanels(ctx, race, animT, muted) {
  const p = race.player, T = race.track, L = T.length;
  const lap = clamp(Math.floor(p.prog / L) + 1, 1, LAPS);
  const timeMs = race.time * 1000;
  const rects = hudRects();

  // ---- top-left: lap + timer ----
  panel(ctx, 24, 20, 330, 136, 24, PALETTE.cream, INK, 5);
  panel(ctx, 42, 34, 74, 32, 12, '#F0553D', INK, 3.5);
  ctx.fillStyle = '#FFF3DC'; ctx.font = '900 18px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('VÒNG', 79, 51);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK; ctx.font = '900 68px "Arial Black", "Arial Bold", Impact, sans-serif';
  const lapStr = String(lap);
  ctx.fillText(lapStr, 44, 126);
  const lw = ctx.measureText(lapStr).width;
  ctx.font = '900 34px "Arial Black", Impact, sans-serif'; ctx.fillStyle = '#42596B';
  ctx.fillText('/' + LAPS, 46 + lw + 4, 124);
  // divider
  ctx.strokeStyle = 'rgba(18,38,58,0.16)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(196, 40); ctx.lineTo(196, 136); ctx.stroke();
  ctx.fillStyle = '#42596B'; ctx.font = '900 17px "Arial Black", Impact, sans-serif';
  ctx.fillText('THỜI GIAN', 212, 56);
  ctx.fillStyle = INK; ctx.font = '900 34px "Arial Black", Impact, sans-serif';
  ctx.fillText(formatClock(timeMs), 210, 94);
  ctx.fillStyle = '#42596B'; ctx.font = '800 17px "Arial Black", Impact, sans-serif';
  ctx.fillText('NHANH NHẤT ' + (p.bestLapMs ? formatClock(p.bestLapMs) : '--:--.-'), 212, 124, 132);

  // ---- top-center route tag ----
  const rw = 478;
  panel(ctx, W / 2 - rw / 2, 22, rw, 40, 20, 'rgba(18,38,58,0.78)', '#FFF3DC', 3.5);
  ctx.fillStyle = '#FFF3DC'; ctx.font = '900 20px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${T.route.name.toUpperCase()}  ·  3 VÒNG`, W / 2, 43);

  // ---- top-right: pause / mute buttons ----
  for (const [rect, kind] of [[rects.pause, 'pause'], [rects.mute, 'mute']]) {
    const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    ctx.fillStyle = '#FFF3DC'; ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(cx, cy, 22, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    if (kind === 'pause') { ctx.fillRect(cx - 8, cy - 9, 6, 18); ctx.fillRect(cx + 2, cy - 9, 6, 18); }
    else {
      ctx.beginPath(); ctx.moveTo(cx - 10, cy - 4); ctx.lineTo(cx - 4, cy - 4); ctx.lineTo(cx + 3, cy - 10); ctx.lineTo(cx + 3, cy + 10); ctx.lineTo(cx - 4, cy + 4); ctx.lineTo(cx - 10, cy + 4); ctx.closePath(); ctx.fill();
      if (muted) { ctx.strokeStyle = '#F0553D'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + 5, cy - 6); ctx.lineTo(cx + 13, cy + 6); ctx.moveTo(cx + 13, cy - 6); ctx.lineTo(cx + 5, cy + 6); ctx.stroke(); }
      else { ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx + 2, cy, 8, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + 2, cy, 13, -0.7, 0.7); ctx.stroke(); }
    }
  }

  // ---- top-right: position badge + order chips ----
  const place = p.place;
  panel(ctx, 982, 82, 274, 132, 24, PALETTE.cream, INK, 5);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const ord = String(place);
  ctx.fillStyle = place === 1 ? '#F0553D' : place <= 3 ? '#17A7A0' : INK;
  ctx.font = '900 66px "Arial Black", "Arial Bold", Impact, sans-serif';
  ctx.fillText(ord, 1000, 154);
  const ow = ctx.measureText(ord).width;
  ctx.fillStyle = '#42596B'; ctx.font = '900 28px "Arial Black", Impact, sans-serif';
  ctx.fillText('/ ' + race.karts.length, 1004 + ow, 152);
  ctx.textAlign = 'right'; ctx.fillText('HẠNG', 1240, 152);
  if (p.spinTimer > 0) { ctx.fillStyle = '#F0553D'; ctx.font = '900 16px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'right'; ctx.fillText('QUAY VÒNG!', 1240, 112); }
  ctx.textAlign = 'left';
  // order chips
  const n = race.order.length;
  for (let i = 0; i < n; i++) {
    const k = race.order[i];
    const cx = 1008 + i * 40, cy = 186;
    ctx.fillStyle = k.def.body; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, k.isPlayer ? 14 : 12, 0, TAU); ctx.fill(); ctx.stroke();
    if (k.isPlayer) { ctx.strokeStyle = '#FFD257'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(cx, cy, 17.5, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = k.id === 'skitter' ? INK : '#FFF3DC'; ctx.font = '900 13px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), cx, cy + 1);
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

  // ---- right-centre: item bubble slot ----
  {
    const cx = 1160, cy = 398;
    const has = !!p.item;
    const pop = p.itemFlash > 0 ? 1 + 0.14 * Math.sin((p.itemFlash / 0.7) * Math.PI) : 1;
    const pulse = has ? 1 + 0.03 * Math.sin(animT * 6) : 1;
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(pop * pulse, pop * pulse);
    ctx.fillStyle = 'rgba(10, 22, 38, 0.35)'; ctx.beginPath(); ctx.arc(4, 6, 64, 0, TAU); ctx.fill();
    ctx.fillStyle = PALETTE.cream; ctx.strokeStyle = INK; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.arc(0, 0, 62, 0, TAU); ctx.fill(); ctx.stroke();
    if (has) {
      const meta = ITEMS[p.item];
      const ig = ctx.createRadialGradient(-14, -18, 6, 0, 0, 54);
      ig.addColorStop(0, '#FFFFFF'); ig.addColorStop(1, meta.color + '55');
      ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(0, 0, 52, 0, TAU); ctx.fill();
      ctx.strokeStyle = meta.color; ctx.lineWidth = 4; ctx.stroke();
      paintItemIcon(ctx, p.item, 0, 0, 38);
    } else {
      ctx.strokeStyle = 'rgba(18,38,58,0.28)'; ctx.lineWidth = 4; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(18,38,58,0.4)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); for (let a = 0; a < 5.4; a += 0.25) { const rr = 4 + a * 4.2; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke();
    }
    // keycap E
    panel(ctx, 34, 28, 32, 32, 9, '#FFF3DC', INK, 3.5);
    ctx.fillStyle = INK; ctx.font = '900 19px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('E', 50, 45);
    ctx.restore();
    if (has) {
      const name = ITEMS[p.item].name.toUpperCase();
      ctx.font = '900 19px "Arial Black", Impact, sans-serif';
      const tw = ctx.measureText(name).width + 30;
      panel(ctx, cx - tw / 2, cy + 70, tw, 34, 14, PALETTE.cream, INK, 4);
      ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(name, cx, cy + 88);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  // ---- bottom-right speed + spark pips ----
  paintSpeedGauge(ctx, race, animT);

  // ---- bottom-left minimap ----
  paintMinimap(ctx, race, animT);

}

/** Panels are replaced by HTML controls on touch screens; only the centred messages stay. */
export function paintHud(ctx, race, animT, muted = false, compact = false) {
  const p = race.player;
  if (!compact) paintPanels(ctx, race, animT, muted);

  // ---- wrong-way warning ----
  if (p.wrongWay > 0.8) {
    const a = 0.6 + 0.4 * Math.sin(animT * 9);
    panel(ctx, W / 2 - 160, 470, 320, 56, 20, `rgba(240, 85, 61, ${a})`, '#FFF3DC', 4);
    ctx.fillStyle = '#FFF3DC'; ctx.font = '900 28px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('NGƯỢC CHIỀU!', W / 2, 499);
  }

  // ---- countdown / GO ----
  if (race.phase === 'countdown') {
    const n = Math.max(1, Math.ceil(race.countdown));
    const frac = race.countdown - Math.floor(race.countdown);
    const scale = 1 + frac * 0.25;
    panel(ctx, W / 2 - 130, 84, 260, 52, 22, PALETTE.cream, INK, 5);
    ctx.fillStyle = '#F0553D'; ctx.font = '900 27px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SẴN SÀNG!', W / 2, 111);
    ctx.save();
    ctx.translate(W / 2, 338); ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(255,243,220,0.25)'; ctx.beginPath(); ctx.arc(0, 0, 150, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#FFF3DC'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, 140, 0, TAU); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 148, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 132, 0, TAU); ctx.stroke();
    ctx.font = '900 190px "Arial Black", "Arial Bold", Impact, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 22;
    ctx.strokeText(String(n), 0, 8);
    ctx.fillStyle = n === 1 ? '#FFD257' : '#FFF3DC'; ctx.fillText(String(n), 0, 8);
    ctx.restore();
  } else if (race.goFlash > 0) {
    const t = clamp(race.goFlash / 0.95, 0, 1);
    ctx.save();
    ctx.globalAlpha = clamp(t * 2.2, 0, 1);
    ctx.translate(W / 2, 336); ctx.scale(1 + (1 - t) * 0.3, 1 + (1 - t) * 0.3);
    ctx.font = '900 190px "Arial Black", "Arial Bold", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 24; ctx.strokeText('CHẠY!', 0, 8);
    ctx.fillStyle = '#FFD257'; ctx.fillText('CHẠY!', 0, 8);
    ctx.restore();
  }

  // ---- big banner (LAP 2 / FINAL LAP) ----
  if (race.banner) {
    const b = race.banner;
    const u = clamp(b.age / b.life, 0, 1);
    const inT = clamp(b.age / 0.22, 0, 1), outT = clamp((b.life - b.age) / 0.25, 0, 1);
    const sc = lerp(1.35, 1, inT) * lerp(0.92, 1, outT);
    ctx.save();
    ctx.globalAlpha = clamp(Math.min(inT, outT) * 1.3, 0, 1);
    ctx.translate(W / 2, 178); ctx.scale(sc, sc);
    const w = 520, h = 100;
    panel(ctx, -w / 2, -h / 2, w, h, 26, b.text === 'VÒNG CUỐI' ? '#F0553D' : PALETTE.cream, INK, 6);
    ctx.fillStyle = b.text === 'VÒNG CUỐI' ? '#FFF3DC' : INK;
    ctx.font = '900 62px "Arial Black", "Arial Bold", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.text, 0, -8);
    ctx.font = '800 20px "Arial Black", Impact, sans-serif';
    ctx.fillText(b.sub || '', 0, 32);
    ctx.restore();
    void u;
  }

  // ---- extra toasts ----
  let ty = 260;
  for (const tt of race.fx.toasts) {
    const a = clamp((tt.life - tt.age) / 0.3, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    panel(ctx, W / 2 - 190, ty, 380, 46, 18, PALETTE.cream, INK, 4);
    ctx.fillStyle = INK; ctx.font = '900 22px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(tt.text, W / 2, ty + 24);
    ctx.restore();
    ty += 54;
  }
}
