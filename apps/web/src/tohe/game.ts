import type { FighterDef, Move, MoveId } from "./roster.js";

export const STEP = 1 / 60;
export const ARENA = 1000;
export const MAX_DOUGH = 3;
export const MAX_COMBO = 6;
export const PARRY_FRAMES = 8;
export const ROUND_SECONDS = 60;
const PARRY_REST = 24;
const MAX_ROUNDS = 5;
const GRAVITY = 0.9;
const BUFFER = 8;
const INTRO = 80;
const ROUND_END = 130;

export const READS = {
  parry: "Gạt đòn",
  whiff: "Phạt đòn hụt",
  block: "Phạt sau đỡ",
  air: "Chặn đòn nhảy",
  steal: "Cướp nhịp",
  crush: "Phá thế đỡ",
} as const;
export type Read = keyof typeof READS;
export type Side = 0 | 1;
export type Button = "light" | "heavy" | "skill";
export interface Input { move: -1 | 0 | 1; up: boolean; guard: boolean; light: boolean; heavy: boolean; skill: boolean }
export const IDLE: Input = { move: 0, up: false, guard: false, light: false, heavy: false, skill: false };

export type State = "free" | "air" | "attack" | "guard" | "blocked" | "hurt" | "stagger" | "land" | "down" | "rise" | "ko";
export interface Fighter {
  def: FighterDef;
  side: Side;
  x: number; y: number; vx: number; vy: number;
  facing: 1 | -1;
  hp: number;
  guard: number;
  dough: number;
  state: State;
  /** Số khung đã ở trạng thái này và số khung cần ở (nếu có hạn). */
  t: number;
  length: number;
  move: MoveId | null;
  /** Tăng mỗi lần ra đòn, để máy chỉ phản ứng một lần với mỗi đòn. */
  attack: number;
  landed: number;
  contact: "none" | "hit" | "block";
  armor: boolean;
  combo: number;
  tumble: boolean;
  guardAt: number;
  parryAt: number;
  buffer: Record<Button, number>;
  held: Input;
  walking: number;
}
export interface Shot { owner: Side; move: Move; x: number; y: number; vx: number; size: number; age: number }
export type GameEvent =
  | { kind: "hit" | "guarded"; side: Side; x: number; y: number; damage: number; big: boolean }
  | { kind: "read"; side: Side; read: Read }
  | { kind: "super" | "jump" | "swing" | "shot" | "fall"; side: Side }
  | { kind: "round" | "fight" }
  | { kind: "ko"; winner: Side | null };
export interface Match {
  fighters: [Fighter, Fighter];
  shots: Shot[];
  phase: "intro" | "fight" | "over" | "done";
  t: number;
  frame: number;
  freeze: number;
  clock: number;
  round: number;
  wins: [number, number];
  roundWinner: Side | null;
  winner: Side | null;
  reads: [Record<Read, number>, Record<Read, number>];
  training: boolean;
  events: GameEvent[];
}

const noReads = (): Record<Read, number> => ({ parry: 0, whiff: 0, block: 0, air: 0, steal: 0, crush: 0 });
export const other = (side: Side): Side => side === 0 ? 1 : 0;
export const currentMove = (f: Fighter): Move | null => f.move ? f.def.moves[f.move] : null;

function createFighter(def: FighterDef, side: Side, dough = 0): Fighter {
  return {
    def, side, x: side === 0 ? 350 : 650, y: 0, vx: 0, vy: 0, facing: side === 0 ? 1 : -1, hp: def.hp, guard: 100, dough,
    state: "free", t: 0, length: 0, move: null, attack: 0, landed: 0, contact: "none", armor: false, combo: 0, tumble: false,
    guardAt: -999, parryAt: -999, buffer: { light: 0, heavy: 0, skill: 0 }, held: { ...IDLE }, walking: 0,
  };
}

export function createMatch(defs: readonly [FighterDef, FighterDef], { training = false } = {}): Match {
  return {
    fighters: [createFighter(defs[0], 0), createFighter(defs[1], 1)],
    shots: [], phase: "intro", t: 0, frame: 0, freeze: 0, clock: ROUND_SECONDS * 60, round: 1, wins: [0, 0],
    roundWinner: null, winner: null, reads: [noReads(), noReads()], training, events: [{ kind: "round" }],
  };
}

