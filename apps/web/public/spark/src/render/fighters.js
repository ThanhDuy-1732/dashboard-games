// Painting a fighter from its pose: a two-bone skeleton drawn as thick inked limbs, a torso, a
// head and each fighter's own gear (Volta's storm scarf and charged fists, Morrah's hood and oar).
// Nothing is an image file; every shape is drawn here from the pose angles.
import { poseOf } from './poses.js';
import { movePhase } from '../fighter.js';

const INK = '#0d0a10';
const RAD = Math.PI / 180;

function shade(hex, amount) {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * amount)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

/** The end of a segment of `length` from `from` at `angle` (degrees from down, + toward facing). */
function reachOut(from, length, angle, facing) {
  return { x: from.x + Math.sin(angle * RAD) * length * facing, y: from.y + Math.cos(angle * RAD) * length };
}

function limb(ctx, points, width, color) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 6;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function blob(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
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
  const head = { x: neck.x + Math.sin(lean) * h * 0.07 * facing, y: neck.y - h * 0.075 };
  const shoulderF = { x: chest.x + 6 * facing, y: chest.y + 6 };
  const shoulderB = { x: chest.x - 6 * facing, y: chest.y + 4 };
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
  return { hip, chest, neck, head, shoulderF, shoulderB, hipF, hipB, elbowF, handF, elbowB, handB, kneeF, footF, kneeB, footB, headRadius: h * 0.078 };
}

function drawTorso(ctx, s, width, color, trim, facing) {
  const nx = s.chest.y - s.hip.y;
  const ny = -(s.chest.x - s.hip.x);
  const len = Math.hypot(nx, ny) || 1;
  const ox = (nx / len) * width;
  const oy = (ny / len) * width;
  ctx.beginPath();
  ctx.moveTo(s.hip.x + ox * 0.8, s.hip.y + oy * 0.8);
  ctx.lineTo(s.chest.x + ox, s.chest.y + oy);
  ctx.lineTo(s.chest.x - ox, s.chest.y - oy);
  ctx.lineTo(s.hip.x - ox * 0.8, s.hip.y - oy * 0.8);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
  // A belt across the hips in the trim colour.
  limb(ctx, [{ x: s.hip.x + ox * 0.85, y: s.hip.y + oy * 0.85 - 4 }, { x: s.hip.x - ox * 0.85, y: s.hip.y - oy * 0.85 - 4 }], 7, trim);
  void facing;
}

function drawVoltaGear(ctx, fighter, s, layer, tint) {
  const c = fighter.def.colors;
  const facing = fighter.facing;
  if (layer === 'back') {
    // The storm scarf streams behind, rippling with time and speed.
    const wave = fighter.age * 0.25;
    const points = [s.neck];
    for (let i = 1; i <= 5; i += 1) {
      points.push({ x: s.neck.x - facing * (i * 16 + Math.abs(fighter.vx) * i * 1.2), y: s.neck.y + 4 + i * 3 + Math.sin(wave + i * 0.9) * (3 + i * 1.6) });
    }
    limb(ctx, points, 9, tint ?? c.trim);
    return;
  }
  // Spiked hair, then fists that glow when they are charged with a hit.
  ctx.beginPath();
  const h = s.head;
  const r = s.headRadius;
  for (let i = 0; i < 5; i += 1) {
    const a = (-150 + i * 30) * RAD;
    const sx = h.x + Math.cos(a) * r * 0.9 - facing * 6;
    const sy = h.y + Math.sin(a) * r * 0.9;
    ctx.moveTo(sx - 6, sy + 4);
    ctx.lineTo(h.x + Math.cos(a) * r * 1.9 - facing * 16, h.y + Math.sin(a) * r * 1.7 - 2);
    ctx.lineTo(sx + 6, sy + 4);
  }
  ctx.fillStyle = tint ?? c.dark;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();
  // Visor band across the eyes.
  limb(ctx, [{ x: h.x - facing * 2, y: h.y - 2 }, { x: h.x + facing * r * 0.95, y: h.y - 2 }], 5, tint ?? c.trim);
  const charged = fighter.state === 'attack' && (fighter.moveKey === 'special' || fighter.moveKey === 'surge' || fighter.moveKey === 'light');
  for (const hand of [s.handF, s.handB]) {
    if (charged) {
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, 16 + Math.sin(fighter.age) * 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,240,140,0.35)';
      ctx.fill();
    }
  }
}

