// Repeatable randomness: the same seed always grows the same ground.

export function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Smooth one-dimensional noise from -1 to 1. */
export function noise(x, seed) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return (hash(i + seed) * (1 - u) + hash(i + 1 + seed) * u) * 2 - 1;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/** The shortest signed turn from one heading to another. */
export function angleTo(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
