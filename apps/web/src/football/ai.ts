import { GOAL_HALF, HALF_LENGTH, HALF_WIDTH, attack, clamp, isKeeper, random, teamOf } from "./pitch.js";
import type { Match, Order, Rival } from "./pitch.js";

/** Hậu vệ, cánh trái, cánh phải, tiền đạo; x tính theo chiều tấn công. */
const HOME = [[-8, 0], [0, -7], [1, 7], [7, 0]] as const;
const SHOT_RANGE = 8;
const PRESSURE = 2.5;

type Spot = { x: number; z: number };
const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

/** Khoảng cách từ một điểm tới đoạn thẳng a–b. */
function offLine(point: Spot, a: Spot, b: Spot) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const along = clamp(((point.x - a.x) * dx + (point.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(point.x - a.x - dx * along, point.z - a.z - dz * along);
}

/** Quyết định của một cầu thủ do máy điều khiển; `mind` là lối chơi của đội, `human` là cầu thủ người chơi đang cầm (không tính vào việc chia người áp sát). */
export function decide(match: Match, index: number, mind: Rival, human = -1): Order {
  const { ball, players } = match;
  const team = teamOf(index);
  const side = attack(team);
  const me = players[index]!;
  const foes = players.slice(team === 0 ? 5 : 0, team === 0 ? 10 : 5);
  const goal = { x: HALF_LENGTH * side, z: 0 };
  const ownGoal = { x: -HALF_LENGTH * side, z: 0 };

  const go = (spot: Spot, sprint = false, act: Order["act"] = "none"): Order => {
    const distance = gap(me, spot);
    // Chậm lại khi gần đích để không chạy lố trước lần nghĩ tiếp theo.
    const push = Math.min(1, distance / (5.5 * mind.reaction + 0.3)) / (distance || 1);
    return { x: (spot.x - me.x) * push, z: (spot.z - me.z) * push, sprint: sprint && me.stamina > 0.35 && distance > 2, act };
  };
  const openness = (spot: Spot) => Math.min(...foes.map((foe) => gap(foe, spot)));
  const clear = (spot: Spot, width: number) => foes.every((foe, foeIndex) => foeIndex === 0 || offLine(foe, me, spot) > width);

  /** Đồng đội thoáng nhất để chuyền; ưu tiên phía trước. */
  const pass = (): Order | null => {
    let best: Order | null = null;
    let most = 1.5;
    for (let mate = team * 5 + 1; mate < team * 5 + 5; mate++) {
      if (mate === index) continue;
      const spot = players[mate]!;
      const distance = gap(me, spot);
      if (distance < 4 || distance > 20 || !clear(spot, 1)) continue;
      const value = Math.min(5, openness(spot)) + (spot.x - me.x) * side * 0.25;
      if (value > most) { most = value; best = { x: (spot.x - me.x) / distance, z: (spot.z - me.z) / distance, sprint: false, act: "pass" }; }
    }
    return best;
  };

  if (isKeeper(index)) {
    if (ball.owner === index) return (match.held > 0.8 ? pass() : null) ?? go(me);
    const reach = gap(ball, ownGoal);
    if (ball.owner === null && reach < 5 && Math.hypot(ball.vx, ball.vz) < 8) return go(ball, true);
    const out = Math.min(2, reach * 0.3) / (reach || 1);
    return go({ x: ownGoal.x + (ball.x - ownGoal.x) * out, z: clamp((ball.z - ownGoal.z) * out * 1.4, -GOAL_HALF, GOAL_HALF) });
  }

  if (ball.owner === index) {
    if (gap(me, goal) < SHOT_RANGE && clear(goal, 1)) return { ...go(goal), act: "shoot" };
    const pressed = openness(me) < PRESSURE;
    if (match.held > 0.4 && (pressed || random(match) < mind.passing * mind.reaction)) {
      const order = pass();
      if (order) return order;
    }
    // Bị vây trước khung thành mà không có ai để chuyền thì cứ sút.
    if (pressed && gap(me, goal) < SHOT_RANGE) return { ...go(goal), act: "shoot" };
    // Kẹt quá lâu, thường là ở góc sân, thì phá bóng lên.
    if (pressed && match.held > 3) return { x: side, z: -Math.sign(me.z), sprint: false, act: "pass" };
    let dx = goal.x - me.x, dz = goal.z - me.z;
    const length = Math.hypot(dx, dz) || 1;
    dx /= length; dz /= length;
    for (const foe of foes) {
      const distance = gap(foe, me) || 1;
      if (distance < 4) { dx += (me.x - foe.x) / distance * 0.5; dz += (me.z - foe.z) / distance * (4 - distance) * 0.5; }
    }
    return go({ x: me.x + dx * 6, z: me.z + dz * 6 }, !pressed);
  }

  const mates = players.map((player, mate) => ({ mate, distance: gap(player, ball) })).filter(({ mate }) => teamOf(mate) === team && !isKeeper(mate) && mate !== human);
  const rank = mates.sort((a, b) => a.distance - b.distance).findIndex(({ mate }) => mate === index);
  if (ball.owner === null && (rank === 0 || ball.pass?.to === index)) {
    return go({ x: ball.x + ball.vx * 0.3, z: ball.z + ball.vz * 0.3 }, true);
  }

  const attacking = teamOf(ball.owner ?? ball.lastTouch) === team;
  if (!attacking && ball.owner !== null && !isKeeper(ball.owner) && rank < mind.press) {
    if (gap(me, ball) < 1.4) return go(ball, false, random(match) < mind.reaction * 1.6 ? "tackle" : "none");
    // Chặn phía khung thành nhà trước khi áp sát.
    const back = 0.6 / (gap(ball, ownGoal) || 1);
    return go({ x: ball.x + (ownGoal.x - ball.x) * back, z: ball.z + (ownGoal.z - ball.z) * back }, true);
  }

  const [homeX, homeZ] = HOME[index % 5 - 1]!;
  const shift = clamp(ball.x * side * 0.6, -9, 9) + mind.line * (attacking ? 0.4 : 1) + (attacking ? 2 : -3);
  const spot = {
    x: clamp((homeX + shift) * side, 2 - HALF_LENGTH, HALF_LENGTH - 2),
    z: clamp(homeZ * side + ball.z * 0.3, 1.5 - HALF_WIDTH, HALF_WIDTH - 1.5),
  };
  if (!attacking) {
    // Kéo lại gần đối thủ gần nhất, đứng về phía khung thành nhà.
    const foe = foes.slice(1).reduce((near, other) => gap(other, spot) < gap(near, spot) ? other : near);
    spot.x += (foe.x - side * 1.2 - spot.x) * 0.5;
    spot.z += (foe.z - spot.z) * 0.5;
  }
  return go(spot, gap(me, spot) > 7);
}
