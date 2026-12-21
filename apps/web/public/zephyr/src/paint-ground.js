import { clamp, lerp, rgba, mixHex, mulberry32, TAU } from './util.js';
import { horizonY, project, fogAmount } from './camera.js';
const cache = new WeakMap();
export function smoothPolyline(pts, samples = 6) {
  let hit = cache.get(pts);
  if (hit) return hit;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < samples; k++) {
      const t = k / samples, t2 = t * t, t3 = t2 * t;
      const at = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: at(p0.x, p1.x, p2.x, p3.x), z: at(p0.z, p1.z, p2.z, p3.z) });
    }
  }
  out.push(pts[pts.length - 1]);
  cache.set(pts, out);
  return out;
}
export function drawGround(ctx, cam, world, t) {
  const P = world.mission.palette, hy = horizonY(cam), gc = P.ground, c = ctx;
  const g = c.createLinearGradient(0, hy - 4, 0, hy + 560);
  g.addColorStop(0, P.haze); g.addColorStop(0.05, gc.far); g.addColorStop(0.26, gc.mid); g.addColorStop(0.7, gc.near); g.addColorStop(1, gc.near);
  c.fillStyle = g; c.fillRect(-1200, hy - 4, 3680, 1700);
  const hz = c.createLinearGradient(0, hy - 12, 0, hy + 70);
  hz.addColorStop(0, rgba(P.haze, 0.85)); hz.addColorStop(0.35, rgba(P.haze, 0.4)); hz.addColorStop(1, rgba(P.haze, 0));
  c.fillStyle = hz; c.fillRect(-1200, hy - 12, 3680, 86);
  meadows(c, cam, world, P); fields(c, cam, world, P); rivers(c, cam, world, t, P); marks(c, cam, world, t);
}
const collect = (cam, list, y, maxD) => {
  const out = [];
  for (const it of list) {
    const pts = it.pts.map((q) => project(cam, q.x, y, q.z));
    if (pts.some((p) => !p.ok)) continue;
    let d = 0;
    for (const p of pts) d += p.d;
    d /= pts.length;
    if (d <= maxD) out.push({ f: it, pts, d });
  }
  return out.sort((a, b) => b.d - a.d);
};
function meadows(c, cam, world, P) {
  c.save();
  for (const { f, pts, d } of collect(cam, world.meadows, 0.01, 4600)) {
    c.fillStyle = rgba(mixHex(f.color, P.haze, fogAmount(d, 3600) * 0.85), f.alpha);
    const n = pts.length;
    c.beginPath(); c.moveTo((pts[n - 1].x + pts[0].x) / 2, (pts[n - 1].y + pts[0].y) / 2);
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; c.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); }
    c.closePath(); c.fill();
  }
  c.restore();
}
function fields(c, cam, world, P) {
  for (const { f, pts, d } of collect(cam, world.fields, 0.02, 4200)) {
    const fog = fogAmount(d, 3600);
    const trace = () => { c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y); c.closePath(); };
    trace(); c.globalAlpha = f.alpha; c.fillStyle = mixHex(f.color, P.haze, fog * 0.85); c.fill();
    if (f.stripe && pts.length === 4 && d < 2200) {
      c.globalAlpha = f.alpha * 0.34; c.strokeStyle = rgba('#ffffff', 0.35); c.lineWidth = Math.max(0.6, 1.1 * pts[0].s * 0.8);
      for (let k = 1; k <= 3; k++) {
        const u = k / 4;
        c.beginPath(); c.moveTo(lerp(pts[0].x, pts[1].x, u), lerp(pts[0].y, pts[1].y, u)); c.lineTo(lerp(pts[3].x, pts[2].x, u), lerp(pts[3].y, pts[2].y, u)); c.stroke();
      }
    }
    trace(); c.globalAlpha = f.floe ? 0.82 : f.alpha * 0.5;
    c.strokeStyle = mixHex(f.edge || '#2e3c2a', P.haze, fog * 0.8);
    c.lineWidth = f.floe ? Math.max(1, pts[0].s * 0.85) : Math.max(0.7, pts[0].s * 0.5);
    c.stroke(); c.globalAlpha = 1;
  }
}
function rivers(c, cam, world, t, P) {
  for (const rv of world.rivers) {
    const pts = smoothPolyline(rv.pts, rv.lake ? 5 : 7);
    if (rv.lake) {
      const proj = pts.map((q) => project(cam, q.x, 0.04, q.z));
      if (proj.some((p) => !p.ok)) continue;
      let hw = 0;
      for (const p of proj) hw += p.d;
      const span = hw / proj.length, hy = horizonY(cam);
      c.beginPath(); c.moveTo(proj[0].x, proj[0].y);
      for (let i = 1; i < proj.length; i++) { const a = proj[i - 1], b = proj[i]; c.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); }
      c.closePath();
      const fog = fogAmount(span, 3200), lg = c.createLinearGradient(0, hy, 0, Math.min(900, hy + 260));
      lg.addColorStop(0, mixHex(rv.color, P.haze, 0.6)); lg.addColorStop(1, mixHex(rv.color, P.haze, fog * 0.6));
      c.fillStyle = lg; c.fill(); c.strokeStyle = rgba(rv.hi, 0.55); c.lineWidth = 2; c.stroke();
      c.save(); c.clip();
      const rand = mulberry32(511);
      for (let i = 0; i < 26; i++) {
        const gx = rand(), gz = rand(), q = pts[Math.floor(gx * (pts.length - 1))], p = project(cam, q.x + (gz - 0.5) * 130, 0.05, q.z + (gx - 0.5) * 130);
        if (!p.ok) continue;
        const w = (6 + gz * 16) * p.s * (0.6 + 0.4 * Math.sin(t * 0.9 + i));
        c.fillStyle = rgba(rv.hi, 0.28 + 0.22 * Math.sin(t * 1.1 + i * 2.1));
        c.beginPath(); c.ellipse(p.x, p.y, Math.max(1, w * 0.5), Math.max(0.6, p.s * 0.9), 0, 0, TAU); c.fill();
      }
      c.restore(); continue;
    }
    const half = rv.width / 2, left = [], right = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const nx = -(b.z - a.z) / len, nz = (b.x - a.x) / len;
      left.push(project(cam, pts[i].x + nx * half, 0.03, pts[i].z + nz * half));
      right.push(project(cam, pts[i].x - nx * half, 0.03, pts[i].z - nz * half));
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const l0 = left[i], l1 = left[i + 1], r0 = right[i], r1 = right[i + 1];
      if (!l0.ok || !l1.ok || !r0.ok || !r1.ok || l0.d > 3800) continue;
      const fog = fogAmount((l0.d + l1.d) / 2, 3200);
      c.beginPath(); c.moveTo(l0.x, l0.y); c.lineTo(l1.x, l1.y); c.lineTo(r1.x, r1.y); c.lineTo(r0.x, r0.y); c.closePath();
      c.fillStyle = mixHex(rv.color, P.haze, fog * 0.8); c.fill();
      c.strokeStyle = rgba(rv.hi, 0.5 * (1 - fog)); c.lineWidth = Math.max(1, ((l0.s + r0.s) / 2) * 1.6);
      c.beginPath(); c.moveTo((l0.x + r0.x) / 2 + 2, (l0.y + r0.y) / 2); c.lineTo((l1.x + r1.x) / 2 + 2, (l1.y + r1.y) / 2); c.stroke();
    }
  }
  void P;
}
function marks(c, cam, world, t) {
  const hy = horizonY(cam);
  for (const m of world.groundMarks) {
    const p = project(cam, m.x, 0.05, m.z);
    if (!p.ok || p.d > 2400 || p.x < -20 || p.x > 1300 || p.y < hy - 2 || p.y > 860) continue;
    const w = Math.max(1.1, m.s * p.s * 0.55), h = Math.max(0.6, w * 0.3), fade = clamp(1 - p.d / 2400, 0, 1);
    if (m.kind === 'tuft') { c.fillStyle = rgba(m.phase > 3.2 ? '#e2e79a' : '#2f5b36', m.a * fade * 0.8); c.beginPath(); c.ellipse(p.x, p.y, w, h, 0, 0, TAU); c.fill(); }
    else if (m.kind === 'dust') { c.fillStyle = rgba(m.phase > 3.1 ? '#ffc48c' : '#6e2a26', m.a * fade * 0.55); c.beginPath(); c.ellipse(p.x, p.y, w * 1.2, h, 0, 0, TAU); c.fill(); }
    else { c.fillStyle = rgba('#cfeeff', m.a * fade * (0.45 + 0.4 * Math.sin(t * 1.3 + m.phase))); c.beginPath(); c.ellipse(p.x, p.y, w * 1.5, Math.max(0.7, h * 0.8), 0, 0, TAU); c.fill(); }
  }
}
