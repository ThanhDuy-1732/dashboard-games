// Scene helpers shared by the live game and the screenshot scenes: deterministic ghost flights
// along a route, title thumbnails rendered from the real game renderer, and the title showcase.

import { buildWorld } from './world.js';
import { createFlight, stepFlight, autoControls } from './flight.js';
import { drawFlightScene } from './render.js';

export function resetWorldState(world) {
  for (const r of world.rings) r.passed = false;
  for (const l of world.lanterns) l.taken = false;
}

// Fly the route with the standard pursuit autopilot until stopFn says stop (or the sortie ends).
export function runGhost(world, stopFn, opts = {}) {
  resetWorldState(world);
  const flight = createFlight(world);
  const events = [];
  let lastEvents = [];
  for (let i = 0; i < 60 * 130; i++) {
    const c = opts.controls ? opts.controls(flight, world, i) : autoControls(flight, world, opts);
    const evs = stepFlight(flight, world, c, 1 / 60, []);
    lastEvents = evs;
    events.push(...evs.map((e) => ({ ...e, t: flight.time })));
    if (stopFn && stopFn(flight, i, evs)) break;
    if (flight.state === 'crashed' || flight.state === 'finished') break;
  }
  flight.ghostEvents = events;
  flight.ghostLastEvents = lastEvents;
  return flight;
}

// Render a small clean scene (no HUD) for each route card on the title screen.
export function buildThumbs(size = { w: 452, h: 280 }) {
  const thumbs = [];
  for (let ri = 0; ri < 3; ri++) {
    const world = buildWorld(ri);
    const target = Math.min(1, world.rings.length - 1);
    const flight = runGhost(world, (f) => f.ringIndex >= target && world.rings[target].z - f.z < (world.route.lanterns > 9 ? 165 : 185));
    const cv = document.createElement('canvas');
    cv.width = size.w;
    cv.height = size.h;
    const g = cv.getContext('2d');
    g.save();
    g.scale(size.w / 1280, size.h / 800);
    drawFlightScene(g, flight, world, 2.4 + ri * 0.9, { noVignette: false });
    g.restore();
    thumbs.push(cv);
  }
  return thumbs;
}

// The title backdrop: a real frame from Amber Run, with the active gate ahead and the sun low.
export function buildShowcase() {
  const world = buildWorld(0);
  const flight = runGhost(world, (f) => f.z >= 2385);
  return { world, flight };
}
