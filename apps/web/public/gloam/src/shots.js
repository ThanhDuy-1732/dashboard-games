// Screenshot scenes (?shot=name): each sets the game's own state to a moment of play and the game renders it.
import { WATER_Y } from './config.js';
import { speciesById } from './species.js';
import { makeFish } from './fish.js';
import { recordCatch } from './ledger.js';
import { startFight } from './fight.js';
import { releaseCast } from './cast.js';
import { fillBay } from './state.js';
import { splash, bubbles, updateEffects } from './effects.js';
import { surfaceY } from './spots.js';

function own(state, ...ids) {
  for (const id of ids) state.gear.owned.add(id);
}

function addFish(state, id, x, y, kgFrac, facing = 1) {
  const fish = makeFish(speciesById(id), x, y, kgFrac, state.rng);
  fish.alpha = 1;
  fish.facing = facing;
  fish.vx = Math.abs(fish.vx) * facing;
  state.fishes.push(fish);
  return fish;
}

// Fills the day's creel from a list of [species, kilograms, hour].
function creel(state, list) {
  for (const [id, kg, hour] of list) {
    state.hour = hour;
    recordCatch(state, { sp: speciesById(id), kg });
  }
}

function settleSpray(state, steps) {
  for (let i = 0; i < steps; i++) updateEffects(state.fx, 1 / 60);
}

const SCENES = {
  // Dusk on the kelp drop: a kelp pike on the line, running hard against a braided line.
  fight(state) {
    state.mode = 'fishing';
    state.day = 3;
    own(state, 'ash', 'braid', 'spinner');
    Object.assign(state.gear, { rod: 'ash', line: 'braid', lure: 'spinner' });
    state.coins = 148;
    creel(state, [['silverDace', 0.38, 5.4], ['reedPerch', 0.62, 6.9], ['stripeRunner', 1.41, 9.7], ['copperBream', 1.86, 12.2], ['stripeRunner', 0.97, 14.8], ['kelpPike', 2.74, 17.6]]);
    state.hour = 18.55;
    state.t = 3.3;
    state.boat.x = 440;
    state.boat.facing = 1;
    state.fishes = [];
    addFish(state, 'copperBream', 560, 560, 0.5, -1);
    addFish(state, 'silverDace', 250, 420, 0.4, 1);
    addFish(state, 'reedPerch', 140, 400, 0.6, -1);
    addFish(state, 'moonSnapper', 1060, 640, 0.6, -1);
    addFish(state, 'mudwhisker', 980, 720, 0.5, 1);
    const pike = addFish(state, 'kelpPike', 790, 446, 0.62, 1);
    pike.homeY = 520;
    state.cast.power = 0.8;
    state.cast.dir = 1;
    releaseCast(state);
    startFight(state, pike);
    Object.assign(state.fight, { tension: 0.82, phase: 'run', pull: 1, stamina: state.fight.maxStamina * 0.55 });
    pike.phase = 2.1;
    splash(state.fx, 812, surfaceY(812, state.t), 0.8, state.rng);
    bubbles(state.fx, 790, 450, 10, state.rng);
    settleSpray(state, 14);
  },

  // Night over the trench: the glow jig on the bed, a gloam eel takes it — strike!
  bite(state) {
    state.mode = 'fishing';
    state.day = 5;
    own(state, 'ash', 'gloam', 'braid', 'spinner', 'jig');
    Object.assign(state.gear, { rod: 'gloam', line: 'braid', lure: 'jig' });
    state.coins = 236;
    creel(state, [['copperBream', 1.2, 6.2], ['stripeRunner', 1.1, 10.4], ['kelpPike', 3.3, 18.1], ['moonSnapper', 2.9, 20.3], ['gloamEel', 1.6, 20.9], ['mudwhisker', 2.2, 21.2]]);
    state.hour = 21.6;
    state.t = 7.1;
    state.boat.x = 620;
    state.boat.facing = 1;
    state.fishes = [];
    addFish(state, 'gloamEel', 1150, 690, 0.5, -1);
    addFish(state, 'moonSnapper', 900, 620, 0.7, 1);
    addFish(state, 'mudwhisker', 560, 570, 0.4, -1);
    addFish(state, 'gloamEel', 760, 560, 0.3, 1);
    state.cast.power = 0.62;
    state.cast.dir = 1;
    releaseCast(state);
    const lure = state.cast.lure;
    Object.assign(lure, { x: 1010, y: 740, inWater: true, settled: true, dip: 1 });
    state.cast.phase = 'waiting';
    const eel = addFish(state, 'gloamEel', 1010 - 116 * 0.5, 740, 0.85, 1);
    eel.state = 'bite';
    eel.x = 1010 - eel.len * 0.5;
    lure.engaged = eel;
    splash(state.fx, 1010, surfaceY(1010, state.t), 0.5, state.rng);
    bubbles(state.fx, 1000, 735, 12, state.rng);
    settleSpray(state, 10);
  },

  // Midday in the shallows: a copper bream swung up out of the water, new to the logbook.
  landed(state) {
    state.mode = 'card';
    state.day = 2;
    own(state, 'spinner');
    state.coins = 61;
    creel(state, [['silverDace', 0.31, 5.2], ['reedPerch', 0.55, 7.4], ['reedPerch', 0.71, 9.1], ['stripeRunner', 1.22, 10.6]]);
    state.hour = 12.4;
    const sp = speciesById('copperBream');
    const rec = recordCatch(state, { sp, kg: 2.31 });
    rec.len = sp.look.len * 1.15;
    state.card = rec;
    state.t = 4.4;
    state.boat.x = 380;
    state.boat.facing = 1;
    state.fishes = [];
    addFish(state, 'reedPerch', 180, 420, 0.5, 1);
    addFish(state, 'silverDace', 560, 400, 0.6, -1);
    addFish(state, 'stripeRunner', 700, 500, 0.5, 1);
    addFish(state, 'copperBream', 600, 560, 0.3, -1);
    addFish(state, 'moonSnapper', 1080, 650, 0.4, -1);
    splash(state.fx, 470, WATER_Y, 0.9, state.rng);
    settleSpray(state, 16);
  },

  // Dusk at the harbour: the ledger of a good day and the tackle shop.
  ledger(state) {
    state.mode = 'ledger';
    state.day = 3;
    own(state, 'ash', 'spinner');
    Object.assign(state.gear, { rod: 'ash', lure: 'spinner' });
    creel(state, [['silverDace', 0.38, 5.4], ['reedPerch', 0.62, 6.9], ['stripeRunner', 1.41, 9.7], ['copperBream', 1.86, 12.2], ['stripeRunner', 0.97, 14.8], ['kelpPike', 2.74, 17.6], ['kelpPike', 3.62, 18.6], ['silverDace', 0.29, 19.2], ['mudwhisker', 2.08, 21.7], ['mudwhisker', 1.37, 23.1]]);
    state.coins = 148 + state.today.reduce((s, r) => s + r.value, 0);
    state.hour = 24;
    state.t = 2;
    fillBay(state);
  },

  title(state) {
    state.hour = 5.9;
    state.t = 1;
  },
};

export function applyShot(state, name) {
  (SCENES[name] ?? SCENES.title)(state);
}
