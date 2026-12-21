// Deterministic world builder: turns a route table into rings, lanterns, islands, sea stacks,
// squall cells, sky clouds and stars. Pure data — no DOM, so Node can simulate a route too.

import { PHYS, ROUTES, THEMES } from './config.js';
import { makeRng, lerp } from './util.js';
import { createFlight, stepFlight, autoControls } from './flight.js';

const ISLAND_SIDES = 14;
const SPIRE_SIDES = 8;

function ringPolygon(rx, rz, sides, rng, jitter) {
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const k = 1 + (rng() - 0.5) * jitter;
    pts.push({ x: Math.cos(a) * rx * k, z: Math.sin(a) * rz * k });
  }
  return pts;
}

function shapeIsland(cfg, rng) {
  const mesa = cfg.kind === 'mesa' || cfg.kind === 'home';
  const sides = ISLAND_SIDES;
  const levels = mesa
    ? [0.0, 0.34, 0.7, 0.9, 1.0]
    : [0.0, 0.3, 0.55, 0.78, 0.93, 1.0];
  const radiusAt = mesa
    ? [1.06, 0.99, 0.9, 0.84, 0.78]
    : [1.05, 0.86, 0.64, 0.42, 0.22, 0.06];
  const shape = [];
  const peakX = (rng() - 0.5) * 0.32;
  const peakZ = (rng() - 0.5) * 0.32;
  for (let li = 0; li < levels.length; li++) {
    const k = radiusAt[li];
    const drift = li / (levels.length - 1);
    const ox = mesa ? Math.sin(drift * Math.PI) * 0.04 * cfg.rx : peakX * cfg.rx * drift;
    const oz = mesa ? Math.cos(drift * Math.PI) * 0.04 * cfg.rz : peakZ * cfg.rz * drift;
    const base = ringPolygon(cfg.rx * k, cfg.rz * k, sides, rng, mesa ? 0.07 : 0.16);
    shape.push({
      y: cfg.h * levels[li],
      pts: base.map((p) => ({ x: p.x + ox, z: p.z + oz })),
    });
  }
  return shape;
}

function buildSpire(sp, rng, beacon) {
  const sides = SPIRE_SIDES;
  const heights = beacon ? [0, 0.12, 0.5, 0.85, 1.0] : [0, 0.15, 0.35, 0.56, 0.75, 0.9, 1.0];
  const radii = beacon ? [1.05, 1.02, 0.86, 0.58, 0.32] : [1.08, 0.98, 0.84, 0.68, 0.5, 0.3, 0.05];
  const angles = [];
  for (let i = 0; i < sides; i++) angles.push((i / sides) * Math.PI * 2 + (rng() - 0.5) * 0.32);
  const jit = [];
  for (let i = 0; i < sides; i++) jit.push(0.82 + rng() * 0.34);
  const levels = heights.map((hf, li) => {
    const t = li / (heights.length - 1);
    // The stack leans and kinks as it rises, like weathered rock.
    const wob = beacon ? 0.05 : 0.3;
    const ox = sp.x + (rng() - 0.5) * sp.r * wob * (0.4 + t);
    const oz = sp.z + (rng() - 0.5) * sp.r * wob * (0.4 + t);
    const r = sp.r * radii[li];
    const lj = li === 0 ? 1 : 0.9 + rng() * 0.2;
    return {
      y: sp.h * hf,
      pts: angles.map((a, i) => ({ x: ox + Math.cos(a) * r * jit[i] * lj, z: oz + Math.sin(a) * r * jit[i] * lj })),
    };
  });
  return {
    x: sp.x,
    z: sp.z,
    r: sp.r,
    h: sp.h,
    beacon: !!beacon,
    seed: Math.floor(rng() * 1e6),
    levels,
  };
}

