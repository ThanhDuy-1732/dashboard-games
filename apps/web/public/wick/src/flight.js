// Flying the Moth: thrust, drift, gravity, starlight sails, and the path the ship will take if you let go.
import { FLIGHT, HEAT_LINE } from './config.js';
import { worldPosition, worldVelocity } from './orbits.js';
import { angleTo, clamp } from './random.js';
import { STAR, WORLDS } from './worlds.js';
import { addOil, burnOil } from './voyage.js';

const GRAVITY = 70;

function pullOf(x, y, day) {
  const starDistance = Math.hypot(x, y) + 1;
  const starPull = (30 * STAR.radius ** 2) / starDistance ** 3;
  let ax = -x * starPull;
  let ay = -y * starPull;
  for (const world of WORLDS) {
    if (world.harbour || world.wreck) continue;
    const spot = worldPosition(world, day);
    const dx = spot.x - x;
    const dy = spot.y - y;
    const d = Math.max(world.radius, Math.hypot(dx, dy));
    if (d > world.radius * 4) continue;
    const pull = (GRAVITY * world.radius ** 2) / d ** 3;
    ax += dx * pull;
    ay += dy * pull;
  }
  return { ax, ay };
}

/** Starlight the sails can drink here, in oil a second. */
export const sailYield = (ship) => 11 * (900 / (Math.hypot(ship.x, ship.y) + 500));

/** Moves the ship by dt seconds. Returns what happened, for sound and sparks. */
export function flyShip(voyage, controls, dt) {
  const { ship } = voyage;
  const events = { thrusting: false, braking: false, sailing: false, bumped: 0, hot: false };

  const turn = controls.turn ? controls.turn * FLIGHT.turnRate * dt
    : clamp(angleTo(ship.heading, controls.aim ?? ship.heading), -FLIGHT.turnRate * dt, FLIGHT.turnRate * dt);
  ship.heading += turn;

  const power = FLIGHT.thrust * (voyage.upgrades.bellows ? 1.34 : 1);
  if (controls.sail) {
    events.sailing = true;
    addOil(voyage, sailYield(ship) * dt);
  } else if (controls.thrust && voyage.oil > 0) {
    events.thrusting = true;
    ship.vx += Math.cos(ship.heading) * power * dt;
    ship.vy += Math.sin(ship.heading) * power * dt;
    burnOil(voyage, FLIGHT.thrustBurn * dt);
  } else if (controls.brake && voyage.oil > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 4) {
      events.braking = true;
      const cut = Math.min(speed, FLIGHT.brake * dt) / speed;
      ship.vx -= ship.vx * cut;
      ship.vy -= ship.vy * cut;
      burnOil(voyage, FLIGHT.brakeBurn * dt);
    }
  }

  const { ax, ay } = pullOf(ship.x, ship.y, voyage.day);
  const drag = Math.exp(-FLIGHT.drag * dt);
  ship.vx = (ship.vx + ax * dt) * drag;
  ship.vy = (ship.vy + ay * dt) * drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  const fromStar = Math.hypot(ship.x, ship.y);
  if (fromStar < HEAT_LINE && !voyage.upgrades.veil) {
    events.hot = true;
    burnOil(voyage, (1 - fromStar / HEAT_LINE) * 14 * dt);
  }
  if (fromStar > FLIGHT.edge) {
    ship.vx -= (ship.x / fromStar) * 220 * dt;
    ship.vy -= (ship.y / fromStar) * 220 * dt;
  }
  events.bumped = bumpOff(ship, { x: 0, y: 0 }, STAR.radius + 30, { x: 0, y: 0 });
  for (const world of WORLDS) {
    if (!voyage.charted[world.id] || world.harbour || world.wreck) continue;
    const spot = worldPosition(world, voyage.day);
    const hit = bumpOff(ship, spot, world.radius + 16, worldVelocity(world, voyage.day));
    events.bumped = Math.max(events.bumped, hit);
  }
  if (events.bumped > 60) burnOil(voyage, events.bumped * 0.025);
  return events;
}

/** Keeps the ship outside a body. Returns how hard it struck. */
function bumpOff(ship, centre, radius, drift) {
  const dx = ship.x - centre.x;
  const dy = ship.y - centre.y;
  const d = Math.hypot(dx, dy);
  if (d >= radius || d === 0) return 0;
  const nx = dx / d;
  const ny = dy / d;
  ship.x = centre.x + nx * radius;
  ship.y = centre.y + ny * radius;
  const into = (ship.vx - drift.x) * nx + (ship.vy - drift.y) * ny;
  if (into >= 0) return 0;
  ship.vx -= into * 1.35 * nx;
  ship.vy -= into * 1.35 * ny;
  return -into;
}

/** The drift line: where the ship goes from here with the engine off. */
export function predictDrift(voyage, steps = 70, dt = 0.12) {
  const { ship } = voyage;
  let { x, y, vx, vy } = ship;
  const path = [];
  for (let i = 0; i < steps; i++) {
    const { ax, ay } = pullOf(x, y, voyage.day);
    const drag = Math.exp(-FLIGHT.drag * dt);
    vx = (vx + ax * dt) * drag;
    vy = (vy + ay * dt) * drag;
    x += vx * dt;
    y += vy * dt;
    path.push({ x, y });
  }
  return path;
}

/** The world the ship is close enough to, and whether it is slow enough to land. */
export function landingChoice(voyage) {
  const { ship } = voyage;
  for (const world of WORLDS) {
    if (!voyage.charted[world.id] || world.gas) continue;
    const spot = worldPosition(world, voyage.day);
    if (Math.hypot(spot.x - ship.x, spot.y - ship.y) > world.radius + FLIGHT.landRange) continue;
    const drift = worldVelocity(world, voyage.day);
    const speed = Math.hypot(ship.vx - drift.x, ship.vy - drift.y);
    return { world, slow: speed < FLIGHT.landSpeed, barred: Boolean(world.needs && !voyage.upgrades[world.needs]) };
  }
  return null;
}
