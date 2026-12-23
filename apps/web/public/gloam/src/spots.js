// The bay's floor and its three named spots: shallow reeds, the kelp drop and the black trench.
import { WATER_Y, SEABED_MAX_Y, PX_PER_M, W } from './config.js';
import { clamp } from './random.js';

export const SPOTS = [
  { id: 'reeds', name: 'Bãi lau nông', x0: 0, x1: 420 },
  { id: 'kelp', name: 'Vách rong', x0: 420, x1: 840 },
  { id: 'trench', name: 'Rãnh tối', x0: 840, x1: W + 1 },
];

const smooth = (v) => {
  const k = clamp(v, 0, 1);
  return k * k * (3 - 2 * k);
};

// The seabed's height on screen at x.
export function seabedY(x) {
  const shallow = WATER_Y + 112;
  const mid = WATER_Y + 236;
  const s1 = smooth((x - 330) / 180);
  const s2 = smooth((x - 790) / 150);
  const base = shallow + (mid - shallow) * s1 + (SEABED_MAX_Y - mid) * s2;
  return Math.min(SEABED_MAX_Y + 8, base + Math.sin(x * 0.031) * 6 + Math.sin(x * 0.011 + 1) * 9);
}

export const spotAt = (x) => SPOTS.find((s) => x >= s.x0 && x < s.x1) ?? SPOTS[SPOTS.length - 1];
export const depthMetres = (y) => Math.max(0, (y - WATER_Y) / PX_PER_M);

// The water surface: a slow swell of two waves.
export function surfaceY(x, t) {
  return WATER_Y + Math.sin(x * 0.02 + t * 1.2) * 3 + Math.sin(x * 0.047 - t * 0.8) * 2;
}
