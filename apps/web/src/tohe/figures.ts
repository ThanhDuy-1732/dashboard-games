import { currentMove } from "./game.js";
import type { Fighter } from "./game.js";
import type { FighterId } from "./roster.js";

type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
/** Toạ độ vẽ: gốc ở chân, x theo hướng nhìn, y âm là đi lên. */
interface Pose { hip: Point; chest: Point; head: Point; tilt: number; handF: Point; handB: Point; footF: Point; footB: Point; spin: number }

interface Skin { main: string; dark: string; belly: string; trim: string; hand: string; foot: string; arm: number; leg: number; body: number }
const SKINS: Record<FighterId, Skin> = {
  trau: { main: "#4d5a8c", dark: "#252c4f", belly: "#8f9bc9", trim: "#e8412f", hand: "#353f68", foot: "#2f365a", arm: 19, leg: 22, body: 37 },
  ga: { main: "#e2432c", dark: "#7c1a15", belly: "#ffb73a", trim: "#1f8f6b", hand: "#ffb73a", foot: "#f39a1d", arm: 14, leg: 10, body: 26 },
  rong: { main: "#1fa37a", dark: "#0b4f44", belly: "#ffe08a", trim: "#ff7b2e", hand: "#ffd24a", foot: "#178062", arm: 14, leg: 16, body: 26 },
  coc: { main: "#d9a520", dark: "#6b4708", belly: "#fff0b8", trim: "#3a9a4b", hand: "#e9bf45", foot: "#b98312", arm: 14, leg: 18, body: 36 },
  meo: { main: "#f6eee0", dark: "#6b5346", belly: "#ffffff", trim: "#f08a2c", hand: "#f08a2c", foot: "#f6eee0", arm: 14, leg: 15, body: 26 },
  tom: { main: "#ff7d79", dark: "#97293a", belly: "#ffd3c2", trim: "#ffcf4d", hand: "#ff5f62", foot: "#d9485a", arm: 12, leg: 10, body: 25 },
};
export const fighterColor = (id: FighterId) => id === "meo" ? "#f08a2c" : SKINS[id].main;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPoint = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
function blend(a: Pose, b: Pose, t: number): Pose {
  return {
    hip: mixPoint(a.hip, b.hip, t), chest: mixPoint(a.chest, b.chest, t), head: mixPoint(a.head, b.head, t), tilt: mix(a.tilt, b.tilt, t),
    handF: mixPoint(a.handF, b.handF, t), handB: mixPoint(a.handB, b.handB, t), footF: mixPoint(a.footF, b.footF, t), footB: mixPoint(a.footB, b.footB, t), spin: mix(a.spin, b.spin, t),
  };
}

function basePose(tall: number, wide: number, time: number): Pose {
  const bob = Math.sin(time * 4.2) * 1.8;
  return {
    hip: [-3, -tall * 0.33], chest: [0, -tall * 0.55 + bob], head: [8, -tall * 0.82 + bob * 1.3], tilt: 0,
    handF: [wide + 8, -tall * 0.6 + bob], handB: [wide * 0.55, -tall * 0.48 + bob], footF: [wide * 0.62, 0], footB: [-wide * 0.72, 0], spin: 0,
  };
}
const shift = (pose: Pose, change: Partial<Pose>): Pose => ({ ...pose, ...change });
const plus = (point: Point, x: number, y: number): Point => [point[0] + x, point[1] + y];

