// Where the boat sits on the swell and where the rod tip, float and hook are: shared by the logic and the drawing.
import { surfaceY } from './spots.js';
import { rodOf } from './gear.js';

export function boatPose(state) {
  const x = state.boat.x;
  const t = state.t;
  const y = surfaceY(x, t);
  const slope = (surfaceY(x + 24, t) - surfaceY(x - 24, t)) / 48;
  return { x, y, tilt: Math.atan(slope) * 0.8 };
}

export function rodBase(state) {
  const pose = boatPose(state);
  return { x: pose.x + state.boat.facing * 16, y: pose.y - 40 };
}

// The rod leans back while a cast is charged, rises to show a landed fish and bows under line tension.
export function rodAngle(state) {
  const c = state.cast;
  let a = 0.95;
  if (c.phase === 'charging') a += 0.25 + c.power * 0.75;
  if (state.mode === 'card') a = 0.85;
  if (state.fight) a -= state.fight.tension * 0.42;
  return a;
}

export function rodTip(state) {
  const base = rodBase(state);
  const len = rodOf(state).len;
  const a = rodAngle(state);
  return { x: base.x + state.boat.facing * Math.cos(a) * len, y: base.y - Math.sin(a) * len };
}

// The point the line runs to: the hooked fish's mouth, the float, or the lure in flight or underwater.
export function lineEnd(state) {
  const fish = state.hooked;
  if (state.fight && fish) return { x: fish.x + fish.facing * fish.len * 0.48, y: fish.y };
  const lure = state.cast.lure;
  if (!lure) return null;
  if (lure.def.rig === 'float' && lure.inWater) return floatPos(state);
  return { x: lure.x, y: lure.y };
}

export function floatPos(state) {
  const lure = state.cast.lure;
  return { x: lure.x, y: surfaceY(lure.x, state.t) - 2 + lure.dip * 14 };
}
