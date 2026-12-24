// Five rival drivers with distinct temperaments: each follows a racing line pulled toward the
// inside of upcoming bends, aims for tide-jet pads, drifts through corners, dodges traps, plans
// shortcuts once per lap with its own seeded die, and uses items by situation (chooseItem).
// A mild deterministic rubber band keeps the pack close without ever making a rival unbeatable.
import { TUNING } from './config.js';
import { clamp, mulberry32, mod, sign } from './util.js';
import { lapDelta, poseAt, padNear } from './track.js';

const PROFILES = {
  turt: { skill: 0.99, line: 0.18, padAim: 0.95, shortcut: 0.62, itemDelay: 2.4, driftHold: 1.46 },
  skitter: { skill: 0.984, line: -0.26, padAim: 1.0, shortcut: 0.68, itemDelay: 1.5, driftHold: 1.56 },
  puff: { skill: 0.973, line: 0.30, padAim: 0.86, shortcut: 0.46, itemDelay: 3.0, driftHold: 1.26 },
  tangelo: { skill: 0.966, line: -0.08, padAim: 0.9, shortcut: 0.7, itemDelay: 2.0, driftHold: 1.4 },
  peri: { skill: 0.958, line: 0.06, padAim: 0.86, shortcut: 0.42, itemDelay: 3.4, driftHold: 1.16 },
};

export function createRivals(route, karts) {
  for (const k of karts) {
    if (k.isPlayer || k.ai) continue;
    const profile = PROFILES[k.id] || PROFILES.peri;
    k.ai = {
      profile, rng: mulberry32(0x5EA7 + route.cup * 131 + k.index * 17),
      shortcutLap: -1, shortcutOn: false, shortcutBranch: 1,
    };
    k.speedMul = profile.skill;
  }
}

export function rivalInputs(race, k) {
  const T = race.track, b = k.ai, p = b.profile, L = T.length;
  if (!b) return { steer: 0, throttle: 1, brake: 0, drift: false, item: false };
  const idle = { steer: 0, throttle: 0, brake: 0, drift: false, item: false };
  if (race.phase !== 'race' && race.phase !== 'finished') return idle;
  if (k.finished) return { steer: 0, throttle: 0.35, brake: 0, drift: false, item: false };

  // pace: gentle skill offset with a deterministic rubber band around the player
  const diff = race.player.prog - k.prog;
  const rubber = clamp(diff / 85, -1, 1) * TUNING.rubberBand;
  k.speedMul = p.skill * race.paceFactor * (1 + rubber);

  const cA = poseAt(T, k.dist + 10).curv, cB = poseAt(T, k.dist + 24).curv;
  const c = Math.abs(cB) > Math.abs(cA) ? cB : cA;

  // lap plan for shortcuts
  let onBranch = k.branch > 0;
  let target = p.line + clamp(c * 6.5, -0.55, 0.55);
  if (onBranch) {
    target = 0;
  } else {
    const pad = padNear(T, k.dist, 24);
    if (pad && p.padAim > 0.7) target = pad.x;
    for (let i = 0; i < T.branches.length; i++) {
      const br = T.branches[i];
      const delta = lapDelta(T, k.dist, br.sStart);
      if (delta > 4 && delta < 44) {
        if (b.shortcutLap !== k.lap) {
          b.shortcutLap = k.lap;
          b.shortcutOn = b.rng() < p.shortcut;
          b.shortcutBranch = br.index;
        }
        if (b.shortcutOn && b.shortcutBranch === br.index) {
          if (br.minSpeed > 0 && delta < 12 && k.speed < br.minSpeed + 1.2) { b.shortcutOn = false; }
          else target = br.side * (delta < 16 ? 0.74 : 0.6);
        }
      }
    }
  }
  // dodge visible kelp snares
  if (!onBranch) {
    for (const trap of race.items.traps) {
      const d = lapDelta(T, k.dist, mod(trap.prog, L));
      if (d > -1 && d < 17 && Math.abs(trap.x - target) < 0.4) target = trap.x > 0 ? trap.x - 0.46 : trap.x + 0.46;
    }
  }
  target = clamp(target, -0.86, 0.86);

  // steering toward the target line
  const err = target - k.x;
  let steer = Math.abs(err) < 0.03 ? 0 : clamp(err * 3.6, -1, 1);

  // drift through corners that actually bend toward the target; hold while the bend continues
  let drift = false;
  const chargeTarget = 0.85 + p.driftHold * 1.0;
  if (!k.drift.active) {
    const want = Math.abs(cA) > 0.032 && Math.abs(err) > 0.24 && sign(err) === sign(cA);
    if (want && k.speed > 13 && k.drift.cooldown <= 0) { drift = true; steer = sign(err); }
  } else {
    const cSoon = poseAt(T, k.dist + 6).curv;
    const bend = Math.abs(cSoon) > 0.021 && sign(cSoon) === k.drift.dir;
    const hold = bend && k.drift.charge < chargeTarget && k.drift.time < 3.2;
    drift = hold;
    if (hold) steer = clamp(err * 3.3, -1, 1);
    if (k.drift.time > 0.35 && Math.abs(err) < 0.06 && k.drift.charge < 0.55) drift = false;
  }

  let item = false;
  if (k.item && k.itemTimer <= 0 && k.spinTimer <= 0) item = chooseItem(race, k, cA, cB);

  return { steer: clamp(steer, -1, 1), throttle: 1, brake: 0, drift, item };
}

/** Decide whether a rival should spend its held item right now. */
export function chooseItem(race, k, cA = 0, cB = 0) {
  const id = k.item;
  if (!id) return false;
  let want = false;
  if (id === 'conch') {
    want = race.karts.some((o) => o !== k && !o.finished && o.prog - k.prog > 1.0 && o.prog - k.prog < 26 && Math.abs(o.x - k.x) < 0.95);
    if (k.itemAge > 6.5) want = true;
  } else if (id === 'kelp') {
    want = k.place <= 2 || race.karts.some((o) => o !== k && !o.finished && o.prog < k.prog && k.prog - o.prog < 16);
    if (k.itemAge > 10) want = true;
  } else if (id === 'shield') {
    want = k.itemAge > 0.7;
  } else if (id === 'riptide') {
    want = (Math.abs(cA) < 0.04 && Math.abs(cB) < 0.045) || k.itemAge > 2.0;
    if (k.itemAge > 7) want = true;
  }
  if (!want) return false;
  k.itemTimer = k.ai ? k.ai.profile.itemDelay : 2.4;
  return true;
}
