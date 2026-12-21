// Where every world is on a given day. Worlds move, so a route that is short today is long next week.
import { SECONDS_PER_DAY } from './config.js';
import { WORLDS, worldById } from './worlds.js';

export function worldPosition(world, day) {
  const angle = world.phase + (day / world.period) * Math.PI * 2;
  const centre = world.parent ? worldPosition(worldById[world.parent], day) : { x: 0, y: 0 };
  return { x: centre.x + Math.cos(angle) * world.orbit, y: centre.y + Math.sin(angle) * world.orbit };
}

/** A world's own drift in units a second, for matching speed before landing. */
export function worldVelocity(world, day) {
  const a = worldPosition(world, day);
  const b = worldPosition(world, day + 0.01);
  const seconds = 0.01 * SECONDS_PER_DAY;
  return { x: (b.x - a.x) / seconds, y: (b.y - a.y) / seconds };
}

export function chartedWorlds(voyage) {
  return WORLDS.filter((world) => voyage.charted[world.id]);
}

/** What a trip would cost if flown well: oil burned and days spent. */
export function estimateRoute(ship, target, day) {
  const spot = worldPosition(target, day);
  const distance = Math.max(0, Math.hypot(spot.x - ship.x, spot.y - ship.y) - target.radius);
  const cruise = Math.sqrt(distance) * 6.5 + 1;
  return { distance, oil: Math.ceil(cruise * 0.088), days: (distance / cruise) * 1.35 / SECONDS_PER_DAY };
}
