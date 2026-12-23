// The shape of the ground: one repeatable height for every x, flat where the lander and the finds are.
import { discoveriesOn } from './discoveries.js';
import { clamp, hash, noise } from './random.js';
import { LANDABLE } from './worlds.js';

export const GROUND_HALF_WIDTH = 1900;

export function createTerrain(world) {
  const seed = 40 + LANDABLE.indexOf(world) * 97;
  const flats = [0, ...discoveriesOn(world.id).map((d) => d.at)];
  const rough = (x) => noise(x / 430, seed) * 95 + noise(x / 150, seed + 9) * 34 + noise(x / 46, seed + 21) * 6;

  function height(x) {
    let h = rough(x);
    for (const flat of flats) {
      const near = clamp(1 - Math.abs(x - flat) / 190, 0, 1);
      const ease = clamp(near * 1.8, 0, 1);
      h += (rough(flat) - h) * ease * ease * (3 - 2 * ease);
    }
    return h;
  }

  // Vents breathe fire, steam or frost on a steady beat. They sit between the flats,
  // and far enough from the lander that the first one is seen before it is met.
  const vents = [-1180, -770, 770, 960].map((x, i) => ({ x: x + (hash(seed + i) - 0.5) * 60, beat: 2.6 + hash(seed + i + 5) * 1.4, offset: i * 0.9 }))
    .filter((vent) => flats.every((flat) => Math.abs(flat - vent.x) > 130));

  const slope = (x) => (height(x + 6) - height(x - 6)) / 12;
  return { seed, height, slope, vents };
}

/** 0 while a vent sleeps, up to 1 while it blows; just below 0 as a warning. */
export function ventStrength(vent, time) {
  const t = (time + vent.offset) % vent.beat;
  const blow = vent.beat - 0.9;
  if (t > blow) return Math.sin(((t - blow) / 0.9) * Math.PI);
  return t > blow - 0.6 ? -0.5 : 0;
}
