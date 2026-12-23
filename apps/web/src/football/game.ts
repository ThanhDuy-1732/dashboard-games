import {
  GOAL_HALF, HALF_LENGTH, HALF_WIDTH, MATCH_SECONDS, MAX_LIGHTS, STEP, TIRED, attack, clamp, isKeeper, teamOf,
} from "./pitch.js";
import type { Ball, Input, Match, Order, Player, Rival, Team } from "./pitch.js";

const JOG = 5.5;
const SPRINT = 7.6;
const CHARGE_SECONDS = 0.8;
const FRICTION = 6;
const GRAVITY = 18;
const BOUNCE = 0.7;
const TOUCH = 0.9;
/** Bóng nhanh hơn mức này thì cầu thủ thường không khống chế được. */
const CONTROL_SPEED = 17;
const LIGHT_PASS = 5;
const LIGHT_SECONDS = 4;

/** Vị trí giao bóng của đội 0; đội 1 đối xứng qua tâm sân. */
const START = [[-19, 0], [-11, 0], [-5, -6], [-5, 6], [-3.5, 0]] as const;
const idle = (): Order => ({ x: 0, z: 0, sprint: false, act: "none" });
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const toward = (value: number, goal: number, step: number) => value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);

/** Số ngẫu nhiên 0..1 theo seed của trận. */
export function random(match: Match): number {
  match.rng = (match.rng + 0x6d2b79f5) >>> 0;
  let t = Math.imul(match.rng ^ (match.rng >>> 15), 1 | match.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function kickOff(match: Match, team: Team) {
  match.players.forEach((player, index) => {
    const side = attack(teamOf(index));
    const [x, z] = START[index % 5]!;
    Object.assign(player, { x: x * side, z: z * side, heading: side * Math.PI / 2, speed: 0, stun: 0 });
  });
  const taker = team * 5 + 4;
  match.players[taker]!.x = -0.6 * attack(team);
  match.orders = match.players.map(idle);
  match.ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: taker, lastTouch: taker, free: 0, judged: false, pass: null };
  match.lights = [0, 0];
  match.held = 0;
  match.charge = null;
  match.active = 4;
  match.phase = "kickoff";
  match.phaseTime = 0;
}

export function createMatch(rival: Rival, seed: number): Match {
  const match: Match = {
    rival, rng: seed >>> 0, tick: 0,
    players: Array.from({ length: 10 }, () => ({ x: 0, z: 0, heading: 0, speed: 0, stamina: 1, stun: 0 })),
    orders: [],
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: 4, free: 0, judged: false, pass: null },
    lights: [0, 0], held: 0, active: 4, charge: null, previous: { pass: false, shoot: false },
    phase: "kickoff", phaseTime: 0, timeLeft: MATCH_SECONDS, golden: null, score: [0, 0],
    counts: { kick: 0, bounce: 0, tackle: 0, save: 0, light: 0 },
  };
  kickOff(match, 0);
  return match;
}

export function shot(charge: number, lights: number, stamina: number) {
  return {
    speed: (14 + 10 * charge) * (1 + 0.04 * lights),
    spread: 0.14 * (1 - 0.12 * lights) + (stamina < TIRED ? 0.04 : 0),
  };
}

/** Đồng đội hợp hướng ngắm nhất; không có hướng thì dùng hướng đang nhìn. */
export function passTarget(match: Match, passer: number, aimX: number, aimZ: number): number {
  const from = match.players[passer]!;
  const aim = Math.hypot(aimX, aimZ) > 0.2 ? Math.atan2(aimX, aimZ) : from.heading;
  const first = teamOf(passer) * 5;
  let best = first === passer ? first + 1 : first;
  let least = Infinity;
  for (let index = first; index < first + 5; index++) {
    if (index === passer) continue;
    const { x, z } = match.players[index]!;
    const cost = Math.abs(wrap(Math.atan2(x - from.x, z - from.z) - aim)) + 0.02 * Math.hypot(x - from.x, z - from.z);
    if (cost < least) { least = cost; best = index; }
  }
  return best;
}

