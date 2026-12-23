// The screenshot scenes behind ?shot=fight|zone|moves|over (with &seed=N). Each plays a real match
// forward, CPU against CPU with the seeded autopilot, and stops on the moment the scene asks for,
// so the frame is what the game really draws and the same seed always gives the same picture.
import { createCpu, thinkCpu } from './ai.js';
import { createMatch, stepMatch } from './match.js';
import { createRandom } from './random.js';
import { VOLTA, MORRAH } from './roster.js';

const LIMIT = 60 * 60 * 8;

function playUntil(match, cpus, done) {
  for (let frame = 0; frame < LIMIT; frame += 1) {
    const events = stepMatch(match, cpus.map((cpu) => thinkCpu(cpu, match)));
    if (done(events, match)) return true;
  }
  return false;
}

function settle(match, cpus, frames) {
  for (let i = 0; i < frames; i += 1) stepMatch(match, cpus.map((cpu) => thinkCpu(cpu, match)));
}

/** Stage scene `name`; returns { screen, match } for main.js to draw. */
export function stageShot(name, seed) {
  if (name === 'moves' || name === 'title') return { screen: name, match: null };
  const random = createRandom(seed);
  const match = createMatch(VOLTA, MORRAH, 'cpu');
  const cpus = [createCpu(0, random, 0.75), createCpu(1, random, 0.6)];

  if (name === 'zone') {
    // the opening exchange: Volta's bolt in flight across the dock toward Morrah's guard.
    playUntil(match, cpus, (events, m) => {
      const [a, b] = m.fighters;
      const bolt = m.projectiles[0];
      return m.phase === 'fight' && !m.effects.banner && bolt && Math.abs(b.x - a.x) > 260 && Math.abs(bolt.x - a.x) > 150 && Math.abs(bolt.x - b.x) > 110;
    });
    return { screen: 'fight', match };
  }
  if (name === 'over') {
    playUntil(match, cpus, (events, m) => m.phase === 'over' && m.phaseFrames > 50);
    return { screen: 'over', match };
  }
  // The cover: a heavy hit landing mid-combo, frozen in its hit-stop.
  playUntil(match, cpus, (events, m) => m.frame > 900 && m.fighters.every((f) => f.health < 900) && events.some((e) => e.type === 'hit' && e.combo >= 2 && e.move.weight !== 'light'));
  settle(match, cpus, 3);
  return { screen: 'fight', match };
}
