// The heads-up display: health bars with a red trail of recent damage, names, round wins, the
// round clock, each side's surge meter and combo counter, and the round banners.
import { MATCH, VIEW } from '../config.js';

const BAR_W = 500;
const BAR_H = 30;
const BAR_Y = 34;

function text(ctx, value, x, y, size, color, align = 'center', weight = 900) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, size / 7);
  ctx.strokeStyle = '#0d0a10';
  // Dark text sits on a light button: a dark outline would only smear it.
  if (!['#1a1220', '#3a2a1a'].includes(color)) ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function slanted(ctx, x, y, w, h, slant) {
  ctx.beginPath();
  ctx.moveTo(x + slant, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - slant, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}

function healthBar(ctx, fighter, side) {
  const x = side === 0 ? 70 : VIEW.width - 70 - BAR_W;
  const health = fighter.health / MATCH.maxHealth;
  const trail = fighter.trailHealth / MATCH.maxHealth;
  ctx.save();
  slanted(ctx, x - 4, BAR_Y - 4, BAR_W + 8, BAR_H + 8, 14);
  ctx.fillStyle = '#0d0a10';
  ctx.fill();
  slanted(ctx, x, BAR_Y, BAR_W, BAR_H, 12);
  ctx.clip();
  ctx.fillStyle = '#2a2230';
  ctx.fillRect(x, BAR_Y, BAR_W, BAR_H);
  // Bars drain toward the middle of the screen: P1 from its left end, P2 from its right end.
  const fill = (fraction, style) => {
    ctx.fillStyle = style;
    const w = BAR_W * fraction;
    ctx.fillRect(side === 0 ? x + BAR_W - w : x, BAR_Y, w, BAR_H);
  };
  fill(trail, '#e2323c');
  const grad = ctx.createLinearGradient(0, BAR_Y, 0, BAR_Y + BAR_H);
  const low = health < 0.25;
  grad.addColorStop(0, low ? '#ffb347' : '#fff58a');
  grad.addColorStop(1, low ? '#ff6a2b' : '#f3c623');
  fill(health, grad);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, BAR_Y + 3, BAR_W, 5);
  ctx.restore();
  const nameX = side === 0 ? x + 6 : x + BAR_W - 6;
  text(ctx, fighter.def.name, nameX, BAR_Y + BAR_H + 20, 24, fighter.def.colors.main, side === 0 ? 'left' : 'right');
  text(ctx, fighter.def.title.toUpperCase(), side === 0 ? nameX + 110 : nameX - 120, BAR_Y + BAR_H + 21, 13, '#c9bfd8', side === 0 ? 'left' : 'right', 700);
}

function roundPips(ctx, wins, side) {
  for (let i = 0; i < MATCH.roundsToWin; i += 1) {
    const x = side === 0 ? 560 - i * 26 : 720 + i * 26;
    ctx.beginPath();
    ctx.arc(x, BAR_Y + BAR_H + 22, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#0d0a10';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, BAR_Y + BAR_H + 22, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? '#ffd23f' : '#3a3046';
    ctx.fill();
  }
}

function clock(ctx, match) {
  const seconds = Math.max(0, Math.ceil(match.clock / 60));
  ctx.beginPath();
  const cx = VIEW.width / 2;
  for (let i = 0; i < 6; i += 1) {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    ctx.lineTo(cx + Math.cos(a) * 44, 52 + Math.sin(a) * 44);
  }
  ctx.closePath();
  ctx.fillStyle = '#0d0a10';
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, String(seconds), cx, 54, 40, seconds <= 10 ? '#ff6a5b' : '#ffffff');
}

function surgeMeter(ctx, fighter, side, frame, bottom) {
  const w = 300;
  const h = 16;
  const x = side === 0 ? 70 : VIEW.width - 70 - w;
  const y = bottom - 46;
  const full = fighter.surge >= MATCH.maxSurge;
  slanted(ctx, x - 3, y - 3, w + 6, h + 6, 8);
  ctx.fillStyle = '#0d0a10';
  ctx.fill();
  ctx.fillStyle = '#251d30';
  ctx.fillRect(x + 4, y, w - 8, h);
  const fw = (w - 8) * Math.min(1, fighter.surge / MATCH.maxSurge);
  ctx.fillStyle = full ? (Math.floor(frame / 6) % 2 ? '#ffffff' : fighter.def.colors.glow) : fighter.def.colors.main;
  ctx.fillRect(side === 0 ? x + 4 : x + w - 4 - fw, y, fw, h);
  const label = full ? `TUYỆT CHIÊU SẴN SÀNG • ${fighter.def.moves.surge.name.toUpperCase()}` : 'NĂNG LƯỢNG';
  text(ctx, label, side === 0 ? x : x + w, y - 16, 15, full ? '#ffffff' : '#c9bfd8', side === 0 ? 'left' : 'right', 800);
}

function comboCounter(ctx, combo, side) {
  if (!combo || combo.hidden || combo.count < 2) return;
  const x = side === 0 ? 90 : VIEW.width - 90;
  const pop = Math.max(0, 1 - combo.age / 8) * 10;
  const align = side === 0 ? 'left' : 'right';
  text(ctx, `${combo.count}`, x, 200, 64 + pop, '#ffd23f', align);
  text(ctx, 'LIÊN HOÀN', x + (side === 0 ? 4 : -4), 244, 22, '#ffffff', align);
  text(ctx, `${combo.damage} SÁT THƯƠNG`, x + (side === 0 ? 4 : -4), 270, 16, '#ffb0a0', align, 800);
}

export function drawBanner(ctx, banner) {
  if (!banner) return;
  const t = banner.age / banner.life;
  const scale = banner.age < 8 ? 1.6 - banner.age * 0.075 : 1;
  const alpha = t > 0.85 ? (1 - t) / 0.15 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(VIEW.width / 2, banner.small ? 200 : 300);
  ctx.scale(scale, scale);
  if (!banner.small) {
    ctx.fillStyle = 'rgba(13,10,16,0.55)';
    ctx.fillRect(-VIEW.width / 2, -60, VIEW.width, 120);
  }
  const size = banner.big ? 130 : banner.small ? 46 : 96;
  text(ctx, banner.text.replace(/^ROUND /, 'HIỆP ').replace(/^FIGHT$/, 'ĐẤU!').replace(/^TIME UP$/, 'HẾT GIỜ').replace(/^DRAW$/, 'HÒA'), 0, 0, size, banner.color ?? (banner.big ? '#ff5a4a' : '#ffd23f'));
  if (banner.sub) text(ctx, banner.sub, 0, -44, 20, '#ffffff');
  ctx.restore();
}

export function drawHud(ctx, match, bottom = VIEW.height) {
  const [a, b] = match.fighters;
  healthBar(ctx, a, 0);
  healthBar(ctx, b, 1);
  roundPips(ctx, match.wins[0], 0);
  roundPips(ctx, match.wins[1], 1);
  clock(ctx, match);
  surgeMeter(ctx, a, 0, match.frame, bottom);
  surgeMeter(ctx, b, 1, match.frame, bottom);
  comboCounter(ctx, match.effects.combo[0], 0);
  comboCounter(ctx, match.effects.combo[1], 1);
  text(ctx, `HIỆP ${match.round}`, VIEW.width / 2, 112, 16, '#c9bfd8', 'center', 800);
}

export { text as drawText };
