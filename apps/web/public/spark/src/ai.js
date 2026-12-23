// The CPU opponent (and the autopilot behind the screenshot scenes). It thinks every few frames
// like a player with reaction time: guard what it sees coming, poke at the edge of its reach,
// zone from afar when it has a projectile, and follow a landed hit with a cancel.
import { isActionable, isAirborne } from './fighter.js';
import { moveReach } from './roster.js';

const THINK_EVERY = 5;

export function createCpu(side, random, aggression = 0.5) {
  return { side, random, aggression, plan: 'walk', planFrames: 0, command: { dx: 0, up: false, buffer: { light: 0, heavy: 0, special: 0 } } };
}

function press(command, action) {
  command.buffer[action] = 4;
}

/** Fill in the CPU's command for this frame. */
export function thinkCpu(cpu, match) {
  const me = match.fighters[cpu.side];
  const foe = match.fighters[1 - cpu.side];
  const command = cpu.command;
  const r = cpu.random;
  const toward = foe.x >= me.x ? 1 : -1;
  const distance = Math.abs(foe.x - me.x) - me.def.halfWidth - foe.def.halfWidth;
  const moves = me.def.moves;
  if (match.hitstop === 0) for (const key in command.buffer) if (command.buffer[key] > 0) command.buffer[key] -= 1;

  // Follow a hit with its cancel the frame it connects.
  if (me.state === 'attack' && me.hasHit && me.move.cancels.length > 0 && r() < 0.6) {
    press(command, me.move.cancels[Math.min(me.move.cancels.length - 1, Math.floor(r() * me.move.cancels.length))]);
  }

  cpu.planFrames -= 1;
  if (cpu.planFrames > 0) return command;
  cpu.planFrames = THINK_EVERY + Math.floor(r() * 4);
  command.up = false;
  if (!isActionable(me) && me.state !== 'jump') return command;

  const threatened = (foe.state === 'attack' && distance < moveReach(foe.move) + 30) || match.projectiles.some((p) => p.owner === foe.side && Math.abs(p.x - me.x) < 260 && Math.sign(p.vx) === -toward);
  if (threatened && r() < 0.65 - cpu.aggression * 0.25) {
    command.dx = -toward;
    if (match.projectiles.some((p) => p.owner === foe.side && Math.abs(p.x - me.x) < 200) && r() < 0.3) {
      command.up = true;
      command.dx = toward;
    }
    return command;
  }

  if (isAirborne(me)) {
    if (distance < 80 && foe.y > me.y + 40) press(command, 'heavy');
    return command;
  }

  if (me.surge >= 100 && distance < (moves.surge.projectile ? 600 : 150) && r() < 0.5) {
    press(command, 'special');
    return command;
  }
  if (distance < moveReach(moves.light) - me.def.halfWidth - 6 && r() < 0.35 + cpu.aggression * 0.3) {
    press(command, r() < 0.7 ? 'light' : 'heavy');
    command.dx = 0;
    return command;
  }
  if (distance < moveReach(moves.heavy) - me.def.halfWidth - 10 && r() < 0.18 + cpu.aggression * 0.2) {
    press(command, 'heavy');
    command.dx = 0;
    return command;
  }
  if (moves.special.projectile && distance > 300 && r() < 0.18 && match.projectiles.every((p) => p.owner !== me.side)) {
    press(command, 'special');
    command.dx = 0;
    return command;
  }
  if (!moves.special.projectile && distance > 120 && distance < 230 && r() < 0.12) {
    press(command, 'special');
    return command;
  }
  if (distance > 120 && distance < 260 && r() < 0.06) {
    command.up = true;
    command.dx = toward;
    return command;
  }
  const roll = r();
  command.dx = roll < 0.62 + cpu.aggression * 0.2 ? toward : roll < 0.85 ? 0 : -toward;
  return command;
}
