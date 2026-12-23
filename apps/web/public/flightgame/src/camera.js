// Chase camera and the perspective projection every painter shares.

import { VIEW } from './config.js';
import { clamp } from './util.js';

export function makeCamera(flight, opts = {}) {
  const yaw = flight.heading;
  const pitch = -0.052 + clamp(flight.vy, -26, 26) * 0.0034 + (opts.pitchBias || 0);
  const roll = (opts.rollBias ?? 0) + flight.bank * 0.24;
  const back = opts.back ?? 26.5;
  const up = opts.up ?? 8.4;
  const sy = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const sp = Math.sin(pitch);
  const cp = Math.cos(pitch);
  const sr = Math.sin(roll);
  const cr = Math.cos(roll);
  return {
    x: flight.x - sy * back,
    y: flight.y + up,
    z: flight.z - cosY * back,
    yaw,
    pitch,
    roll,
    sy,
    cyaw: cosY,
    sp,
    cp,
    sr,
    cr,
    f: VIEW.f,
    cx: VIEW.cx,
    cy: VIEW.cy,
  };
}

// World point -> camera space (x right, y up, z forward depth).
export function camSpace(cam, wx, wy, wz) {
  const dx = wx - cam.x;
  const dy = wy - cam.y;
  const dz = wz - cam.z;
  const xr = dx * cam.cyaw - dz * cam.sy;
  const zr = dx * cam.sy + dz * cam.cyaw;
  return {
    x: xr,
    y: dy * cam.cp - zr * cam.sp,
    z: dy * cam.sp + zr * cam.cp,
  };
}

// Camera-space point -> screen point with roll. Returns null behind the near plane.
export function projectCam(cam, c) {
  if (c.z < VIEW.near) return null;
  const k = cam.f / c.z;
  const x2 = c.x * cam.cr + c.y * cam.sr;
  const y2 = c.y * cam.cr - c.x * cam.sr;
  return { x: cam.cx + x2 * k, y: cam.cy - y2 * k, z: c.z, k };
}

export function project(cam, wx, wy, wz) {
  return projectCam(cam, camSpace(cam, wx, wy, wz));
}

// Direction at infinity (sun, moon, stars, horizon line) -> screen point.
export function projectDir(cam, dx, dy, dz) {
  const xr = dx * cam.cyaw - dz * cam.sy;
  const zr = dx * cam.sy + dz * cam.cyaw;
  const yr = dy * cam.cp - zr * cam.sp;
  const zc = dy * cam.sp + zr * cam.cp;
  if (zc <= 0.02) return null;
  const k = cam.f / zc;
  const x2 = xr * cam.cr + yr * cam.sr;
  const y2 = yr * cam.cr - xr * cam.sr;
  return { x: cam.cx + x2 * k, y: cam.cy - y2 * k, z: zc };
}

export function dirFromAzEl(az, el) {
  const ce = Math.cos(el);
  return { x: Math.sin(az) * ce, y: Math.sin(el), z: Math.cos(az) * ce };
}

// Two far points on the horizon line (left and right of the view), for the sea polygon.
export function horizonPoints(cam) {
  const spread = 0.85;
  const l = projectDir(cam, Math.sin(cam.yaw - spread), 0, Math.cos(cam.yaw - spread));
  const r = projectDir(cam, Math.sin(cam.yaw + spread), 0, Math.cos(cam.yaw + spread));
  if (!l || !r) {
    const y = cam.cy + Math.tan(cam.pitch) * cam.f;
    return { l: { x: -200, y }, r: { x: VIEW.w + 200, y } };
  }
  return { l, r };
}

// Clip a polygon given in camera space against the near plane, then project it to screen.
export function projectClippedPoly(cam, ptsCam, near = VIEW.near) {
  const out = [];
  const n = ptsCam.length;
  for (let i = 0; i < n; i++) {
    const a = ptsCam[i];
    const b = ptsCam[(i + 1) % n];
    const ain = a.z >= near;
    const bin = b.z >= near;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (near - a.z) / (b.z - a.z);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: near });
    }
  }
  if (out.length < 3) return null;
  const screen = [];
  for (const c of out) {
    const k = cam.f / c.z;
    const x2 = c.x * cam.cr + c.y * cam.sr;
    const y2 = c.y * cam.cr - c.x * cam.sr;
    screen.push({ x: cam.cx + x2 * k, y: cam.cy - y2 * k });
  }
  return screen;
}

export function polyPath(ctx, pts) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
    else ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}
