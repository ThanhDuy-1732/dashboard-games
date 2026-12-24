// Deterministic bot that plays the player kart: follows an inside racing line, aims for
// tide-jet pads, lines up shortcut entries, drifts through bends to build Spark Charge and
// fires the mini-turbo when the road straightens, dodges kelp snares and uses items sensibly.
// Used by the debug fast-forward hook and the local balance simulator.
import { TUNING } from './config.js';
import { clamp, mod, sign } from './util.js';
import { lapDelta, poseAt, padNear } from './track.js';
import { chooseItem } from './ai-rivals.js';

export function autopilotInputs(race, k, opts = {}) {
  const T = race.track, L = T.length;
  const idle = { steer: 0, throttle: 0, brake: 0, drift: false, item: false };
  if (race.phase !== 'race' && race.phase !== 'finished') return idle;
  if (k.finished) return { steer: 0, throttle: 0.3, brake: 0, drift: false, item: false };
  const useShortcuts = opts.shortcuts !== false;
  const useDrift = opts.drift !== false;
  const cA = poseAt(T, k.dist + 9).curv, cB = poseAt(T, k.dist + 22).curv;
  const c = Math.abs(cB) > Math.abs(cA) ? cB : cA;
  const onBranch = k.branch > 0;
  let target = opts.lineOffset || 0;
  let shortcutAim = false;

  if (onBranch) {
    target = 0;
    for (const pad of T.pads) {
      if (pad.branch === k.branch && pad.s > k.branchB && pad.s - k.branchB < 24) target = pad.x;
    }
  } else {
    target += clamp(c * 6.8, -0.55, 0.55);
    if (useShortcuts) {
      for (const br of T.branches) {
        const delta = lapDelta(T, k.dist, br.sStart);
        if (delta > 2 && delta < 52) {
          const okSpeed = k.speed >= br.minSpeed + 0.8 || delta > 26;
          if (okSpeed) { shortcutAim = true; target = br.side * (delta < 20 ? 0.74 : 0.62); }
        }
      }
    }
    if (!shortcutAim && opts.pads !== false) {
      const pad = padNear(T, k.dist, 26);
      if (pad) target = pad.x;
    }
    for (const trap of race.items.traps) {
      const d = lapDelta(T, k.dist, mod(trap.prog, L));
      if (d > -1 && d < 18 && Math.abs(trap.x - target) < 0.42) target = trap.x > 0 ? trap.x - 0.46 : trap.x + 0.46;
    }
  }
  if (opts.targetX != null) { target = opts.targetX; shortcutAim = false; }
  target = clamp(target, -0.88, 0.88);
  const err = target - k.x;
  let steer = Math.abs(err) < 0.025 ? 0 : clamp(err * 3.8, -1, 1);

  let drift = false;
  if (useDrift) {
    if (!k.drift.active) {
      const want = Math.abs(cA) > 0.03 || Math.abs(cB) > 0.035;
      if (want && k.speed > 12.5 && k.drift.cooldown <= 0 && (Math.abs(err) > 0.2 || (opts.driftLong && k.drift.charge === 0))) {
        if (Math.abs(err) > 0.2 && sign(err) === sign(cA)) { drift = true; steer = sign(err); }
        else if (opts.driftLong && Math.abs(cA) > 0.036) { drift = true; steer = sign(cA); }
      }
    } else {
      const cSoon = poseAt(T, k.dist + 6).curv;
      const level = k.drift.charge;
      const corner = Math.abs(cSoon) > (opts.driftLong ? 0.02 : 0.03);
      const wantLevel = opts.driftLong ? TUNING.chargeLevels[2] + 0.15 : TUNING.chargeLevels[1];
      drift = corner && level < wantLevel;
      if (drift) steer = clamp(err * 3.4, -1, 1);
      if (opts.driftLong && Math.abs(cSoon) < 0.016) drift = false;
    }
  }

  let item = false;
  if (k.item && opts.items !== false && k.spinTimer <= 0) {
    item = opts.useItemNow ? true : chooseItem(race, k, cA, cB);
  }

  return { steer: clamp(steer, -1, 1), throttle: 1, brake: 0, drift, item };
}
