// The ship's scanner: a ring of light that travels out, and the echoes that come back.
import { SCAN } from './config.js';
import { worldPosition } from './orbits.js';
import { findsLeft } from './voyage.js';
import { WORLDS } from './worlds.js';

export function createScanner() {
  return { pulses: [], answered: new Set() };
}

export function sendPulse(scanner, voyage) {
  if (scanner.pulses.length > 0) return false;
  scanner.answered.clear();
  scanner.pulses.push({ x: voyage.ship.x, y: voyage.ship.y, radius: 20, range: voyage.upgrades.ear ? SCAN.wideRange : SCAN.range });
  return true;
}

/** Grows the rings. Each world a ring crosses answers once, with how many finds it still hides. */
export function updateScanner(scanner, voyage, dt) {
  const echoes = [];
  for (const pulse of scanner.pulses) {
    pulse.radius += SCAN.speed * dt;
    for (const world of WORLDS) {
      if (scanner.answered.has(world.id)) continue;
      const spot = worldPosition(world, voyage.day);
      if (Math.hypot(spot.x - pulse.x, spot.y - pulse.y) > pulse.radius) continue;
      scanner.answered.add(world.id);
      const isNew = !voyage.charted[world.id];
      voyage.charted[world.id] = true;
      voyage.echoes[world.id] = true;
      echoes.push({ world, isNew, count: findsLeft(voyage, world.id).length });
    }
  }
  scanner.pulses = scanner.pulses.filter((pulse) => pulse.radius < pulse.range);
  return echoes;
}