function drawMorrahGear(ctx, fighter, s, layer, pose, tint) {
  const c = fighter.def.colors;
  const facing = fighter.facing;
  if (layer === 'back') {
    // Hood tail hanging off the back of the head.
    limb(ctx, [s.head, { x: s.head.x - facing * 22, y: s.head.y + 22 }, { x: s.head.x - facing * 30, y: s.head.y + 52 + Math.sin(fighter.age * 0.1) * 3 }], 12, tint ?? c.trim);
    return;
  }
  if (layer === 'oar') {
    // The oar runs through both hands: shaft behind, blade far ahead, reaching further on a poke.
    const angle = pose.prop * RAD;
    const dir = { x: Math.sin(angle) * facing, y: Math.cos(angle) };
    const grip = { x: (s.handF.x + s.handB.x) / 2, y: (s.handF.y + s.handB.y) / 2 };
    const slide = pose.reach ?? 0;
    const tail = { x: grip.x - dir.x * (70 - slide), y: grip.y - dir.y * (70 - slide) };
    const neck = { x: grip.x + dir.x * (95 + slide), y: grip.y + dir.y * (95 + slide) };
    const tip = { x: grip.x + dir.x * (150 + slide), y: grip.y + dir.y * (150 + slide) };
    limb(ctx, [tail, neck], 7, tint ?? '#a8743f');
    const side = { x: -dir.y * 13, y: dir.x * 13 };
    ctx.beginPath();
    ctx.moveTo(neck.x, neck.y);
    ctx.quadraticCurveTo(neck.x + side.x * 1.4 + dir.x * 20, neck.y + side.y * 1.4 + dir.y * 20, tip.x, tip.y);
    ctx.quadraticCurveTo(neck.x - side.x * 1.4 + dir.x * 20, neck.y - side.y * 1.4 + dir.y * 20, neck.x, neck.y);
    ctx.fillStyle = tint ?? c.main;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.fill();
    ctx.stroke();
    if (fighter.state === 'attack' && movePhase(fighter) === 'active') {
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 14, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(160,255,240,0.4)';
      ctx.fill();
    }
    return;
  }
  // Hood over the head, with a band of glowing tide-paint under the eyes.
  const h = s.head;
  const r = s.headRadius;
  ctx.beginPath();
  ctx.arc(h.x - facing * 2, h.y - 2, r * 1.25, Math.PI * 0.95, Math.PI * 2.05);
  ctx.lineTo(h.x - facing * r * 1.2, h.y + r * 0.6);
  ctx.closePath();
  ctx.fillStyle = tint ?? c.trim;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();
  limb(ctx, [{ x: h.x, y: h.y + 3 }, { x: h.x + facing * r * 0.9, y: h.y + 3 }], 4, tint ?? c.glow);
}

/** Draw `fighter` at its position; `flashOn` paints it white for a hit flash. */
export function drawFighter(ctx, fighter) {
  const def = fighter.def;
  const c = def.colors;
  const { pose, lying } = poseOf(fighter);
  const facing = fighter.facing;
  const s = skeleton(def, pose, facing);
  const tint = null;
  const morrah = def.id === 'morrah';

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  if (lying > 0) {
    // Fall backwards around the feet, and slide the body down so it rests on the floor.
    ctx.translate(-facing * lying * 20, 0);
    ctx.rotate(-facing * lying * (Math.PI / 2 - 0.08));
    ctx.translate(0, -lying * 18);
  }

  const backLimb = tint ?? shade(c.main, 0.62);
  const backSkin = tint ?? shade(c.skin, 0.7);
  const legColor = tint ?? (morrah ? shade(c.trim, 0.75) : c.dark);
  const backLeg = tint ?? shade(morrah ? c.trim : c.dark, morrah ? 0.5 : 0.7);
  const limbW = morrah ? 17 : 14;

  if (morrah) drawMorrahGear(ctx, fighter, s, 'back', pose, tint);
  else drawVoltaGear(ctx, fighter, s, 'back', tint);
  limb(ctx, [s.shoulderB, s.elbowB, s.handB], limbW - 2, backLimb);
  blob(ctx, s.handB.x, s.handB.y, morrah ? 8 : 9, backSkin);
  limb(ctx, [s.hipB, s.kneeB, s.footB], limbW + 2, backLeg);
  limb(ctx, [s.footB, { x: s.footB.x + facing * 14, y: s.footB.y }], 8, tint ?? '#24202a');
  drawTorso(ctx, s, morrah ? 26 : 19, tint ?? c.main, tint ?? c.trim, facing);
  limb(ctx, [s.chest, s.neck], 10, tint ?? c.skin);
  blob(ctx, s.head.x, s.head.y, s.headRadius, tint ?? c.skin);
  limb(ctx, [s.hipF, s.kneeF, s.footF], limbW + 2, legColor);
  limb(ctx, [s.footF, { x: s.footF.x + facing * 14, y: s.footF.y }], 8, tint ?? '#2c2732');
  if (morrah) {
    drawMorrahGear(ctx, fighter, s, 'head', pose, tint);
    drawMorrahGear(ctx, fighter, s, 'oar', pose, tint);
  } else {
    drawVoltaGear(ctx, fighter, s, 'front', tint);
  }
  limb(ctx, [s.shoulderF, s.elbowF, s.handF], limbW - 1, tint ?? c.main);
  blob(ctx, s.handF.x, s.handF.y, morrah ? 9 : 10, tint ?? (morrah ? c.skin : c.trim));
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
