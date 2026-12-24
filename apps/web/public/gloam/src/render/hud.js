// The heads-up display, kept in the sky: day and clock, purse and tackle, the spot below, today's creel,
// the line-tension dial during a fight, the strike cue and the message toast.
import { W, WATER_Y, COLORS, TITLE_FONT, DAY_START_HOUR, DAY_END_HOUR } from '../config.js';
import { compact } from '../../../arcade/controls.js';
import { formatClock, periodOf, PERIOD_LABEL } from '../clock.js';
import { spotAt, seabedY, depthMetres, surfaceY } from '../spots.js';
import { RODS, LINES, LURES } from '../gear.js';
import { dayTotals } from '../ledger.js';
import { panel, text, coin } from './ui.js';
import { drawFish } from './fishArt.js';

export function drawHud(ctx, state) {
  // Điện thoại đã có dải trạng thái riêng phía trên canvas.
  if (compact.matches) { drawStrikeCue(ctx, state); drawToast(ctx, state); return; }
  drawDayPanel(ctx, state);
  drawSpotChip(ctx, state);
  if (state.mode !== 'card') drawCreel(ctx, state);
  if (state.fight) drawTensionDial(ctx, state);
  drawStrikeCue(ctx, state);
  drawToast(ctx, state);
}

function drawDayPanel(ctx, state) {
  panel(ctx, 16, 16, 290, 150);
  text(ctx, `NGÀY ${state.day}`, 34, 50, { size: 26, weight: 'bold', font: TITLE_FONT, color: COLORS.gold });
  text(ctx, formatClock(state.hour), 150, 50, { size: 26, weight: 'bold' });
  const period = periodOf(state.hour);
  text(ctx, PERIOD_LABEL[period], 238, 50, { size: 16, color: COLORS.dim });
  // the day's progress, dawn to midnight
  const k = (state.hour - DAY_START_HOUR) / (DAY_END_HOUR - DAY_START_HOUR);
  const bar = ctx.createLinearGradient(34, 0, 288, 0);
  bar.addColorStop(0, '#e9967a');
  bar.addColorStop(0.3, '#8fd3f4');
  bar.addColorStop(0.7, '#8fd3f4');
  bar.addColorStop(0.82, '#f08a5d');
  bar.addColorStop(1, '#2d3a6b');
  ctx.fillStyle = bar;
  ctx.beginPath();
  ctx.roundRect(34, 62, 254, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(34 + 254 * Math.min(1, k), 65, 5, 0, Math.PI * 2);
  ctx.fill();
  coin(ctx, 42, 92, 9);
  text(ctx, `${state.coins}`, 58, 99, { size: 20, weight: 'bold', color: COLORS.gold });
  const rod = RODS.find((r) => r.id === state.gear.rod);
  const line = LINES.find((l) => l.id === state.gear.line);
  text(ctx, `${rod.name} · ${line.name}`, 120, 98, { size: 14, color: COLORS.dim });
  // lure chips: 1-3
  LURES.forEach((lure, i) => {
    const x = 34 + i * 86;
    const owned = state.gear.owned.has(lure.id);
    const on = state.gear.lure === lure.id;
    ctx.fillStyle = on ? 'rgba(242,193,78,0.9)' : owned ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)';
    ctx.beginPath();
    ctx.roundRect(x, 114, 80, 36, 8);
    ctx.fill();
    ctx.fillStyle = lure.color;
    ctx.beginPath();
    ctx.arc(x + 14, 132, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${i + 1}`, x + 10, 126, { size: 10, color: on ? '#2b1d0e' : COLORS.dim, weight: 'bold' });
    text(ctx, owned ? ['Giun','Xoay','Sáng'][i] : 'Khóa', x + 24, 137, { size: 14, weight: 'bold', color: on ? '#2b1d0e' : owned ? COLORS.ink : 'rgba(243,234,210,0.35)' });
    if (owned && state.mode === 'fishing') state.buttons.push({ x, y: 114, w: 80, h: 36, action: { type: 'lure', id: lure.id } });
  });
}

function drawSpotChip(ctx, state) {
  const x = state.cast.lure?.inWater ? state.cast.lure.x : state.boat.x;
  const spot = spotAt(x);
  const label = `${spot.name} · ${depthMetres(seabedY(x)).toFixed(1)} m sâu`;
  ctx.save();
  ctx.font = `bold 17px ${'"Trebuchet MS", sans-serif'}`;
  const w = ctx.measureText(label).width + 40;
  ctx.restore();
  panel(ctx, W / 2 - w / 2, 16, w, 34, { r: 17 });
  text(ctx, label, W / 2, 39, { size: 17, weight: 'bold', align: 'center' });
  if (state.mode === 'card') return;
  const hint = hintFor(state);
  const loud = hint === 'GIẬT NGAY!';
  text(ctx, hint, W / 2, loud ? 82 : 72, { size: loud ? 30 : 15, weight: loud ? 'bold' : '', align: 'center', color: loud ? COLORS.gold : COLORS.ink, shadow: true });
}

function hintFor(state) {
  const c = state.cast;
  if (state.fight) {
    const f = state.fight;
    if (f.tired) return 'Cá đã mệt, kéo đều về thuyền';
    return f.phase === 'run' ? 'Cá vùng mạnh! Nhả tay để tránh đứt dây' : f.phase === 'warn' ? 'Cá sắp vùng…' : 'Cá đang nghỉ, kéo ngay!';
  }
  if (c.phase === 'charging') return 'Thả khi lực cao nhất để ném xa';
  if (c.phase === 'waiting') {
    const fish = c.lure.engaged;
    if (fish?.state === 'bite') return 'GIẬT NGAY!';
    if (fish?.state === 'nibble') return 'Cá rỉa… đợi phao chìm';
    return c.lure.def.rig === 'float' ? 'Quan sát phao. Giữ để kéo, R thu mồi' : 'Giữ để kéo chậm cho mồi xoay sáng';
  }
  return 'Giữ Space ném · A/D chèo · 1-3 mồi · L sổ · E bán';
}

function drawCreel(ctx, state) {
  const totals = dayTotals(state.today);
  const x = W - 316;
  const rows = state.today.slice(-4).reverse();
  const h = 112 + Math.max(1, rows.length) * 30;
  panel(ctx, x, 16, 300, h);
  text(ctx, 'GIỎ CÁ HÔM NAY', x + 18, 42, { size: 14, weight: 'bold', color: COLORS.dim });
  text(ctx, `${totals.count}`, x + 282, 62, { size: 40, weight: 'bold', align: 'right', color: COLORS.ink });
  text(ctx, 'cá đã câu', x + 282, 80, { size: 13, align: 'right', color: COLORS.dim });
  drawFish(ctx, { look: { len: 40, height: 0.36, back: '#56762a', side: '#c9c45a', belly: '#f2e7b0', fin: '#d6602c', pattern: 'plain', tail: 'fork' } }, x + 170, 58, 40, { t: 0 });
  if (rows.length === 0) text(ctx, 'Giỏ cá còn trống', x + 18, 108, { size: 14, color: COLORS.dim });
  rows.forEach((r, i) => {
    const y = 96 + i * 30;
    drawFish(ctx, r.sp, x + 34, y + 8, 34, { t: 0 });
    text(ctx, r.sp.name, x + 60, y + 13, { size: 14, weight: 'bold' });
    text(ctx, `${r.kg.toFixed(2)} kg`, x + 222, y + 13, { size: 13, align: 'right', color: COLORS.dim });
    text(ctx, `${r.value}`, x + 268, y + 13, { size: 14, weight: 'bold', align: 'right', color: COLORS.gold });
    coin(ctx, x + 278, y + 8, 5);
  });
  const fy = 16 + h - 22;
  ctx.fillStyle = 'rgba(255,240,210,0.14)';
  ctx.fillRect(x + 16, fy - 22, 268, 1);
  text(ctx, 'Giá trị hôm nay', x + 18, fy, { size: 14, color: COLORS.dim });
  text(ctx, `${totals.value}`, x + 266, fy + 1, { size: 20, weight: 'bold', align: 'right', color: COLORS.gold });
  coin(ctx, x + 278, fy - 5, 7);
}

// A gauge over the water: green to red. The needle is the line's tension; below it the fish's stamina.
function drawTensionDial(ctx, state) {
  const f = state.fight;
  const cx = W / 2;
  const cy = 190;
  const r = 70;
  panel(ctx, cx - 130, 96, 260, 156);
  const zones = [[0, 0.6, '#5fbf7a'], [0.6, 0.85, '#f2b84e'], [0.85, 1, '#ff5e57']];
  ctx.save();
  ctx.lineWidth = 14;
  for (const [a, b, c] of zones) {
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI + a * Math.PI, Math.PI + b * Math.PI);
    ctx.stroke();
  }
  const ang = Math.PI + Math.min(1, f.tension) * Math.PI;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ang) * (r - 4), cy + Math.sin(ang) * (r - 4));
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const hot = f.tension > 0.85;
  text(ctx, 'ĐỘ CĂNG DÂY', cx - 118, 116, { size: 11, weight: 'bold', color: COLORS.dim });
  text(ctx, `${Math.round(Math.min(1, f.tension) * 100)}%`, cx, cy - 18, { size: 22, weight: 'bold', align: 'center', color: hot ? COLORS.red : COLORS.ink });
  const phase = f.tired ? 'MỆT' : f.phase === 'run' ? 'VÙNG VẪY' : f.phase === 'warn' ? 'SẮP VÙNG' : 'ĐANG NGHỈ';
  const pcolor = f.tired ? COLORS.green : f.phase === 'run' ? COLORS.red : f.phase === 'warn' ? COLORS.amber : COLORS.green;
  text(ctx, `${state.hooked.sp.name} · ${phase}`, cx, cy + 22, { size: 14, weight: 'bold', align: 'center', color: pcolor });
  // stamina
  const k = Math.max(0, f.stamina / f.maxStamina);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(cx - 100, cy + 34, 200, 9, 4);
  ctx.fill();
  ctx.fillStyle = '#7fc8e8';
  ctx.beginPath();
  ctx.roundRect(cx - 100, cy + 34, 200 * k, 9, 4);
  ctx.fill();
  text(ctx, 'sức còn lại', cx, cy + 56, { size: 11, align: 'center', color: COLORS.dim });
}

// The bite: a big "!" over the water where the line goes in, with a burst ring.
function drawStrikeCue(ctx, state) {
  const lure = state.cast.lure;
  const fish = lure?.engaged;
  if (!fish || fish.state !== 'bite' || state.fight) return;
  const x = lure.x;
  const y = surfaceY(x, state.t);
  const pulse = 1 + Math.sin(state.t * 18) * 0.08;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,200,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y, 34 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  panel(ctx, x - 26, y - 104, 52, 60, { fill: 'rgba(242,193,78,0.95)', edge: 'rgba(80,50,10,0.6)', r: 12 });
  text(ctx, '!', x, y - 58, { size: 48, weight: 'bold', align: 'center', color: '#2b1d0e' });
}

function drawToast(ctx, state) {
  const t = state.fx.toast;
  if (!t) return;
  const a = Math.min(1, t.life * 2, (t.dur - t.life) * 6 + 0.2);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `bold 22px ${'"Trebuchet MS", sans-serif'}`;
  const w = ctx.measureText(t.text).width + 48;
  const cx = state.viewX ?? W / 2;
  panel(ctx, cx - w / 2, WATER_Y - 96, w, 42, { r: 21 });
  text(ctx, t.text, cx, WATER_Y - 67, { size: 22, weight: 'bold', align: 'center', color: t.color });
  ctx.restore();
}