function enter(f: Fighter, state: State, length = 0) {
  f.state = state;
  f.t = 0;
  f.length = length;
  if (state !== "attack") f.move = null;
  if (state === "free") { f.combo = 0; f.tumble = false; }
}

function startMove(match: Match, f: Fighter, id: MoveId) {
  enter(f, "attack");
  f.move = id;
  f.attack += 1;
  f.landed = 0;
  f.contact = "none";
  f.armor = false;
  if (f.y === 0) f.vx = 0;
  if (id === "super") {
    f.dough = 0;
    match.freeze = 26;
    match.events.push({ kind: "super", side: f.side });
  } else match.events.push({ kind: "swing", side: f.side });
}

/** Đòn vừa được bấm, ưu tiên đòn mạnh hơn. Nút Chiêu thành tuyệt chiêu khi đủ bột. */
function takeButton(f: Fighter, above = 0): MoveId | null {
  const order = ["skill", "heavy", "light"] as const;
  for (const [index, button] of order.entries()) {
    if (f.buffer[button] > 0 && 3 - index > above) {
      f.buffer = { light: 0, heavy: 0, skill: 0 };
      return button === "skill" && f.dough >= MAX_DOUGH ? "super" : button;
    }
  }
  return null;
}

function readInput(match: Match, f: Fighter, input: Input) {
  for (const button of ["light", "heavy", "skill"] as const) {
    if (input[button] && !f.held[button]) f.buffer[button] = BUFFER;
    else if (match.freeze === 0 && f.buffer[button] > 0) f.buffer[button] -= 1;
  }
  if (input.guard && !f.held.guard) {
    // Bấm đỡ liên tục thì không được tính là gạt đòn.
    if (match.frame - f.guardAt > PARRY_REST) f.parryAt = match.frame;
    f.guardAt = match.frame;
  }
  f.held = { ...input };
}

function stepFighter(match: Match, f: Fighter, foe: Fighter) {
  const input = f.held;
  f.t += 1;
  if (f.state === "free" || f.state === "guard") {
    if (foe.x !== f.x) f.facing = foe.x > f.x ? 1 : -1;
    const button = takeButton(f);
    if (button) startMove(match, f, button);
    else if (input.guard) {
      if (f.state !== "guard") enter(f, "guard");
      f.vx = 0;
    } else if (input.up) {
      enter(f, "air");
      f.vy = f.def.jump;
      f.vx = input.move * f.def.walk * 1.35;
      match.events.push({ kind: "jump", side: f.side });
    } else {
      if (f.state !== "free") enter(f, "free");
      f.vx = input.move * f.def.walk * (input.move === f.facing ? 1 : 0.82);
      f.walking = input.move ? f.walking + f.vx * f.facing : 0;
    }
  } else if (f.state === "air") {
    if (f.buffer.light || f.buffer.heavy || f.buffer.skill) {
      f.buffer = { light: 0, heavy: 0, skill: 0 };
      startMove(match, f, "air");
    }
  } else if (f.state === "attack") {
    const move = currentMove(f)!;
    const total = move.startup + move.active + move.recovery;
    const rank = { light: 1, heavy: 2, skill: 3, super: 3, air: 3 }[f.move!];
    const next = f.contact === "hit" && f.y === 0 ? takeButton(f, rank) : null;
    if (next) startMove(match, f, next);
    else {
      if (move.leap && f.t === move.startup) { f.vy = move.leap.vy; f.vx = move.leap.vx * f.facing; }
      if (move.drift) f.vx = f.t >= move.drift.from && f.t < move.drift.to && f.contact !== "block" ? move.drift.vx * f.facing : f.vx * 0.7;
      else if (f.y === 0 && f.vy <= 0) f.vx *= 0.8;
      if (move.shot && f.t === move.startup) {
        match.shots.push({ owner: f.side, move, x: f.x + f.facing * (f.def.half + move.shot.size * 0.6), y: move.shot.y, vx: move.shot.speed * f.facing, size: move.shot.size, age: 0 });
        match.events.push({ kind: "shot", side: f.side });
      }
      if (f.y === 0 && f.t >= total && f.move !== "air") enter(f, "free");
    }
  } else {
    if (f.y === 0) f.vx *= 0.86;
    if (f.length > 0 && f.t >= f.length && f.y === 0 && f.state !== "ko") {
      if (f.state === "hurt" && f.tumble) enter(f, "down", 34);
      else if (f.state === "down") enter(f, "rise", 20);
      else enter(f, "free");
    }
  }
  if (f.state !== "guard" && f.state !== "blocked") f.guard = Math.min(100, f.guard + 0.22);
}

