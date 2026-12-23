// Depth-sorted world pass: asks each painter to draw its object in far-to-near order, then
// sprinkles the burst effects (ring flashes, lantern sparkles, splashes and sparks).

import { PHYS } from './config.js';
import { clamp, hash01, rgba, TAU, easeOutCubic } from './util.js';
import { camSpace, project } from './camera.js';
import {
  drawCloud,
  drawIslandBody,
  drawHomeAirfield,
  drawLighthouse,
  drawSpire,
  drawRing,
  drawLantern,
  drawSquall,
  glowDot,
} from './paint-terrain.js';

export function drawWorld(ctx, cam, world, flight, t) {
  const items = [];

  // Sky clouds.
  for (let i = 0; i < world.clouds.length; i++) {
    const cl = world.clouds[i];
    const z = camSpace(cam, cl.x, cl.y, cl.z).z;
    if (z > 14) items.push({ z, type: 'cloud', obj: cl, i });
  }

  // Scenic islands.
  for (const isl of world.islands) {
    const z = camSpace(cam, isl.x, isl.h * 0.4, isl.z).z;
    if (z > -isl.rz * 1.2) items.push({ z, type: 'island', obj: isl });
  }
  // Distant silhouettes.
  for (const isl of world.farIslands) {
    const z = camSpace(cam, isl.x, isl.h * 0.4, isl.z).z;
    if (z > -isl.rz * 1.1) items.push({ z, type: 'farIsland', obj: isl });
  }
  // Home island with the airstrip.
  {
    const z = camSpace(cam, world.home.x, world.home.h * 0.4, world.home.z).z;
    if (z > -world.home.rz * 1.1) items.push({ z, type: 'home', obj: world.home });
  }
  // Sea stacks and beacon islets.
  for (const sp of world.spires) {
    const z = camSpace(cam, sp.x, sp.h * 0.4, sp.z).z;
    if (z > -sp.r * 2.5) items.push({ z, type: 'spire', obj: sp });
  }
  // Squall cells.
  for (const q of world.squalls) {
    const z = camSpace(cam, q.x, q.y, q.z).z;
    if (z > 12) items.push({ z, type: 'squall', obj: q });
  }
  // Rings: active gate first, upcoming gates dimmer.
  for (const ring of world.rings) {
    if (ring.passed) continue;
    const z = camSpace(cam, ring.x, ring.y, ring.z).z;
    if (z > 5) {
      const state = ring.index === flight.ringIndex ? 'active' : ring.index > flight.ringIndex ? 'upcoming' : 'passed';
      if (state !== 'passed') items.push({ z, type: 'ring', obj: ring, state });
    }
  }
  // Lantern pick-ups.
  for (const l of world.lanterns) {
    if (l.taken) continue;
    const z = camSpace(cam, l.x, l.y, l.z).z;
    if (z > 5) items.push({ z, type: 'lantern', obj: l });
  }

  items.sort((a, b) => b.z - a.z);

  const th = world.theme;
  for (const it of items) {
    switch (it.type) {
      case 'cloud':
        drawCloud(ctx, cam, it.obj, th, it.i, t);
        break;
      case 'island':
        drawIslandBody(ctx, cam, it.obj, th, t);
        if (it.obj.lighthouse) {
          const isl = it.obj;
          const peak = isl._mesh && isl._mesh.peak ? isl._mesh.peak : { x: isl.x, y: isl.h, z: isl.z };
          if (camSpace(cam, peak.x, peak.y, peak.z).z > 20) {
            drawLighthouse(ctx, cam, peak.x, peak.z, peak.y - 1.4, 27, th, t);
          }
        }
        break;
      case 'farIsland':
        drawIslandBody(ctx, cam, it.obj, th, t);
        break;
      case 'home':
        drawHomeAirfield(ctx, cam, world, t);
        break;
      case 'spire':
        drawSpire(ctx, cam, it.obj, th, t);
        break;
      case 'squall':
        drawSquall(ctx, cam, it.obj, th, t);
        break;
      case 'ring':
        drawRing(ctx, cam, it.obj, it.state, th, t);
        break;
      case 'lantern':
        drawLantern(ctx, cam, it.obj, th, t);
        break;
      default:
        break;
    }
  }

  drawBursts(ctx, cam, flight, th);
}

