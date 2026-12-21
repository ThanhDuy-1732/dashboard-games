// The sky by the hour: gradient, stars, sun and moon, drifting clouds, the hills, cottages and the lighthouse.
import { W, WATER_Y } from '../config.js';
import { rgb, mix } from '../clock.js';
import { hash01 } from '../random.js';

export function drawSky(ctx, pal, hour, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, rgb(pal.top));
  g.addColorStop(0.62, rgb(pal.mid));
  g.addColorStop(1, rgb(pal.horizon));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  const dark = 1 - pal.light;
  drawStars(ctx, dark, t);
  drawSun(ctx, pal, hour);
  drawMoon(ctx, pal, hour);
  drawClouds(ctx, pal, t);
  drawHills(ctx, pal, dark, t);
}

function drawStars(ctx, dark, t) {
  if (dark < 0.35) return;
  ctx.save();
  for (let i = 0; i < 110; i++) {
    const x = hash01(i) * W;
    const y = hash01(i + 400) * (WATER_Y - 90);
    const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
    ctx.fillStyle = `rgba(255,250,235,${(dark - 0.35) * 1.4 * tw * (0.4 + hash01(i + 900) * 0.6)})`;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.restore();
}

function drawSun(ctx, pal, hour) {
  if (hour < 4.6 || hour > 20.2) return;
  const p = (hour - 5) / 15;
  const x = 80 + p * 1120;
  const y = WATER_Y - 30 - Math.sin(Math.max(0, Math.min(1, p)) * Math.PI) * 270;
  const low = 1 - Math.sin(Math.max(0, Math.min(1, p)) * Math.PI);
  const core = mix([255, 246, 214], [255, 150, 80], low);
  const glow = ctx.createRadialGradient(x, y, 10, x, y, 150);
  glow.addColorStop(0, rgb(core, 0.55));
  glow.addColorStop(1, rgb(core, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(x - 150, y - 150, 300, 300);
  ctx.fillStyle = rgb(core);
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
}

function drawMoon(ctx, pal, hour) {
  if (hour < 18.8 && hour > 5.4) return;
  const p = ((hour >= 18 ? hour - 18.8 : hour + 5.2) / 10.6);
  const x = 1120 - p * 760;
  const y = WATER_Y - 60 - Math.sin(p * Math.PI) * 230;
  const glow = ctx.createRadialGradient(x, y, 8, x, y, 110);
  glow.addColorStop(0, 'rgba(230,236,255,0.35)');
  glow.addColorStop(1, 'rgba(230,236,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 110, y - 110, 220, 220);
  ctx.fillStyle = '#eef0ff';
  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgb(pal.top, 0.92);
  ctx.beginPath();
  ctx.arc(x + 9, y - 5, 18, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, pal, t) {
  const tint = mix([255, 255, 255], pal.horizon, 0.45);
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const span = W + 360;
    const x = ((hash01(i + 20) * span + t * (6 + i * 2)) % span) - 180;
    const y = 50 + hash01(i + 40) * 150;
    const s = 0.7 + hash01(i + 60) * 0.8;
    ctx.fillStyle = rgb(mix(tint, pal.mid, 0.3), 0.25 + pal.light * 0.35);
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(x + k * 34 * s, y + Math.sin(k * 1.7) * 6, 46 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function ridge(ctx, color, y0, amp, seed, x0 = 0, x1 = W) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x0, WATER_Y + 2);
  for (let x = x0; x <= x1; x += 20) {
    const y = y0 - amp * (0.5 + 0.5 * Math.sin(x * 0.006 + seed)) - amp * 0.4 * Math.sin(x * 0.017 + seed * 2);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(x1, WATER_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function drawHills(ctx, pal, dark, t) {
  ridge(ctx, rgb(pal.hillFar), WATER_Y - 40, 40, 1.3);
  // the left shore with cottages
  ctx.fillStyle = rgb(pal.hillNear);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 2);
  ctx.lineTo(0, WATER_Y - 120);
  ctx.bezierCurveTo(120, WATER_Y - 135, 230, WATER_Y - 70, 330, WATER_Y + 2);
  ctx.fill();
  const lit = Math.max(0, dark - 0.3) * 1.4;
  for (const [cx, cy, s] of [[48, WATER_Y - 112, 1], [118, WATER_Y - 104, 0.9], [196, WATER_Y - 76, 0.85]]) {
    ctx.fillStyle = rgb(mix(pal.hillNear, [230, 220, 200], 0.35));
    ctx.fillRect(cx, cy, 30 * s, 18 * s);
    ctx.fillStyle = rgb(mix(pal.hillNear, [120, 40, 30], 0.5));
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy);
    ctx.lineTo(cx + 15 * s, cy - 13 * s);
    ctx.lineTo(cx + 34 * s, cy);
    ctx.fill();
    ctx.fillStyle = `rgba(255,200,110,${0.15 + lit})`;
    ctx.fillRect(cx + 6 * s, cy + 6 * s, 6 * s, 6 * s);
    ctx.fillRect(cx + 18 * s, cy + 6 * s, 6 * s, 6 * s);
  }
  // the right headland and its lighthouse
  ctx.fillStyle = rgb(pal.hillNear);
  ctx.beginPath();
  ctx.moveTo(1010, WATER_Y + 2);
  ctx.bezierCurveTo(1080, WATER_Y - 60, 1150, WATER_Y - 96, W, WATER_Y - 100);
  ctx.lineTo(W, WATER_Y + 2);
  ctx.fill();
  const lx = 1182;
  const ly = WATER_Y - 96;
  ctx.fillStyle = rgb(mix([240, 236, 226], pal.hillNear, 0.25));
  ctx.beginPath();
  ctx.moveTo(lx - 12, ly);
  ctx.lineTo(lx - 7, ly - 82);
  ctx.lineTo(lx + 7, ly - 82);
  ctx.lineTo(lx + 12, ly);
  ctx.fill();
  ctx.fillStyle = rgb(mix([190, 50, 50], pal.hillNear, 0.25));
  ctx.fillRect(lx - 10, ly - 30, 20, 12);
  ctx.fillRect(lx - 8, ly - 62, 16, 10);
  ctx.fillStyle = `rgba(255,226,140,${0.5 + lit})`;
  ctx.fillRect(lx - 7, ly - 96, 14, 14);
  ctx.fillStyle = rgb(mix([40, 40, 50], pal.hillNear, 0.3));
  ctx.fillRect(lx - 9, ly - 100, 18, 4);
  if (lit > 0.05) {
    const a = Math.sin(t * 0.7);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(lx, ly - 89, lx - 520 * Math.abs(a), ly - 89);
    beam.addColorStop(0, `rgba(255,236,170,${0.35 * lit})`);
    beam.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 89);
    ctx.lineTo(lx - 520 * a, ly - 89 - 40);
    ctx.lineTo(lx - 520 * a, ly - 89 + 30);
    ctx.fill();
    ctx.restore();
  }
}