function kick(match: Match, index: number, vx: number, vy: number, vz: number) {
  Object.assign(match.ball, { vx, vy, vz, owner: null, lastTouch: index, free: 0, judged: false, pass: null });
  match.held = 0;
  match.charge = null;
  match.counts.kick++;
}

export function passBall(match: Match, from: number, to: number) {
  const { ball } = match;
  const mate = match.players[to]!;
  const x = mate.x + Math.sin(mate.heading) * mate.speed * 0.4;
  const z = mate.z + Math.cos(mate.heading) * mate.speed * 0.4;
  const distance = Math.hypot(x - ball.x, z - ball.z) || 1;
  const speed = Math.min(CONTROL_SPEED - 0.5, Math.sqrt(2 * FRICTION * distance + 25));
  const start = { x: match.players[from]!.x, z: match.players[from]!.z };
  match.players[from]!.heading = Math.atan2(x - start.x, z - start.z);
  kick(match, from, (x - ball.x) / distance * speed, 0, (z - ball.z) / distance * speed);
  ball.pass = { from, to, ...start };
}

/** Sút về khung thành; `corner` -1..1 chọn góc. */
export function shootBall(match: Match, index: number, charge: number, corner: number) {
  const { ball } = match;
  const team = teamOf(index);
  const { speed, spread } = shot(charge, match.lights[team], match.players[index]!.stamina);
  const angle = Math.atan2(HALF_LENGTH * attack(team) - ball.x, corner * (GOAL_HALF - 0.4) - ball.z) + (random(match) * 2 - 1) * spread;
  match.players[index]!.heading = angle;
  kick(match, index, Math.sin(angle) * speed, charge * 5, Math.cos(angle) * speed);
}

function nearest(match: Match, team: Team, skip = -1): number {
  const { ball, players } = match;
  let best = team * 5 + 1;
  let least = Infinity;
  for (let index = team * 5 + 1; index < team * 5 + 5; index++) {
    if (index === skip) continue;
    const distance = Math.hypot(players[index]!.x - ball.x, players[index]!.z - ball.z);
    if (distance < least) { least = distance; best = index; }
  }
  return best;
}

function take(match: Match, index: number) {
  const { ball } = match;
  const team = teamOf(index);
  const player = match.players[index]!;
  const { pass } = ball;
  if (pass && pass.from !== index && teamOf(pass.from) === team && match.lights[team] < MAX_LIGHTS
    && Math.hypot(player.x - pass.x, player.z - pass.z) >= LIGHT_PASS) {
    match.lights[team]++;
    match.counts.light++;
  }
  match.lights[team === 0 ? 1 : 0] = 0;
  Object.assign(ball, { owner: index, lastTouch: index, free: 0, judged: false, pass: null, y: 0, vx: 0, vy: 0, vz: 0 });
  match.held = 0;
  match.charge = null;
  match.active = team === 0 ? index : nearest(match, 0);
}

function movePlayer(match: Match, index: number, order: Pick<Order, "x" | "z" | "sprint">) {
  const player = match.players[index]!;
  player.stun = Math.max(0, player.stun - STEP);
  const push = player.stun > 0 ? 0 : Math.min(1, Math.hypot(order.x, order.z));
  const owns = match.ball.owner === index;
  const sprinting = order.sprint && push > 0.2 && player.stamina > 0;
  let goal = (sprinting ? SPRINT : JOG) * push * (owns ? 0.9 : 1) * (player.stamina < TIRED ? 0.75 : 1);
  if (teamOf(index) === 1) goal *= match.rival.pace;
  if (push > 0.05) {
    const turn = wrap(Math.atan2(order.x, order.z) - player.heading);
    player.heading = wrap(player.heading + clamp(turn, -14 * STEP, 14 * STEP));
    if (Math.abs(turn) > 1.6) goal *= 0.2;
  }
  player.speed = toward(player.speed, goal, 26 * STEP);
  player.stamina = clamp(player.stamina + (sprinting ? -0.1 : push > 0.2 ? 0.04 : 0.08) * STEP, 0, 1);
  // Thủ môn đang ôm bóng thì đứng tại chỗ để phát bóng.
  if (owns && isKeeper(index)) player.speed = 0;
  player.x = clamp(player.x + Math.sin(player.heading) * player.speed * STEP, 0.8 - HALF_LENGTH, HALF_LENGTH - 0.8);
  player.z = clamp(player.z + Math.cos(player.heading) * player.speed * STEP, 0.5 - HALF_WIDTH, HALF_WIDTH - 0.5);
}