function movePhysics(match: Match, f: Fighter) {
  f.x += f.vx;
  if (f.y > 0 || f.vy > 0) {
    f.y += f.vy;
    f.vy -= GRAVITY;
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
      if (f.state === "air") enter(f, "land", 3);
      else if (f.state === "attack" && f.move === "air") enter(f, "land", currentMove(f)!.recovery + (f.contact === "none" ? 4 : 0));
      else if (f.state === "attack") {
        // Cóc chạm đất thì hết phần ra đòn, chuyển sang thu đòn.
        const move = currentMove(f)!;
        if (move.leap) f.t = Math.max(f.t, move.startup + move.active);
      } else if (f.state === "hurt" && f.tumble) { enter(f, "down", 34); match.events.push({ kind: "fall", side: f.side }); }
      else if (f.state === "ko") match.events.push({ kind: "fall", side: f.side });
    }
  }
  f.x = Math.min(ARENA - f.def.half, Math.max(f.def.half, f.x));
}

function separate([a, b]: [Fighter, Fighter]) {
  if ([a, b].some(({ state }) => state === "down" || state === "ko")) return;
  if (a.y > b.y + b.def.height * 0.7 || b.y > a.y + a.def.height * 0.7) return;
  const gap = a.def.half + b.def.half - Math.abs(a.x - b.x);
  if (gap <= 0) return;
  const dir = a.x < b.x || (a.x === b.x && a.facing === 1) ? 1 : -1;
  for (const [f, sign] of [[a, -dir], [b, dir]] as const) f.x = Math.min(ARENA - f.def.half, Math.max(f.def.half, f.x + sign * gap / 2));
  // Một bên dựa tường thì bên kia nhận phần đẩy còn lại.
  const left = a.def.half + b.def.half - Math.abs(a.x - b.x);
  if (left > 0.01) {
    const mover = a.x <= a.def.half || a.x >= ARENA - a.def.half ? b : a;
    mover.x += left * (mover === a ? -dir : dir);
  }
}

const inActive = (f: Fighter, move: Move) => f.t >= move.startup && f.t < move.startup + move.active;
interface Box { x0: number; x1: number; y0: number; y1: number }
export function hitbox(f: Fighter): Box | null {
  const move = currentMove(f);
  if (!move?.box || !inActive(f, move)) return null;
  const hits = move.hits ?? 1;
  if (f.landed > Math.floor((f.t - move.startup) / (move.active / hits))) return null;
  const [near, far] = [f.x + f.facing * move.box.x, f.x + f.facing * (move.box.x + move.box.w)];
  return { x0: Math.min(near, far), x1: Math.max(near, far), y0: f.y + move.box.y, y1: f.y + move.box.y + move.box.h };
}
const touches = (box: Box, f: Fighter) =>
  box.x0 < f.x + f.def.half && box.x1 > f.x - f.def.half && box.y0 < f.y + f.def.height && box.y1 > f.y;

function award(match: Match, side: Side, read: Read) {
  match.fighters[side].dough = Math.min(MAX_DOUGH, match.fighters[side].dough + 1);
  match.reads[side][read] += 1;
  match.events.push({ kind: "read", side, read });
}

