// The water seen in cutaway: depth gradient, light shafts, the seabed with reeds, kelp and rocks, and the bright surface line.
import { W, H, WATER_Y } from '../config.js';
import { rgb, mix } from '../clock.js';
import { seabedY, surfaceY } from '../spots.js';
import { hash01 } from '../random.js';

export function drawUnderwater(ctx, pal, t) {
  const body = new Path2D();
  body.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) body.lineTo(x, surfaceY(x, t));
  body.lineTo(W, H);
  body.closePath();
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, rgb(pal.water));
  g.addColorStop(1, rgb(pal.deep));
  ctx.fillStyle = g;
  ctx.fill(body);

  ctx.save();
  ctx.clip(body);
  drawShafts(ctx, pal, t);
  drawMotes(ctx, pal, t);
  drawKelp(ctx, pal, t);
  drawSeabed(ctx, pal);
  ctx.restore();
}

function drawShafts(ctx, pal, t) {
  if (pal.light < 0.3) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = 90 + i * 175 + Math.sin(t * 0.3 + i) * 30;
    const a = 0.06 * pal.light;
    const g = ctx.createLinearGradient(0, WATER_Y, 0, WATER_Y + 300);
    g.addColorStop(0, `rgba(220,245,255,${a})`);
    g.addColorStop(1, 'rgba(220,245,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 40, WATER_Y);
    ctx.lineTo(x + 130, WATER_Y + 320);
    ctx.lineTo(x + 50, WATER_Y + 320);
    ctx.fill();
  }
  ctx.restore();
}

function drawMotes(ctx, pal, t) {
  const night = 1 - pal.light;
  for (let i = 0; i < 60; i++) {
    const x = (hash01(i + 7) * W + t * 4) % W;
    const y = WATER_Y + 20 + ((hash01(i + 70) * 420 - t * 3 * (0.5 + hash01(i))) % 420 + 420) % 420;
    const glow = night > 0.5 && x > 820;
    ctx.fillStyle = glow ? `rgba(120,255,220,${0.5 * night})` : `rgba(230,245,255,${0.12 + 0.1 * pal.light})`;
    ctx.fillRect(x, y, glow ? 2.4 : 1.6, glow ? 2.4 : 1.6);
  }
}

function drawSeabed(ctx, pal) {
  const sand = mix([176, 148, 100], pal.deep, 0.35 + (1 - pal.light) * 0.4);
  const mud = mix([70, 64, 56], pal.deep, 0.55);
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 10) ctx.lineTo(x, seabedY(x));
  ctx.lineTo(W, H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, WATER_Y + 100, 0, H);
  g.addColorStop(0, rgb(sand));
  g.addColorStop(0.45, rgb(mix(sand, mud, 0.55)));
  g.addColorStop(1, rgb(mix(mud, pal.deep, 0.5)));
  ctx.fillStyle = g;
  ctx.fill();
  // sand ripples and a sunlit rim along the bed
  ctx.strokeStyle = rgb(mix(sand, [255, 240, 200], 0.25), 0.7);
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 10) {
    if (x === 0) ctx.moveTo(x, seabedY(x) + 1); else ctx.lineTo(x, seabedY(x) + 1);
  }
  ctx.stroke();
  ctx.strokeStyle = rgb(mix(sand, pal.deep, 0.35), 0.5);
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) {
    const x = hash01(i + 700) * W;
    const y = seabedY(x) + 14 + hash01(i + 740) * 140;
    if (y > H) continue;
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.quadraticCurveTo(x, y - 5, x + 16, y);
    ctx.stroke();
  }
  for (let i = 0; i < 70; i++) {
    const x = hash01(i + 800) * W;
    const y = seabedY(x) + 8 + hash01(i + 860) * 200;
    ctx.fillStyle = rgb(mix([120, 110, 95], pal.deep, 0.4 + hash01(i + 900) * 0.3));
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + hash01(i) * 4, 1.5 + hash01(i) * 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // rocks and shells
  for (let i = 0; i < 26; i++) {
    const x = hash01(i + 300) * W;
    const y = seabedY(x);
    const r = 5 + hash01(i + 330) * 14;
    ctx.fillStyle = rgb(mix([92, 90, 84], pal.deep, 0.45 + hash01(i) * 0.2));
    ctx.beginPath();
    ctx.ellipse(x, y + 2, r * 1.4, r * 0.8, 0, Math.PI, 0);
    ctx.fill();
  }
}

