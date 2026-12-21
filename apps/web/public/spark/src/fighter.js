// One fighter's body and state machine: walking, jumping, guarding, attacking with the frame data
// in roster.js, taking hitstun and blockstun, falling down and getting up. It knows nothing of the
// other fighter beyond which way to face; combat.js decides who hits whom.
import { ARENA, MATCH } from './config.js';

export const ACTIONS = ['light', 'heavy', 'special'];

const LANDING_FRAMES = 4;
const DOWN_FRAMES = 46;
const RISE_FRAMES = 22;

export function createFighter(def, side) {
  const fighter = { def, side };
  resetFighter(fighter);
  return fighter;
}

/** Put a fighter back at its round-start mark with full health; surge carries over between rounds. */
export function resetFighter(fighter, keepSurge = false) {
  const surge = keepSurge ? fighter.surge : 0;
  Object.assign(fighter, {
    x: fighter.side === 0 ? 440 : 840,
    y: ARENA.floor,
    vx: 0,
    vy: 0,
    facing: fighter.side === 0 ? 1 : -1,
    health: MATCH.maxHealth,
    trailHealth: MATCH.maxHealth,
    surge,
    state: 'idle',
    stateFrames: 0,
    age: 0,
    move: null,
    moveKey: null,
    moveFrame: 0,
    hasHit: false,
    airAttackUsed: false,
    armorUsed: false,
    guarding: false,
    combo: 0,
    flash: 0,
    walkCycle: 0,
  });
}

export function isAirborne(fighter) {
  return fighter.y < ARENA.floor - 0.5;
}

/** Free to act: standing or walking, not in an attack, stun, or fall. */
export function isActionable(fighter) {
  return fighter.state === 'idle' || fighter.state === 'walk';
}

export function isInvulnerable(fighter) {
  return fighter.state === 'down' || fighter.state === 'rise' || fighter.state === 'ko' || fighter.state === 'win';
}

export function moveTotal(move) {
  return move.startup + move.active + move.recovery;
}

/** Which phase of its move an attacking fighter is in: startup, active or recovery. */
export function movePhase(fighter) {
  const move = fighter.move;
  if (!move) return null;
  if (fighter.moveFrame < move.startup) return 'startup';
  if (fighter.moveFrame < move.startup + move.active) return 'active';
  return 'recovery';
}

function takeBuffered(command, key) {
  if (command.buffer[key] > 0) {
    command.buffer[key] = 0;
    return true;
  }
  return false;
}

function startMove(fighter, key, events) {
  let moveKey = key;
  if (key === 'special' && fighter.surge >= MATCH.maxSurge) {
    moveKey = 'surge';
    fighter.surge = 0;
    events.push({ type: 'surge', fighter });
  }
  fighter.moveKey = moveKey;
  fighter.move = fighter.def.moves[moveKey];
  fighter.moveFrame = 0;
  fighter.hasHit = false;
  fighter.armorUsed = false;
  fighter.state = 'attack';
  events.push({ type: 'swing', fighter, move: fighter.move });
}

function tryAttack(fighter, command, events) {
  for (const key of ACTIONS) {
    if (takeBuffered(command, key)) {
      startMove(fighter, key, events);
      return true;
    }
  }
  return false;
}

/** After a hit lands, a buffered button listed in the move's cancels starts that move at once. */
function tryCancel(fighter, command, events) {
  if (!fighter.hasHit || fighter.moveFrame < fighter.move.startup) return false;
  for (const key of fighter.move.cancels) {
    if (takeBuffered(command, key)) {
      startMove(fighter, key, events);
      return true;
    }
  }
  return false;
}

function setState(fighter, state) {
  fighter.state = state;
  fighter.stateFrames = 0;
}

