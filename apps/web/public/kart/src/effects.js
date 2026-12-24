// Lightweight visual effects state: world-anchored text pops ("SPUN!", "BOOST!", "RIPTIDE!"),
// expanding burst rings, top-centre toasts, seeded confetti ribbons, screen shake and flash.
// Pops and bursts live in track coordinates so the renderer can project them as the race moves.
import { PALETTE } from './config.js';
import { TAU, clamp, lerp } from './util.js';

export function createFx() {
  return { pops: [], bursts: [], toasts: [], confetti: [], shake: 0, flash: 0, flashColor: '#FFFFFF', animT: 0 };
}

export function addPop(fx, spec) {
  fx.pops.push({
    text: spec.text, sub: spec.sub || '', prog: spec.prog || 0, x: spec.x || 0,
    color: spec.color || PALETTE.cream, age: 0, life: spec.life || 0.95, big: !!spec.big, size: spec.size || 0,
  });
  if (fx.pops.length > 16) fx.pops.shift();
}

export function spawnBurst(fx, kind, prog, x, color = PALETTE.cream, n = 8, life = 0.55) {
  fx.bursts.push({ kind, prog, x, color, n, age: 0, life });
  if (fx.bursts.length > 24) fx.bursts.shift();
}

export function addToast(fx, text, color = PALETTE.cream, sub = '') {
  fx.toasts.push({ text, sub, color, age: 0, life: 2.0 });
  if (fx.toasts.length > 4) fx.toasts.shift();
}

export function spawnConfetti(fx, rng, count = 110) {
  const colors = [PALETTE.coral, PALETTE.lemon, PALETTE.turq, PALETTE.lav, PALETTE.tangerine, PALETTE.cream, PALETTE.sea];
  for (let i = 0; i < count; i++) {
    fx.confetti.push({
      x: 140 + rng() * 1000, y: -40 - rng() * 520, vx: (rng() - 0.5) * 120, vy: 150 + rng() * 190,
      rot: rng() * TAU, vr: (rng() - 0.5) * 8, w: 10 + rng() * 12, h: 6 + rng() * 8,
      color: colors[Math.floor(rng() * colors.length)], sway: rng() * TAU, phase: 0.6 + rng() * 1.4,
    });
  }
}

export function updateFx(fx, dt) {
  fx.animT += dt;
  for (let i = fx.pops.length - 1; i >= 0; i--) {
    const p = fx.pops[i];
    p.age += dt;
    if (p.age >= p.life) fx.pops.splice(i, 1);
  }
  for (let i = fx.bursts.length - 1; i >= 0; i--) {
    const b = fx.bursts[i];
    b.age += dt;
    if (b.age >= b.life) fx.bursts.splice(i, 1);
  }
  for (let i = fx.toasts.length - 1; i >= 0; i--) {
    const t = fx.toasts[i];
    t.age += dt;
    if (t.age >= t.life) fx.toasts.splice(i, 1);
  }
  for (const c of fx.confetti) {
    c.sway += dt * c.phase * 3.2;
    c.x += (c.vx + Math.sin(c.sway) * 46) * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    if (c.y > 840) { c.y = -30; c.x = 140 + ((c.x * 7.13) % 1000); }
  }
  fx.shake = Math.max(0, fx.shake - dt * 2.6);
  fx.flash = Math.max(0, fx.flash - dt * 3.2);
}

export function popScale(p) {
  const t = p.age / p.life;
  return t < 0.18 ? lerp(0.5, 1.15, t / 0.18) : t < 0.34 ? lerp(1.15, 1, (t - 0.18) / 0.16) : lerp(1, 0.94, clamp((t - 0.34) / 0.66, 0, 1));
}