function poseOf(f: Fighter, time: number): Pose {
  const { height: tall, half: wide } = f.def;
  const base = basePose(tall, wide, time);
  const guard = shift(base, { hip: plus(base.hip, -5, 7), chest: plus(base.chest, -6, 8), head: plus(base.head, -9, 11), handF: [wide + 3, -tall * 0.74], handB: [wide - 2, -tall * 0.5], tilt: 0.1 });
  const reel = shift(base, { chest: plus(base.chest, -13, 4), head: plus(base.head, -25, 9), tilt: -0.45, handF: [wide + 9, -tall * 0.44], handB: [-wide - 10, -tall * 0.66], footF: [wide * 0.8, -3] });
  switch (f.state) {
    case "free": {
      if (!f.vx) return base;
      const step = f.walking * 0.1;
      return shift(base, {
        footF: [Math.sin(step) * wide * 0.8 + 4, -Math.max(0, Math.cos(step)) * 11], footB: [-Math.sin(step) * wide * 0.8 - 4, -Math.max(0, -Math.cos(step)) * 11],
        chest: plus(base.chest, Math.sign(f.vx * f.facing) * 4, Math.abs(Math.sin(step)) * -3), head: plus(base.head, Math.sign(f.vx * f.facing) * 6, Math.abs(Math.sin(step)) * -4),
      });
    }
    case "air":
      return shift(base, { footF: [wide * 0.7, -tall * 0.2], footB: [-wide * 0.2, -tall * 0.13], handF: [wide + 12, -tall * 0.62], handB: [-wide - 8, -tall * 0.68], tilt: f.vy > 0 ? -0.12 : 0.15 });
    case "land": return shift(guard, { handF: [wide + 5, -tall * 0.4], handB: [-wide, -tall * 0.4] });
    case "guard": case "blocked": return guard;
    case "hurt": return f.y > 0 ? { ...reel, spin: -Math.min(1.3, f.t * 0.07) } : reel;
    case "stagger": return shift(reel, { tilt: Math.sin(time * 9) * 0.3, head: plus(reel.head, Math.sin(time * 9) * 6, 0), handF: [wide * 0.8, -tall * 0.32], handB: [-wide, -tall * 0.3] });
    case "down": return { ...reel, spin: -1.45 };
    case "rise": return blend({ ...reel, spin: -1.45 }, guard, Math.min(1, f.t / 18));
    case "ko": return { ...reel, spin: f.y > 0 || f.vy > 0 ? -Math.min(1.45, 0.3 + f.t * 0.06) : -1.45 };
    case "attack": break;
  }
  const move = currentMove(f);
  if (!move) return base;
  const wind = shift(base, { hip: plus(base.hip, -5, 4), chest: plus(base.chest, -13, 5), head: plus(base.head, -15, 5), handF: [-6, -tall * 0.62], handB: [-wide, -tall * 0.55], tilt: -0.12 });
  if (f.y > 0) wind.footB = [-wide * 0.2, -tall * 0.16];
  let hit = shift(base, { hip: plus(base.hip, 5, 3), chest: plus(base.chest, 14, 4), head: plus(base.head, 20, 5), handB: [-wide - 4, -tall * 0.45], footF: [wide * 0.95, 0], footB: [-wide, 0], tilt: 0.12 });
  const box = move.box;
  const end: Point = box ? [box.x + box.w - 10, -(box.y + box.h / 2)] : [wide + 30, -(move.shot?.y ?? tall * 0.6)];
  if (move.counter) {
    const bristle = Math.sin(time * 34) * 1.5;
    return shift(guard, { chest: plus(guard.chest, bristle, 5), head: plus(guard.head, bristle, 9), handF: [wide + 6, -tall * 0.35], handB: [-wide * 0.6, -tall * 0.25] });
  }
  if (move.limb === "fist") hit.handF = end;
  else if (move.limb === "foot") {
    const flurry = (move.hits ?? 1) > 1 && Math.floor((f.t - move.startup) / (move.active / move.hits!)) % 2 === 1;
    hit = shift(hit, { chest: plus(base.chest, -10, 3), head: plus(base.head, -12, 3), tilt: -0.2, handF: [wide * 0.9, -tall * 0.48], footF: end, footB: f.y > 0 ? [-wide * 0.1, -tall * 0.2] : [-4, 0] });
    if (flurry) hit.footF = [end[0] - 10, end[1] - 26];
    if (f.y > 0) hit.footF = [end[0] - 6, -8];
  } else if (move.limb === "head") {
    const lead: Point = box ? [end[0] - 24, Math.max(end[1], -tall * 0.78)] : [wide + 6, -tall * 0.7];
    hit = shift(hit, { chest: [lead[0] * 0.42, base.chest[1] + 10], head: lead, tilt: box ? 0.35 : -0.1, handF: [6, -tall * 0.42], handB: [-wide, -tall * 0.62] });
  } else {
    hit = shift(hit, { hip: [6, -tall * 0.35], chest: [22, -tall * 0.55], head: [22, -tall * 0.8], handF: [wide + 18, -tall * 0.5], handB: [-wide - 12, -tall * 0.6], footF: [wide, -tall * 0.1], footB: [-wide, -tall * 0.08] });
  }
  if ((move.hits ?? 1) > 1 && move.limb === "fist" && Math.floor((f.t - move.startup) / (move.active / move.hits!)) % 2 === 1) {
    hit.handB = [end[0] - 8, end[1] - 22];
    hit.handF = [wide * 0.4, -tall * 0.62];
  }
  if (f.t < move.startup) {
    const t = f.t / move.startup;
    return t < 0.6 ? blend(base, wind, Math.min(1, t / 0.45)) : blend(wind, hit, ((t - 0.6) / 0.4) ** 2);
  }
  if (f.t < move.startup + move.active) return hit;
  return blend(hit, base, Math.min(1, (f.t - move.startup - move.active) / move.recovery) ** 1.4);
}

