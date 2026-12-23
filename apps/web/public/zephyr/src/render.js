import { VIEW } from './config.js';
import { makeCamera, project } from './camera.js';
import { mulberry32, clamp, TAU, rgba } from './util.js';
import { drawGround } from './paint-ground.js';
import { drawSky, stormFlash } from './paint-sky.js';
import { drawScenery, drawCloud } from './paint-scenery.js';
import { drawRing, drawRunway, drawPassRipple, drawRolloutDust } from './paint-course.js';
import { drawCraft } from './paint-craft.js';
const RAIN = (() => {
  const rand = mulberry32(4411);
  const arr = [];
  for (let i = 0; i < 90; i++) arr.push({ x: rand() * 1700 - 220, y: rand() * 900 - 50, len: 26 + rand() * 46, sp: 34 + rand() * 40, a: 0.06 + rand() * 0.13 });
  return arr;
})();
const STREAKS = (() => {
  const rand = mulberry32(7823);
  const arr = [];
  for (let i = 0; i < 54; i++) {
    const a = rand() * TAU;
    const r0 = 0.42 + rand() * 0.28;
    arr.push({ a, r0, len: 0.12 + rand() * 0.22, w: 0.8 + rand() * 1.7, al: 0.35 + rand() * 0.65 });
  }
  return arr;
})();
function drawTrails(ctx, cam, f) {
  if (f.phase !== 'fly' || !f.trailL || f.trailL.length < 2) return;
  const bankK = clamp((Math.abs(f.roll) / 1.06) * 1.15 + (f.throttle === 'boost' ? 0.45 : 0), 0, 1);
  if (bankK < 0.05) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (const tr of [f.trailL, f.trailR]) {
    let prev = null;
    for (let i = 0; i < tr.length; i++) {
      const p = project(cam, tr[i].x, tr[i].y, tr[i].z);
      if (p.ok && prev) {
        const u = i / (tr.length - 1);
        ctx.strokeStyle = `rgba(255,250,238,${(0.4 * bankK * u * u).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, 0.06 * p.s + 0.5) * (0.5 + u * 0.7);
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      prev = p.ok ? p : null;
    }
  }
  ctx.restore();
}
export function renderScene(ctx, world, f, view, opts = {}) {
  const t = view.time || 0;
  const cam = makeCamera(f, view);
  ctx.save();
  ctx.fillStyle = world.mission.palette.sky[0];
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.translate(VIEW.cx, VIEW.cy);
  ctx.rotate(-cam.roll);
  ctx.translate(-VIEW.cx, -VIEW.cy);
  drawSky(ctx, cam, world, t);
  drawGround(ctx, cam, world, t);
  const list = [];
  for (const item of world.scenery) {
    if (item.kind === 'cloud') {
      const p = project(cam, item.x, item.y, item.z);
      if (p.ok && p.d < 12000) list.push({ d: p.d, kind: 'cloud', item });
    } else {
      const p = project(cam, item.x, 0, item.z);
      if (!p.ok) continue;
      const maxD = 10500;
      if (p.d > maxD) continue;
      list.push({ d: p.d, kind: 'scenery', item });
    }
  }
  for (const ring of world.rings) {
    if (ring.i < f.activeRing) continue;
    if (ring.i > f.activeRing + 2) continue;
    const p = project(cam, ring.x, ring.y, ring.z);
    if (!p.ok || p.d > 5200) continue;
    list.push({ d: p.d - 12, kind: 'ring', ring });
  }
  {
    const rw = world.runway;
    const mid = project(cam, rw.x + rw.dirX * rw.length * 0.45, 0, rw.z + rw.dirZ * rw.length * 0.45);
    if (mid.ok && mid.d < 6500) list.push({ d: mid.d + 6, kind: 'runway' });
  }
  list.sort((a, b) => b.d - a.d);
  for (const it of list) {
    if (it.kind === 'cloud') drawCloud(ctx, it.item, cam, world, t);
    else if (it.kind === 'scenery') drawScenery(ctx, it.item, cam, world, t);
    else if (it.kind === 'ring') drawRing(ctx, it.ring, cam, world, f, t);
    else if (it.kind === 'runway') drawRunway(ctx, world.runway, cam, world, f, t);
  }
  if (f.passFlash) drawPassRipple(ctx, cam, f.passFlash, world);
  if (f.phase === 'rollout' || f.phase === 'won') {
    const gp = project(cam, f.x, 0.03, f.z);
    if (gp.ok) {
      ctx.save();
      ctx.translate(gp.x, gp.y);
      ctx.rotate(-cam.roll);
      ctx.fillStyle = 'rgba(6,10,18,0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 0, gp.s * 3.9, gp.s * 0.55, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, gp.s * 0.1, gp.s * 1.35, gp.s * 0.95, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  const planeAnchor = project(cam, f.x, f.y, f.z);
  drawTrails(ctx, cam, f);
  drawCraft(ctx, f, planeAnchor, view, world, t);
  drawRolloutDust(ctx, cam, f, world, t);
  ctx.restore(); // end world layer
  if (world.theme === 'ember' && opts.rain !== false) {
    const stormK = opts.storm ?? 0.65;
    if (stormK > 0.02) {
      ctx.save();
      ctx.lineCap = 'round';
      for (const r of RAIN) {
        const y = ((r.y + t * r.sp) % 950) - 60;
        const x = ((r.x - t * r.sp * 0.32) % 1700 + 1700) % 1700 - 220;
        ctx.strokeStyle = `rgba(214,206,236,${(r.a * stormK).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - r.len * 0.34, y + r.len);
        ctx.stroke();
      }
      ctx.restore();
      const fl = stormFlash(t).amount;
      if (fl > 0.02) {
        ctx.fillStyle = `rgba(224,210,255,${(fl * 0.12).toFixed(3)})`;
        ctx.fillRect(0, 0, VIEW.w, VIEW.h);
      }
    }
  }
  if ((view.speedLines || 0) > 0.05 && opts.streaks !== false) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const cx = VIEW.cx;
    const cy = VIEW.cy + 40;
    for (const s of STREAKS) {
      const R0 = s.r0 * 820;
      const R1 = R0 + s.len * 520 * (0.5 + view.speedLines);
      const rp = ((R0 + t * 460) % 760) + 60;
      const x0 = cx + Math.cos(s.a) * rp;
      const y0 = cy + Math.sin(s.a) * rp * 0.72;
      const x1 = cx + Math.cos(s.a) * (rp + R1 - R0);
      const y1 = cy + Math.sin(s.a) * (rp + R1 - R0) * 0.72;
      ctx.strokeStyle = `rgba(255,244,220,${(0.13 * s.al * view.speedLines).toFixed(3)})`;
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  }
  const vg = ctx.createRadialGradient(VIEW.cx, VIEW.cy + 30, 260, VIEW.cx, VIEW.cy + 30, 860);
  vg.addColorStop(0, 'rgba(4,8,18,0)');
  vg.addColorStop(0.72, 'rgba(4,8,18,0.1)');
  vg.addColorStop(1, world.theme === 'aurora' ? 'rgba(2,5,16,0.62)' : 'rgba(8,8,22,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  if (opts.warn && opts.warn > 0.02) {
    const pulse = 0.55 + 0.45 * Math.sin(t * 5.4);
    const wg = ctx.createRadialGradient(VIEW.cx, VIEW.cy, 300, VIEW.cx, VIEW.cy, 820);
    wg.addColorStop(0, 'rgba(255,90,70,0)');
    wg.addColorStop(1, `rgba(255,90,70,${(0.3 * opts.warn * pulse).toFixed(3)})`);
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (opts.flash && opts.flash > 0.01) {
    ctx.fillStyle = `rgba(255,246,224,${Math.min(0.65, opts.flash).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (opts.fade && opts.fade > 0.01) {
    ctx.fillStyle = opts.fadeColor || `rgba(5,8,18,${Math.min(1, opts.fade).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  ctx.restore();
  return cam;
}
export { clamp, rgba };
