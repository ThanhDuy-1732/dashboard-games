// Small math and formatting helpers shared by every module: clamps, a seeded PRNG, closed
// Catmull-Rom spline sampling, time/ordinal formatting and a rounded-rectangle path helper.
export const TAU = Math.PI * 2;

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function sign(v) { return v < 0 ? -1 : v > 0 ? 1 : 0; }
export function mod(a, n) { return ((a % n) + n) % n; }
export function easeOut(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); }
export function easeInOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
export function dist2(ax, az, bx, bz) { const dx = bx - ax, dz = bz - az; return dx * dx + dz * dz; }

/** Deterministic 32-bit PRNG (mulberry32): returns a function giving floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Weighted pick from [[value, weight], ...] using rng() in [0,1). */
export function weightedPick(table, r) {
  let total = 0;
  for (const row of table) total += row[1];
  let x = r * total;
  for (const row of table) { x -= row[1]; if (x < 0) return row[0]; }
  return table[table.length - 1][0];
}

/** Closed Catmull-Rom through control points [{x,z}], densely sampled (perStep points per span). */
export function sampleSpline(points, perStep = 22) {
  const n = points.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n], p1 = points[i], p2 = points[(i + 1) % n], p3 = points[(i + 2) % n];
    for (let k = 0; k < perStep; k++) {
      const t = k / perStep, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        z: 0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3),
      });
    }
  }
  return out;
}

/** Resample a dense closed polyline to equal arc-length spacing `step`; returns points + spacing. */
export function resampleClosed(dense, step) {
  const n = dense.length, cum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const a = dense[i], b = dense[(i + 1) % n];
    cum[i + 1] = cum[i] + Math.hypot(b.x - a.x, b.z - a.z);
  }
  const total = cum[n];
  const count = Math.max(16, Math.round(total / step));
  const spacing = total / count;
  const pts = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const target = k * spacing;
    while (j < n - 1 && cum[j + 1] < target) j++;
    const a = dense[j], b = dense[(j + 1) % n];
    const seg = cum[j + 1] - cum[j] || 1e-9;
    const t = (target - cum[j]) / seg;
    pts.push({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t) });
  }
  return { pts, spacing, total };
}

export function formatClock(ms) {
  const t = Math.max(0, ms) / 1000;
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${String(m).padStart(2, '0')}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}

export function formatTime(ms) {
  const t = Math.max(0, ms) / 1000;
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}

export function ordinal(n) { return `HẠNG ${n}`; }

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/** Filled rounded panel with a bold ink contour. */
export function panel(ctx, x, y, w, h, r, fill, stroke = '#12263A', lw = 4) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  if (lw > 0) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}
