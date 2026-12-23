import {
  GOAL_HALF, GOAL_HEIGHT, HALF_LENGTH, HALF_WIDTH, MATCH_SECONDS, MAX_LIGHTS, RIVALS, STEP, TIRED, attack, clamp, isKeeper, random, teamOf,
} from "./pitch.js";
import { decide } from "./ai.js";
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
const TACKLE_RANGE = 1.5;
const KEEPER_REACH = 1.6;
/** Bóng nhanh từ mức này mới tính là cú sút. */
const SHOT_SPEED = 10;
const KEEPER_HOLD = 3;
/** Bóng dừng cách tường một chút để cầu thủ với tới được cả ở góc sân. */
const EDGE = 0.2;
const HOME_KEEPER = 1;
/** Đồng đội của người chơi suy nghĩ như Đội Vừa. */
const HOME = { ...RIVALS[1]!, reaction: 0.3, line: 1 };

/** Vị trí giao bóng của đội 0; đội 1 đối xứng qua tâm sân. */
const START = [[-19, 0], [-11, 0], [-5, -6], [-5, 6], [-3.5, 0]] as const;
const idle = (): Order => ({ x: 0, z: 0, sprint: false, act: "none" });
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const toward = (value: number, goal: number, step: number) => value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);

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

export function keeperChance(speed: number, factor: number, golden: number | null) {
  return clamp(0.95 - (speed - 14) * 0.035, 0.25, 0.95) * factor * Math.max(0.4, 1 - (golden ?? 0) * 0.01);
}

export function winner(match: Match): Team | null {
  return match.phase === "over" ? (match.score[0] > match.score[1] ? 0 : 1) : null;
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
  // Thủ môn vừa phát bóng thì trả về cho máy giữ gôn, không để người chơi kéo ra ngoài.
  if (from === 0) match.active = nearest(match, 0, to);
}

