import { CAMERA, VIEW } from './config.js';
import { clamp, damp, wrapPi, DEG, TAU } from './util.js';
export function makeView(f) {
  return { camYaw: f.hdg, camPitch: 0, camRoll: 0, dist: CAMERA.dist, pitch: f.pitch, roll: f.roll, time: 0, flash: 0, shake: 0, speedLines: 0, boost: 0, focus: null };
}
export function snapView(f) {
  const v = makeView(f);
  v.camYaw = f.hdg; v.pitch = f.pitch; v.roll = f.roll;
  v.dist = clamp(CAMERA.dist + (f.speed - 92) * CAMERA.distPerSpeed, CAMERA.distMin, CAMERA.distMax);
  v.boost = f.throttle === 'boost' ? 1 : 0; v.speedLines = f.throttle === 'boost' ? 1 : 0;
  return v;
}
export function updateView(v, f, dt) {
  v.time += dt;
  v.camYaw += wrapPi(f.hdg - v.camYaw) * (1 - Math.exp(-CAMERA.yawRate * dt));
  v.pitch = damp(v.pitch, f.pitch, 5.0, dt);
  v.roll = damp(v.roll, f.roll, 6.0, dt);
  v.dist = damp(v.dist, clamp(CAMERA.dist + (f.speed - 92) * CAMERA.distPerSpeed, CAMERA.distMin, CAMERA.distMax), 2.4, dt);
  v.boost = damp(v.boost, f.throttle === 'boost' ? 1 : 0, 4, dt);
  v.speedLines = damp(v.speedLines, f.throttle === 'boost' ? 1 : 0, 3, dt);
  v.shake = Math.max(0, (v.shake || 0) - dt * 2.2);
  v.flash = Math.max(0, (v.flash || 0) - dt * 2.6);
}
export function makeCamera(f, view) {
  const yaw = view.camYaw, dist = view.dist;
  return {
    x: f.x - Math.sin(yaw) * dist, y: Math.max(f.y + CAMERA.height, 3.4), z: f.z - Math.cos(yaw) * dist,
    yaw, pitch: view.pitch * CAMERA.pitchFollow - CAMERA.pitchDown, roll: view.roll * CAMERA.rollFollow,
    focal: VIEW.focal * (1 + (view.boost || 0) * CAMERA.boostFovKick),
    shx: (view.shake || 0) * Math.sin((view.time || 0) * 63) * 7, shy: (view.shake || 0) * Math.cos((view.time || 0) * 51) * 6,
    time: view.time || 0,
  };
}
export function horizonY(cam) { return VIEW.cy + cam.focal * Math.tan(cam.pitch); }
export function project(cam, x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  const right = dx * cy - dz * sy, fwd0 = dx * sy + dz * cy;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const fwd = fwd0 * cp + dy * sp;
  if (fwd < 0.8) return { ok: false, x: -9999, y: -9999, s: 0, d: fwd };
  const up = dy * cp - fwd0 * sp, s = cam.focal / fwd;
  return { ok: true, x: VIEW.cx + cam.shx + right * s, y: VIEW.cy + cam.shy - up * s + (400 - VIEW.cy), s, d: fwd };
}
export function skyDir(azDeg, elDeg) {
  const az = azDeg * DEG, el = elDeg * DEG, c = Math.cos(el);
  return [Math.sin(az) * c, Math.sin(el), Math.cos(az) * c];
}
export function projectDir(cam, azDeg, elDeg) {
  const [dx, dy, dz] = skyDir(azDeg, elDeg);
  const right = dx * Math.cos(cam.yaw) - dz * Math.sin(cam.yaw), fwd0 = dx * Math.sin(cam.yaw) + dz * Math.cos(cam.yaw);
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), fwd = fwd0 * cp + dy * sp;
  if (fwd < 0.02) return { ok: false, x: 0, y: 0, fwd };
  const up = dy * cp - fwd0 * sp;
  return { ok: true, x: VIEW.cx + (right / fwd) * cam.focal, y: VIEW.cy + (400 - VIEW.cy) - (up / fwd) * cam.focal, fwd };
}
export function fogAmount(depth, span = 5200) { return clamp(1 - Math.exp(-Math.max(0, depth) / span), 0, 0.88); }
export const TAU_RAD = TAU;