// Reeds in the shallows and kelp ribbons on the drop, swaying with the swell.
function drawKelp(ctx, pal, t) {
  ctx.lineCap = 'round';
  const kelp = mix([60, 110, 50], pal.deep, 0.35 + (1 - pal.light) * 0.35);
  for (let i = 0; i < 12; i++) {
    const x = 440 + i * 34 + hash01(i + 500) * 16;
    const base = seabedY(x);
    const top = WATER_Y + 40 + hash01(i + 520) * 110;
    ctx.strokeStyle = rgb(kelp, 0.9);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, base);
    for (let y = base; y > top; y -= 8) {
      const k = (base - y) / (base - top);
      ctx.lineTo(x + Math.sin(t * 0.9 + y * 0.03 + i) * 10 * k, y);
    }
    ctx.stroke();
    ctx.fillStyle = rgb(mix(kelp, [120, 150, 60], 0.3), 0.85);
    for (let y = base - 20; y > top; y -= 26) {
      const k = (base - y) / (base - top);
      const sx = x + Math.sin(t * 0.9 + y * 0.03 + i) * 10 * k;
      ctx.beginPath();
      ctx.ellipse(sx + 8, y, 10, 4, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawReeds(ctx, pal, t) {
  const reed = mix([70, 100, 40], pal.hillNear, 0.35);
  ctx.lineCap = 'round';
  for (let i = 0; i < 20; i++) {
    const x = 14 + i * 17 + hash01(i + 600) * 8;
    if (x > 300) break;
    const base = seabedY(x);
    const top = WATER_Y - 20 - hash01(i + 620) * 60 + x * 0.12;
    const sway = Math.sin(t * 0.8 + i) * 5;
    ctx.strokeStyle = rgb(reed);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + sway * 0.3, (base + top) / 2, x + sway, top);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = rgb(mix(reed, [90, 60, 30], 0.6));
      ctx.beginPath();
      ctx.ellipse(x + sway, top + 8, 3, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// The surface line, a glitter path under the sun or moon, and a lantern's warm streak.
export function drawSurface(ctx, pal, hour, t, lanternX) {
  ctx.save();
  ctx.strokeStyle = rgb(mix(pal.horizon, [255, 255, 255], 0.4), 0.75);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = surfaceY(x, t);
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const p = hour < 20.2 && hour > 4.6 ? (hour - 5) / 15 : null;
  const gx = p !== null ? 80 + p * 1120 : 1120 - (((hour >= 18 ? hour - 18.8 : hour + 5.2) / 10.6) * 760);
  const tone = p !== null ? mix([255, 240, 200], pal.horizon, 0.3) : [220, 228, 255];
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 4 + i * 4.5;
    const w = 50 - i * 1.4 + Math.sin(t * 3 + i * 1.7) * 10;
    ctx.fillStyle = rgb(tone, 0.32 * (1 - i / 26));
    ctx.fillRect(gx - w / 2 + Math.sin(t * 2 + i) * 6, y, w, 1.6);
  }
  const dark = 1 - pal.light;
  if (lanternX !== null && dark > 0.3) {
    for (let i = 0; i < 16; i++) {
      const w = 26 - i + Math.sin(t * 4 + i) * 5;
      ctx.fillStyle = `rgba(255,190,90,${0.35 * dark * (1 - i / 16)})`;
      ctx.fillRect(lanternX - w / 2 + Math.sin(t * 3 + i) * 3, WATER_Y + 6 + i * 4, w, 1.8);
    }
  }
  ctx.restore();
}
