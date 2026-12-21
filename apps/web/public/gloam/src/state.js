// The whole game state in one object, and starting a fresh day on the bay.
import { DAY_START_HOUR } from './config.js';
import { makeRng } from './random.js';
import { newCast } from './cast.js';
import { createEffects } from './effects.js';
import { spawnFish } from './fish.js';

export function createState(seed) {
  const state = {
    seed, rng: makeRng(seed), mode: 'title', day: 1, hour: DAY_START_HOUR + 1.6, t: 0,
    boat: { x: 300, vx: 0, facing: 1 }, cast: newCast(), fishes: [], fight: null, hooked: null,
    gear: { rod: 'willow', line: 'twine', lure: 'worm', owned: new Set(['willow', 'twine', 'worm']) },
    coins: 20, today: [], log: {}, card: null, settled: false,
    fx: createEffects(), buttons: [], spawnTimer: 0, reelClick: 0, muted: false,
  };
  fillBay(state);
  return state;
}

export function fillBay(state) {
  state.fishes = [];
  for (let i = 0; i < 12; i++) spawnFish(state, state.rng);
  for (const f of state.fishes) f.alpha = 1;
}

export function startDay(state) {
  state.day += 1;
  state.hour = DAY_START_HOUR + 1;
  state.today = [];
  state.settled = false;
  state.cast = newCast();
  state.fight = null;
  state.hooked = null;
  state.boat.x = 300;
  fillBay(state);
  state.mode = 'fishing';
}
