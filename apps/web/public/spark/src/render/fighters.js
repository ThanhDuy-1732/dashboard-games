// Painting a fighter from its pose: a two-bone skeleton dressed in tapered, three-tone limbs, a
// shaped torso, a face and each fighter's own clothes (Volta's open jacket, scarf and big gloves;
// Morrah's hood, shoulder guards, robe and oar). Nothing is an image file; every shape is drawn
// here from the pose angles.
import { poseOf } from './poses.js';
import { movePhase } from '../fighter.js';

const INK = '#1a0f1c';
const RAD = Math.PI / 180;
const OUTLINE = 3;

function shade(hex, amount) {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * amount)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

/** The end of a segment of `length` from `from` at `angle` (degrees from down, + toward facing). */
function reachOut(from, length, angle, facing) {
  return { x: from.x + Math.sin(angle * RAD) * length * facing, y: from.y + Math.cos(angle * RAD) * length };
}

/** Joint positions of a fighter in a pose, with the feet at (0, 0) facing `facing`. */
export function skeleton(def, pose, facing) {
  const h = def.height;
  const thigh = h * 0.26;
  const shin = h * 0.26;
  const torso = h * 0.3;
  const upper = h * 0.18;
  const fore = h * 0.17;
  const hip = { x: 0, y: -(thigh + shin) * 0.97 - pose.drop + 12 };
  const lean = pose.lean * RAD;
  const chest = { x: hip.x + Math.sin(lean) * torso * facing, y: hip.y - Math.cos(lean) * torso };
  const neck = { x: chest.x + Math.sin(lean) * 8 * facing, y: chest.y - 8 };
  const head = { x: neck.x + Math.sin(lean) * h * 0.085 * facing, y: neck.y - h * 0.082 };
  const shoulderF = { x: chest.x + h * 0.055 * facing, y: chest.y + 9 };
  const shoulderB = { x: chest.x - h * 0.06 * facing, y: chest.y + 8 };
  const hipF = { x: hip.x + 7 * facing, y: hip.y };
  const hipB = { x: hip.x - 7 * facing, y: hip.y };
  const elbowF = reachOut(shoulderF, upper, pose.armF[0], facing);
  const handF = reachOut(elbowF, fore, pose.armF[1], facing);
  const elbowB = reachOut(shoulderB, upper, pose.armB[0], facing);
  const handB = reachOut(elbowB, fore, pose.armB[1], facing);
  const kneeF = reachOut(hipF, thigh, pose.legF[0], facing);
  const footF = reachOut(kneeF, shin, pose.legF[1], facing);
  const kneeB = reachOut(hipB, thigh, pose.legB[0], facing);
  const footB = reachOut(kneeB, shin, pose.legB[1], facing);
  return { hip, chest, neck, head, shoulderF, shoulderB, hipF, hipB, elbowF, handF, elbowB, handB, kneeF, footF, kneeB, footB, headRadius: h * 0.1 };
}

/** One tapered segment, rounded at both ends. */
function capsule(ctx, a, ra, b, rb) {
  const t = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.beginPath();
  ctx.arc(a.x, a.y, ra, t + Math.PI / 2, t + Math.PI * 1.5);
  ctx.arc(b.x, b.y, rb, t - Math.PI / 2, t + Math.PI / 2);
  ctx.closePath();
}

/** Lit from above by the lanterns: a light, a base and a shadow band across from `a` to `b`. */
function tones(ctx, x0, y0, x1, y1, color, dim = 1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, shade(color, 1.22 * dim));
  g.addColorStop(0.27, shade(color, 1.22 * dim));
  g.addColorStop(0.31, shade(color, dim));
  g.addColorStop(0.62, shade(color, dim));
  g.addColorStop(0.67, shade(color, 0.66 * dim));
  g.addColorStop(1, shade(color, 0.66 * dim));
  return g;
}

/** A chain of tapered segments [{ x, y }...] with a radius at each joint; all the ink goes down first. */
function limb(ctx, points, radii, color, dim = 1) {
  ctx.fillStyle = INK;
  for (let i = 1; i < points.length; i += 1) {
    capsule(ctx, points[i - 1], radii[i - 1] + OUTLINE, points[i], radii[i] + OUTLINE);
    ctx.fill();
  }
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    let nx = b.y - a.y;
    let ny = a.x - b.x;
    const len = Math.hypot(nx, ny) || 1;
    if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; }
    const r = Math.max(radii[i - 1], radii[i]);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    capsule(ctx, a, radii[i - 1], b, radii[i]);
    ctx.fillStyle = tones(ctx, mx + (nx / len) * r, my + (ny / len) * r, mx - (nx / len) * r, my - (ny / len) * r, color, dim);
    ctx.fill();
  }
}