function holdBall(match: Match, owner: number) {
  const { ball } = match;
  const player = match.players[owner]!;
  ball.x = clamp(player.x + Math.sin(player.heading) * 0.6, 0.3 - HALF_LENGTH, HALF_LENGTH - 0.3);
  ball.z = clamp(player.z + Math.cos(player.heading) * 0.6, 0.3 - HALF_WIDTH, HALF_WIDTH - 0.3);
  ball.y = 0;
  const team = teamOf(owner);
  const before = Math.floor(match.held / LIGHT_SECONDS);
  match.held += STEP;
  if (Math.floor(match.held / LIGHT_SECONDS) > before) match.lights[team] = Math.max(0, match.lights[team] - 1);
}

function rollBall(match: Match, ball: Ball) {
  ball.free += STEP;
  ball.x += ball.vx * STEP;
  ball.z += ball.vz * STEP;
  ball.y += ball.vy * STEP;
  ball.vy -= GRAVITY * STEP;
  if (ball.y <= 0) {
    ball.y = 0;
    ball.vy = ball.vy < -1.5 ? -ball.vy * 0.5 : 0;
    const speed = Math.hypot(ball.vx, ball.vz);
    const slower = speed > 0 ? Math.max(0, speed - FRICTION * STEP) / speed : 0;
    ball.vx *= slower;
    ball.vz *= slower;
  }
  if (Math.abs(ball.z) > HALF_WIDTH) {
    ball.z = Math.sign(ball.z) * HALF_WIDTH;
    ball.vz *= -BOUNCE;
    match.counts.bounce++;
  }
  if (Math.abs(ball.x) > HALF_LENGTH) {
    ball.x = Math.sign(ball.x) * HALF_LENGTH;
    ball.vx *= -BOUNCE;
    match.counts.bounce++;
  }
}

function touchBall(match: Match) {
  const { ball, players } = match;
  if (ball.y > 1.2 || Math.hypot(ball.vx, ball.vz) > CONTROL_SPEED) return;
  let taker = -1;
  let least = TOUCH;
  players.forEach((player: Player, index) => {
    if (player.stun > 0 || (index === ball.lastTouch && ball.free < 0.3)) return;
    const distance = Math.hypot(player.x - ball.x, player.z - ball.z);
    if (distance < least) { least = distance; taker = index; }
  });
  if (taker >= 0) take(match, taker);
}

/** Tiến trận đấu một bước. `input` null nghĩa là máy đá cả hai đội. */
export function stepMatch(match: Match, input: Input | null): void {
  if (match.phase === "over") return;
  const { ball, previous } = match;
  const passed = Boolean(input?.pass) && !previous.pass;
  const shootDown = Boolean(input?.shoot) && !previous.shoot;
  match.previous = { pass: Boolean(input?.pass), shoot: Boolean(input?.shoot) };
  match.phaseTime += STEP;
  if (match.phase === "kickoff") {
    if (match.phaseTime < 1) return;
    match.phase = "play";
  }

  match.tick++;
  match.timeLeft = Math.max(0, match.timeLeft - STEP);
  match.players.forEach((_, index) => {
    movePlayer(match, index, input && index === match.active ? input : match.orders[index]!);
  });

  if (input && ball.owner === match.active) {
    if (passed) passBall(match, match.active, passTarget(match, match.active, input.x, input.z));
    else if (shootDown) match.charge = 0;
    else if (match.charge !== null) {
      if (input.shoot) match.charge = Math.min(1, match.charge + STEP / CHARGE_SECONDS);
      else shootBall(match, match.active, match.charge, clamp(input.z, -1, 1));
    }
  }

  if (ball.owner !== null) holdBall(match, ball.owner);
  else {
    rollBall(match, ball);
    touchBall(match);
  }
}
