import { mulberry32, TAU } from './util.js';
const COLORS = ['#ffcf78', '#ffb347', '#e65a3e', '#5fe6d2', '#fff4dc', '#9cc45e', '#b48cff', '#ff8fb8'];
export function makeConfetti(seed, count = 110) {
  const rand = mulberry32(seed);
  const bits = [];
  for (let i = 0; i < count; i++) {
    bits.push({
      x: rand(),
      y: rand(),
      vy: 0.11 + rand() * 0.16,
      amp: 12 + rand() * 32,
      freq: 0.5 + rand() * 1.2,
      phase: rand() * TAU,
      rot: rand() * TAU,
      vr: (rand() - 0.5) * 5,
      w: 5 + rand() * 8,
      h: 2.4 + rand() * 3.6,
      color: COLORS[Math.floor(rand() * COLORS.length)],
      streamer: rand() < 0.22,
      len: 18 + rand() * 30,
    });
  }
  return bits;
}
export function drawConfetti(ctx, bits, t, w = 1280, h = 800, alpha = 1) {
  ctx.save();
  for (const b of bits) {
    const y = ((b.y + t * b.vy) % 1.12) * (h + 120) - 90;
    const x = ((b.x + Math.sin(t * b.freq + b.phase) * 0.035) % 1) * (w + 60) - 30;
    const rot = b.rot + t * b.vr;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha * (0.72 + 0.28 * Math.sin(t * 3 + b.phase));
    ctx.fillStyle = b.color;
    if (b.streamer) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(b.len * 0.4, Math.sin(t * 3 + b.phase) * 8, b.len, Math.sin(t * 2 + b.phase) * 4);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = b.color;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      const squash = 0.35 + 0.65 * Math.abs(Math.cos(t * 2.4 + b.phase));
      ctx.fillRect(-b.w / 2, (-b.h * squash) / 2, b.w, b.h * squash);
    }
    ctx.restore();
  }
  ctx.restore();
}
