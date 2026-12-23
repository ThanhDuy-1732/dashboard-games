// On the ground: the rover drives, hops and digs up what the scan uncovered. The same oil runs everything.
import { GROUND_HALF_WIDTH, createTerrain, ventStrength } from './terrain.js';
import { OIL, ROVER } from './config.js';
import { discoveriesOn } from './discoveries.js';
import { clamp } from './random.js';
import { addOil, burnOil, hasFound } from './voyage.js';

export function createExpedition(world, voyage) {
  const terrain = createTerrain(world);
  return {
    world,
    terrain,
    time: 0,
    rover: { x: 90, y: terrain.height(90), vx: 0, vy: 0, facing: 1, tilt: 0, grounded: true, wheel: 0 },
    sites: discoveriesOn(world.id).map((find) => ({ find, heard: false, dug: hasFound(voyage, find.id) })),
    pulse: null,
    dig: 0,
    scorched: 0,
  };
}

/** The undug site under the rover, if the scan has uncovered it. */
export function siteInReach(expedition) {
  const { rover, sites } = expedition;
  return sites.find((site) => site.heard && !site.dug && Math.abs(site.find.at - rover.x) < ROVER.reach) ?? null;
}

export const atLander = (expedition) => Math.abs(expedition.rover.x) < ROVER.reach;

export function scanGround(expedition) {
  if (expedition.pulse) return false;
  expedition.pulse = { x: expedition.rover.x, radius: 10 };
  return true;
}

export function driveRover(expedition, voyage, controls, dt) {
  const { rover, terrain } = expedition;
  const events = { jetting: false, landed: 0, scorched: false, heard: [], unearthed: null, digging: false };
  expedition.time += dt;
  // With the flask nearly dry, the hand pump draws just enough to crawl home.
  if (voyage.oil < 5) addOil(voyage, ROVER.handPump * dt);

  const push = voyage.oil > 0 ? controls.drive : controls.drive * 0.45;
  if (push) {
    rover.facing = Math.sign(push);
    rover.vx += push * ROVER.drive * dt * (rover.grounded ? 1 : 0.5);
    burnOil(voyage, ROVER.driveBurn * dt);
  }
  rover.vx = clamp(rover.vx * Math.exp(-(push ? 0.7 : rover.grounded ? 3.4 : 0.4) * dt), -ROVER.topSpeed, ROVER.topSpeed);
  if (controls.jet && voyage.oil > 0) {
    events.jetting = true;
    rover.vy += ROVER.jet * dt;
    burnOil(voyage, ROVER.jetBurn * (voyage.upgrades.lung ? 0.5 : 1) * dt);
  }
  rover.vy = clamp(rover.vy - ROVER.gravity * dt, -520, 300);
  rover.x = clamp(rover.x + rover.vx * dt, -GROUND_HALF_WIDTH, GROUND_HALF_WIDTH);
  rover.y += rover.vy * dt;
  rover.wheel += (rover.vx * dt) / 13;

  const floor = terrain.height(rover.x);
  if (rover.y <= floor) {
    if (!rover.grounded) events.landed = -rover.vy;
    rover.y = floor;
    rover.vy = Math.max(0, rover.vy);
    rover.vx -= terrain.slope(rover.x) * 260 * dt;
    rover.grounded = true;
  } else if (rover.y > floor + 5) {
    rover.grounded = false;
  } else if (!events.jetting) {
    rover.y = floor;
  }
  rover.tilt += ((rover.grounded ? Math.atan(terrain.slope(rover.x)) : rover.vx * -0.0008) - rover.tilt) * Math.min(1, dt * 9);

  expedition.scorched = Math.max(0, expedition.scorched - dt);
  for (const vent of terrain.vents) {
    const high = rover.y - terrain.height(vent.x);
    if (expedition.scorched === 0 && ventStrength(vent, expedition.time) > 0.35 && Math.abs(vent.x - rover.x) < 34 && high < 170) {
      expedition.scorched = 1.2;
      events.scorched = true;
      burnOil(voyage, OIL.vent);
      rover.vy = 240;
      rover.vx = Math.sign(rover.x - vent.x || 1) * 220;
    }
  }

  if (expedition.pulse) {
    expedition.pulse.radius += 780 * dt;
    for (const site of expedition.sites) {
      if (!site.heard && Math.abs(site.find.at - expedition.pulse.x) < expedition.pulse.radius) {
        site.heard = true;
        if (!site.dug) events.heard.push(site);
      }
    }
    if (expedition.pulse.radius > ROVER.scanRange) expedition.pulse = null;
  }

  const site = siteInReach(expedition);
  if (site && controls.dig && rover.grounded) {
    events.digging = true;
    expedition.dig += dt / ROVER.digSeconds;
    if (expedition.dig >= 1) {
      site.dug = true;
      expedition.dig = 0;
      events.unearthed = site.find;
    }
  } else {
    expedition.dig = Math.max(0, expedition.dig - dt * 2);
  }
  return events;
}
