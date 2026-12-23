// The fight: a hooked fish rests, warns, then runs. Reel while it rests; ease off when it runs, or the line snaps.
// Let the line go slack too long and it throws the hook.
import { WATER_Y, W } from './config.js';
import { lineOf } from './gear.js';
import { rodTip } from './rig.js';
import { seabedY } from './spots.js';
import { clamp } from './random.js';

export function startFight(state, fish) {
  const f = fish.sp.fight;
  const heft = 0.65 + 0.7 * fish.kgFrac;
  fish.state = 'hooked';
  state.hooked = fish;
  state.cast.phase = 'fight';
  state.fight = {
    tension: 0.35, pull: 0.2, phase: 'rest', timer: 0.8, slack: 0,
    power: f.power * heft, stamina: f.stamina * heft, maxStamina: f.stamina * heft, tired: false,
  };
}

const PULL = { rest: 0.12, warn: 0.3, run: 1 };

// Advances the fight one step; returns 'landed', 'snap', 'escape' or null.
export function updateFight(state, dt, reeling, rng) {
  const f = state.fight;
  const fish = state.hooked;
  const strength = lineOf(state).strength;
  f.timer -= dt;
  if (f.timer <= 0) {
    if (f.phase === 'rest') { f.phase = 'warn'; f.timer = 0.5; }
    else if (f.phase === 'warn') { f.phase = 'run'; f.timer = rng.range(0.7, 1.3) * (f.tired ? 0.6 : 1); }
    else { f.phase = 'rest'; f.timer = rng.range(...fish.sp.fight.rest) * (f.tired ? 1.4 : 1); }
  }
  const want = PULL[f.phase] * (f.tired ? 0.4 : 1);
  f.pull += (want - f.pull) * Math.min(1, dt * 6);
  const strain = (f.pull * f.power) / strength;
  const target = reeling ? 0.25 + strain * 1.55 : strain * 0.5;
  f.tension = clamp(f.tension + (target - f.tension) * dt * 2.4, 0, 1.2);
  f.reeling = reeling;

  // The fish moves: toward the boat while reeled, away while it runs and the line pays out.
  const tip = rodTip(state);
  const away = Math.sign(fish.x - tip.x) || 1;
  fish.facing = away;
  if (reeling) fish.x -= away * 72 * (1 - f.pull * 0.85) * dt;
  else fish.x += away * f.pull * f.power * 95 * dt;
  if (f.phase === 'run') fish.x += away * f.power * 30 * dt;
  fish.x = clamp(fish.x, 24, W - 24);
  const reach = clamp(Math.abs(fish.x - tip.x) / 300, 0, 1);
  const rise = WATER_Y + 22 + (fish.homeY - WATER_Y - 22) * reach;
  const dive = f.phase === 'run' ? 36 : 0;
  fish.y += (Math.min(rise + dive, seabedY(fish.x) - 14) - fish.y) * Math.min(1, dt * 2);
  fish.phase += dt * (f.phase === 'run' ? 22 : 9);

  if (f.tension > 0.3) f.stamina -= dt * (0.35 + f.pull * 0.8) * f.tension;
  if (f.stamina <= 0 && !f.tired) f.tired = true;

  if (f.tension >= 1) return 'snap';
  f.slack = f.tension < 0.1 ? f.slack + dt : Math.max(0, f.slack - dt * 2);
  if (f.slack > 2.2) return 'escape';
  if (Math.abs(fish.x - tip.x) < 46 && fish.y < WATER_Y + 60) return 'landed';
  return null;
}

export function endFight(state) {
  state.fight = null;
  state.hooked = null;
  state.cast.lure = null;
  state.cast.phase = 'idle';
}
