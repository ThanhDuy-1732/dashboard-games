// The match: rounds, the round clock, the intro, KO and time-up, and best of three. One call to
// stepMatch advances everything one 60 Hz frame and returns that frame's events.
import { MATCH } from './config.js';
import { celebrate, createFighter, knockOut, resetFighter, stepFighter } from './fighter.js';
import { resolveCombat, separateFighters, spawnProjectile } from './combat.js';
import { createEffects, stepEffects } from './effects.js';

export function neutralCommand() {
  return { dx: 0, up: false, buffer: { light: 0, heavy: 0, special: 0 } };
}

export function createMatch(leftDef, rightDef, mode) {
  return {
    mode,
    fighters: [createFighter(leftDef, 0), createFighter(rightDef, 1)],
    projectiles: [],
    effects: createEffects(),
    round: 1,
    wins: [0, 0],
    phase: 'intro',
    phaseFrames: 0,
    clock: MATCH.roundSeconds * 60,
    hitstop: 0,
    shake: 0,
    frame: 0,
    roundWinner: null,
    matchWinner: null,
    finish: null,
  };
}

function setPhase(match, phase) {
  match.phase = phase;
  match.phaseFrames = 0;
}

function startRound(match) {
  for (const fighter of match.fighters) resetFighter(fighter, true);
  match.projectiles = [];
  match.clock = MATCH.roundSeconds * 60;
  match.roundWinner = null;
  match.finish = null;
  setPhase(match, 'intro');
}

/** End the round: `winner` is a side, or -1 for a draw; `finish` is 'ko', 'time' or 'double'. */
function endRound(match, winner, finish, events) {
  match.roundWinner = winner;
  match.finish = finish;
  for (const fighter of match.fighters) {
    if (fighter.health <= 0) knockOut(fighter);
  }
  setPhase(match, 'ko');
  events.push({ type: 'roundEnd', winner, finish });
}

function stepFighters(match, commands, events) {
  const [a, b] = match.fighters;
  stepFighter(a, commands[0], b, events);
  stepFighter(b, commands[1], a, events);
  for (const event of events) {
    if (event.type === 'projectile') spawnProjectile(match, event.fighter, event.move);
  }
  resolveCombat(match, commands, events);
  separateFighters(match);
}

export function stepMatch(match, commands) {
  const events = [];
  match.frame += 1;
  match.phaseFrames += 1;
  if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.8);
  const idle = [neutralCommand(), neutralCommand()];

  if (match.phase === 'intro') {
    stepFighters(match, idle, events);
    if (match.phaseFrames === 30) events.push({ type: 'announce', text: `ROUND ${match.round}` });
    if (match.phaseFrames >= MATCH.introFrames) {
      setPhase(match, 'fight');
      events.push({ type: 'announce', text: 'FIGHT' });
    }
  } else if (match.phase === 'fight') {
    if (match.hitstop > 0) {
      match.hitstop -= 1;
    } else {
      stepFighters(match, commands, events);
      match.clock -= 1;
      const [a, b] = match.fighters;
      if (a.health <= 0 || b.health <= 0) {
        const winner = a.health <= 0 && b.health <= 0 ? -1 : a.health <= 0 ? 1 : 0;
        endRound(match, winner, winner === -1 ? 'double' : 'ko', events);
        match.hitstop = 0;
      } else if (match.clock <= 0) {
        const winner = a.health === b.health ? -1 : a.health > b.health ? 0 : 1;
        endRound(match, winner, 'time', events);
      }
    }
  } else if (match.phase === 'ko') {
    // Slow motion for the first second after a KO, then full speed.
    if (match.phaseFrames > 60 || match.phaseFrames % 3 === 0) stepFighters(match, idle, events);
    if (match.phaseFrames === 75 && match.roundWinner >= 0) celebrate(match.fighters[match.roundWinner]);
    if (match.phaseFrames >= MATCH.koFrames) {
      if (match.roundWinner >= 0) match.wins[match.roundWinner] += 1;
      const champion = match.wins.findIndex((w) => w >= MATCH.roundsToWin);
      if (champion >= 0) {
        match.matchWinner = champion;
        setPhase(match, 'over');
        events.push({ type: 'matchEnd', winner: champion });
      } else {
        match.round += 1;
        startRound(match);
      }
    }
  } else if (match.phase === 'over') {
    stepFighters(match, idle, events);
  }

  stepEffects(match.effects, events);
  return events;
}
