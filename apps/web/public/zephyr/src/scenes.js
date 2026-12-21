import { MISSION_BY_ID } from './missions.js';
import { buildWorld } from './world.js';
import { createFlight, stepFlight } from './flight.js';
import { autopilot } from './autopilot.js';
import { makeView, updateView } from './camera.js';
import { renderScene } from './render.js';
import { VIEW } from './config.js';
const DT = 1 / 60;
export function simulate(missionId, steps, opts = {}) {
  const mission = MISSION_BY_ID[missionId];
  const world = buildWorld(mission);
  const f = createFlight(mission, world);
  const view = makeView(f);
  for (let i = 0; i < steps; i++) {
    if (f.phase === 'fly' || f.phase === 'rollout' || f.phase === 'won') {
      const inp = autopilot(f, world, mission, opts.auto || {});
      stepFlight(f, inp, DT, world, mission);
      f.events.length = 0;
      updateView(view, f, DT);
    } else {
      view.time += DT;
    }
  }
  return { mission, world, f, view };
}
export function simulateToWin(missionId, extra = 2.4, opts = {}) {
  const mission = MISSION_BY_ID[missionId];
  const world = buildWorld(mission);
  const f = createFlight(mission, world);
  const view = makeView(f);
  let guard = 60 * 220;
  let extraLeft = extra;
  let won = false;
  while (guard-- > 0) {
    if (f.phase === 'fly' || f.phase === 'rollout' || f.phase === 'won') {
      const inp = autopilot(f, world, mission, opts.auto || {});
      stepFlight(f, inp, DT, world, mission);
      f.events.length = 0;
      updateView(view, f, DT);
      if (f.phase === 'won') {
        won = true;
        if (extraLeft <= 0) break;
        extraLeft -= DT;
      }
    } else break;
  }
  return { mission, world, f, view, won };
}
export const SHOT_STEPS = {
  cover: 2008,
  aurora: 2640,
  ember: 1908,
};
export function buildShot(name) {
  if (name === 'cover') {
    const s = simulate('dawn', SHOT_STEPS.cover, { auto: { boost: false } });
    return { ...s, screen: null, hud: true, t: s.view.time };
  }
  if (name === 'ember') {
    const s = simulate('ember', SHOT_STEPS.ember, { auto: { boost: false } });
    return { ...s, screen: null, hud: true, t: s.view.time };
  }
  if (name === 'aurora') {
    const s = simulate('aurora', SHOT_STEPS.aurora, { auto: { boost: false } });
    return { ...s, screen: null, hud: true, t: s.view.time };
  }
  if (name === 'win') {
    const s = simulateToWin('dawn', 2.6, { auto: { boost: false } });
    const run = { newBest: true, prevBest: null };
    return { ...s, screen: 'win', hud: false, t: 3.2, run, routeIndex: 0 };
  }
  if (name === 'title') {
    const s = simulate('dawn', 1120, { auto: { boost: false } });
    const save = { best: { dawn: { score: 3915, stars: 3 }, ember: { score: 3050, stars: 2 } }, muted: false, runs: 4 };
    return { ...s, screen: 'title', hud: false, t: 2.6, save, selected: 0, pulseFly: true };
  }
  if (name === 'lose') {
    const s = simulate('ember', 1500, { auto: { boost: false } });
    s.f.stormLeft = 0.05;
    s.f.phase = 'lost';
    s.f.outcome = {
      kind: 'storm',
      title: 'The storm swallowed the Hornbill',
      detail: 'The squall line caught up with the mail. Every ring you thread adds seven seconds to the clock.',
    };
    return { ...s, screen: 'lose', hud: false, t: 1.2 };
  }
  return null;
}
export function makeTitleThumbs() {
  const shots = [
    { id: 'dawn', steps: 1965 },
    { id: 'ember', steps: 1908 },
    { id: 'aurora', steps: 3100 },
  ];
  const thumbs = [];
  for (const s of shots) {
    const sim = simulate(s.id, s.steps, { auto: { boost: false } });
    const c = document.createElement('canvas');
    c.width = 392;
    c.height = 296;
    const g = c.getContext('2d');
    g.fillStyle = sim.mission.palette.sky[0];
    g.fillRect(0, 0, 392, 296);
    const scale = Math.max(392 / VIEW.w, 296 / VIEW.h);
    const ox = (392 - VIEW.w * scale) / 2;
    g.save();
    g.translate(ox, 0);
    g.scale(scale, scale);
    renderScene(g, sim.world, sim.f, sim.view, { warn: 0, storm: 0.55 });
    g.restore();
    thumbs.push(c);
  }
  return thumbs;
}
