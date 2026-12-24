// Painting projectiles and hit effects: Volta's bolts, sparks and streaks, shock rings, guard
// shields, damage numbers and the full-screen flash of a surge.
import { VIEW } from '../config.js';
import { drawText } from './hud.js';

export function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    const owner = match.fighters[p.owner];
    const c = owner.def.colors;
    const dir = Math.sign(p.vx);
    const big = p.move.weight === 'super';
    ctx.save();
    ctx.translate(p.x, p.y);
    // A crackling tail, then the hot core.
    ctx.strokeStyle = c.spark;
    ctx.lineWidth = big ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 1; i <= 6; i += 1) ctx.lineTo(-dir * i * (big ? 22 : 14), Math.sin(p.age * 1.7 + i * 2.1) * (big ? 16 : 9));
    ctx.stroke();
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, p.w * 0.8);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.35, c.spark);
    glow.addColorStop(1, 'rgba(255,220,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.w * 0.8, p.h * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawEffects(ctx, effects) {
  for (const r of effects.rings) {
    const alpha = 1 - r.age / r.life;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = r.color;
    if (r.shield) {
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, r.facing > 0 ? -1.1 : Math.PI - 1.1, r.facing > 0 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();
    } else if (r.star) {
      // A spiky starburst pointing along the hit.
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      const spikes = 10;
      for (let i = 0; i < spikes * 2; i += 1) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const len = i % 2 === 0 ? r.radius * (i % 4 === 0 ? 1.6 : 1.1) : r.radius * 0.35;
        ctx.lineTo(r.x + Math.cos(a) * len * (Math.cos(a) * r.facing > 0 ? 1.3 : 0.8), r.y + Math.sin(a) * len);
      }
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.stroke();
    } else {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const p of effects.particles) {
    const alpha = 1 - p.age / p.life;
    ctx.globalAlpha = alpha;
    if (p.kind === 'streak') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.kind === 'dust' ? p.size * 2.4 * (0.5 + p.age / p.life) : p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const pop of effects.popups) {
    ctx.globalAlpha = Math.min(1, (pop.life - pop.age) / 12);
    drawText(ctx, pop.text, pop.x, pop.y, pop.big ? 34 : 26, pop.color);
  }
  ctx.globalAlpha = 1;
}

export function drawFlash(ctx, effects) {
  if (effects.flash <= 0) return;
  ctx.fillStyle = `rgba(255,255,255,${effects.flash / 18})`;
  ctx.fillRect(0, -VIEW.height * 2, VIEW.width, VIEW.height * 5); // clipped to the visible stage
}
