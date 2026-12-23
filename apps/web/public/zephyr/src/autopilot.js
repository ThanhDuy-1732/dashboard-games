import { CRAFT } from './config.js';
import { clamp, wrapPi } from './util.js';
export function autopilot(f, world, mission, opts = {}) {
  const rings = world.rings, rw = world.runway, final = f.activeRing >= rings.length;
  let tx, ty, tz, dThr = 0;
  if (!final) {
    const r = rings[f.activeRing];
    tx = r.x; ty = r.y; tz = r.z;
  } else {
    const along = (f.x - rw.x) * rw.dirX + (f.z - rw.z) * rw.dirZ;
    dThr = -along;
    const aimAlong = along + 170;
    tx = rw.x + rw.dirX * aimAlong; tz = rw.z + rw.dirZ * aimAlong;
    ty = Math.max(1.5, dThr * 0.088);
  }
  const err = wrapPi(Math.atan2(tx - f.x, tz - f.z) - f.hdg);
  let steer = clamp(err * 2.15, -1, 1);
  if (final && dThr < 260) steer *= clamp(dThr / 260, 0.3, 1);
  let targetVy;
  if (final) {
    targetVy = clamp((ty - f.y) * 0.42, -16, 8);
    if (f.y < 7) targetVy = clamp((1.1 - f.y) * 0.55, -2.3, 0.4);
    if (dThr < 0) targetVy = clamp(-f.y * 0.42, -2.6, 0);
  } else targetVy = clamp((ty - f.y) * 0.24, -15, 12);
  const bankFrac = Math.abs(f.roll) / CRAFT.maxBank;
  const bankSink = Math.pow(bankFrac, 1.6) * CRAFT.bankSink * clamp(f.speed / CRAFT.cruise, 0.55, 1.3);
  const wantPitch = Math.asin(clamp((targetVy + bankSink) / (Math.max(f.speed, 25) * CRAFT.climbEfficiency), -0.7, 0.62));
  const pitchIn = clamp(wantPitch / CRAFT.maxPitch + (wantPitch - f.pitch) * 1.4, -1, 1);
  let boost = false, brake = false;
  if (final) {
    if (f.speed > 51.5) brake = true; else if (f.speed < 49.5) brake = false;
    if (opts.landingBrake === false) brake = false;
  } else if (opts.boost) boost = f.speed < 128;
  else if (mission.mode === 'storm') boost = f.stormLeft < 58 && f.speed < 132;
  if (opts.boostFinal && final) boost = false;
  return { steer, pitch: pitchIn, boost, brake };
}