function hurt(match: Match, from: Fighter, to: Fighter, move: Move, dir: number, at: { x: number; y: number }, bonus: boolean) {
  to.combo += 1;
  const scale = Math.max(0.4, 0.86 ** (to.combo - 1)) * (bonus ? 1.2 : 1);
  const damage = Math.round(move.damage * scale);
  to.hp = Math.max(0, to.hp - damage);
  const big = damage >= 80 || Boolean(move.knockdown);
  match.freeze = Math.max(match.freeze, big ? 11 : 6);
  match.events.push({ kind: "hit", side: from.side, ...at, damage, big });
  if (match.training && to.hp < to.def.hp * 0.2) to.hp = to.def.hp;
  to.vx = dir * move.push;
  if (to.x <= to.def.half + 4 || to.x >= ARENA - to.def.half - 4) from.vx = -dir * move.push * 0.8;
  if (to.hp === 0) {
    enter(to, "ko");
    to.vy = 11;
    to.vx = dir * 6;
    return;
  }
  const { combo } = to;
  const tumble = Boolean(move.knockdown) || to.y > 0 || combo >= MAX_COMBO;
  enter(to, "hurt", move.stun);
  to.combo = combo;
  to.tumble = tumble;
  if (tumble) to.vy = 8;
}

interface Strike { from: Fighter; to: Fighter; move: Move; shot?: Shot; box: Box }
function applyStrike(match: Match, { from, to, move, shot, box }: Strike, before: { state: State; t: number; contact: Fighter["contact"]; move: Move | null; y: number }) {
  const dir = shot ? Math.sign(shot.vx) : to.x === from.x ? from.facing : Math.sign(to.x - from.x);
  const at = { x: Math.min(box.x1, Math.max(box.x0, to.x)), y: Math.min(to.y + to.def.height * 0.85, Math.max(to.y + 20, (box.y0 + box.y1) / 2)) };
  if (!shot) from.landed += 1;

  if (before.state === "attack" && before.move?.counter && before.t >= before.move.startup && before.t < before.move.startup + before.move.active && !shot) {
    award(match, to.side, "parry");
    enter(to, "free");
    hurt(match, to, from, before.move, -dir, { x: from.x, y: from.y + from.def.height * 0.6 }, false);
    match.freeze = 14;
    return;
  }
  if (before.state === "guard" || before.state === "blocked") {
    if (before.state === "guard" && match.frame - to.parryAt <= PARRY_FRAMES) {
      award(match, to.side, "parry");
      match.freeze = 14;
      match.events.push({ kind: "guarded", side: to.side, ...at, damage: 0, big: true });
      if (!shot) { enter(from, "stagger", 34); from.vx = -dir * 4; }
      enter(to, "free");
      return;
    }
    if (!shot) from.contact = "block";
    to.guard -= 8 + move.damage * 0.17;
    match.freeze = Math.max(match.freeze, 5);
    match.events.push({ kind: "guarded", side: to.side, ...at, damage: 0, big: false });
    if (to.guard <= 0) {
      to.guard = 100;
      enter(to, "stagger", 52);
      award(match, from.side, "crush");
    } else enter(to, "blocked", move.block);
    // Đẩy nhẹ thôi để bên đỡ còn với tới mà phạt lại.
    to.vx = dir * move.push * 0.35;
    return;
  }
  if (!shot) from.contact = "hit";
  if (before.state === "attack" && before.move?.armor && !to.armor && before.t < before.move.startup + before.move.active) {
    to.armor = true;
    const damage = Math.round(move.damage * 0.5);
    to.hp = Math.max(1, to.hp - damage);
    match.freeze = Math.max(match.freeze, 6);
    match.events.push({ kind: "hit", side: from.side, ...at, damage, big: false });
    return;
  }
  let read: Read | null = null;
  if (before.y > 0 && from.y === 0 && !shot && (before.state === "air" || before.state === "attack")) read = "air";
  else if (before.state === "attack" && before.move) {
    if (before.t < before.move.startup) read = "steal";
    else if (before.t >= before.move.startup + before.move.active && before.contact !== "hit") read = before.contact === "block" ? "block" : "whiff";
  }
  if (read) award(match, from.side, read);
  hurt(match, from, to, move, dir, at, Boolean(read));
}