function drawBursts(ctx, cam, flight, th) {
  for (const b of flight.bursts) {
    const age = clamp(b.age / b.life, 0, 1);
    const fade = 1 - age;
    const p = project(cam, b.x, b.y, b.z);
    if (!p) continue;
    const k = p.k;
    if (b.kind === 'ring') {
      const kb = Math.min(k, 10);
      const R = (PHYS.ringRadius * 0.55 + easeOutCubic(age) * 12) * kb;
      ctx.strokeStyle = rgba(th.ringGlow, fade * 0.75);
      ctx.lineWidth = Math.max(1.2, (2.8 - age * 2.2) * kb * 0.55);
      ctx.beginPath();
      ctx.arc(p.x, p.y, R, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = rgba(th.ringCore, fade * 0.6);
      ctx.lineWidth = Math.max(1, (1.2 - age * 0.9) * kb * 0.45);
      ctx.beginPath();
      ctx.arc(p.x, p.y, R, 0, TAU);
      ctx.stroke();
      sparks(ctx, p, b.seed, 22, 20, age, fade, [th.ringCore, th.ringGlow, th.ringEdge], Math.min(k, 18));
    } else if (b.kind === 'lantern') {
      const kb = Math.min(k, 11);
      const R = (1.4 + easeOutCubic(age) * 7.5) * kb;
      ctx.strokeStyle = rgba(th.lanternCore, fade * 0.7);
      ctx.lineWidth = Math.max(1.2, 0.55 * kb * fade);
      ctx.beginPath();
      ctx.arc(p.x, p.y, R, 0, TAU);
      ctx.stroke();
      sparks(ctx, p, b.seed, 14, 9, age, fade, [th.lanternCore, th.lanternGlow, '#ffffff'], Math.min(k, 16));
    } else if (b.kind === 'hit') {
      sparks(ctx, p, b.seed, 18, 14, age, fade, ['#fff0d0', th.hudCoral, th.landDark], k);
      for (let i = 0; i < 4; i++) {
        const a = hash01(b.seed, i + 40) * TAU;
        const rr = (4 + easeOutCubic(age) * 12) * k * (0.6 + hash01(b.seed, i + 50));
        ctx.fillStyle = `rgba(30,20,50,${0.35 * fade})`;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr, (2.2 + age * 4) * k * 0.5, 0, TAU);
        ctx.fill();
      }
    } else if (b.kind === 'splash') {
      sparks(ctx, p, b.seed, 34, 20, age, fade, [th.foam, th.wave, '#ffffff'], k);
      const R = (2 + easeOutCubic(age) * 14) * k;
      ctx.strokeStyle = rgba(th.foam, fade * 0.7);
      ctx.lineWidth = Math.max(1.2, 1.5 * k * fade);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, R, R * 0.32, 0, 0, TAU);
      ctx.stroke();
    } else if (b.kind === 'dust') {
      for (let i = 0; i < 6; i++) {
        const a = hash01(b.seed, i) * TAU;
        const rr = (1 + age * 7) * k * (0.4 + hash01(b.seed, i + 9));
        ctx.fillStyle = rgba(th.foam, 0.34 * fade);
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr * 0.4, (1.4 + age * 4) * k * 0.6, 0, TAU);
        ctx.fill();
      }
    }
  }
}

function sparks(ctx, p, seed, n, spread, age, fade, colors, k) {
  const e = easeOutCubic(age);
  for (let i = 0; i < n; i++) {
    const a = hash01(seed + 1, i) * TAU;
    const v = 0.35 + hash01(seed + 2, i) * 0.85;
    const dist = spread * v * e * k;
    const sx = p.x + Math.cos(a) * dist;
    const sy = p.y + Math.sin(a) * dist * 0.9;
    const r = clamp((0.55 + hash01(seed + 3, i) * 0.8) * k * (1 - age * 0.7), 0.8, 7);
    const col = colors[i % colors.length];
    ctx.fillStyle = rgba(col, clamp(fade * (0.65 + 0.35 * hash01(seed + 4, i)), 0, 1));
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, TAU);
    ctx.fill();
  }
}

// Soft additive glow sprite used by the HUD and title screen sparkles.
export function drawGlowDot(ctx, x, y, r, core, glow, alpha) {
  glowDot(ctx, x, y, r, core, glow, alpha);
}