/** Advance one fighter one frame under `command` ({dx, up, buffer}), facing `opponent`. */
export function stepFighter(fighter, command, opponent, events) {
  const def = fighter.def;
  fighter.age += 1;
  fighter.stateFrames += 1;
  if (fighter.flash > 0) fighter.flash -= 1;
  if (fighter.trailHealth > fighter.health) fighter.trailHealth = Math.max(fighter.health, fighter.trailHealth - 6);
  fighter.guarding = false;

  if (isActionable(fighter) && !isAirborne(fighter)) fighter.facing = opponent.x >= fighter.x ? 1 : -1;

  switch (fighter.state) {
    case 'idle':
    case 'walk': {
      if (tryAttack(fighter, command, events)) break;
      if (command.up) {
        fighter.vy = -def.jumpSpeed;
        fighter.vx = command.dx * def.airSpeed;
        fighter.airAttackUsed = false;
        setState(fighter, 'jump');
        events.push({ type: 'jump', fighter });
        break;
      }
      const forward = command.dx === fighter.facing;
      fighter.vx = command.dx === 0 ? 0 : command.dx * (forward ? def.walkSpeed : def.backSpeed);
      fighter.guarding = command.dx === -fighter.facing;
      const next = command.dx === 0 ? 'idle' : 'walk';
      if (fighter.state !== next) setState(fighter, next);
      if (next === 'walk') fighter.walkCycle += (forward ? 1 : -1) * 0.16;
      break;
    }
    case 'jump': {
      if (!fighter.airAttackUsed && (takeBuffered(command, 'light') || takeBuffered(command, 'heavy'))) {
        fighter.airAttackUsed = true;
        fighter.moveKey = 'air';
        fighter.move = def.moves.air;
        fighter.moveFrame = 0;
        fighter.hasHit = false;
        setState(fighter, 'attack');
        events.push({ type: 'swing', fighter, move: fighter.move });
      }
      break;
    }
    case 'land':
      if (fighter.stateFrames >= LANDING_FRAMES) setState(fighter, 'idle');
      break;
    case 'attack': {
      if (tryCancel(fighter, command, events)) break;
      const move = fighter.move;
      fighter.moveFrame += 1;
      if (move.projectile && fighter.moveFrame === move.startup) events.push({ type: 'projectile', fighter, move });
      const phase = movePhase(fighter);
      if (!isAirborne(fighter)) {
        fighter.vx = move.lunge && phase !== 'recovery' && fighter.moveFrame > move.startup - 3 ? move.lunge * fighter.facing : fighter.vx * 0.7;
      }
      if (fighter.moveFrame >= moveTotal(move)) {
        fighter.move = null;
        fighter.moveKey = null;
        setState(fighter, isAirborne(fighter) ? 'jump' : 'idle');
      }
      break;
    }
    case 'hitstun':
    case 'blockstun':
      fighter.vx *= 0.86;
      if (fighter.stateFrames >= fighter.stunFrames && !isAirborne(fighter)) {
        setState(fighter, 'idle');
        fighter.combo = 0;
      }
      break;
    case 'down':
      fighter.vx *= 0.85;
      if (fighter.stateFrames >= DOWN_FRAMES) setState(fighter, 'rise');
      break;
    case 'rise':
      if (fighter.stateFrames >= RISE_FRAMES) {
        setState(fighter, 'idle');
        fighter.combo = 0;
      }
      break;
    case 'ko':
    case 'win':
      fighter.vx *= 0.85;
      break;
  }

  applyPhysics(fighter, events);
}

function applyPhysics(fighter, events) {
  const wasAirborne = isAirborne(fighter);
  fighter.x += fighter.vx;
  if (wasAirborne || fighter.vy < 0) {
    fighter.vy += ARENA.gravity;
    fighter.y += fighter.vy;
  }
  if (fighter.y >= ARENA.floor) {
    fighter.y = ARENA.floor;
    if (wasAirborne) {
      fighter.vy = 0;
      events.push({ type: 'land', fighter });
      if (fighter.state === 'jump' || (fighter.state === 'attack' && fighter.moveKey === 'air')) {
        fighter.move = null;
        fighter.moveKey = null;
        fighter.vx = 0;
        setState(fighter, 'land');
      } else if (fighter.state === 'hitstun' && fighter.knockdownOnLand) {
        fighter.knockdownOnLand = false;
        setState(fighter, 'down');
        events.push({ type: 'knockdown', fighter });
      }
    }
  }
  // A fighter on the floor lies along it, so it needs a body length of room from the wall.
  const flat = fighter.state === 'down' || fighter.state === 'ko';
  const margin = flat ? fighter.def.height : fighter.def.halfWidth;
  fighter.x = Math.max(ARENA.left + margin, Math.min(ARENA.right - margin, fighter.x));
}

/** Put a fighter into hitstun or blockstun from a resolved hit. */
export function applyStun(fighter, kind, frames, push, knockdown) {
  if (fighter.move?.armor && kind === 'hitstun' && !fighter.armorUsed && movePhase(fighter) !== 'recovery') {
    fighter.armorUsed = true;
    fighter.flash = 8;
    return 'armor';
  }
  fighter.move = null;
  fighter.moveKey = null;
  fighter.stunFrames = frames;
  fighter.vx = push;
  fighter.flash = kind === 'hitstun' ? 6 : 0;
  if (kind === 'hitstun' && (knockdown || isAirborne(fighter))) {
    fighter.vy = isAirborne(fighter) ? -6 : -9;
    fighter.y -= 1;
    fighter.knockdownOnLand = true;
  }
  setState(fighter, kind);
  return kind;
}

export function knockOut(fighter) {
  fighter.move = null;
  fighter.moveKey = null;
  fighter.vy = isAirborne(fighter) ? fighter.vy : -10;
  fighter.y -= 1;
  setState(fighter, 'ko');
}

export function celebrate(fighter) {
  fighter.move = null;
  fighter.moveKey = null;
  fighter.vx = 0;
  setState(fighter, 'win');
}