/** Một cục bột: thân có viền sẫm, nửa dưới tối hơn và một vệt bóng ở trên. */
function blob(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, edge: string, turn = 0, gloss = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  const shade = ctx.createRadialGradient(-rx * 0.3, -ry * 0.45, Math.min(rx, ry) * 0.2, 0, 0, Math.max(rx, ry) * 1.15);
  shade.addColorStop(0, "#ffffff30");
  shade.addColorStop(0.55, "#ffffff00");
  shade.addColorStop(1, "#1a00305c");
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = edge;
  ctx.stroke();
  if (gloss && rx > 5) {
    ctx.beginPath();
    ctx.ellipse(-rx * 0.32, -ry * 0.55, rx * 0.3, ry * 0.14, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff70";
    ctx.fill();
  }
  ctx.restore();
}
/** Dây bột lăn tay; kéo càng xa thì càng mảnh. */
function roll(ctx: Ctx, from: Point, to: Point, width: number, color: string, edge: string, bend = 0) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const thick = width * Math.max(0.55, Math.min(1.08, 1.2 - length / 260));
  const middle: Point = [(from[0] + to[0]) / 2 - (to[1] - from[1]) * bend, (from[1] + to[1]) / 2 + (to[0] - from[0]) * bend];
  ctx.lineCap = "round";
  for (const [size, paint, dy] of [[thick + 5, edge, 0], [thick, color, 0], [thick * 0.22, "#ffffff55", -thick * 0.24]] as const) {
    ctx.beginPath();
    ctx.moveTo(from[0], from[1] + dy);
    ctx.quadraticCurveTo(middle[0], middle[1] + dy, to[0], to[1] + dy);
    ctx.lineWidth = size;
    ctx.strokeStyle = paint;
    ctx.stroke();
  }
}
function shape(ctx: Ctx, points: readonly Point[], color: string, edge: string) {
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.lineJoin = "round";
  ctx.strokeStyle = edge;
  ctx.stroke();
}
function eye(ctx: Ctx, x: number, y: number, r: number, mood: "open" | "hurt", edge: string) {
  if (mood === "hurt") {
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.strokeStyle = edge;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y - r * 0.8); ctx.lineTo(x + r * 0.8, y + r * 0.8);
    ctx.moveTo(x + r * 0.8, y - r * 0.8); ctx.lineTo(x - r * 0.8, y + r * 0.8);
    ctx.stroke();
    return;
  }
  blob(ctx, x, y, r, r, "#fffdf5", edge, 0, false);
  ctx.beginPath();
  ctx.arc(x + r * 0.3, y, r * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = "#1c1420";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.45, y - r * 0.25, r * 0.17, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
}
function brow(ctx: Ctx, x: number, y: number, size: number, edge: string) {
  ctx.beginPath();
  ctx.moveTo(x - size, y - size * 0.55);
  ctx.lineTo(x + size, y + size * 0.3);
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.strokeStyle = edge;
  ctx.stroke();
}
/** Cục bột xoắn trôn ốc, nét đặc trưng của tò he. */
function curl(ctx: Ctx, x: number, y: number, r: number, color: string, edge: string) {
  blob(ctx, x, y, r, r, color, edge, 0, false);
  ctx.beginPath();
  for (let a = 0; a < 9; a += 0.4) ctx.lineTo(x + Math.cos(a) * r * 0.085 * a, y + Math.sin(a) * r * 0.085 * a);
  ctx.lineWidth = Math.max(1.4, r * 0.16);
  ctx.strokeStyle = edge;
  ctx.stroke();
}