function buildCloudBanks(rng, route, theme) {
  const rw = route.runway;
  const endZ = rw.z1;
  const clouds = [];
  const sunX = (z) => Math.tan(theme.sunAz) * z;
  const sunY = (z) => Math.tan(theme.sunEl) * z;
  const blocksSun = (x, y, w, z) => {
    if (theme.starAlpha > 0.5) return false; // moon is high at night
    return Math.abs(x - sunX(z)) < w * 0.55 + 150 && y - w * 0.22 < sunY(z) + 110;
  };
  // A hand-placed hero cumulus near the first ring, then a seeded scatter along the whole course.
  clouds.push({ x: -215, y: 150, z: 780, w: 250, kind: 0, flip: false, depth: 'mid' });
  clouds.push({ x: 300, y: 205, z: 1560, w: 300, kind: 1, flip: true, depth: 'mid' });
  clouds.push({ x: -80, y: 250, z: 2350, w: 280, kind: 0, flip: true, depth: 'mid' });
  clouds.push({ x: 330, y: 230, z: 3050, w: 320, kind: 1, flip: false, depth: 'mid' });
  clouds.push({ x: -300, y: 220, z: 3760, w: 290, kind: 0, flip: false, depth: 'mid' });
  let z = 520;
  while (z < endZ + 1900) {
    const side = rng() < 0.5 ? -1 : 1;
    const x = side * (240 + rng() * 760);
    const y = 150 + rng() * 150;
    const w = 230 + rng() * 260;
    const kind = rng() < 0.55 ? 0 : 1;
    if (!blocksSun(x, y, w, z)) {
      clouds.push({ x, y, z: z + rng() * 160, w, kind, flip: rng() < 0.5, depth: 'mid' });
    }
    z += 210 + rng() * 200;
  }
  // Distant cloud bank sitting on the horizon ahead, with a few high wisps.
  for (let i = 0; i < 9; i++) {
    const x = -1500 + i * 380 + (rng() - 0.5) * 140;
    const w = 360 + rng() * 300;
    clouds.push({ x, y: 96 + rng() * 74, z: endZ + 1500 + rng() * 900, w, kind: 1, flip: rng() < 0.5, depth: 'far' });
  }
  for (let i = 0; i < 5; i++) {
    const x = -900 + i * 430 + (rng() - 0.5) * 160;
    const bz = 900 + i * 780 + rng() * 240;
    if (blocksSun(x, 300, 300, bz)) continue;
    clouds.push({ x, y: 285 + rng() * 80, z: bz, w: 300 + rng() * 140, kind: 2, flip: rng() < 0.5, depth: 'mid' });
  }
  return clouds;
}

export function buildWorld(routeIndex) {
  const route = ROUTES[routeIndex];
  const theme = THEMES[route.theme];
  const rng = makeRng(route.seed);
  const rw = route.runway;

  // Rings: the ordered gates. Passing the active one advances the course.
  const rings = route.rings.map((r, i) => ({
    index: i,
    x: r.x,
    y: r.y,
    z: r.z,
    r: PHYS.ringRadius,
    passed: false,
  }));

  // Lanterns are placed after the base world exists (see placeLanterns below).
  const lanterns = [];

  // Sea stacks: jagged low-poly pillars, plus low beacon islets that blink a warning lamp.
  const spires = route.spires.map((sp) => buildSpire(sp, rng, false));
  for (const b of route.beaconIsles ?? []) {
    spires.push(buildSpire({ x: b.x, z: b.z, r: b.r, h: b.h }, rng, true));
  }

  // Squall cells: dark cloud hazards that cost a hull pip.
  const squalls = route.squalls.map((q) => ({ x: q.x, y: q.y, z: q.z, r: q.r, phase: rng() * Math.PI * 2 }));

  // Scenic islands: flat-topped mesas and rounded hills with trees.
  const islands = route.islands.map((isl) => {
    const shaped = { ...isl, kind: 'hill' };
    shaped.shape = shapeIsland(shaped, rng);
    shaped.trees = makeTrees(shaped, rng, isl.trees ?? 4);
    return shaped;
  });

  // The home island carries the airstrip: a flat plateau at runway height.
  const home = {
    kind: 'home',
    x: rw.x,
    z: (rw.z0 + rw.z1) / 2 + 6,
    rx: 140,
    rz: (rw.z1 - rw.z0) / 2 + 42,
    h: rw.y,
    seed: Math.floor(rng() * 1e6),
    trees: [],
  };
  home.shape = shapeIsland(home, rng);
  home.trees = makeTrees(home, rng, 9, rw, true);

  // Distant silhouettes that sit on the horizon beyond the strip.
  const farIslands = (route.farIslands ?? []).map((f) => {
    const shaped = { ...f, kind: 'hill', far: true };
    return {
      ...shaped,
      shape: shapeIsland(shaped, rng),
    };
  });

  // Stars for the blue-hour route.
  const stars = [];
  for (let i = 0; i < 170; i++) {
    stars.push({
      az: -1.35 + rng() * 2.7,
      el: 0.04 + Math.pow(rng(), 1.4) * 1.05,
      size: 0.55 + rng() * 1.5,
      tint: rng() < 0.25 ? '#ffe6c4' : rng() < 0.5 ? '#cfe0ff' : '#ffffff',
      twinkle: rng() * Math.PI * 2,
    });
  }

  const clouds = buildCloudBanks(rng, route, theme);

  const world = {
    routeIndex,
    route,
    theme,
    rings,
    lanterns,
    spires,
    squalls,
    islands,
    home,
    farIslands,
    stars,
    clouds,
    runway: {
      ...rw,
      name: '36',
      approachZ: route.approach.z,
      approachX: route.approach.x,
      approachY: route.approach.y,
      lightsEvery: 22,
    },
    bounds: { endZ: rw.z1 + 900, halfWidth: 520 },
  };

  placeLanterns(world, rng);
  return world;
}