function ball(ctx, x, y, r, color, dim = 1) {
  ctx.beginPath();
  ctx.arc(x, y, r + OUTLINE, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = tones(ctx, x - r * 0.4, y - r, x + r * 0.4, y + r, color, dim);
  ctx.fill();
}

/** Fill the current path and ink its edge. */
function inked(ctx, fill, width = OUTLINE) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = width * 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
}

const midpoint = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** The torso's own axes: at(up, out) is `up` of the way from hip to chest and `out` px toward the facing side. */
function torsoFrame(s, facing) {
  const dx = s.chest.x - s.hip.x;
  const dy = s.chest.y - s.hip.y;
  const len = Math.hypot(dx, dy) || 1;
  const out = { x: (-dy / len) * facing, y: (dx / len) * facing };
  return (up, side) => ({ x: s.hip.x + dx * up + out.x * side, y: s.hip.y + dy * up + out.y * side });
}

function path(ctx, points) {
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

function drawTorso(ctx, fighter, s, morrah) {
  const c = fighter.def.colors;
  const at = torsoFrame(s, fighter.facing);
  const chest = morrah ? 27 : 20;
  const waist = morrah ? 21 : 13;
  const outline = () => {
    const [b0, b1, b2, b3] = [at(-0.12, -waist), at(0.55, -chest * 1.05), at(1.08, -chest), at(1.16, -chest * 0.3)];
    const [f3, f2, f1, f0] = [at(1.16, chest * 0.3), at(1.06, chest), at(0.6, chest * 1.12), at(-0.12, waist)];
    ctx.beginPath();
    ctx.moveTo(b0.x, b0.y);
    ctx.quadraticCurveTo(b1.x, b1.y, b2.x, b2.y);
    ctx.quadraticCurveTo(b3.x, b3.y, f3.x, f3.y);
    ctx.lineTo(f2.x, f2.y);
    ctx.quadraticCurveTo(f1.x, f1.y, f0.x, f0.y);
    ctx.closePath();
  };
  const lit = at(0.9, chest);
  const dark = at(0.2, -chest);
  outline();
  inked(ctx, tones(ctx, lit.x, lit.y, dark.x, dark.y, c.main));
  ctx.save();
  outline();
  ctx.clip();
  if (morrah) {
    // A crossed robe front with a pale hem, and a band of waves.
    path(ctx, [at(1.2, chest * 0.55), at(0.15, -waist * 0.2), at(0.02, -waist * 0.2), at(1.2, chest * 0.1)]);
    ctx.fillStyle = c.glow;
    ctx.fill();
    path(ctx, [at(1.2, -chest * 0.35), at(0.62, chest * 0.2), at(1.2, chest * 0.2)]);
    ctx.fillStyle = c.skin;
    ctx.fill();
  } else {
    // The jacket hangs open over a dark vest; a lightning bolt sits on the chest.
    path(ctx, [at(1.2, chest * 0.15), at(-0.2, waist * 0.1), at(-0.2, waist * 1.4), at(1.2, chest * 1.4)]);
    ctx.fillStyle = shade(c.dark, 1.25);
    ctx.fill();
    path(ctx, [at(0.98, chest * 0.78), at(0.58, chest * 0.36), at(0.6, chest * 0.62), at(0.28, chest * 0.4), at(0.7, chest * 0.98), at(0.68, chest * 0.7)]);
    ctx.fillStyle = c.glow;
    ctx.fill();
  }
  ctx.restore();
  // Belt with a buckle, and loose ends that swing with the walk.
  const swing = Math.sin(fighter.age * 0.12) * 3 - fighter.vx * 1.5;
  const knot = at(0, waist * 0.75);
  limb(ctx, [knot, { x: knot.x + swing - 3, y: knot.y + 17 }, { x: knot.x + swing * 2 - 5, y: knot.y + 31 }], [4, 4, 5], c.trim);
  limb(ctx, [at(0, -waist * 0.85), at(0, waist * 0.85)], [5.5, 5.5], c.trim);
  ball(ctx, knot.x, knot.y, 5, c.glow);
}

/** Robe skirts from the waist, split over both thighs. */
function drawSkirt(ctx, s, from, knee, color, dim) {
  const mid = midpoint(from, knee, 0.86);
  const side = knee.x >= from.x ? 1 : -1;
  path(ctx, [{ x: s.hip.x - 23, y: s.hip.y - 6 }, { x: s.hip.x + 23, y: s.hip.y - 6 }, { x: mid.x + 17 + side * 4, y: mid.y + 6 }, { x: mid.x, y: mid.y + 13 }, { x: mid.x - 17 + side * 4, y: mid.y + 6 }]);
  inked(ctx, tones(ctx, s.hip.x + 20, s.hip.y - 10, s.hip.x - 16, mid.y + 10, color, dim));
}

function drawShoe(ctx, foot, facing, color, sole, dim, size) {
  ctx.beginPath();
  ctx.moveTo(foot.x - facing * size * 0.62, foot.y - size * 0.55);
  ctx.quadraticCurveTo(foot.x + facing * size * 0.5, foot.y - size * 0.85, foot.x + facing * size * 1.45, foot.y + size * 0.12);
  ctx.quadraticCurveTo(foot.x + facing * size * 1.6, foot.y + size * 0.55, foot.x + facing * size * 1.2, foot.y + size * 0.55);
  ctx.lineTo(foot.x - facing * size * 0.7, foot.y + size * 0.55);
  ctx.closePath();
  inked(ctx, tones(ctx, foot.x, foot.y - size, foot.x, foot.y + size * 0.7, color, dim));
  ctx.beginPath();
  ctx.moveTo(foot.x - facing * size * 0.6, foot.y + size * 0.42);
  ctx.lineTo(foot.x + facing * size * 1.25, foot.y + size * 0.42);
  ctx.strokeStyle = shade(sole, dim);
  ctx.lineWidth = size * 0.32;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** A closed fist: the ball of the hand with finger creases on the leading side. */
function drawFist(ctx, elbow, hand, r, color, dim = 1) {
  const len = Math.hypot(hand.x - elbow.x, hand.y - elbow.y) || 1;
  const d = { x: (hand.x - elbow.x) / len, y: (hand.y - elbow.y) / len };
  ball(ctx, hand.x + d.x * 3, hand.y + d.y * 3, r, color, dim);
  ctx.strokeStyle = 'rgba(26,15,28,0.55)';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (const k of [-0.42, 0, 0.42]) {
    const x = hand.x + d.x * 3 - d.y * r * k;
    const y = hand.y + d.y * 3 + d.x * r * k;
    ctx.beginPath();
    ctx.moveTo(x + d.x * r * 0.45, y + d.y * r * 0.45);
    ctx.lineTo(x + d.x * r * 0.88, y + d.y * r * 0.88);
    ctx.stroke();
  }
}

/** Eye, brow and mouth; the face changes when the fighter strikes, is hit, or wins. */
function drawFace(ctx, fighter, h, r, eyeColor) {
  const f = fighter.facing;
  const hurt = ['hitstun', 'down', 'ko'].includes(fighter.state);
  const shout = fighter.state === 'attack' || fighter.state === 'win';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  for (const [x, w] of [[0.62, 0.17], [0.08, 0.2]]) {
    const ex = h.x + f * r * x;
    const ey = h.y - r * 0.02;
    if (hurt) {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ex - r * w, ey - 3);
      ctx.lineTo(ex + r * w, ey);
      ctx.lineTo(ex - r * w, ey + 3);
      ctx.stroke();
      continue;
    }
    ctx.beginPath();
    ctx.ellipse(ex, ey, r * w, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fillStyle = eyeColor;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ex + f * r * 0.06, ey + 1, r * 0.09, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ex - f * r * 0.26, ey - r * (x > 0.3 ? 0.3 : 0.42));
    ctx.lineTo(ex + f * r * 0.2, ey - r * (x > 0.3 ? 0.42 : 0.26));
    ctx.stroke();
  }
  const mx = h.x + f * r * 0.42;
  const my = h.y + r * 0.52;
  ctx.beginPath();
  if (shout || hurt) {
    ctx.ellipse(mx, my, r * 0.24, r * (hurt ? 0.14 : 0.2), 0, 0, Math.PI * 2);
    ctx.fillStyle = '#5a1522';
    ctx.fill();
    ctx.fillStyle = '#fff4e4';
    ctx.fillRect(mx - r * 0.15, my - r * 0.17, r * 0.3, r * 0.1);
  } else {
    ctx.moveTo(mx - r * 0.2, my);
    ctx.quadraticCurveTo(mx, my + r * 0.12, mx + r * 0.24, my - r * 0.06);
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
}

function drawVoltaScarf(ctx, fighter, s) {
  const wave = fighter.age * 0.25;
  const f = fighter.facing;
  for (const [lift, long, dim] of [[9, 0.82, 0.72], [0, 1, 1]]) {
    const points = [{ x: s.neck.x, y: s.neck.y + 2 }];
    for (let i = 1; i <= 5; i += 1) {
      points.push({
        x: s.neck.x - f * (i * 17 + Math.abs(fighter.vx) * i * 1.2) * long,
        y: s.neck.y + 2 + lift + i * 4 + Math.sin(wave + i * 0.9 + lift) * (3 + i * 1.7),
      });
    }
    limb(ctx, points, [6, 6.5, 7, 7.5, 7, 4], fighter.def.colors.trim, dim);
  }
}

function drawVoltaHead(ctx, fighter, s) {
  const c = fighter.def.colors;
  const f = fighter.facing;
  const h = s.head;
  const r = s.headRadius;
  ball(ctx, h.x, h.y, r, c.skin);
  ball(ctx, h.x - f * r * 0.62, h.y + r * 0.12, r * 0.2, c.skin);
  drawFace(ctx, fighter, h, r, '#ffffff');
  // Windswept hair with a bright streak, then a headband across it.
  ctx.beginPath();
  ctx.moveTo(h.x + f * r * 0.95, h.y - r * 0.42);
  for (const [tx, ty, ix, iy] of [[1.25, -1.35, 0.5, -1], [0.55, -1.95, 0, -1.15], [-0.35, -2.05, -0.5, -1.05], [-1.35, -1.6, -0.85, -0.65], [-1.95, -0.75, -0.95, -0.12], [-1.7, 0.2, -0.75, 0.42]]) {
    ctx.lineTo(h.x + f * r * tx, h.y + r * ty);
    ctx.lineTo(h.x + f * r * ix, h.y + r * iy);
  }
  ctx.quadraticCurveTo(h.x - f * r * 0.35, h.y - r * 0.35, h.x + f * r * 0.95, h.y - r * 0.42);
  ctx.closePath();
  inked(ctx, tones(ctx, h.x + f * r, h.y - r * 1.9, h.x - f * r, h.y + r * 0.4, '#5b3a2c'));
  path(ctx, [{ x: h.x + f * r * 0.1, y: h.y - r * 1.05 }, { x: h.x + f * r * 0.45, y: h.y - r * 1.72 }, { x: h.x + f * r * 0.42, y: h.y - r }]);
  ctx.fillStyle = c.main;
  ctx.fill();
  limb(ctx, [{ x: h.x - f * r * 0.86, y: h.y - r * 0.36 }, { x: h.x + f * r * 0.9, y: h.y - r * 0.46 }], [3.4, 3.4], c.trim);
}

function drawMorrahHead(ctx, fighter, s) {
  const c = fighter.def.colors;
  const f = fighter.facing;
  const h = s.head;
  const r = s.headRadius;
  // The hood wraps the head and falls to a point behind the neck.
  ctx.beginPath();
  ctx.moveTo(h.x + f * r * 0.92, h.y - r * 0.72);
  ctx.quadraticCurveTo(h.x + f * r * 0.3, h.y - r * 1.75, h.x - f * r * 0.7, h.y - r * 1.25);
  ctx.quadraticCurveTo(h.x - f * r * 1.7, h.y - r * 0.5, h.x - f * r * 1.35, h.y + r * 0.8);
  ctx.quadraticCurveTo(h.x - f * r * 0.7, h.y + r * 1.55, h.x + f * r * 0.62, h.y + r * 1.22);
  ctx.closePath();
  inked(ctx, tones(ctx, h.x + f * r * 0.6, h.y - r * 1.5, h.x - f * r, h.y + r * 1.2, c.trim));
  ctx.beginPath();
  ctx.ellipse(h.x + f * r * 0.26, h.y + r * 0.08, r * 0.84, r * 0.95, 0, 0, Math.PI * 2);
  ctx.fillStyle = shade(c.trim, 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(h.x + f * r * 0.34, h.y + r * 0.14, r * 0.72, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = tones(ctx, h.x + f * r, h.y + r, h.x, h.y - r * 0.5, c.skin);
  ctx.fill();
  drawFace(ctx, fighter, { x: h.x + f * 2, y: h.y + 2 }, r * 0.88, c.glow);
  // Tide paint on the cheek and a shell clasp on the brow.
  ctx.strokeStyle = c.glow;
  ctx.lineWidth = 2.6;
  for (const k of [0, 1]) {
    ctx.beginPath();
    ctx.moveTo(h.x - f * r * 0.12, h.y + r * (0.34 + k * 0.22));
    ctx.lineTo(h.x + f * r * 0.16, h.y + r * (0.4 + k * 0.22));
    ctx.stroke();
  }
  ball(ctx, h.x + f * r * 0.62, h.y - r * 0.88, r * 0.17, c.glow);
}

function drawOar(ctx, fighter, s, pose) {
  // The oar runs through both hands: shaft behind, blade far ahead, reaching further on a poke.
  const c = fighter.def.colors;
  const angle = pose.prop * RAD;
  const dir = { x: Math.sin(angle) * fighter.facing, y: Math.cos(angle) };
  const grip = midpoint(s.handF, s.handB, 0.5);
  const slide = pose.reach ?? 0;
  const along = (d, w = 0) => ({ x: grip.x + dir.x * d - dir.y * w, y: grip.y + dir.y * d + dir.x * w });
  limb(ctx, [along(slide - 70), along(98 + slide)], [4.5, 4.5], '#b9793f');
  for (const d of [-64, -56, 84, 91]) limb(ctx, [along(d + slide, -4), along(d + slide, 4)], [2, 2], c.glow);
  const [neck, tip] = [along(92 + slide), along(156 + slide)];
  const [l1, l2, r1, r2] = [along(108 + slide, 21), along(148 + slide, 20), along(108 + slide, -21), along(148 + slide, -20)];
  ctx.beginPath();
  ctx.moveTo(neck.x, neck.y);
  ctx.bezierCurveTo(l1.x, l1.y, l2.x, l2.y, tip.x, tip.y);
  ctx.bezierCurveTo(r2.x, r2.y, r1.x, r1.y, neck.x, neck.y);
  inked(ctx, tones(ctx, along(125, 15).x, along(125, 15).y, along(125, -15).x, along(125, -15).y, c.main));
  ctx.beginPath();
  ctx.moveTo(along(104 + slide).x, along(104 + slide).y);
  ctx.lineTo(along(146 + slide).x, along(146 + slide).y);
  ctx.strokeStyle = c.glow;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (fighter.state === 'attack' && movePhase(fighter) === 'active') glowAt(ctx, tip, 30, '160,255,240');
}

function glowAt(ctx, p, r, rgb) {
  const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r);
  g.addColorStop(0, `rgba(${rgb},0.85)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
}

/** Draw `fighter` at its position. */
export function drawFighter(ctx, fighter) {
  const def = fighter.def;
  const c = def.colors;
  const { pose, lying } = poseOf(fighter);
  const facing = fighter.facing;
  const s = skeleton(def, pose, facing);
  const morrah = def.id === 'morrah';
  const back = 0.68; // the far arm and leg sit in shadow

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  if (lying > 0) {
    // Fall backwards around the feet, and slide the body down so it rests on the floor.
    ctx.translate(-facing * lying * 20, 0);
    ctx.rotate(-facing * lying * (Math.PI / 2 - 0.08));
    ctx.translate(0, -lying * 18);
  }

  const armR = morrah ? [13, 11, 9] : [10, 8.5, 7];
  const legR = morrah ? [17, 13, 10] : [13, 10.5, 9];
  const trousers = morrah ? '#54327f' : '#4a3a63';
  const shoe = morrah ? '#5a4032' : '#d8432f';
  const sole = morrah ? '#c9a36a' : '#fff2dc';
  const shoeSize = morrah ? 14 : 12.5;

  const leg = (hip, knee, foot, dim) => {
    limb(ctx, [hip, knee, foot], legR, trousers, dim);
    // Ankle wraps, then the shoe.
    limb(ctx, [midpoint(knee, foot, 0.62), midpoint(knee, foot, 0.92)], [legR[2] - 0.5, legR[2] - 1.5], morrah ? c.glow : c.main, dim);
    drawShoe(ctx, foot, facing, shoe, sole, dim, shoeSize);
  };
  const arm = (shoulder, elbow, hand, dim) => {
    limb(ctx, [shoulder, elbow, hand], armR, c.skin, dim);
    if (morrah) {
      limb(ctx, [shoulder, midpoint(shoulder, elbow, 0.8)], [14, 14.5], c.main, dim);
      limb(ctx, [midpoint(elbow, hand, 0.35), midpoint(elbow, hand, 0.8)], [10.5, 9.5], c.trim, dim);
      drawFist(ctx, elbow, hand, 10, c.skin, dim);
    } else {
      limb(ctx, [shoulder, elbow, midpoint(elbow, hand, 0.25)], [11, 10, 9.5], c.main, dim);
      limb(ctx, [midpoint(elbow, hand, 0.62), midpoint(elbow, hand, 0.8)], [8, 8.5], c.glow, dim);
      drawFist(ctx, elbow, hand, 12, c.trim, dim);
    }
  };

  if (!morrah) drawVoltaScarf(ctx, fighter, s);
  arm(s.shoulderB, s.elbowB, s.handB, back);
  leg(s.hipB, s.kneeB, s.footB, back);
  if (morrah) drawSkirt(ctx, s, s.hipB, s.kneeB, c.main, back);
  leg(s.hipF, s.kneeF, s.footF, 1);
  if (morrah) drawSkirt(ctx, s, s.hipF, s.kneeF, c.main, 1);
  limb(ctx, [s.chest, s.head], [morrah ? 11 : 8, morrah ? 10 : 7.5], c.skin, 0.8);
  drawTorso(ctx, fighter, s, morrah);
  if (morrah) {
    drawMorrahHead(ctx, fighter, s);
    drawOar(ctx, fighter, s, pose);
  } else {
    drawVoltaHead(ctx, fighter, s);
    limb(ctx, [{ x: s.neck.x - facing * 11, y: s.neck.y + 5 }, { x: s.neck.x + facing * 11, y: s.neck.y + 6 }], [6.5, 6.5], c.trim);
  }
  arm(s.shoulderF, s.elbowF, s.handF, 1);
  if (morrah) {
    // A shell guard over the near shoulder.
    ball(ctx, s.shoulderF.x, s.shoulderF.y - 1, 16, c.trim);
    ctx.strokeStyle = c.glow;
    ctx.lineWidth = 2.6;
    for (const r of [6, 11]) {
      ctx.beginPath();
      ctx.arc(s.shoulderF.x, s.shoulderF.y + 6, r, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
  } else if (fighter.state === 'attack' && ['special', 'surge', 'light'].includes(fighter.moveKey)) {
    for (const hand of [s.handF, s.handB]) glowAt(ctx, hand, 28 + Math.sin(fighter.age) * 4, '255,240,140');
  }
  ctx.restore();
  if (fighter.flash > 0) drawHitGlow(ctx, fighter, s, lying);

  if (fighter.state === 'blockstun' || fighter.guarding) drawGuard(ctx, fighter, s);
}

/** A white glow over a fighter that was just hit, strongest on the first frames. */
function drawHitGlow(ctx, fighter, s, lying) {
  if (lying > 0.3) return;
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.globalAlpha = Math.min(0.55, fighter.flash / 10);
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(s.chest.x, s.chest.y, 4, s.chest.x, s.chest.y, fighter.def.height * 0.6);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(s.chest.x - 140, s.chest.y - 140, 280, 280);
  ctx.restore();
}

function drawGuard(ctx, fighter, s) {
  const strong = fighter.state === 'blockstun';
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.beginPath();
  const cx = s.chest.x + fighter.facing * 34;
  ctx.ellipse(cx, s.chest.y + 20, 22, fighter.def.height * 0.42, 0, fighter.facing > 0 ? -Math.PI / 2 : Math.PI / 2, fighter.facing > 0 ? Math.PI / 2 : Math.PI * 1.5);
  ctx.strokeStyle = strong ? 'rgba(170,220,255,0.95)' : 'rgba(170,220,255,0.35)';
  ctx.lineWidth = strong ? 6 : 3;
  ctx.stroke();
  ctx.restore();
}

export function drawShadow(ctx, fighter, floor) {
  const height = floor - fighter.y;
  const scale = Math.max(0.4, 1 - height / 300);
  ctx.beginPath();
  ctx.ellipse(fighter.x, floor + 4, fighter.def.halfWidth * 1.6 * scale, 9 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fill();
}
