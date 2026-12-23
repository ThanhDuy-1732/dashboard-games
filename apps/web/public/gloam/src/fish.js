// The fish in the water: they spawn by spot, depth and hour, swim, notice the lure, nibble, bite or flee.
import { WATER_Y, W, PX_PER_M, FISH_TARGET } from './config.js';
import { SPECIES } from './species.js';
import { seabedY, spotAt } from './spots.js';
import { periodOf } from './clock.js';
import { clamp } from './random.js';

export function makeFish(sp, x, y, kgFrac, rng) {
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * kgFrac;
  const vx = rng.range(16, 38) * (rng.next() < 0.5 ? -1 : 1);
  return {
    sp, x, y, homeY: y, vx, kg, kgFrac,
    len: sp.look.len * (0.72 + 0.55 * kgFrac),
    facing: Math.sign(vx), state: 'swim', alpha: 0, life: rng.range(22, 48),
    timer: 0, phase: rng.range(0, 6.28), nibbles: 0,
  };
}

// How much a species wants to be at a spot at this hour.
function presence(sp, spotId, period, bedM) {
  if (!sp.spots.includes(spotId)) return 0;
  if (sp.depth !== 'bottom' && sp.depth[0] > bedM - 0.6) return 0;
  return sp.times[period] * (sp.rare ?? 1);
}

export function spawnFish(state, rng) {
  const x = rng.range(40, W - 40);
  const bedY = seabedY(x);
  const bedM = (bedY - WATER_Y) / PX_PER_M;
  const period = periodOf(state.hour);
  const spot = spotAt(x).id;
  const sp = rng.weighted(SPECIES, SPECIES.map((s) => presence(s, spot, period, bedM)));
  if (!sp) return;
  let y;
  if (sp.depth === 'bottom') y = bedY - 16;
  else {
    const lo = WATER_Y + sp.depth[0] * PX_PER_M + 12;
    const hi = Math.min(WATER_Y + sp.depth[1] * PX_PER_M, bedY - 20);
    y = rng.range(lo, Math.max(lo, hi));
  }
  state.fishes.push(makeFish(sp, x, y, Math.pow(rng.next(), 1.7), rng));
}

// How strongly this fish wants this lure right now.
function appeal(fish, lure, state) {
  const sp = fish.sp;
  const period = periodOf(state.hour);
  let a = (sp.lures[lure.def.id] ?? 0) * Math.max(0.15, sp.times[period]);
  if (lure.def.id === 'spinner' && lure.moving) a *= 1.9;
  if (lure.def.id === 'worm' && !lure.moving) a *= 1.25;
  if (lure.def.id === 'jig' && period === 'night') a *= 1.5;
  return a;
}

export function updateFishes(state, dt, rng, events) {
  const lure = state.cast.lure;
  const hookX = lure ? lure.x : 0;
  for (const fish of state.fishes) {
    fish.phase += dt * 4;
    if (fish.state === 'hooked') continue;
    fish.life -= dt;
    fish.alpha = clamp(fish.alpha + (fish.life > 0 ? dt : -dt) * 1.2, 0, 1);
    switch (fish.state) {
      case 'swim': {
        fish.x += fish.vx * dt;
        fish.y = fish.homeY + Math.sin(fish.phase * 0.4) * 5;
        const ahead = fish.x + Math.sign(fish.vx) * (fish.len * 0.6 + 10);
        if (ahead < 20 || ahead > W - 20 || seabedY(ahead) < fish.y + 12) fish.vx = -fish.vx;
        fish.facing = Math.sign(fish.vx);
        if (lure && lure.inWater && lure.settled && !lure.engaged && fish.life > 2) {
          const dx = hookX - fish.x;
          const dy = lure.y - fish.y;
          if (Math.abs(dx) < 170 && Math.abs(dy) < 120 && rng.next() < 0.55 * appeal(fish, lure, state) * dt) {
            fish.state = 'approach';
            lure.engaged = fish;
          }
        }
        break;
      }
      case 'approach': {
        if (!lure || lure.engaged !== fish) { release(fish); break; }
        fish.facing = Math.sign(lure.x - fish.x) || fish.facing;
        const tx = lure.x - fish.facing * fish.len * 0.5;
        const dx = tx - fish.x;
        const dy = lure.y - fish.y;
        const d = Math.hypot(dx, dy);
        const step = Math.min(d, 60 * dt);
        if (d > 0.01) { fish.x += (dx / d) * step; fish.y += (dy / d) * step; }
        if (d < 6) { fish.state = 'nibble'; fish.timer = rng.range(0.5, 1.0); fish.nibbles = rng.int(1, 3); }
        break;
      }
      case 'nibble': {
        stickToLure(fish, lure);
        fish.timer -= dt;
        if (fish.timer <= 0) {
          if (fish.nibbles > 0) {
            fish.nibbles--;
            lure.dip = 0.4;
            fish.timer = rng.range(0.55, 1.1);
            events.push({ type: 'nibble', x: lure.x });
          } else {
            fish.state = 'bite';
            fish.timer = 0.95 - fish.sp.fight.power * 0.3;
            events.push({ type: 'bite', x: lure.x, fish });
          }
        }
        break;
      }
      case 'bite': {
        stickToLure(fish, lure);
        lure.dip = 1;
        fish.timer -= dt;
        if (fish.timer <= 0) {
          flee(fish, lure);
          events.push({ type: 'stolen' });
        }
        break;
      }
      case 'flee':
        fish.x += fish.vx * dt;
        fish.y += Math.sin(fish.phase) * 20 * dt;
        break;
    }
  }
  state.fishes = state.fishes.filter((f) => f.state === 'hooked' || f.life > 0 || f.alpha > 0.01);
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.fishes.length < FISH_TARGET) {
    spawnFish(state, rng);
    state.spawnTimer = 0.7;
  }
}

function stickToLure(fish, lure) {
  if (!lure) return;
  fish.x = lure.x - fish.facing * fish.len * 0.5;
  fish.y = lure.y + Math.sin(fish.phase * 3) * 1.5;
}

function release(fish) {
  fish.state = 'swim';
  fish.homeY = fish.y;
}

export function flee(fish, lure) {
  fish.state = 'flee';
  fish.vx = -fish.facing * 150;
  fish.facing = Math.sign(fish.vx);
  fish.life = Math.min(fish.life, 0.8);
  if (lure && lure.engaged === fish) lure.engaged = null;
}

// Lets go of whatever fish was busy with the lure when the lure leaves the water.
export function freeLure(lure) {
  const fish = lure?.engaged;
  if (fish && fish.state !== 'hooked') release(fish);
  if (lure) lure.engaged = null;
}