// Fly the ring course once with the pursuit autopilot (the same physics a player flies) and
// return the path as sampled points with cumulative arc length. Used only to string lanterns
// along a fair line of flight, so the pick-ups sit where a tidy pilot naturally goes.
function sampleAutopilotPath(world) {
  const flight = createFlight(world);
  const path = [];
  let s = 0;
  let last = { x: flight.x, y: flight.y, z: flight.z };
  const rw = world.runway;
  for (let i = 0; i < 60 * 110; i++) {
    if (flight.state !== 'flying' && flight.state !== 'rollout') break;
    stepFlight(flight, world, autoControls(flight, world), 1 / 60, []);
    if (i % 4 === 0) {
      s += Math.hypot(flight.x - last.x, flight.y - last.y, flight.z - last.z);
      last = { x: flight.x, y: flight.y, z: flight.z };
      path.push({ x: flight.x, y: flight.y, z: flight.z, s });
    }
    if (flight.ringIndex >= world.rings.length && flight.z >= rw.z0 - 60) break;
    if (flight.state === 'rollout') break;
  }
  for (const r of world.rings) r.passed = false;
  return path;
}

function placeLanterns(world, rng) {
  const want = world.route.lanterns;
  const path = sampleAutopilotPath(world);
  const rw = world.runway;
  if (path.length > 6) {
    const total = path[path.length - 1].s;
    let cursor = 0;
    for (let k = 0; k < want; k++) {
      const targetS = total * (0.055 + (0.835 * k) / Math.max(1, want - 1));
      let idx = Math.max(cursor + 2, path.findIndex((p, i) => i >= cursor && p.s >= targetS));
      if (idx < 0 || idx >= path.length) idx = Math.min(path.length - 2, cursor + 3);
      let guard = 0;
      while (guard < 60 && world.rings.some((r) => Math.hypot(path[idx].x - r.x, path[idx].y - r.y, path[idx].z - r.z) < 85)) {
        idx = Math.min(path.length - 1, idx + 2);
        guard++;
      }
      cursor = idx;
      const p = path[idx];
      world.lanterns.push({ index: k, x: p.x, y: p.y, z: p.z, taken: false, phase: rng() * Math.PI * 2 });
    }
  } else {
    for (let k = 0; k < want; k++) {
      const t = 0.12 + (0.76 * k) / Math.max(1, want - 1);
      world.lanterns.push({ index: k, x: lerp(world.route.start.x, rw.x, t), y: world.route.start.y + 10, z: rw.z0 * t, taken: false, phase: rng() * Math.PI * 2 });
    }
  }
}

// Trees sit on the grass plateau / shoulder of an island, clear of the runway when given.
function makeTrees(isl, rng, count, runway, isHome) {
  const trees = [];
  let tries = 0;
  while (trees.length < count && tries < count * 8) {
    tries++;
    const a = rng() * Math.PI * 2;
    const d = 0.2 + rng() * 0.55;
    const x = isl.x + Math.cos(a) * isl.rx * 0.7 * d;
    const z = isl.z + Math.sin(a) * isl.rz * 0.7 * d;
    if (runway && Math.abs(x - runway.x) < runway.w / 2 + 9 && z > runway.z0 - 26 && z < runway.z1 + 22) continue;
    if (isHome && Math.abs(x - (isl.x - 62)) < 15 && Math.abs(z - (isl.z + 60)) < 15) continue; // lighthouse garden
    trees.push({ x: x - isl.x, z: z - isl.z, h: 5 + rng() * 4.5, w: 2.6 + rng() * 1.8, kind: rng() < 0.45 ? 1 : 0 });
  }
  return trees;
}
