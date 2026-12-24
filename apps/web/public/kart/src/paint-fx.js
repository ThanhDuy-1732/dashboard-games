// Draws race effects on top of the world: world-anchored text pops with ink outlines, expanding
// burst rings, bubble pops, splashes and spin stars, sweeping conch wave arcs, boost speed lines,
// a soft vignette, screen flash and the confetti ribbons that rain over the podium card.
import { PALETTE, STAGE, TUNING } from './config.js';
import { TAU, clamp, roundRect } from './util.js';
import { poseAt } from './track.js';
import { popScale } from './effects.js';

const INK = PALETTE.ink;

function projectPoint(proj, race, prog, x, h) {
  const pose = poseAt(race.track, prog);
  const lat = x * pose.hw;
  return proj(pose.x + pose.nx * lat, pose.z + pose.nz * lat, h);
}

export function paintWorldFx(ctx, race, proj) {
  const fx = race.fx;
  // conch waves
  for (const w of race.items.waves) {
    const travel = w.prog - w.originProg;
    const life = clamp(1 - w.age / w.life, 0, 1);
    for (let k = 0; k < 4; k++) {
      const back = k * 3.2 + 1.2;
      const s = w.prog - back;
      if (s < w.originProg - 1) continue;
      const p = poseAt(race.track, s);
      const center = proj(p.x + p.nx * w.x * p.hw, p.z + p.nz * w.x * p.hw, 0.25);
      if (!center.visible || center.rz > 90) continue;
      const halfW = (1.4 + Math.max(0, travel - back) * TUNING.conchSpread) * p.hw;
      const widthPx = Math.max(10, halfW * 2 / (p.hw * 2) * (2.0 * center.scale));
      const alpha = life * (1 - k * 0.18);
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.lineCap = 'round';
      for (const [lw, col] of [[Math.max(8, center.scale * 0.5), '#FF8A5C'], [Math.max(4, center.scale * 0.24), '#FFF3DC']]) {
        ctx.strokeStyle = col; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.ellipse(center.sx, center.sy - center.scale * 0.5, widthPx * 0.55, Math.max(6, center.scale * 0.62), 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      }
      ctx.restore();
    }
  }
  // bursts
  for (const b of fx.bursts) {
    const g = projectPoint(proj, race, b.prog, b.x, 0.2);
    if (!g.visible || g.rz > 110) continue;
    const u = clamp(b.age / b.life, 0, 1), sc = Math.max(3, g.scale);
    if (b.kind === 'ring') {
      ctx.save(); ctx.globalAlpha = (1 - u) * 0.95;
      for (let k = 0; k < 2; k++) {
        const rr = (0.4 + u * 2.2 + k * 0.5) * sc;
        ctx.strokeStyle = INK; ctx.lineWidth = Math.max(4, sc * 0.16);
        ctx.beginPath(); ctx.ellipse(g.sx, g.sy, rr, rr * 0.42, 0, 0, TAU); ctx.stroke();
        ctx.strokeStyle = b.color; ctx.lineWidth = Math.max(2.5, sc * 0.09);
        ctx.beginPath(); ctx.ellipse(g.sx, g.sy, rr, rr * 0.42, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    } else if (b.kind === 'bubbles') {
      for (let k = 0; k < b.n; k++) {
        const a = k * 2.4 + b.prog * 0.3;
        const px = g.sx + Math.cos(a) * (0.3 + u * 1.6) * sc, py = g.sy - (0.6 + u * 2.2 + (k % 3) * 0.4) * sc;
        const rr = Math.max(2, (0.14 + (k % 3) * 0.05) * sc * (1 - u * 0.4));
        ctx.globalAlpha = 1 - u;
        ctx.fillStyle = k % 2 ? '#B9F6FF' : '#E7C6FF'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, rr * 0.18);
        ctx.beginPath(); ctx.arc(px, py, rr, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(px - rr * 0.3, py - rr * 0.3, rr * 0.25, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (b.kind === 'splash' || b.kind === 'puff') {
      const n = b.n;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU + b.prog;
        const sp = (b.kind === 'splash' ? 1.9 : 1.1);
        const px = g.sx + Math.cos(a) * u * sp * sc, py = g.sy - Math.sin(u * Math.PI) * (b.kind === 'splash' ? 1.6 : 0.8) * sc - Math.abs(Math.sin(a)) * u * 0.5 * sc;
        const rr = Math.max(2, sc * (0.12 + (k % 2) * 0.05) * (1 - u * 0.5));
        ctx.globalAlpha = 1 - u;
        ctx.fillStyle = b.kind === 'splash' ? '#DFFFF8' : '#FFF3DC'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, rr * 0.22);
        ctx.beginPath(); ctx.ellipse(px, py, rr, rr * (b.kind === 'splash' ? 1.25 : 1), 0, 0, TAU); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (b.kind === 'spin') {
      for (let k = 0; k < 5; k++) {
        const a = u * 5.2 + k * (TAU / 5);
        const px = g.sx + Math.cos(a) * 1.15 * sc, py = g.sy - 1.7 * sc + Math.sin(a) * 0.34 * sc;
        const rr = Math.max(2, 0.2 * sc * (1 - u * 0.35));
        ctx.globalAlpha = 1 - u * 0.7;
        drawStar(ctx, px, py, rr, rr * 0.45, 5, '#FFD257');
      }
      ctx.globalAlpha = 1;
    }
  }
  // pops (text)
  for (const p of fx.pops) {
    const g = projectPoint(proj, race, p.prog, p.x, 2.35);
    if (!g.visible || g.rz > 110) continue;
    const u = clamp(p.age / p.life, 0, 1);
    const rise = u * 34;
    const base = p.size || (p.big ? 46 : 32);
    const fs = base * clamp(g.scale / 44, 0.72, 1.3) * popScale(p);
    ctx.save();
    ctx.globalAlpha = u > 0.78 ? (1 - u) / 0.22 : 1;
    ctx.translate(g.sx, g.sy - rise - fs * 0.6);
    ctx.font = `900 ${fs}px "Arial Black", "Arial Bold", Impact, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(4, fs * 0.2);
    ctx.strokeText(p.text, 0, 0);
    ctx.fillStyle = p.color; ctx.fillText(p.text, 0, 0);
    if (p.sub) {
      const fs2 = fs * 0.48;
      ctx.font = `900 ${fs2}px "Arial Black", Impact, sans-serif`;
      ctx.lineWidth = Math.max(3, fs2 * 0.22); ctx.strokeText(p.sub, 0, fs * 0.72);
      ctx.fillStyle = PALETTE.cream; ctx.fillText(p.sub, 0, fs * 0.72);
    }
    ctx.restore();
  }
}

function drawStar(ctx, x, y, r1, r2, points, fill) {
  ctx.beginPath();
  for (let k = 0; k < points * 2; k++) {
    const a = -Math.PI / 2 + k * Math.PI / points;
    const rr = k % 2 === 0 ? r1 : r2;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, r1 * 0.16); ctx.stroke();
}

/** Speed lines and drift wind streaks radiating from the vanishing point on the player's boost. */
export function paintSpeedLines(ctx, race, animT) {
  const p = race.player;
  const intensity = (p.boostTimer > 0 ? clamp(p.boostPower / 0.38, 0.35, 1) : 0) + (p.drift.active ? 0.22 : 0);
  if (intensity <= 0.05) return;
  const cx = STAGE.CX, cy = STAGE.HORIZON + 60;
  ctx.save();
  ctx.lineCap = 'round';
  const n = Math.round(18 + intensity * 16);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + Math.sin(animT * 3 + k) * 0.05;
    const ph = (animT * (2.6 + (k % 3) * 0.7) + k * 0.371) % 1;
    const r0 = 260 + ph * 560, r1 = r0 + 70 + intensity * 130;
    const x0 = cx + Math.cos(a) * r0 * 1.25, y0 = cy + Math.sin(a) * r0 * 0.78;
    const x1 = cx + Math.cos(a) * r1 * 1.25, y1 = cy + Math.sin(a) * r1 * 0.78;
    if (x0 < -60 || x0 > STAGE.W + 60 || y0 < -60 || y0 > STAGE.H + 60) continue;
    ctx.strokeStyle = p.boostKind === 'riptide' ? 'rgba(255, 238, 180, 0.75)' : 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 2 + intensity * 3.2 * (k % 2 ? 0.7 : 1);
    ctx.globalAlpha = clamp((1 - ph) * intensity * 1.2, 0, 0.85);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore();
}

export function paintVignette(ctx) {
  const g = ctx.createRadialGradient(STAGE.W / 2, STAGE.H * 0.52, STAGE.H * 0.36, STAGE.W / 2, STAGE.H * 0.52, STAGE.W * 0.72);
  g.addColorStop(0, 'rgba(18, 38, 58, 0)'); g.addColorStop(1, 'rgba(18, 38, 58, 0.26)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, STAGE.W, STAGE.H);
}

export function paintFlash(ctx, fx) {
  if (fx && fx.flash > 0.01) {
    ctx.save(); ctx.globalAlpha = clamp(fx.flash, 0, 0.6);
    ctx.fillStyle = fx.flashColor || '#FFFFFF'; ctx.fillRect(0, 0, STAGE.W, STAGE.H); ctx.restore();
  }
}

export function paintConfetti(ctx, fx) {
  for (const c of fx.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.color; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    roundRect(ctx, -c.w / 2, -c.h / 2, c.w, c.h, 3);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

export function paintDriftPipsFx(ctx, x, y, level, t) {
  // small helper reused by HUD: nothing here yet, pips painted by hud.js
  void x; void y; void level; void t;
}
