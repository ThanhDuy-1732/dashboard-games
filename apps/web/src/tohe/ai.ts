import { ARENA, IDLE, MAX_DOUGH, currentMove, other } from "./game.js";
import type { Input, Match, Side } from "./game.js";
import { reach } from "./roster.js";

export type Level = 0 | 1 | 2;
/** `react`: số khung máy cần để nhận ra đòn. Các số còn lại là xác suất làm đúng. */
const SKILL = [
  { react: 24, block: 0.3, parry: 0, punish: 0.25, antiAir: 0.15, combo: 0.25, idle: 0.45 },
  { react: 15, block: 0.55, parry: 0.12, punish: 0.6, antiAir: 0.45, combo: 0.6, idle: 0.2 },
  { react: 9, block: 0.8, parry: 0.3, punish: 0.92, antiAir: 0.8, combo: 0.92, idle: 0.05 },
] as const;

export interface Cpu { level: Level; seed: number; plan: Input; until: number; guardFrom: number; guardUntil: number; seen: number; punished: number; confirmed: number; jumped: boolean }

export const createCpu = (level: Level, seed: number): Cpu =>
  ({ level, seed, plan: IDLE, until: 0, guardFrom: 0, guardUntil: 0, seen: 0, punished: 0, confirmed: 0, jumped: false });

function random(cpu: Cpu) {
  cpu.seed = (cpu.seed + 0x6d2b79f5) | 0;
  let value = Math.imul(cpu.seed ^ (cpu.seed >>> 15), 1 | cpu.seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

export function think(cpu: Cpu, match: Match, side: Side): Input {
  const me = match.fighters[side];
  const foe = match.fighters[other(side)];
  const skill = SKILL[cpu.level];
  const now = match.frame;
  if (match.phase !== "fight") { cpu.until = 0; cpu.guardUntil = 0; return IDLE; }
  const toward = foe.x > me.x ? 1 : -1;
  const away = toward === 1 ? -1 : 1;
  const gap = Math.abs(foe.x - me.x) - foe.def.half;
  const press = (button: "light" | "heavy" | "skill"): Input => ({ ...IDLE, [button]: true });
  const { light, heavy } = me.def.moves;
  const special = me.def.moves[me.dough >= MAX_DOUGH ? "super" : "skill"];

  if (me.state === "attack") {
    if (me.contact === "hit" && cpu.confirmed !== me.attack) {
      cpu.confirmed = me.attack;
      if (random(cpu) < skill.combo && !special.counter) return press(me.move === "light" && gap < reach(heavy) && random(cpu) < 0.7 ? "heavy" : "skill");
    }
    return IDLE;
  }
  if (me.state === "air") {
    if (me.vy < 2 && gap < 70 && !cpu.jumped) { cpu.jumped = true; return press("heavy"); }
    return IDLE;
  }
  cpu.jumped = false;

  const attack = currentMove(foe);
  if (attack && foe.t >= skill.react && cpu.seen !== foe.attack) {
    cpu.seen = foe.attack;
    const roll = random(cpu);
    if (!attack.counter && !attack.shot && gap < reach(attack) + 50 && foe.t < attack.startup + attack.active) {
      const contact = now + attack.startup - foe.t;
      if (special.counter && roll < skill.block * 0.5 && contact > now + special.startup) return press("skill");
      if (roll < skill.parry && contact > now + 3) { cpu.guardFrom = contact - 3; cpu.guardUntil = contact + 6; }
      else if (roll < skill.block + skill.parry) { cpu.guardFrom = now; cpu.guardUntil = contact + attack.active + 8; }
    }
  }
  const shot = match.shots.find((item) => item.owner !== side && Math.sign(item.vx) === away && Math.abs(item.x - me.x) < 150);
  if (shot && shot.age % 20 === 1 + (cpu.level === 0 ? 9 : 0) && now >= cpu.guardUntil) {
    if (random(cpu) < skill.block + 0.1) { cpu.guardFrom = now; cpu.guardUntil = now + 26; }
    else if (random(cpu) < skill.antiAir) return { ...IDLE, up: true, move: toward };
  }

  const opening = foe.state === "stagger" ? foe.length - foe.t : attack && foe.contact !== "hit" ? attack.startup + attack.active + attack.recovery - foe.t : 0;
  const open = foe.state === "stagger" || (attack && foe.t >= attack.startup + attack.active);
  if (open && opening > 3 && cpu.punished !== foe.attack) {
    const inRange = (move: typeof light) => gap < reach(move) - 4 && opening > move.startup + 1;
    const best = !special.counter && !special.shot && inRange(special) && me.dough >= MAX_DOUGH ? "skill" : inRange(heavy) ? "heavy" : inRange(light) ? "light" : null;
    if (best) {
      cpu.punished = foe.attack;
      if (random(cpu) < skill.punish) { cpu.guardUntil = 0; return press(best); }
    }
  }
  if (now >= cpu.guardFrom && now < cpu.guardUntil) return { ...IDLE, guard: true };
  if (now < cpu.guardFrom && cpu.guardUntil > now) return IDLE;
  if (foe.y > 30 && foe.vy < 0 && gap < 85 && cpu.seen !== -foe.attack - 1) {
    cpu.seen = -foe.attack - 1;
    if (random(cpu) < skill.antiAir) return press(random(cpu) < 0.6 ? "heavy" : "light");
    if (random(cpu) < skill.block) { cpu.guardFrom = now; cpu.guardUntil = now + 22; }
  }

  if (now >= cpu.until) {
    const roll = random(cpu);
    cpu.until = now + 10 + Math.floor(random(cpu) * 16);
    const walk = (move: Input["move"]) => { cpu.plan = { ...IDLE, move }; };
    const cornered = me.x < 90 || me.x > ARENA - 90;
    if (random(cpu) < skill.idle) walk(random(cpu) < 0.5 ? 0 : away);
    else if (foe.state === "down" || foe.state === "rise") walk(gap > 110 ? toward : gap < 80 ? away : 0);
    else if (gap > 190) {
      walk(toward);
      if (special.shot && roll < 0.5) return press("skill");
      if (roll > 0.88) return { ...IDLE, up: true, move: toward };
    } else if (gap > reach(heavy) - 6) {
      walk(roll < 0.62 ? toward : cornered ? toward : away);
      if (special.leap && roll > 0.8) return press("skill");
      if (special.armor && roll > 0.85) return press("skill");
      if (special.shot && roll > 0.8) return press("skill");
      if (roll > 0.72 && roll < 0.8) return { ...IDLE, up: true, move: toward };
    } else {
      walk(cornered || roll < 0.7 ? 0 : away);
      if (roll < 0.34 && gap < reach(light) - 4) return press("light");
      if (roll < 0.56) return press("heavy");
      if (roll < 0.66) return press("skill");
      if (roll < 0.82) { cpu.guardFrom = now; cpu.guardUntil = now + 18; }
      else if (roll > 0.94) return { ...IDLE, up: true, move: toward };
    }
  }
  return cpu.plan;
}
