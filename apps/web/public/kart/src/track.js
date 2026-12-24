// Turns a route definition into a sampled spline strip: equal-arc-length samples with tangent,
// right normal and curvature; builds shortcut branches that replace an s-range with a shorter arc;
// resolves pads, ramps and crates into lap distances; and maps kart track coordinates to world poses.
import { sampleSpline, resampleClosed, lerp, clamp, mulberry32 } from './util.js';
import { TUNING } from './config.js';

function strip(pts, spacing, length, halfWidth, closed) {
  const n = pts.length, samples = [];
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let tx = b.x - a.x, tz = b.z - a.z;
    const m = Math.hypot(tx, tz) || 1;
    tx /= m; tz /= m;
    samples.push({ x: pts[i].x, z: pts[i].z, tx, tz, nx: tz, nz: -tx, curv: 0, hw: halfWidth });
  }
  for (let i = 0; i < n; i++) {
    const a = samples[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = samples[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const cross = a.tx * b.tz - a.tz * b.tx;
    const span = closed ? 2 * spacing : spacing;
    samples[i].curv = -cross / span;
  }
  return { samples, spacing, length, n, halfWidth };
}

function sampleOpenCR(points, perStep = 20) {
  const n = points.length, out = [];
  const at = (i) => points[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < perStep; k++) {
      const t = k / perStep, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        z: 0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3),
      });
    }
  }
  out.push({ x: points[n - 1].x, z: points[n - 1].z });
  return out;
}

function resampleOpen(dense, step) {
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z));
  const total = cum[cum.length - 1];
  const count = Math.max(8, Math.round(total / step));
  const spacing = total / count, pts = [];
  let j = 0;
  for (let k = 0; k <= count; k++) {
    const target = k * spacing;
    while (j < dense.length - 2 && cum[j + 1] < target) j++;
    const seg = cum[j + 1] - cum[j] || 1e-9;
    const t = clamp((target - cum[j]) / seg, 0, 1);
    pts.push({ x: lerp(dense[j].x, dense[j + 1].x, t), z: lerp(dense[j].z, dense[j + 1].z, t) });
  }
  return { pts, spacing, total };
}

/** Sample a closed main strip from a route's control points. */
export function buildTrack(route) {
  const points = route.points.map((p) => ({ x: p.x * route.scale, z: p.z * route.scale }));
  const dense = sampleSpline(points, 26);
  const { pts, spacing, total } = resampleClosed(dense, 2.0);
  const main = strip(pts, spacing, total, route.halfWidth);
  const track = {
    route, id: route.id, theme: route.theme, palette: route.palette, parMs: route.parMs,
    samples: main.samples, n: main.n, spacing: main.spacing, length: main.length,
    branches: [], pads: [], crates: [], ramps: [], cratesByS: [], rngSeed: 0x71DE + route.cup * 977,
  };
  // main pads and ramps
  for (const p of route.pads) {
    track.pads.push({ id: track.pads.length, branch: 0, s: p.frac * track.length, x: p.x, half: TUNING.padHalf });
  }
  for (const r of route.ramps) {
    track.ramps.push({ id: track.ramps.length, s: r.frac * track.length, x: r.x, half: r.half, gap: false });
  }
  // shortcut branches
  for (const def of route.shortcuts) {
    const sStart = def.frac[0] * track.length, sEnd = def.frac[1] * track.length;
    const A = poseAt(track, sStart), B = poseAt(track, sEnd);
    const cx = B.x - A.x, cz = B.z - A.z, chord = Math.hypot(cx, cz);
    const lx = -cz / chord, lz = cx / chord; // left of chord direction
    const ctrl = def.shape.map((q) => ({ x: A.x + cx * q.u + lx * q.v, z: A.z + cz * q.u + lz * q.v }));
    const denseB = sampleOpenCR(ctrl, 20);
    const rs = resampleOpen(denseB, 1.5);
    const bs = strip(rs.pts, rs.spacing, rs.total, def.halfWidth, false);
    const br = {
      id: def.id, name: def.name, index: track.branches.length + 1, sStart, sEnd, length: bs.length,
      spacing: bs.spacing, n: bs.n, samples: bs.samples, halfWidth: def.halfWidth,
      ratio: (sEnd - sStart) / bs.length, side: def.side, lateral: def.lateral, minSpeed: def.minSpeed, air: def.air,
    };
    track.branches.push(br);
    if (def.branchPad) {
      track.pads.push({ id: track.pads.length, branch: br.index, s: def.branchPad.frac * br.length, x: def.branchPad.x, half: TUNING.padHalf });
    }
    if (def.gapRamp) {
      const ramp = track.ramps.find((r) => Math.abs(r.s - def.gapRamp * track.length) < 1);
      if (ramp) ramp.gap = true;
    }
  }
  // bubble crate rows
  let cid = 0;
  for (const row of route.crates) {
    const xs = row.n === 4 ? [-0.70, -0.24, 0.24, 0.70] : [-0.62, 0, 0.62];
    const s = row.frac * track.length;
    for (const x of xs) {
      const c = { id: cid++, s, x, active: true, timer: 0, pop: 0 };
      track.crates.push(c);
      track.cratesByS.push(c);
    }
  }
  return track;
}

