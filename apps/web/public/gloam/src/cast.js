// The cast: charge a swinging power meter, throw the lure in an arc, let it sink to its rig's depth, reel it back.
import { W, WATER_Y } from './config.js';
import { seabedY, surfaceY } from './spots.js';
import { rodOf, lureOf } from './gear.js';
import { rodTip } from './rig.js';
import { freeLure } from './fish.js';
import { clamp, lerp } from './random.js';

export const newCast = () => ({ phase: 'idle', charge: 0, power: 0, dir: 1, lure: null });

// The meter swings up and back down: release at the top for the longest throw.
export const swingPower = (charge) => {
  const c = (charge * 0.9) % 2;
  return c < 1 ? c : 2 - c;
};

export function castTarget(state) {
  const reach = 50 + state.cast.power * rodOf(state).reach;
  return clamp(state.boat.x + state.cast.dir * reach, 24, W - 24);
}

export function startCharge(state, dir) {
  Object.assign(state.cast, { phase: 'charging', charge: 0, power: 0, dir });
  state.boat.facing = dir;
}

export function tickCharge(state, dt) {
  state.cast.charge += dt;
  state.cast.power = swingPower(state.cast.charge);
}

export function releaseCast(state) {
  const c = state.cast;
  const tip = rodTip(state);
  c.lure = {
    def: lureOf(state), x: tip.x, y: tip.y, sx: tip.x, sy: tip.y, tx: castTarget(state),
    t: 0, dur: 0.45 + 0.45 * c.power, apex: 60 + 150 * c.power,
    inWater: false, settled: false, dip: 0, moving: false, engaged: null, spin: 0,
  };
  c.phase = 'flying';
}

function restingDepth(lure) {
  const bed = seabedY(lure.x) - 8;
  return lure.def.rig === 'bottom' ? bed : Math.min(bed, WATER_Y + lure.def.depthPx);
}

export function updateLure(state, dt, reeling, events) {
  const c = state.cast;
  const L = c.lure;
  if (!L) return;
  if (c.phase === 'flying') {
    L.t += dt;
    const k = Math.min(1, L.t / L.dur);
    L.x = lerp(L.sx, L.tx, k);
    L.y = lerp(L.sy, surfaceY(L.tx, state.t), k) - L.apex * 4 * k * (1 - k);
    if (k >= 1) {
      L.inWater = true;
      c.phase = 'waiting';
      events.push({ type: 'splash', x: L.x, y: surfaceY(L.x, state.t), power: 0.35 });
    }
    return;
  }
  const busy = L.engaged && L.engaged.state !== 'approach';
  L.moving = reeling && !busy;
  if (L.moving) {
    const tip = rodTip(state);
    L.x += Math.sign(tip.x - L.x) * 85 * dt;
    L.spin += dt * 18;
    if (Math.abs(tip.x - L.x) < 26) {
      retrieve(state);
      events.push({ type: 'retrieved' });
      return;
    }
  }
  const target = restingDepth(L);
  L.y += clamp(target - L.y, -90 * dt, 70 * dt);
  L.settled = Math.abs(L.y - target) < 4;
  L.dip = Math.max(0, L.dip - dt * 2.2);
}

export function retrieve(state) {
  freeLure(state.cast.lure);
  state.cast.lure = null;
  state.cast.phase = 'idle';
}
