// Procedural kart and driver sprites (rear 3/4 chase view) with bold navy contours: Pip's
// coral Kettle and five distinct rivals (Peri the snail, Skitter the shrimp, Puff the pufferfish,
// Tangelo the octopus, Turt the sea turtle). Also paints drift sparks, boost flames, shield
// bubbles, spin/hop motion, shadows, and the six-kart starting-grid diorama on the title screen.
import { KART_DEFS, PALETTE } from './config.js';
import { TAU, clamp, lerp, roundRect, panel } from './util.js';
import { worldPose } from './track.js';

const INK = PALETTE.ink;
const SHAPES = {
  kettle: { w: 0.36, top: -0.47, spoiler: true, pipes: 2, wheelW: 0.17 },
  peri: { w: 0.35, top: -0.49, spoiler: false, pipes: 1, wheelW: 0.17 },
  skitter: { w: 0.29, top: -0.42, spoiler: true, pipes: 2, wheelW: 0.15 },
  puff: { w: 0.41, top: -0.50, spoiler: false, pipes: 1, wheelW: 0.18 },
  tangelo: { w: 0.37, top: -0.46, spoiler: true, pipes: 2, wheelW: 0.17 },
  turt: { w: 0.40, top: -0.48, spoiler: false, pipes: 1, wheelW: 0.19 },
};
const DEF = Object.fromEntries(KART_DEFS.map((d) => [d.id, d]));

function rr(ctx, x, y, w, h, r) { roundRect(ctx, x, y, w, h, r); }

function wheel(ctx, cx, cy, w, h, hub, angled) {
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(angled || 0);
  rr(ctx, -w / 2, -h / 2, w, h, w * 0.32);
  ctx.fillStyle = '#1B2A3C'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 0.04; ctx.stroke();
  rr(ctx, -w * 0.32, -h * 0.2, w * 0.64, h * 0.42, w * 0.2);
  ctx.fillStyle = hub; ctx.fill();
  ctx.lineWidth = 0.024; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  rr(ctx, -w * 0.36, -h * 0.44, w * 0.5, h * 0.1, 0.02); ctx.fill();
  ctx.restore();
}

function flame(ctx, x, y, power, kind, t) {
  const flick = 1 + Math.sin(t * 34 + x * 40) * 0.16;
  const len = (0.24 + power * 0.62) * flick;
  const col = kind === 'riptide' ? '#FFD257' : kind === 'pad' ? '#6BF2E2' : kind === 'drift' ? '#FF7A5C' : '#FFB347';
  const inner = kind === 'riptide' ? '#8FF2E2' : kind === 'pad' ? '#FFFFFF' : '#FFF3DC';
  for (const [ww, hh, c] of [[0.13, len, col], [0.07, len * 0.62, inner]]) {
    ctx.beginPath();
    ctx.moveTo(x - ww / 2, y);
    ctx.quadraticCurveTo(x - ww * 0.7, y + hh * 0.45, x + Math.sin(t * 40 + x * 30) * 0.025, y + hh);
    ctx.quadraticCurveTo(x + ww * 0.7, y + hh * 0.45, x + ww / 2, y);
    ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 0.022; ctx.stroke();
  }
}