/** Interpolated main-strip pose at lap distance `dist` (meters, wraps). */
export function poseAt(track, dist) {
  const L = track.length, d = ((dist % L) + L) % L;
  const f = d / track.spacing, i0 = Math.floor(f) % track.n, i1 = (i0 + 1) % track.n, t = f - Math.floor(f);
  const a = track.samples[i0], b = track.samples[i1];
  let tx = lerp(a.tx, b.tx, t), tz = lerp(a.tz, b.tz, t);
  const m = Math.hypot(tx, tz) || 1;
  tx /= m; tz /= m;
  return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), tx, tz, nx: tz, nz: -tx, curv: lerp(a.curv, b.curv, t), hw: lerp(a.hw, b.hw, t), idx: i0 };
}

/** Interpolated pose along a shortcut branch at branch distance `b`. */
export function branchPose(branch, b) {
  const d = clamp(b, 0, branch.length);
  const f = d / branch.spacing, i0 = clamp(Math.floor(f), 0, branch.n - 1), i1 = clamp(i0 + 1, 0, branch.n - 1), t = clamp(f - i0, 0, 1);
  const a = branch.samples[i0], c = branch.samples[i1];
  let tx = lerp(a.tx, c.tx, t), tz = lerp(a.tz, c.tz, t);
  const m = Math.hypot(tx, tz) || 1;
  tx /= m; tz /= m;
  return { x: lerp(a.x, c.x, t), z: lerp(a.z, c.z, t), tx, tz, nx: tz, nz: -tx, curv: lerp(a.curv, c.curv, t), hw: branch.halfWidth, idx: i0 };
}

/** Road pose `back` metres behind a kart, following the shortcut it is on. */
export function followPose(track, kart, back) {
  if (kart.branch === 0) return poseAt(track, kart.dist - back);
  const br = track.branches[kart.branch - 1];
  return kart.branchB >= back ? branchPose(br, kart.branchB - back) : poseAt(track, br.sStart - (back - kart.branchB));
}

/**
 * Shortcut ends do not meet the main road exactly. Returns a function to call after the kart
 * changes road: it keeps the visual gap in `kart.warp`, which fades out. Drawing only.
 */
export function beginWarp(track, kart) {
  const from = worldPose(track, kart);
  return () => {
    kart.warp = null;
    const to = worldPose(track, kart);
    kart.warp = { x: from.x - to.x, z: from.z - to.z, left: 1 };
  };
}

/** Shortcuts join the road at an angle: turn the camera through that corner instead of cutting. */
export function stepView(track, kart, back, dt) {
  const { tx, tz } = followPose(track, kart, back), last = kart.view;
  let yaw = 0;
  if (last) {
    const turn = Math.atan2(last.tz * tx - last.tx * tz, last.tx * tx + last.tz * tz);
    yaw = last.yaw * Math.exp(-5 * dt) + (Math.abs(turn) > 0.12 ? turn : 0);
  }
  kart.view = { tx, tz, yaw };
}

function warpAmount(kart) {
  const t = kart.warp ? kart.warp.left : 0;
  return t * t * (3 - 2 * t);
}

/** World pose of a kart for drawing: from its track coordinates (dist, lateral x, branch state). */
export function worldPose(track, kart) {
  const pose = roadPose(track, kart), w = warpAmount(kart);
  if (w > 0) { pose.x += kart.warp.x * w; pose.z += kart.warp.z * w; }
  return pose;
}

function roadPose(track, kart) {
  if (kart.branch > 0) {
    const br = track.branches[kart.branch - 1];
    const p = branchPose(br, kart.branchB);
    const lat = clamp(kart.x, -1.05, 1.05) * p.hw;
    return { x: p.x + p.nx * lat, z: p.z + p.nz * lat, tx: p.tx, tz: p.tz, nx: p.nx, nz: p.nz, curv: p.curv, hw: p.hw, dist: kart.dist };
  }
  const p = poseAt(track, kart.dist);
  return { x: p.x + p.nx * kart.x * p.hw, z: p.z + p.nz * kart.x * p.hw, tx: p.tx, tz: p.tz, nx: p.nx, nz: p.nz, curv: p.curv, hw: p.hw, dist: kart.dist };
}

/** Shortest signed delta on the circular lap (b - a), in meters. */
export function lapDelta(track, a, b) {
  let d = (b - a) % track.length;
  if (d > track.length / 2) d -= track.length;
  if (d < -track.length / 2) d += track.length;
  return d;
}

/** If a kart at main distance `dist`, lateral `x` and `speed` may enter a shortcut right now, return its branch. */
export function shortcutAt(track, dist, x, speed) {
  for (const br of track.branches) {
    const d = lapDelta(track, br.sStart, dist);
    if (d >= -1.2 && d <= 3.2 && x * br.side >= br.lateral && speed >= br.minSpeed) return br;
  }
  return null;
}

export function shortcutById(track, id) {
  return track.branches.find((b) => b.id === id) || null;
}

/** Deterministic helpers for route-aware AI / autopilot hints. */
export function curvatureAt(track, dist, ahead) {
  return poseAt(track, dist + ahead).curv;
}

export function padNear(track, dist, range = 18) {
  let best = null, bestD = range;
  for (const p of track.pads) {
    if (p.branch !== 0) continue;
    const d = lapDelta(track, dist, p.s);
    if (d > 1 && d < bestD) { best = p; bestD = d; }
  }
  return best;
}

export function routeSeed(route) {
  const rng = mulberry32(0x71DE1A + route.cup * 977);
  return Math.floor(rng() * 1e9);
}