type Head = (ctx: Ctx, s: Skin, mood: "open" | "hurt", yell: boolean, time: number) => void;
const mouth = (ctx: Ctx, x: number, y: number, rx: number, ry: number, edge: string) => {
  blob(ctx, x, y, rx, ry, "#8d1f2c", edge, 0, false);
  ctx.beginPath(); ctx.ellipse(x, y + ry * 0.45, rx * 0.6, ry * 0.4, 0, 0, Math.PI * 2); ctx.fillStyle = "#ff8b8b"; ctx.fill();
};
const HEADS: Record<FighterId, Head> = {
  trau(ctx, s, mood, yell) {
    const horn = (dx: number, tone: string) => {
      ctx.beginPath();
      ctx.moveTo(dx - 6, -17);
      ctx.bezierCurveTo(dx - 40, -24, dx - 44, -62, dx - 8, -66);
      ctx.bezierCurveTo(dx - 26, -54, dx - 22, -34, dx + 8, -30);
      ctx.closePath();
      ctx.fillStyle = tone; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = s.dark; ctx.stroke();
    };
    horn(20, "#d6c49a");
    blob(ctx, -23, -10, 14, 7, s.main, s.dark, -0.35);
    blob(ctx, 0, 0, 28, 25, s.main, s.dark);
    horn(-2, "#fff1cc");
    blob(ctx, 19, 12, 20, 15, s.belly, s.dark, 0.1);
    for (const x of [16, 28]) { ctx.beginPath(); ctx.ellipse(x, 8, 2.6, 3.4, 0.3, 0, Math.PI * 2); ctx.fillStyle = s.dark; ctx.fill(); }
    ctx.beginPath(); ctx.arc(24, 15, 7, 0.1, 2.9); ctx.lineWidth = 3.4; ctx.strokeStyle = "#ffcf3f"; ctx.stroke();
    if (yell) mouth(ctx, 18, 22, 9, 5, s.dark);
    eye(ctx, 9, -8, 7, mood, s.dark);
    if (mood === "open") brow(ctx, 9, -16, 8, s.dark);
    curl(ctx, -6, -21, 8, s.trim, s.dark);
  },
  ga(ctx, s, mood, yell) {
    for (const [x, y, r] of [[-15, -20, 8], [-5, -28, 10], [8, -26, 9]] as const) blob(ctx, x, y, r, r * 1.15, "#ff5a4d", s.dark);
    blob(ctx, 0, 0, 22, 21, s.main, s.dark);
    shape(ctx, yell ? [[15, -9], [41, -11], [18, 1]] : [[15, -8], [42, 1], [16, 5]], "#ffc93c", s.dark);
    if (yell) shape(ctx, [[15, 3], [35, 12], [13, 11]], "#f0a51f", s.dark);
    blob(ctx, 15, 17, 6, 10, "#ff5a4d", s.dark, 0.1);
    eye(ctx, 7, -5, 7, mood, s.dark);
    if (mood === "open") brow(ctx, 8, -13, 7, s.dark);
    curl(ctx, -11, 6, 7, s.trim, s.dark);
  },
  rong(ctx, s, mood, yell, time) {
    for (const [x, y, r] of [[-22, -12, 12], [-25, 4, 11], [-19, 18, 10], [-9, -23, 10]] as const) curl(ctx, x, y, r, s.trim, s.dark);
    roll(ctx, [-9, -30], [2, -43], 5, "#ffd24a", s.dark);
    roll(ctx, [-3, -17], [-32, -50], 7, "#ffd24a", s.dark, 0.22);
    blob(ctx, 0, 0, 23, 20, s.main, s.dark);
    if (yell) blob(ctx, 23, 15, 15, 6, s.main, s.dark, 0.3, false);
    blob(ctx, 25, 2, 20, 11, s.main, s.dark, yell ? -0.18 : 0.05);
    blob(ctx, 41, -4, 7, 6, s.trim, s.dark);
    if (yell) mouth(ctx, 24, 12, 11, 4.5, s.dark);
    else for (const x of [20, 30]) shape(ctx, [[x, 10], [x + 6, 10], [x + 3, 17]], "#fff", s.dark);
    const wave = Math.sin(time * 5) * 5;
    ctx.beginPath(); ctx.moveTo(38, 4); ctx.bezierCurveTo(56, 6, 50, 24 + wave, 66, 20 + wave); ctx.lineWidth = 3; ctx.strokeStyle = "#ffd24a"; ctx.stroke();
    eye(ctx, 8, -9, 7.5, mood, s.dark);
    if (mood === "open") brow(ctx, 9, -18, 8, s.dark);
  },
  coc(ctx, s, mood, yell) {
    blob(ctx, -9, -17, 13, 13, s.main, s.dark);
    blob(ctx, 0, 0, 33, 21, s.main, s.dark);
    blob(ctx, 16, -18, 13, 13, s.main, s.dark);
    for (const [x, y] of [[-20, -3], [-13, 7], [-24, 7]] as const) blob(ctx, x, y, 3.6, 3.2, s.trim, s.dark, 0, false);
    if (yell) mouth(ctx, 13, 9, 17, 7, s.dark);
    else { ctx.beginPath(); ctx.moveTo(-8, 7); ctx.quadraticCurveTo(14, 17, 31, 3); ctx.lineWidth = 3.4; ctx.strokeStyle = s.dark; ctx.stroke(); }
    eye(ctx, -8, -19, 8, mood, s.dark);
    eye(ctx, 18, -20, 8.5, mood, s.dark);
    if (mood === "open") brow(ctx, 18, -29, 9, s.dark);
  },
  meo(ctx, s, mood, yell) {
    shape(ctx, [[-20, -10], [-19, -37], [-2, -20]], s.trim, s.dark);
    shape(ctx, [[3, -20], [17, -38], [21, -10]], s.main, s.dark);
    shape(ctx, [[9, -20], [16, -30], [17, -15]], "#ff9d9d", s.dark);
    blob(ctx, 0, 0, 26, 22, s.main, s.dark);
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 24, 20, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = s.trim; ctx.beginPath(); ctx.ellipse(-15, -10, 15, 17, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = "#b85c14"; for (const x of [-3, 4, 11]) { ctx.beginPath(); ctx.moveTo(x, -23); ctx.lineTo(x + 1, -12); ctx.stroke(); }
    ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = s.dark;
    for (const dy of [-1, 4, 9]) { ctx.beginPath(); ctx.moveTo(18, 5 + dy * 0.4); ctx.lineTo(39, 1 + dy); ctx.stroke(); }
    if (yell) mouth(ctx, 13, 13, 8, 6, s.dark);
    else { ctx.beginPath(); ctx.arc(9, 9, 5, 0.1, 2.6); ctx.arc(19, 9, 5, 0.5, 3); ctx.lineWidth = 2.6; ctx.stroke(); }
    blob(ctx, 14, 5, 4.5, 3.4, "#ff7a8a", s.dark, 0, false);
    eye(ctx, 1, -4, 6.5, mood, s.dark);
    eye(ctx, 18, -5, 6, mood, s.dark);
    if (mood === "open") brow(ctx, 17, -13, 6, s.dark);
  },
  tom(ctx, s, mood, yell, time) {
    ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.strokeStyle = s.dark;
    for (const [lift, phase] of [[0, 0], [14, 1.4]] as const) {
      const sway = Math.sin(time * 3 + phase) * 7;
      ctx.beginPath(); ctx.moveTo(14, -10); ctx.bezierCurveTo(40, -52 - lift, -8, -74 - lift + sway, -46 - lift, -50 + sway); ctx.stroke();
    }
    // Chủy răng cưa cong lên phía trước trán.
    shape(ctx, [[-14, -14], [-6, -25], [0, -19], [8, -29], [13, -22], [21, -32], [25, -25], [45, -36], [22, -10]], s.hand, s.dark);
    blob(ctx, 0, 0, 27, 18, s.main, s.dark, 0.12);
    ctx.lineWidth = 2.4; ctx.strokeStyle = s.dark; ctx.beginPath(); ctx.arc(-24, 0, 24, -0.6, 0.7); ctx.stroke();
    if (yell) mouth(ctx, 17, 11, 7, 5, s.dark);
    for (const dx of [0, 6, 12]) { ctx.beginPath(); ctx.moveTo(12 + dx, 12 - dx * 0.4); ctx.quadraticCurveTo(24 + dx, 16, 19 + dx, 27 - dx * 0.4); ctx.lineWidth = 3; ctx.stroke(); }
    // Mắt lồi trên cuống.
    roll(ctx, [12, -4], [24, -9], 6, s.main, s.dark);
    eye(ctx, 25, -10, 8.5, mood, s.dark);
  },
};

function tail(ctx: Ctx, id: FighterId, s: Skin, hip: Point, time: number) {
  const sway = Math.sin(time * 3.2) * 5;
  const [x, y] = hip;
  if (id === "trau") { roll(ctx, [x - 28, y], [x - 52, y + 26 + sway], 6, s.main, s.dark, -0.3); blob(ctx, x - 53, y + 31 + sway, 7, 10, s.dark, s.dark, 0.3); }
  else if (id === "ga") {
    for (const [index, color] of ["#1f8f6b", "#ffb73a", "#2a6fb8", "#e2432c", "#1f8f6b"].entries()) roll(ctx, [x - 15, y - 2], [x - 46 - (index % 2) * 9 + sway * 0.4, y - 44 + index * 14], 12, color, s.dark, 0.34);
  } else if (id === "rong") {
    roll(ctx, [x - 14, y + 6], [x - 48, y - 2], 17, s.main, s.dark, -0.4);
    roll(ctx, [x - 48, y - 2], [x - 40, y - 42 + sway], 12, s.main, s.dark, -0.35);
    curl(ctx, x - 38, y - 48 + sway, 11, s.trim, s.dark);
  } else if (id === "meo") {
    roll(ctx, [x - 14, y + 4], [x - 44, y - 16], 11, s.main, s.dark, -0.4);
    roll(ctx, [x - 44, y - 16], [x - 36 + sway, y - 56], 11, s.trim, s.dark, 0.3);
  } else if (id === "tom") {
    for (let index = 0; index < 5; index += 1) blob(ctx, x - 13 - index * 9, y + 8 + Math.sin(index * 0.75) * 10, 14 - index * 1.4, 16 - index * 1.8, index % 2 ? s.belly : s.main, s.dark, 0.4 + index * 0.2);
    for (const turn of [-0.5, 0.1, 0.7]) blob(ctx, x - 60, y + 4 + turn * 14 + sway * 0.4, 13, 6, s.trim, s.dark, turn + Math.PI);
  }
}

/** `still` dùng cho ảnh nhân vật ở màn chọn. */
export function drawFigure(ctx: Ctx, f: Fighter, time: number, options: { flash?: boolean; squash?: number; second?: boolean } = {}) {
  const { id } = f.def;
  const skin = SKINS[id];
  const pose = poseOf(f, time + f.side * 1.7);
  const { height: tall } = f.def;
  const squash = options.squash ?? 0;
  const lying = Math.min(1, Math.max(0, (Math.abs(pose.spin) - 0.6) / 0.85));
  const mood = ["hurt", "stagger", "down", "ko"].includes(f.state) ? "hurt" as const : "open" as const;
  const move = currentMove(f);
  const yell = mood === "hurt" || Boolean(move && f.t >= move.startup * 0.6 && f.t < move.startup + move.active + 6);

  ctx.save();
  ctx.translate(f.x, -f.y);
  ctx.scale(f.facing * (1 + squash), 1 - squash);
  if (pose.spin) { ctx.translate(-tall * 0.34 * lying * -1, -skin.body * 0.75 * lying); ctx.rotate(pose.spin); }

  // Que tre cắm sau lưng.
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(pose.chest[0] - 6, pose.chest[1]); ctx.lineTo(-skin.body * 0.9, -1);
  ctx.lineWidth = 8; ctx.strokeStyle = "#7a5524"; ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = "#e6c078"; ctx.stroke();

  tail(ctx, id, skin, pose.hip, time);
  const shoulderB: Point = [pose.chest[0] - skin.body * 0.35, pose.chest[1] - 6];
  const shoulderF: Point = [pose.chest[0] + skin.body * 0.3, pose.chest[1] - 6];
  const foot = (point: Point) => blob(ctx, point[0] + 5, point[1] - 6, skin.leg * 0.95 + 3, 7.5, skin.foot, skin.dark);
  const hand = (point: Point, near: boolean) => {
    if (id === "tom") {
      const r = near ? 17 : 14;
      blob(ctx, point[0] - 2, point[1], r, r * 0.72, skin.hand, skin.dark);
      shape(ctx, [[point[0] + 2, point[1] - r * 0.66], [point[0] + r * 1.45, point[1] - 7], [point[0] + 7, point[1] - 1]], skin.trim, skin.dark);
      shape(ctx, [[point[0] + 7, point[1] + 1], [point[0] + r * 1.4, point[1] + 5], [point[0] + 3, point[1] + r * 0.62]], skin.hand, skin.dark);
    } else {
      const r = skin.arm * (near ? 0.86 : 0.76);
      blob(ctx, point[0], point[1], r, r * 0.95, skin.hand, skin.dark);
      if (id === "meo" || id === "rong") for (const dy of [-6, 0, 6]) shape(ctx, [[point[0] + r * 0.7, point[1] + dy - 2.5], [point[0] + r * 0.7 + 9, point[1] + dy], [point[0] + r * 0.7, point[1] + dy + 2.5]], "#fffbe8", skin.dark);
    }
  };

  roll(ctx, shoulderB, pose.handB, skin.arm * 0.9, skin.main, skin.dark, 0.18);
  hand(pose.handB, false);
  roll(ctx, [pose.hip[0] - skin.body * 0.35, pose.hip[1]], [pose.footB[0], pose.footB[1] - 8], skin.leg, skin.foot, skin.dark, -0.1);
  foot(pose.footB);
  roll(ctx, [pose.hip[0] + skin.body * 0.3, pose.hip[1]], [pose.footF[0], pose.footF[1] - 8], skin.leg, skin.foot, skin.dark, -0.12);
  foot(pose.footF);

  const middle: Point = [(pose.hip[0] + pose.chest[0]) / 2, (pose.hip[1] + pose.chest[1]) / 2];
  const lean = Math.atan2(pose.chest[0] - pose.hip[0], pose.hip[1] - pose.chest[1]);
  blob(ctx, middle[0], middle[1], skin.body, tall * 0.25, skin.main, skin.dark, lean);
  blob(ctx, middle[0] + skin.body * 0.3, middle[1] + 2, skin.body * 0.55, tall * 0.18, skin.belly, skin.dark, lean, false);
  // Đai lưng bằng hai sợi bột xoắn; bên thứ hai có đai xanh để không lẫn khi trùng đấu sĩ.
  const sash = options.second ? "#3f8cff" : "#ffd34a";
  for (let index = -3; index <= 3; index += 1) blob(ctx, middle[0] + index * skin.body * 0.28, middle[1] + tall * 0.13 - Math.abs(index) * 1.6, skin.body * 0.19, 5.6, index % 2 ? sash : skin.trim, skin.dark, 0.6, false);

  ctx.save();
  ctx.translate(pose.head[0], pose.head[1]);
  ctx.rotate(pose.tilt);
  HEADS[id](ctx, skin, mood, yell, time);
  ctx.restore();

  if (id === "coc" && f.move === "light" && move?.limb === "fist") {
    // Cóc đánh nhẹ bằng lưỡi chứ không bằng tay.
    roll(ctx, [pose.head[0] + 16, pose.head[1] + 10], pose.handF, 9, "#ff6b7d", skin.dark);
    blob(ctx, pose.handF[0], pose.handF[1], 9, 9, "#ff6b7d", skin.dark);
    roll(ctx, shoulderF, [skin.body + 4, -tall * 0.45], skin.arm, skin.main, skin.dark, 0.16);
    hand([skin.body + 4, -tall * 0.45], true);
  } else {
    roll(ctx, shoulderF, pose.handF, skin.arm, skin.main, skin.dark, pose.handF[0] > skin.body + 25 ? 0 : 0.2);
    hand(pose.handF, true);
  }
  if (move?.counter && f.t >= move.startup && f.t < move.startup + move.active) {
    ctx.lineWidth = 4; ctx.strokeStyle = "#ffcf4d"; ctx.lineCap = "round";
    for (let a = -2.8; a < 0.1; a += 0.35) {
      const r = 64 + Math.sin(time * 40 + a * 9) * 5;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, -tall * 0.4 + Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (r + 15), -tall * 0.4 + Math.sin(a) * (r + 15)); ctx.stroke();
    }
  }
  ctx.restore();
}