function driftSparks(ctx, dir, level, t, w) {
  const col = level >= 3 ? '#FFE7D8' : level === 2 ? '#FFB52E' : level === 1 ? '#6BF2E2' : '#FFF3DC';
  const glow = level >= 3 ? 'rgba(255,170,130,0.85)' : level === 2 ? 'rgba(255,181,46,0.8)' : level === 1 ? 'rgba(107,242,226,0.8)' : 'rgba(255,243,220,0.55)';
  for (const sx of [-1, 1]) {
    const bx = sx * (w + 0.1), by = -0.02;
    const r = 0.14 + level * 0.045;
    const g = ctx.createRadialGradient(bx, by, 0.01, bx, by, r * 2.4);
    g.addColorStop(0, glow); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r * 2.4, 0, TAU); ctx.fill();
    const count = 6 + level * 2;
    for (let k = 0; k < count; k++) {
      const ph = (t * (3.2 + level * 0.9) + k * 0.31 + (sx > 0 ? 0.5 : 0)) % 1;
      const ang = (-0.2 + (k * 1.7) % 1.2) * (sx > 0 ? 1 : -1) * 0.7 + (dir > 0 ? 0.3 : -0.3);
      const px = bx + Math.cos(ang) * (0.1 + ph * (0.36 + level * 0.1)) * (sx * 0.7 + 0.3) - sx * dir * 0.04;
      const py = by - Math.abs(Math.sin(ang)) * (0.05 + ph * (0.32 + level * 0.08));
      const sr = (0.046 + level * 0.018) * (1 - ph * 0.6);
      ctx.fillStyle = k % 3 === 0 ? '#FFFFFF' : col; ctx.globalAlpha = 1 - ph * 0.7;
      ctx.beginPath();
      ctx.moveTo(px, py - sr * 1.8); ctx.lineTo(px + sr * 0.75, py - sr * 0.32); ctx.lineTo(px + sr * 1.7, py); ctx.lineTo(px + sr * 0.75, py + sr * 0.32);
      ctx.lineTo(px, py + sr * 1.6); ctx.lineTo(px - sr * 0.75, py + sr * 0.32); ctx.lineTo(px - sr * 1.6, py); ctx.lineTo(px - sr * 0.75, py - sr * 0.32);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function paintDriver(ctx, id, def) {
  const ink = INK;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (id === 'kettle') {
    // Pip the hermit crab: spiral shell helmet, eye stalks, two claws on the wheel
    rr(ctx, -0.21, -0.55, 0.42, 0.11, 0.05); ctx.fillStyle = '#1E3350'; ctx.fill(); ctx.lineWidth = 0.03; ctx.strokeStyle = ink; ctx.stroke();
    ctx.lineWidth = 0.06; ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(-0.25, -0.48); ctx.lineTo(0.25, -0.48); ctx.stroke();
    ctx.lineWidth = 0.03; ctx.strokeStyle = '#F4E8D0'; ctx.beginPath(); ctx.moveTo(-0.25, -0.48); ctx.lineTo(0.25, -0.48); ctx.stroke();
    for (const sx of [-1, 1]) {
      // eye stalks
      const ex = sx * 0.135, ey = -0.86;
      ctx.strokeStyle = ink; ctx.lineWidth = 0.055; ctx.beginPath(); ctx.moveTo(sx * 0.075, -0.62); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = def.body; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(sx * 0.075, -0.62); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.fillStyle = '#FFFDF5'; ctx.strokeStyle = ink; ctx.lineWidth = 0.032; ctx.beginPath(); ctx.arc(ex, ey, 0.052, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(ex + 0.012, ey - 0.006, 0.022, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ex + 0.002, ey - 0.018, 0.008, 0, TAU); ctx.fill();
      // claws on wheel
      const cx = sx * 0.285, cy = -0.49;
      ctx.fillStyle = def.body; ctx.strokeStyle = ink; ctx.lineWidth = 0.036;
      ctx.beginPath(); ctx.ellipse(cx, cy, 0.085, 0.065, sx * 0.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx + sx * 0.05, cy - 0.06, 0.055, 0.04, sx * 0.8, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = def.body2; ctx.beginPath(); ctx.arc(cx - sx * 0.02, cy - 0.01, 0.025, 0, TAU); ctx.fill();
    }
    // head peeking under shell
    ctx.fillStyle = def.body; ctx.strokeStyle = ink; ctx.lineWidth = 0.034;
    ctx.beginPath(); ctx.ellipse(0, -0.585, 0.145, 0.085, 0, 0, TAU); ctx.fill(); ctx.stroke();
    // spiral shell helmet
    ctx.fillStyle = '#FFF3DC'; ctx.strokeStyle = ink; ctx.lineWidth = 0.042;
    ctx.beginPath(); ctx.arc(0, -0.715, 0.185, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F7C56A'; ctx.beginPath(); ctx.arc(0.02, -0.7, 0.125, 0, TAU); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 0.032;
    ctx.beginPath();
    for (let a = 0; a < 7.2; a += 0.22) { const rr2 = 0.02 + a * 0.017; const px = 0.02 + Math.cos(a) * rr2, py = -0.70 + Math.sin(a) * rr2; if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.stroke();
    ctx.strokeStyle = def.body; ctx.lineWidth = 0.03;
    ctx.beginPath(); ctx.arc(0, -0.715, 0.155, Math.PI * 0.15, Math.PI * 0.75); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(-0.065, -0.78, 0.032, 0, TAU); ctx.fill();
  } else if (id === 'peri') {
    ctx.fillStyle = def.body; ctx.strokeStyle = ink; ctx.lineWidth = 0.034;
    ctx.beginPath(); ctx.ellipse(0, -0.585, 0.13, 0.075, 0, 0, TAU); ctx.fill(); ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.strokeStyle = ink; ctx.lineWidth = 0.048; ctx.beginPath(); ctx.moveTo(sx * 0.06, -0.62); ctx.quadraticCurveTo(sx * 0.1, -0.78, sx * 0.13, -0.86); ctx.stroke();
      ctx.strokeStyle = def.body2; ctx.lineWidth = 0.024; ctx.beginPath(); ctx.moveTo(sx * 0.06, -0.62); ctx.quadraticCurveTo(sx * 0.1, -0.78, sx * 0.13, -0.86); ctx.stroke();
      ctx.fillStyle = '#FFFDF5'; ctx.strokeStyle = ink; ctx.lineWidth = 0.026; ctx.beginPath(); ctx.arc(sx * 0.13, -0.87, 0.04, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(sx * 0.138, -0.874, 0.017, 0, TAU); ctx.fill();
    }
    // tall spiral shell
    ctx.fillStyle = '#2FB98A'; ctx.strokeStyle = ink; ctx.lineWidth = 0.042;
    ctx.beginPath(); ctx.ellipse(0, -0.74, 0.2, 0.21, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#FFF3DC'; ctx.lineWidth = 0.04;
    ctx.beginPath(); ctx.arc(0, -0.74, 0.145, -2.5, -0.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -0.74, 0.09, -0.3, 2.3); ctx.stroke();
    ctx.strokeStyle = ink; ctx.lineWidth = 0.03;
    ctx.beginPath(); ctx.arc(0, -0.74, 0.06, 0.4, 4.6); ctx.stroke();
    ctx.fillStyle = '#FFF3DC'; ctx.beginPath(); ctx.arc(0.02, -0.75, 0.04, 0, TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.026; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(-0.09, -0.84, 0.05, 0.03, -0.6, 0, TAU); ctx.fill();
  } else if (id === 'skitter') {
    // long antennae
    for (const sx of [-1, 1]) {
      ctx.strokeStyle = ink; ctx.lineWidth = 0.055; ctx.beginPath(); ctx.moveTo(sx * 0.05, -0.66); ctx.bezierCurveTo(sx * 0.16, -0.86, sx * 0.26, -0.94, sx * 0.36, -0.99); ctx.stroke();
      ctx.strokeStyle = def.body; ctx.lineWidth = 0.028; ctx.beginPath(); ctx.moveTo(sx * 0.05, -0.66); ctx.bezierCurveTo(sx * 0.16, -0.86, sx * 0.26, -0.94, sx * 0.36, -0.99); ctx.stroke();
      ctx.fillStyle = def.body; ctx.beginPath(); ctx.arc(sx * 0.36, -0.99, 0.03, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = def.body2; ctx.strokeStyle = ink; ctx.lineWidth = 0.04;
    ctx.beginPath(); ctx.ellipse(0, -0.6, 0.145, 0.115, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = def.body; ctx.beginPath(); ctx.ellipse(0, -0.56, 0.1, 0.07, 0, 0, TAU); ctx.fill();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#FFFDF5'; ctx.strokeStyle = ink; ctx.lineWidth = 0.032; ctx.beginPath(); ctx.arc(sx * 0.085, -0.66, 0.05, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(sx * 0.09, -0.662, 0.022, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(sx * 0.082, -0.674, 0.008, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = ink; ctx.lineWidth = 0.028; ctx.beginPath(); ctx.moveTo(-0.04, -0.55); ctx.lineTo(0.04, -0.55); ctx.stroke();
  } else if (id === 'puff') {
    // starry spikes around the round head
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (1.06 + k * 0.11);
      const x0 = Math.cos(a) * 0.185, y0 = -0.67 + Math.sin(a) * 0.185;
      const x1 = Math.cos(a) * 0.285, y1 = -0.67 + Math.sin(a) * 0.285;
      const nx = -Math.sin(a) * 0.05, ny = Math.cos(a) * 0.05;
      ctx.fillStyle = k % 2 ? '#FFE9A8' : '#FFF3DC'; ctx.strokeStyle = ink; ctx.lineWidth = 0.03;
      ctx.beginPath(); ctx.moveTo(x0 + nx, y0 + ny); ctx.lineTo(x1, y1); ctx.lineTo(x0 - nx, y0 - ny); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = def.body2; ctx.strokeStyle = ink; ctx.lineWidth = 0.042;
    ctx.beginPath(); ctx.arc(0, -0.67, 0.2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(-0.07, -0.76, 0.07, 0, TAU); ctx.fill();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#FFFDF5'; ctx.strokeStyle = ink; ctx.lineWidth = 0.034; ctx.beginPath(); ctx.arc(sx * 0.095, -0.72, 0.056, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(sx * 0.102 + (sx < 0 ? 0.01 : -0.01), -0.722, 0.025, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(sx * 0.09, -0.738, 0.009, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255, 143, 163, 0.75)'; ctx.beginPath(); ctx.arc(sx * 0.15, -0.64, 0.03, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = ink; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.arc(0, -0.625, 0.032, 0.2, Math.PI - 0.2); ctx.stroke();
  } else if (id === 'tangelo') {
    // round octopus head with tentacle arms on the sides
    for (const sx of [-1, 1]) {
      ctx.strokeStyle = ink; ctx.lineWidth = 0.075; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx * 0.16, -0.58); ctx.bezierCurveTo(sx * 0.34, -0.55, sx * 0.38, -0.4, sx * 0.27, -0.42); ctx.stroke();
      ctx.strokeStyle = def.body; ctx.lineWidth = 0.046;
      ctx.beginPath(); ctx.moveTo(sx * 0.16, -0.58); ctx.bezierCurveTo(sx * 0.34, -0.55, sx * 0.38, -0.4, sx * 0.27, -0.42); ctx.stroke();
      ctx.fillStyle = '#FFF3DC'; ctx.beginPath(); ctx.arc(sx * 0.29, -0.47, 0.02, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(sx * 0.325, -0.51, 0.017, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = def.body2; ctx.strokeStyle = ink; ctx.lineWidth = 0.042;
    ctx.beginPath(); ctx.ellipse(0, -0.68, 0.185, 0.205, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(-0.07, -0.78, 0.06, 0.04, -0.5, 0, TAU); ctx.fill();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#FFFDF5'; ctx.strokeStyle = ink; ctx.lineWidth = 0.034; ctx.beginPath(); ctx.arc(sx * 0.082, -0.72, 0.056, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(sx * 0.088, -0.722, 0.026, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(sx * 0.078, -0.738, 0.009, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255, 243, 220, 0.65)'; ctx.beginPath(); ctx.arc(sx * 0.13, -0.8, 0.022, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = ink; ctx.lineWidth = 0.032; ctx.beginPath(); ctx.arc(0, -0.63, 0.035, 0.25, Math.PI - 0.25); ctx.stroke();
  } else {
    // Dune the sea turtle: ochre domed shell with teal head peeking above, teal flippers
    for (const sx of [-1, 1]) {
      ctx.fillStyle = def.body; ctx.strokeStyle = ink; ctx.lineWidth = 0.034;
      ctx.beginPath(); ctx.ellipse(sx * 0.26, -0.52, 0.075, 0.048, sx * 0.6, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = def.body; ctx.strokeStyle = ink; ctx.lineWidth = 0.036;
    ctx.beginPath(); ctx.ellipse(0, -0.92, 0.08, 0.068, 0, 0, TAU); ctx.fill(); ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#FFFDF5'; ctx.beginPath(); ctx.arc(sx * 0.03, -0.935, 0.022, 0, TAU); ctx.fill();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(sx * 0.033, -0.936, 0.011, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#D9A441'; ctx.strokeStyle = ink; ctx.lineWidth = 0.042;
    ctx.beginPath(); ctx.ellipse(0, -0.71, 0.215, 0.185, 0, Math.PI, 0); ctx.quadraticCurveTo(0.21, -0.56, 0, -0.55); ctx.quadraticCurveTo(-0.21, -0.56, -0.215, -0.71); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(18,38,58,0.8)'; ctx.lineWidth = 0.028;
    ctx.beginPath(); ctx.moveTo(-0.13, -0.74); ctx.quadraticCurveTo(0, -0.82, 0.13, -0.74); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.1, -0.64); ctx.quadraticCurveTo(0, -0.7, 0.1, -0.64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -0.9); ctx.lineTo(0, -0.8); ctx.moveTo(-0.07, -0.82); ctx.lineTo(-0.13, -0.74); ctx.moveTo(0.07, -0.82); ctx.lineTo(0.13, -0.74); ctx.stroke();
    ctx.fillStyle = '#FFE2A0'; ctx.beginPath(); ctx.ellipse(-0.08, -0.82, 0.05, 0.025, -0.5, 0, TAU); ctx.fill();
  }
}

/** Paint one kart in local unit space (width ~1.0, ground at y=0); caller translates/scales. */
export function paintKart(ctx, id, o = {}) {
  const def = DEF[id] || DEF.kettle;
  const sh = SHAPES[id] || SHAPES.kettle;
  const t = o.animT || 0;
  const w = sh.w, top = sh.top;

  // drift spark burst behind/around the rear wheels
  if (o.driftDir) driftSparks(ctx, o.driftDir, o.driftLevel || 0, t, w);
  // shield bubble behind body so the kart stays crisp inside it
  if (o.shield) {
    const pul = 1 + 0.03 * Math.sin(t * 7);
    const g = ctx.createRadialGradient(-0.15, -0.5, 0.1, 0, -0.42, 0.62 * pul);
    g.addColorStop(0, 'rgba(160, 240, 255, 0.10)'); g.addColorStop(0.72, 'rgba(111, 216, 242, 0.22)'); g.addColorStop(1, 'rgba(143, 233, 255, 0.55)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -0.42, 0.62 * pul, 0, TAU); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 0.052; ctx.stroke();
    ctx.strokeStyle = '#8FE9FF'; ctx.lineWidth = 0.034; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.03; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -0.42, 0.5 * pul, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
  }

  // wheels
  const ww = sh.wheelW, wh = 0.33;
  const wheelAngle = o.driftDir ? o.driftDir * 0.25 : 0;
  wheel(ctx, -(w + 0.045), -wh / 2, ww, wh, def.accent, -0.05 + wheelAngle * 0.4);
  wheel(ctx, (w + 0.045), -wh / 2, ww, wh, def.accent, 0.05 + wheelAngle * 0.4);

  // exhausts + boost flames
  const pipeXs = sh.pipes === 2 ? [-w * 0.52, w * 0.52] : [w * 0.45];
  if (o.boostPower > 0) {
    for (const px of pipeXs) flame(ctx, px, -0.07, o.boostPower, o.boostKind || 'pad', t);
  }

  // body
  ctx.beginPath();
  ctx.moveTo(-(w + 0.02), -0.13);
  ctx.quadraticCurveTo(-(w + 0.05), -0.3, -(w - 0.03), top + 0.06);
  ctx.quadraticCurveTo(-(w - 0.09), top, -(w - 0.18), top);
  ctx.lineTo(w - 0.18, top);
  ctx.quadraticCurveTo(w - 0.09, top, w - 0.03, top + 0.06);
  ctx.quadraticCurveTo(w + 0.05, -0.3, w + 0.02, -0.13);
  ctx.quadraticCurveTo(w, -0.07, w - 0.1, -0.07);
  ctx.lineTo(-(w - 0.1), -0.07);
  ctx.quadraticCurveTo(-w, -0.07, -(w + 0.02), -0.13);
  ctx.closePath();
  const bg = ctx.createLinearGradient(0, top, 0, -0.06);
  bg.addColorStop(0, def.body2); bg.addColorStop(0.55, def.body); bg.addColorStop(1, def.body);
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 0.042; ctx.stroke();
  // top-left gloss
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath(); ctx.ellipse(-w * 0.45, top + 0.1, w * 0.32, 0.035, -0.35, 0, TAU); ctx.fill();
  // racing stripe
  const stripeW = sh.pipes === 2 ? 0.075 : 0.1;
  rr(ctx, -stripeW / 2, top + 0.02, stripeW, -0.075 - top - 0.02, 0.02);
  ctx.fillStyle = def.accent; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 0.024; ctx.stroke();
  // shell badge on the stripe
  ctx.fillStyle = def.body; ctx.strokeStyle = INK; ctx.lineWidth = 0.026;
  ctx.beginPath(); ctx.arc(0, -0.25, 0.062, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = def.accent; ctx.lineWidth = 0.02;
  ctx.beginPath(); ctx.arc(0, -0.25, 0.032, 0.4, 4.8); ctx.stroke();
  // side vents / rivets
  ctx.fillStyle = INK;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * w * 0.62, -0.2, 0.016, 0, TAU); ctx.fill(); }
  // rear bumper
  rr(ctx, -(w + 0.09), -0.155, (w + 0.09) * 2, 0.095, 0.045);
  ctx.fillStyle = id === 'skitter' || id === 'turt' ? def.accent : '#FFF3DC'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 0.036; ctx.stroke();
  if (id === 'skitter' || id === 'turt') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; rr(ctx, -(w + 0.03), -0.142, (w + 0.03) * 2, 0.028, 0.014); ctx.fill();
  }
  // exhaust pipes
  for (const px of pipeXs) {
    rr(ctx, px - 0.045, -0.115, 0.09, 0.075, 0.03);
    ctx.fillStyle = '#3A4B5E'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.03; ctx.stroke();
    ctx.fillStyle = '#141F2E'; ctx.beginPath(); ctx.ellipse(px, -0.045, 0.034, 0.022, 0, 0, TAU); ctx.fill();
  }
  // spoiler wing
  if (sh.spoiler) {
    for (const sx of [-1, 1]) {
      rr(ctx, sx * (w - 0.14) - 0.028, top - 0.13, 0.056, 0.15, 0.02);
      ctx.fillStyle = '#2A3B50'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.028; ctx.stroke();
    }
    rr(ctx, -(w + 0.04), top - 0.175, (w + 0.04) * 2, 0.08, 0.035);
    ctx.fillStyle = def.accent === '#12263A' ? def.body : def.accent; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 0.038; ctx.stroke();
    for (const sx of [-1, 1]) {
      rr(ctx, sx * (w + 0.04) - (sx > 0 ? 0 : 0.05), top - 0.19, 0.05, 0.12, 0.02);
      ctx.fillStyle = def.body; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.03; ctx.stroke();
    }
  }
  // seat back
  rr(ctx, -0.2, -0.56, 0.4, 0.12, 0.05);
  ctx.fillStyle = '#1E3350'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.032; ctx.stroke();
  // driver
  paintDriver(ctx, id, def);
  // invulnerability blink sparkles
  if (o.blink) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let k = 0; k < 3; k++) { const a = t * 2.2 + k * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * 0.46, -0.42 + Math.sin(a) * 0.3, 0.035, 0, TAU); ctx.fill(); }
  }
}

/** Project a kart into the chase view and paint its shadow, body, drift sparks and effects. */
export function paintKartAt(ctx, kart, proj, race, animT) {
  const pose = worldPose(race.track, kart);
  const g = proj(pose.x, pose.z, 0);
  if (!g.visible || g.rz > 135 || g.sx < -220 || g.sx > 1340) return;
  const pxPerM = g.scale;
  const baseW = 1.95 * pxPerM * (kart.isPlayer ? 1.0 : 1.03);
  if (baseW < 6) return;
  const airLift = kart.airTimer > 0 && kart.airMax > 0 ? Math.sin((1 - kart.airTimer / kart.airMax) * Math.PI) * 1.15 : 0;
  const hopLift = kart.drift.hop > 0 ? Math.sin((1 - kart.drift.hop / 0.12) * Math.PI) * 0.34 : 0;
  const liftM = airLift + hopLift;
  // ground shadow shrinks with height
  const shScale = 1 / (1 + liftM * 0.6);
  ctx.fillStyle = 'rgba(10, 24, 40, 0.3)';
  ctx.beginPath(); ctx.ellipse(g.sx, g.sy, baseW * 0.47 * shScale, baseW * 0.115 * shScale, 0, 0, TAU); ctx.fill();
  ctx.save();
  let alpha = 1;
  if (kart.invuln > 0 && kart.spinTimer <= 0 && !kart.isPlayer) alpha = 0.62 + 0.38 * Math.abs(Math.sin(animT * 22 + kart.index));
  if (kart.invuln > 0 && kart.spinTimer <= 0 && kart.isPlayer) alpha = 0.7 + 0.3 * Math.abs(Math.sin(animT * 26));
  ctx.globalAlpha = alpha;
  ctx.translate(g.sx, g.sy - (liftM * pxPerM) * 1.0);
  const spinTilt = kart.spinTimer > 0 ? Math.sin(kart.spinAngle) : 0;
  const spinLift = kart.spinTimer > 0 ? Math.abs(Math.sin(kart.spinAngle)) * 0.35 : 0;
  ctx.translate(0, -spinLift * baseW);
  ctx.rotate(kart.vis.lean * 0.075 + kart.driftVisual * 0.14);
  // squash horizontally during spin to sell the 360-degree twirl around the vertical axis
  const twirl = kart.spinTimer > 0 ? Math.cos(kart.spinAngle) : 1;
  ctx.scale(baseW * (Math.abs(twirl) < 0.18 ? 0.18 * Math.sign(twirl || 1) : twirl), baseW);
  ctx.rotate(spinTilt * 0.08);
  paintKart(ctx, kart.id, {
    animT: animT + kart.index * 0.37,
    driftDir: kart.drift.active ? kart.drift.dir : 0,
    driftLevel: kart.drift.level,
    boostPower: kart.boostTimer > 0 ? kart.boostPower : 0,
    boostKind: kart.boostKind,
    shield: kart.shield > 0,
    blink: kart.invuln > 0,
  });
  ctx.restore();
  // tiny player marker arrow for readability at distance
  if (kart.isPlayer) {
    const ay = g.sy - baseW * 0.98 - 10;
    ctx.fillStyle = PALETTE.lemon; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(g.sx, ay + 12); ctx.lineTo(g.sx - 11, ay - 4); ctx.lineTo(g.sx + 11, ay - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

/** The title screen hero panel: all six karts staggered on a 2x3 grid in Marmalade Shallows. */
export function paintGridDiorama(ctx, x, y, w, h, animT) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 26); ctx.clip();
  ctx.translate(x, y);
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  sky.addColorStop(0, '#3FB6D9'); sky.addColorStop(0.55, '#8FE3E0'); sky.addColorStop(1, '#FFF1C9');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,246,200,0.35)'; ctx.beginPath(); ctx.arc(w * 0.16, h * 0.16, h * 0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#FFF8DC'; ctx.beginPath(); ctx.arc(w * 0.16, h * 0.16, h * 0.11, 0, TAU); ctx.fill();
  // clouds
  ctx.fillStyle = '#FFFFFF';
  for (const [cx, cy, s] of [[0.42, 0.15, 1], [0.78, 0.22, 0.8]]) {
    for (const [dx, dy, r] of [[-30, 4, 20], [-6, -6, 26], [22, 0, 22], [46, 6, 16]]) { ctx.beginPath(); ctx.arc(w * cx + dx * s, h * cy + dy * s, r * s, 0, TAU); ctx.fill(); }
  }
  // distant headland
  ctx.fillStyle = '#5FC7A6';
  ctx.beginPath(); ctx.moveTo(0, h * 0.42); ctx.quadraticCurveTo(w * 0.14, h * 0.28, w * 0.3, h * 0.4); ctx.quadraticCurveTo(w * 0.42, h * 0.33, w * 0.55, h * 0.42); ctx.lineTo(w * 0.55, h * 0.5); ctx.lineTo(0, h * 0.5); ctx.fill();
  ctx.fillStyle = '#3CA98F';
  ctx.beginPath(); ctx.moveTo(w * 0.72, h * 0.42); ctx.quadraticCurveTo(w * 0.85, h * 0.3, w, h * 0.38); ctx.lineTo(w, h * 0.5); ctx.lineTo(w * 0.72, h * 0.5); ctx.fill();
  // sea + sand
  const sea = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.56);
  sea.addColorStop(0, '#7FE3D6'); sea.addColorStop(1, '#17A7A0');
  ctx.fillStyle = sea; ctx.fillRect(0, h * 0.42, w, h * 0.14);
  ctx.strokeStyle = 'rgba(255,246,220,0.7)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(w * 0.05, h * (0.47 + i * 0.025)); ctx.quadraticCurveTo(w * 0.12, h * (0.46 + i * 0.025), w * 0.2, h * (0.47 + i * 0.025)); ctx.stroke(); }
  const sand = ctx.createLinearGradient(0, h * 0.52, 0, h);
  sand.addColorStop(0, '#F6E3BC'); sand.addColorStop(1, '#E9C489');
  ctx.fillStyle = sand; ctx.fillRect(0, h * 0.52, w, h * 0.48);
  // tide pools at the sides
  for (const [px, py, rx, ry, col] of [[w * 0.1, h * 0.78, w * 0.14, h * 0.075, '#58D6C4'], [w * 0.9, h * 0.7, w * 0.13, h * 0.06, '#58D6C4']]) {
    ctx.fillStyle = '#FFF3DC'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(px, py, rx + 8, ry + 5, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(px - rx * 0.25, py - ry * 0.15, rx * 0.4, ry * 0.35, 0, 0, Math.PI * 1.1); ctx.stroke();
  }
  // perspective road trapezoid
  const roadTopY = h * 0.4, roadBotY = h + 10;
  const topW = w * 0.26, botW = w * 0.94;
  const cx = w * 0.5;
  const edgeL = (ty) => cx - lerp(topW, botW, (ty - roadTopY) / (h - roadTopY)) / 2;
  const edgeR = (ty) => cx + lerp(topW, botW, (ty - roadTopY) / (h - roadTopY)) / 2;
  // shoulder
  ctx.fillStyle = '#F6E3BC';
  ctx.beginPath(); ctx.moveTo(edgeL(h * 0.34) - 34, h * 0.36); ctx.lineTo(edgeR(h * 0.34) + 34, h * 0.36); ctx.lineTo(edgeR(h) + 120, h + 10); ctx.lineTo(edgeL(h) - 120, h + 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#E7B98A';
  ctx.beginPath(); ctx.moveTo(edgeL(roadTopY), roadTopY); ctx.lineTo(edgeR(roadTopY), roadTopY); ctx.lineTo(edgeR(roadBotY), roadBotY); ctx.lineTo(edgeL(roadBotY), roadBotY); ctx.closePath(); ctx.fill();
  // curbs
  for (const side of [-1, 1]) {
    for (let k = 0; k < 14; k++) {
      const t0 = k / 14, t1 = (k + 0.55) / 14;
      const y0 = lerp(roadTopY, h + 8, t0 * t0 * 0.6 + t0 * 0.4), y1 = lerp(roadTopY, h + 8, t1 * t1 * 0.6 + t1 * 0.4);
      const span0 = lerp(topW, botW, clamp((y0 - roadTopY) / (h - roadTopY), 0, 1)) * 0.055 + 4;
      const span1 = lerp(topW, botW, clamp((y1 - roadTopY) / (h - roadTopY), 0, 1)) * 0.055 + 4;
      const e0 = side < 0 ? edgeL(y0) : edgeR(y0), e1 = side < 0 ? edgeL(y1) : edgeR(y1);
      ctx.fillStyle = k % 2 === 0 ? '#F0553D' : '#FFF3DC'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(e0, y0); ctx.lineTo(e0 + side * span0, y0); ctx.lineTo(e1 + side * span1, y1); ctx.lineTo(e1, y1); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(edgeL(roadTopY), roadTopY); ctx.lineTo(edgeL(h + 10), h + 10); ctx.moveTo(edgeR(roadTopY), roadTopY); ctx.lineTo(edgeR(h + 10), h + 10); ctx.stroke();
  // centre dashes
  ctx.fillStyle = 'rgba(255,243,220,0.85)';
  for (let k = 0; k < 7; k++) {
    const ty = lerp(roadTopY + 12, h, k / 7), ty2 = lerp(roadTopY + 12, h, k / 7 + 0.05);
    const sp0 = lerp(topW, botW, (ty - roadTopY) / (h - roadTopY)) * 0.035 + 1, sp1 = lerp(topW, botW, (ty2 - roadTopY) / (h - roadTopY)) * 0.035 + 1;
    ctx.beginPath(); ctx.moveTo(cx - sp0, ty); ctx.lineTo(cx + sp0, ty); ctx.lineTo(cx + sp1, ty2); ctx.lineTo(cx - sp1, ty2); ctx.closePath(); ctx.fill();
  }
  // start/finish checkered band across the road
  const lineY = h * 0.695, lineY2 = h * 0.735;
  const xl0 = edgeL(lineY), xr0 = edgeR(lineY), xl1 = edgeL(lineY2), xr1 = edgeR(lineY2);
  const cols = 12;
  const bandPt = (u, v) => {
    const fx = lerp(xl0, xr0, u), fy = lineY;
    const nx = lerp(xl1, xr1, u), ny = lineY2;
    return [lerp(fx, nx, v), lerp(fy, ny, v)];
  };
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      const u0 = c / cols, u1 = (c + 1) / cols, v0 = r / 2, v1 = (r + 1) / 2;
      const a = bandPt(u0, v0), b2 = bandPt(u1, v0), c2 = bandPt(u1, v1), d2 = bandPt(u0, v1);
      ctx.fillStyle = (r + c) % 2 === 0 ? '#FFF3DC' : '#12263A';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b2[0], b2[1]); ctx.lineTo(c2[0], c2[1]); ctx.lineTo(d2[0], d2[1]); ctx.closePath(); ctx.fill();
    }
  }
  // scenery flanking the grid (drawn before the gantry and karts)
  paintSceneryItemLocal(ctx, 'coral', w * 0.055, h * 0.64, h * 0.16, '#F0553D');
  paintSceneryItemLocal(ctx, 'coral', w * 0.945, h * 0.62, h * 0.14, '#FF8A6E');
  paintSceneryItemLocal(ctx, 'grass', w * 0.035, h * 0.9, h * 0.15, '#2FB98A');
  paintSceneryItemLocal(ctx, 'grass', w * 0.965, h * 0.86, h * 0.15, '#2FB98A');
  paintSceneryItemLocal(ctx, 'buoy', w * 0.9, h * 0.5, h * 0.11, '#FFC93C');
  // gantry behind the grid: posts + checkered banner
  const postL = cx - w * 0.21, postR = cx + w * 0.21, gTop = h * 0.07;
  for (const px of [postL, postR]) {
    ctx.fillStyle = '#B9834E'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(px - 9, gTop, 18, h * 0.6 - gTop + 40, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F0553D'; ctx.beginPath(); ctx.arc(px, gTop - 6, 13, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(px - 4, gTop - 10, 4, 0, TAU); ctx.fill();
  }
  const bx0 = postL - 14, bx1 = postR + 14, byced0 = gTop + 8, bh = h * 0.13;
  // checkered header
  for (let r = 0; r < 2; r++) for (let c = 0; c < 12; c++) {
    ctx.fillStyle = (r + c) % 2 === 0 ? '#FFF3DC' : '#12263A';
    ctx.fillRect(lerp(bx0, bx1, c / 12), byced0 + r * bh * 0.18, (bx1 - bx0) / 12 + 0.6, bh * 0.18 + 0.6);
  }
  ctx.fillStyle = '#FFF3DC'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  roundRect(ctx, bx0, byced0 + bh * 0.36, bx1 - bx0, bh * 0.78, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F0553D'; ctx.font = `900 ${Math.round(h * 0.074)}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('ĐUA XE THỦY TRIỀU', cx, byced0 + bh * 0.75, bx1 - bx0 - 46);
  // six karts in two staggered rows (3 + 3)
  const rows = [
    { y: h * 0.64, kw: w * 0.155, xs: [0.3, 0.5, 0.7], ids: ['turt', 'puff', 'peri'] },
    { y: h * 0.855, kw: w * 0.2, xs: [0.21, 0.5, 0.79], ids: ['skitter', 'kettle', 'tangelo'] },
  ];
  rows.forEach((row, ri) => {
    row.ids.forEach((id, i) => {
      const kx = w * row.xs[i], ky = row.y;
      ctx.fillStyle = 'rgba(10, 24, 40, 0.28)';
      ctx.beginPath(); ctx.ellipse(kx, ky, row.kw * 0.52, row.kw * 0.13, 0, 0, TAU); ctx.fill();
      ctx.save();
      ctx.translate(kx, ky);
      ctx.scale(row.kw, row.kw);
      const bob = Math.sin(animT * 2.2 + i * 1.3 + ri) * 0.012;
      ctx.translate(0, -bob);
      ctx.rotate(id === 'kettle' ? -0.03 : (i - 1) * 0.035);
      paintKart(ctx, id, { animT: animT + i * 0.4, driftDir: 0, driftLevel: 0, boostPower: 0, boostKind: '', shield: false });
      ctx.restore();
      if (id === 'kettle') {
        // star badge marking the player's kart
        const bx = kx + row.kw * 0.42, by = ky - row.kw * 0.86;
        ctx.fillStyle = '#FFD257'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? 9 : 19; const px = bx + Math.cos(a) * rr2, py = by + Math.sin(a) * rr2; if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    });
  });
  // ribbon label
  panel(ctx, 18, h - 52, 236, 38, 14, PALETTE.cream, INK, 4);
  ctx.fillStyle = INK; ctx.font = '900 19px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('VẠCH ĐUA · 6 XE', 18 + 118, h - 32);
  ctx.restore();
}

/** Small helper used inside the diorama for coral/grass/buoy licks (local coordinates). */
function paintSceneryItemLocal(ctx, type, x, y, s, col) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (type === 'grass') {
    for (let k = 0; k < 5; k++) {
      const bx = (k - 2) * 0.22, tip = bx + (k - 2) * 0.2, hh = 2.2 + (k % 2) * 0.5;
      ctx.strokeStyle = INK; ctx.lineWidth = 0.34; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.quadraticCurveTo(bx, -hh * 0.6, tip, -hh); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 0.18; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.quadraticCurveTo(bx, -hh * 0.6, tip, -hh); ctx.stroke();
    }
  } else if (type === 'buoy') {
    ctx.strokeStyle = INK; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -4.4); ctx.stroke();
    ctx.strokeStyle = '#B9834E'; ctx.lineWidth = 0.28; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -4.4); ctx.stroke();
    ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 0.22; ctx.beginPath(); ctx.arc(0, -5.2, 0.95, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF3DC'; ctx.beginPath(); ctx.ellipse(0, -5.2, 0.95, 0.32, 0, 0, TAU); ctx.fill();
  } else {
    for (const [bx, by, ex, ey] of [[-0.2, -1.4, -1.5, -3.4], [0.2, -1.6, 1.5, -3.8], [0, -1.9, 0.1, -4.4], [-1.1, -3.0, -2.0, -2.6], [1.1, -3.2, 2.0, -2.8]]) {
      ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(bx * 0.5, -0.5); ctx.quadraticCurveTo(bx, by, ex, ey); ctx.stroke();
    }
    for (const [bx, by, ex, ey] of [[-0.2, -1.4, -1.5, -3.4], [0.2, -1.6, 1.5, -3.8], [0, -1.9, 0.1, -4.4], [-1.1, -3.0, -2.0, -2.6], [1.1, -3.2, 2.0, -2.8]]) {
      ctx.strokeStyle = col; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(bx * 0.5, -0.5); ctx.quadraticCurveTo(bx, by, ex, ey); ctx.stroke();
      ctx.fillStyle = '#FFE7D2'; ctx.strokeStyle = INK; ctx.lineWidth = 0.14; ctx.beginPath(); ctx.arc(ex, ey, 0.34, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}