/** Sút về khung thành; `corner` -1..1 chọn góc, không ngắm thì tìm góc xa thủ môn. */
export function shootBall(match: Match, index: number, charge: number, corner: number) {
  const { ball } = match;
  const team = teamOf(index);
  const keeper = match.players[team === 0 ? 5 : 0]!;
  if (Math.abs(corner) < 0.3) corner = keeper.z > 0 ? -1 : 1;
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

/** Bóng bật ra khỏi chân người giữ; người chơi được chuyển sang cầu thủ gần nhất. */
function knockLoose(match: Match, by: number, vx: number, vz: number) {
  Object.assign(match.ball, { owner: null, lastTouch: by, free: 0, pass: null, vx, vz });
  match.held = 0;
  match.charge = null;
  match.active = nearest(match, 0);
}

function tackle(match: Match, index: number) {
  const { ball, players } = match;
  const { owner } = ball;
  const player = players[index]!;
  if (owner === null || teamOf(owner) === teamOf(index) || isKeeper(owner) || player.stun > 0 || match.held < 0.5) return;
  const rival = players[owner]!;
  const dx = player.x - rival.x;
  const dz = player.z - rival.z;
  const distance = Math.hypot(dx, dz) || 1;
  if (distance > TACKLE_RANGE) return;
  match.counts.tackle++;
  const facing = dx * Math.sin(rival.heading) + dz * Math.cos(rival.heading) > 0.5 * distance;
  const chance = 0.55 + (facing ? 0.15 : 0) - (player.stamina < TIRED ? 0.2 : 0);
  if (random(match) >= chance) { player.stun = 0.6; return; }
  rival.stun = 0.4;
  knockLoose(match, owner, dx / distance * 5, dz / distance * 5);
}

/** Thủ môn phản ứng một lần với mỗi cú sút tới tầm tay. */
function keep(match: Match, keeper: number) {
  const { ball, players } = match;
  const team = teamOf(keeper);
  const player = players[keeper]!;
  const speed = Math.hypot(ball.vx, ball.vz);
  // Bóng bay lâu, tức là sút từ xa, thì thủ môn kịp vào tư thế: với xa hơn và bắt chắc hơn.
  const ready = clamp((ball.free - 0.32) / 0.22, 0, 1);
  if (ball.owner !== null || ball.judged || speed < SHOT_SPEED || ball.y > GOAL_HEIGHT || teamOf(ball.lastTouch) === team
    || ball.vx * attack(team) > 0 || Math.hypot(player.x - ball.x, player.z - ball.z) > KEEPER_REACH + ready * 0.8) return;
  ball.judged = true;
  const chance = keeperChance(speed, team === 0 ? HOME_KEEPER : match.rival.keeper, match.golden);
  if (random(match) >= chance + (0.97 - chance) * ready) return;
  match.counts.save++;
  if (speed < 20 || ready === 1) take(match, keeper);
  else {
    knockLoose(match, keeper, -ball.vx * 0.35, (random(match) * 2 - 1) * 7);
    ball.vy = 2;
  }
}

function concede(match: Match, scorer: Team) {
  match.score[scorer]++;
  match.lights = [0, 0];
  match.charge = null;
  match.phase = match.golden === null ? "goal" : "over";
  match.phaseTime = 0;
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
  if (Math.abs(ball.z) > HALF_WIDTH - EDGE) {
    ball.z = Math.sign(ball.z) * (HALF_WIDTH - EDGE);
    ball.vz *= -BOUNCE;
    match.counts.bounce++;
  }
  const side = Math.sign(ball.x);
  if (match.phase === "goal") {
    // Bóng nằm lại trong lưới.
    if (Math.abs(ball.x) > HALF_LENGTH + 1.2) { ball.x = side * (HALF_LENGTH + 1.2); ball.vx = 0; ball.vz = 0; }
    if (Math.abs(ball.x) > HALF_LENGTH) ball.z = clamp(ball.z, 0.1 - GOAL_HALF, GOAL_HALF - 0.1);
  } else if (Math.abs(ball.z) < GOAL_HALF && ball.y < GOAL_HEIGHT) {
    if (Math.abs(ball.x) > HALF_LENGTH) concede(match, side > 0 ? 0 : 1);
  } else if (Math.abs(ball.x) > HALF_LENGTH - EDGE) {
    ball.judged = false;
    ball.x = side * (HALF_LENGTH - EDGE);
    ball.vx *= -BOUNCE;
    match.counts.bounce++;
  }
}

function touchBall(match: Match) {
  const { ball, players } = match;
  const speed = Math.hypot(ball.vx, ball.vz);
  if (ball.y > 1.2 || speed > CONTROL_SPEED) return;
  let taker = -1;
  let least = TOUCH;
  players.forEach((player: Player, index) => {
    if (player.stun > 0 || (isKeeper(index) && ball.judged && speed >= SHOT_SPEED) || (index === ball.lastTouch && ball.free < 0.3)) return;
    const distance = Math.hypot(player.x - ball.x, player.z - ball.z);
    if (distance < least) { least = distance; taker = index; }
  });
  if (taker >= 0) take(match, taker);
}

/** Việc cầu thủ do máy điều khiển đã quyết định; mỗi quyết định chỉ làm một lần. */
function act(match: Match, index: number) {
  const order = match.orders[index]!;
  const { act: action } = order;
  order.act = "none";
  if (action === "tackle") tackle(match, index);
  else if (match.ball.owner !== index) return;
  else if (action === "pass") passBall(match, index, passTarget(match, index, order.x, order.z));
  else if (action === "shoot") shootBall(match, index, 0.2 + random(match) * 0.6, order.z);
}

function control(match: Match, input: Input, passed: boolean, shootDown: boolean) {
  const { active, ball } = match;
  if (ball.owner === active) {
    if (passed) passBall(match, active, passTarget(match, active, input.x, input.z));
    else if (shootDown) match.charge = 0;
    else if (match.charge !== null) {
      if (input.shoot) match.charge = Math.min(1, match.charge + STEP / CHARGE_SECONDS);
      else shootBall(match, active, match.charge, clamp(input.z, -1, 1));
    }
  } else if (passed) match.active = nearest(match, 0, active);
  else if (shootDown) tackle(match, active);
}

/** Tiến trận đấu một bước. `input` null nghĩa là máy đá cả hai đội. */
export function stepMatch(match: Match, input: Input | null): void {
  if (match.phase === "over") return;
  const { ball, previous } = match;
  match.phaseTime += STEP;
  if (match.phase === "kickoff") {
    // Chưa ghi nhận nút ở đây, để nút bấm sẵn lúc chờ giao bóng có tác dụng ngay khi vào trận.
    if (match.phaseTime < 1) return;
    match.phase = "play";
  }
  const passed = Boolean(input?.pass) && !previous.pass;
  const shootDown = Boolean(input?.shoot) && !previous.shoot;
  match.previous = { pass: Boolean(input?.pass), shoot: Boolean(input?.shoot) };
  if (match.phase === "goal") {
    if (match.phaseTime >= 2) kickOff(match, ball.x > 0 ? 1 : 0);
    else rollBall(match, ball);
    return;
  }

  match.tick++;
  if (match.golden !== null) match.golden += STEP;
  else {
    match.timeLeft = Math.max(0, match.timeLeft - STEP);
    if (match.timeLeft === 0) {
      if (match.score[0] !== match.score[1]) { match.phase = "over"; return; }
      match.golden = 0;
    }
  }

  match.players.forEach((_, index) => {
    const mind = teamOf(index) === 0 ? HOME : match.rival;
    // Lệch nhịp nhau để cả đội không đổi hướng cùng lúc.
    if ((match.tick + index * 7) % Math.max(1, Math.round(mind.reaction / STEP)) === 0) match.orders[index] = decide(match, index, mind, input ? match.active : -1);
    movePlayer(match, index, input && index === match.active ? input : match.orders[index]!);
  });
  if (input) control(match, input, passed, shootDown);
  match.players.forEach((_, index) => {
    if (!input || index !== match.active) act(match, index);
  });

  const { owner } = match.ball;
  if (owner !== null) {
    holdBall(match, owner);
    if (isKeeper(owner) && match.held >= KEEPER_HOLD) passBall(match, owner, passTarget(match, owner, attack(teamOf(owner)), 0));
  } else {
    rollBall(match, match.ball);
    // rollBall có thể vừa đổi pha sang bàn thắng.
    if ((match.phase as Match["phase"]) !== "play") return;
    keep(match, 0);
    keep(match, 5);
    if (match.ball.owner === null) touchBall(match);
  }
}