function resolve(match: Match) {
  const strikes: Strike[] = [];
  for (const from of match.fighters) {
    const to = match.fighters[other(from.side)];
    const box = hitbox(from);
    if (box && touches(box, to)) strikes.push({ from, to, move: currentMove(from)!, box });
  }
  for (const shot of match.shots) {
    const to = match.fighters[other(shot.owner)];
    const box = { x0: shot.x - shot.size, x1: shot.x + shot.size, y0: shot.y - shot.size, y1: shot.y + shot.size };
    if (touches(box, to)) strikes.push({ from: match.fighters[shot.owner], to, move: shot.move, shot, box });
  }
  // Chụp trạng thái trước để hai bên cùng trúng thì cả hai đều chịu đòn.
  const before = match.fighters.map((f) => ({ state: f.state, t: f.t, contact: f.contact, move: currentMove(f), y: f.y }));
  for (const strike of strikes) {
    const { state } = strike.to;
    if (state === "down" || state === "rise" || state === "ko") continue;
    if (strike.shot) match.shots = match.shots.filter((shot) => shot !== strike.shot);
    applyStrike(match, strike, before[strike.to.side]!);
  }
  const [mine, theirs] = [match.shots.find(({ owner }) => owner === 0), match.shots.find(({ owner }) => owner === 1)];
  if (mine && theirs && Math.abs(mine.x - theirs.x) < mine.size + theirs.size) {
    match.shots = match.shots.filter((shot) => shot !== (mine.size > theirs.size ? theirs : mine) && (mine.size !== theirs.size || shot !== theirs));
  }
}

function endRound(match: Match) {
  const [a, b] = match.fighters;
  const share = (f: Fighter) => f.hp / f.def.hp;
  const winner = share(a) === share(b) ? null : share(a) > share(b) ? 0 : 1;
  match.roundWinner = winner;
  if (winner !== null) match.wins[winner] += 1;
  match.phase = "over";
  match.t = 0;
  match.events.push({ kind: "ko", winner });
}

function nextRound(match: Match) {
  const [mine, theirs] = match.wins;
  if (Math.max(mine, theirs) >= 2 || match.round >= MAX_ROUNDS) {
    match.phase = "done";
    match.winner = mine === theirs ? null : mine > theirs ? 0 : 1;
    return;
  }
  // Giữ trạng thái nút, nếu không nút đang giữ từ hiệp trước sẽ tự ra đòn.
  match.fighters = match.fighters.map((f) => ({ ...createFighter(f.def, f.side, f.dough), held: f.held, attack: f.attack })) as [Fighter, Fighter];
  match.shots = [];
  match.round += 1;
  match.clock = ROUND_SECONDS * 60;
  match.phase = "intro";
  match.t = 0;
  match.roundWinner = null;
  match.events.push({ kind: "round" });
}

export function stepMatch(match: Match, inputs: readonly [Input, Input]) {
  match.events = [];
  if (match.phase === "done") return;
  match.frame += 1;
  const fighting = match.phase === "fight";
  for (const f of match.fighters) readInput(match, f, fighting ? inputs[f.side] : { ...inputs[f.side], move: 0, up: false, light: false, heavy: false, skill: false, guard: false });
  if (match.freeze > 0) { match.freeze -= 1; return; }
  match.t += 1;
  if (match.phase === "intro") {
    if (match.t >= INTRO) { match.phase = "fight"; match.t = 0; match.events.push({ kind: "fight" }); }
    return;
  }
  const [a, b] = match.fighters;
  stepFighter(match, a, b);
  stepFighter(match, b, a);
  for (const f of match.fighters) movePhysics(match, f);
  separate(match.fighters);
  for (const shot of match.shots) { shot.x += shot.vx; shot.age += 1; }
  match.shots = match.shots.filter(({ x }) => x > -60 && x < ARENA + 60);
  if (fighting) {
    resolve(match);
    if (!match.training) match.clock -= 1;
    if (match.clock <= 0 || match.fighters.some(({ hp }) => hp === 0)) endRound(match);
  } else if (match.t >= ROUND_END) nextRound(match);
}
