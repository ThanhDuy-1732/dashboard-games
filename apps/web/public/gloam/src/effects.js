// Splashes, ripples, bubbles, floating numbers, the message toast and screen shake.
import { WATER_Y, FONT } from './config.js';

export const createEffects = () => ({ drops: [], ripples: [], bubbles: [], pops: [], toast: null, shake: 0 });

export function splash(fx, x, y, power, rng) {
  const n = Math.round(8 + power * 22);
  for (let i = 0; i < n; i++) {
    fx.drops.push({
      x: x + rng.range(-8, 8), y,
      vx: rng.range(-1, 1) * (50 + power * 130), vy: -rng.range(90, 170 + power * 260),
      r: rng.range(1.4, 2.4 + power * 2),
    });
  }
  ripple(fx, x, y, power);
}

export function ripple(fx, x, y, power = 0.5) {
  fx.ripples.push({ x, y, r: 4, max: 26 + power * 80, life: 1 });
}

export function bubbles(fx, x, y, n, rng) {
  for (let i = 0; i < n; i++) fx.bubbles.push({ x: x + rng.range(-6, 6), y: y + rng.range(-6, 6), r: rng.range(1.5, 3.5), vy: rng.range(30, 60), life: rng.range(0.8, 1.6) });
}

export function pop(fx, x, y, text, color) {
  fx.pops.push({ x, y, text, color, life: 1.6 });
}

export function toast(fx, text, color = '#f3ead2', dur = 2.4) {
  fx.toast = { text, color, life: dur, dur };
}

export function shake(fx, amount) {
  fx.shake = Math.max(fx.shake, amount);
}

export function updateEffects(fx, dt) {
  for (const d of fx.drops) { d.vy += 560 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
  fx.drops = fx.drops.filter((d) => !(d.vy > 0 && d.y > WATER_Y + 4));
  for (const r of fx.ripples) { r.r += (r.max - r.r) * dt * 2.2; r.life -= dt * 0.9; }
  fx.ripples = fx.ripples.filter((r) => r.life > 0);
  for (const b of fx.bubbles) { b.y -= b.vy * dt; b.life -= dt; }
  fx.bubbles = fx.bubbles.filter((b) => b.life > 0 && b.y > WATER_Y);
  for (const p of fx.pops) { p.y -= 34 * dt; p.life -= dt; }
  fx.pops = fx.pops.filter((p) => p.life > 0);
  if (fx.toast) { fx.toast.life -= dt; if (fx.toast.life <= 0) fx.toast = null; }
  fx.shake = Math.max(0, fx.shake - dt * 12);
}

export function drawRipples(ctx, fx) {
  ctx.save();
  for (const r of fx.ripples) {
    ctx.strokeStyle = `rgba(235,245,255,${0.55 * r.life})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const b of fx.bubbles) {
    ctx.strokeStyle = `rgba(220,240,255,${0.6 * Math.min(1, b.life)})`;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSpray(ctx, fx) {
  ctx.save();
  ctx.fillStyle = 'rgba(232,244,255,0.85)';
  for (const d of fx.drops) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.font = `bold 26px ${FONT}`;
  for (const p of fx.pops) {
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,14,26,0.7)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}
