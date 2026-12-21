// Who hits whom: hitboxes against hurtboxes, projectiles, guarding, armor, damage scaling in
// combos, surge gain, push-back and hit-stop. It reads both fighters after they have moved and
// writes the outcome into them and into the event list the effects and sounds play from.
import { ARENA, HITSTOP, MATCH } from './config.js';
import { applyStun, isActionable, isAirborne, isInvulnerable, movePhase } from './fighter.js';

const CHIP = 0.12;
const COMBO_SCALE = 0.86;
const MIN_SCALE = 0.4;

export function hurtbox(fighter) {
  const half = fighter.def.halfWidth;
  return { x: fighter.x - half, y: fighter.y - fighter.def.height, w: half * 2, h: fighter.def.height };
}

/** The world rectangle of a fighter's live hitbox, or null when it has none this frame. */
export function activeHitbox(fighter) {
  const move = fighter.move;
  if (!move || !move.hit || fighter.hasHit || movePhase(fighter) !== 'active') return null;
  const box = move.hit;
  const near = fighter.x + fighter.facing * box.x;
  const far = fighter.x + fighter.facing * (box.x + box.w);
  return { x: Math.min(near, far), y: fighter.y - box.y - box.h, w: box.w, h: box.h };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Guarding: holding away on the ground while free to act, or still in blockstun. */
function isGuarding(defender, command) {
  if (defender.state === 'blockstun') return true;
  return isActionable(defender) && !isAirborne(defender) && command.dx === -defender.facing;
}

export function spawnProjectile(match, fighter, move) {
  const spec = move.projectile;
  match.projectiles.push({
    owner: fighter.side,
    move,
    x: fighter.x + fighter.facing * (fighter.def.halfWidth + spec.w / 2),
    y: fighter.y - spec.y,
    w: spec.w,
    h: spec.h,
    vx: spec.speed * fighter.facing,
    life: spec.life,
    age: 0,
  });
}

function projectileBox(p) {
  return { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
}

/**
 * Land one hit of `move` from `attacker` on `defender` at `point`; returns the outcome
 * ('hit', 'block', 'armor' or 'ko') and sets the match's hit-stop.
 */
function landHit(match, attacker, defender, move, point, command, events) {
  const guard = isGuarding(defender, command);
  const towardDefender = defender.x >= attacker.x ? 1 : -1;
  // Pinned in the corner, the push goes back into the attacker instead.
  const cornered = defender.x - defender.def.halfWidth <= ARENA.left + 4 || defender.x + defender.def.halfWidth >= ARENA.right - 4;
  if (cornered && !move.projectile && !isAirborne(attacker)) attacker.vx = -towardDefender * move.push * 0.7;
  if (guard) {
    const chip = Math.round(move.damage * CHIP);
    defender.health = Math.max(1, defender.health - chip);
    applyStun(defender, 'blockstun', move.blockstun, towardDefender * move.push * 0.9, false);
    defender.surge = Math.min(MATCH.maxSurge, defender.surge + 4);
    attacker.surge = Math.min(MATCH.maxSurge, attacker.surge + 2);
    match.hitstop = HITSTOP.block;
    events.push({ type: 'block', attacker, defender, move, point });
    return 'block';
  }
  const comboing = defender.state === 'hitstun';
  attacker.combo = comboing ? attacker.combo + 1 : 1;
  const scale = Math.max(MIN_SCALE, COMBO_SCALE ** (attacker.combo - 1));
  const damage = Math.round(move.damage * scale);
  defender.health = Math.max(0, defender.health - damage);
  attacker.surge = Math.min(MATCH.maxSurge, attacker.surge + damage * 0.08);
  defender.surge = Math.min(MATCH.maxSurge, defender.surge + damage * 0.06);
  match.hitstop = HITSTOP[move.weight];
  if (move.weight !== 'light') match.shake = move.weight === 'super' ? 16 : 8;
  const outcome = applyStun(defender, 'hitstun', move.hitstun, towardDefender * move.push, move.knockdown);
  if (outcome === 'armor') {
    attacker.combo = 0;
    events.push({ type: 'armor', attacker, defender, move, point, damage });
    return 'armor';
  }
  events.push({ type: 'hit', attacker, defender, move, point, damage, combo: attacker.combo });
  return defender.health <= 0 ? 'ko' : 'hit';
}

/** Resolve every hit of this frame; `commands` are the two players' commands, by side. */
export function resolveCombat(match, commands, events) {
  const [a, b] = match.fighters;
  for (const [attacker, defender] of [[a, b], [b, a]]) {
    const box = activeHitbox(attacker);
    if (!box || isInvulnerable(defender)) continue;
    const body = hurtbox(defender);
    if (!overlaps(box, body)) continue;
    attacker.hasHit = true;
    const point = { x: (Math.max(box.x, body.x) + Math.min(box.x + box.w, body.x + body.w)) / 2, y: box.y + box.h / 2 };
    landHit(match, attacker, defender, attacker.move, point, commands[defender.side], events);
  }

  for (const p of match.projectiles) {
    p.x += p.vx;
    p.age += 1;
  }
  for (let i = 0; i < match.projectiles.length; i += 1) {
    for (let j = i + 1; j < match.projectiles.length; j += 1) {
      const p = match.projectiles[i];
      const q = match.projectiles[j];
      if (p.owner !== q.owner && p.life > 0 && q.life > 0 && overlaps(projectileBox(p), projectileBox(q))) {
        p.life = 0;
        q.life = 0;
        events.push({ type: 'clash', point: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 } });
      }
    }
  }
  for (const p of match.projectiles) {
    if (p.life <= 0) continue;
    const owner = match.fighters[p.owner];
    const target = match.fighters[1 - p.owner];
    if (!isInvulnerable(target) && overlaps(projectileBox(p), hurtbox(target))) {
      p.life = 0;
      landHit(match, owner, target, p.move, { x: p.x, y: p.y }, commands[target.side], events);
    }
    if (p.age >= p.life) p.life = 0;
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0 && p.x > -100 && p.x < 1380);
}

/** Keep the two bodies from passing through each other on the ground. */
export function separateFighters(match) {
  const [a, b] = match.fighters;
  if (isAirborne(a) || isAirborne(b)) return;
  const gap = a.def.halfWidth + b.def.halfWidth;
  const distance = b.x - a.x;
  if (Math.abs(distance) >= gap) return;
  const push = (gap - Math.abs(distance)) / 2;
  const sign = distance >= 0 ? 1 : -1;
  a.x -= push * sign;
  b.x += push * sign;
}
