// The rowboat, its lantern and the angler; the rod that bows under strain, the line, the float and the lure.
import { boatPose, rodBase, rodTip, lineEnd, floatPos } from '../rig.js';
import { castTarget } from '../cast.js';
import { surfaceY } from '../spots.js';
import { drawFish } from './fishArt.js';

export function lanternX(state) {
  return boatPose(state).x - state.boat.facing * 56;
}

export function drawBoat(ctx, state, pal) {
  const pose = boatPose(state);
  const f = state.boat.facing;
  const dark = 1 - pal.light;
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.tilt);

  // lantern glow first, so the boat sits inside it
  const lx = -f * 56;
  if (dark > 0.2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(lx, -66, 4, lx, -66, 170);
    glow.addColorStop(0, `rgba(255,190,90,${0.55 * dark})`);
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 170, -236, 340, 340);
    ctx.restore();
  }
  // shadow on the water
  ctx.fillStyle = 'rgba(0,10,25,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 78, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // hull
  const hull = ctx.createLinearGradient(0, -14, 0, 16);
  hull.addColorStop(0, '#94603a');
  hull.addColorStop(1, '#4a2a17');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-74, -16);
  ctx.lineTo(74, -16);
  ctx.quadraticCurveTo(68, 6, 46, 15);
  ctx.lineTo(-48, 15);
  ctx.quadraticCurveTo(-70, 6, -74, -16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,20,10,0.5)';
  ctx.lineWidth = 1;
  for (const y of [-6, 4]) {
    ctx.beginPath();
    ctx.moveTo(-68, y);
    ctx.lineTo(66, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#c08a58';
  ctx.fillRect(-76, -19, 152, 5);
  ctx.fillStyle = '#2c6b6e';
  ctx.fillRect(-48, 9, 96, 4);

  // lantern on its pole
  ctx.strokeStyle = '#3a2516';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lx, -16);
  ctx.lineTo(lx, -58);
  ctx.stroke();
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(lx - 7, -78, 14, 4);
  ctx.fillStyle = `rgba(255,${200 + dark * 30},${110 + dark * 40},${0.6 + dark * 0.4})`;
  ctx.fillRect(lx - 6, -74, 12, 14);
  ctx.strokeStyle = '#2b2b2b';
  ctx.strokeRect(lx - 6, -74, 12, 14);

  drawAngler(ctx, state, f);
  ctx.restore();
}

function drawAngler(ctx, state, f) {
  ctx.save();
  ctx.scale(f, 1);
  // coat
  ctx.fillStyle = '#2f6f73';
  ctx.beginPath();
  ctx.moveTo(-22, -16);
  ctx.quadraticCurveTo(-24, -52, -6, -58);
  ctx.quadraticCurveTo(10, -58, 12, -38);
  ctx.lineTo(10, -16);
  ctx.fill();
  // arm to the rod grip
  ctx.strokeStyle = '#2a6064';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -48);
  ctx.quadraticCurveTo(12, -40, 16, -40);
  ctx.stroke();
  // scarf, head, hat
  ctx.fillStyle = '#c4473a';
  ctx.fillRect(-12, -62, 20, 6);
  ctx.fillStyle = '#e3b48c';
  ctx.beginPath();
  ctx.arc(-2, -70, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a43c';
  ctx.beginPath();
  ctx.ellipse(-2, -76, 17, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, -77);
  ctx.quadraticCurveTo(-8, -90, -1, -90);
  ctx.quadraticCurveTo(7, -90, 7, -77);
  ctx.fill();
  ctx.fillStyle = '#1b1b1b';
  ctx.beginPath();
  ctx.arc(3, -71, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The rod bows toward whatever pulls on the line.
export function drawRod(ctx, state) {
  const base = rodBase(state);
  const tip = rodTip(state);
  const end = lineEnd(state);
  const tension = state.fight ? state.fight.tension : state.mode === 'card' ? 0.4 : 0;
  let cx = (base.x + tip.x) / 2;
  let cy = (base.y + tip.y) / 2;
  if (end && tension > 0) {
    cx += (end.x - cx) * 0.08 * tension;
    cy += Math.min(40, (end.y - cy) * 0.12 * tension);
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3b2414';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y + 6);
  ctx.quadraticCurveTo(cx, cy, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#c9a26a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#888';
  ctx.beginPath();
  ctx.arc(base.x + state.boat.facing * 8, base.y + 3, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The line sags when slack, pulls straight and reddens as tension climbs.
export function drawLine(ctx, state) {
  const tip = rodTip(state);
  const end = state.mode === 'card' ? { x: tip.x, y: tip.y + 16 } : lineEnd(state);
  if (!end) return;
  const tension = state.fight ? Math.min(1, state.fight.tension) : 0;
  const dist = Math.hypot(end.x - tip.x, end.y - tip.y);
  const flying = state.cast.phase === 'flying';
  const sag = flying ? 0 : (1 - tension) * Math.min(70, dist * 0.22);
  const jitter = tension > 0.55 ? Math.sin(state.t * 70) * (tension - 0.55) * 6 : 0;
  const mx = (tip.x + end.x) / 2 + jitter;
  const my = (tip.y + end.y) / 2 + sag + jitter;
  const red = Math.max(0, (tension - 0.55) / 0.45);
  ctx.save();
  ctx.strokeStyle = `rgba(${235},${235 - red * 150},${225 - red * 160},0.9)`;
  ctx.lineWidth = 1.4 + red * 1.2;
  if (red > 0.4) { ctx.shadowColor = 'rgba(255,80,60,0.8)'; ctx.shadowBlur = 8 * red; }
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(mx, my, end.x, end.y);
  ctx.stroke();
  ctx.restore();
}

export function drawTackle(ctx, state, pal) {
  const lure = state.cast.lure;
  if (!lure || state.fight) return;
  const night = 1 - pal.light;
  if (lure.def.rig === 'float' && lure.inWater) {
    const fp = floatPos(state);
    ctx.strokeStyle = 'rgba(230,240,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fp.x, fp.y + 6);
    ctx.lineTo(lure.x, lure.y);
    ctx.stroke();
    drawWorm(ctx, lure.x, lure.y, state.t);
    drawFloat(ctx, fp.x, fp.y, lure.dip);
  } else if (lure.def.rig === 'float') {
    drawFloat(ctx, lure.x, lure.y, 0);
  } else if (lure.def.id === 'spinner') {
    drawSpinner(ctx, lure.x, lure.y, lure.spin + state.t * 2);
  } else {
    drawJig(ctx, lure.x, lure.y, night);
  }
}

function drawFloat(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(dip * 6) * 0.3);
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.ellipse(0, 4, 6, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2392f';
  ctx.beginPath();
  ctx.ellipse(0, -1, 6, 6, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-1, -14, 2, 10);
  ctx.restore();
}

function drawWorm(ctx, x, y, t) {
  ctx.strokeStyle = '#d24a5e';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const px = x + Math.sin(t * 4 + i) * 3;
    const py = y + i * 2.5;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

function drawSpinner(ctx, x, y, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e6b84a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 3 + Math.abs(Math.sin(spin)) * 5, 7, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,250,210,0.8)';
  ctx.fillRect(-1, -2, 2, 3);
  ctx.restore();
}

function drawJig(ctx, x, y, night) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 1, x, y, 26 + night * 30);
  g.addColorStop(0, `rgba(127,240,208,${0.5 + night * 0.4})`);
  g.addColorStop(1, 'rgba(127,240,208,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 60, y - 60, 120, 120);
  ctx.restore();
  ctx.fillStyle = '#bffbe9';
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();
}

// While the cast is charged: the swing meter over the angler and a ring where the lure will land.
export function drawCastAim(ctx, state) {
  if (state.cast.phase !== 'charging') return;
  const pose = boatPose(state);
  const tx = castTarget(state);
  const sy = surfaceY(tx, state.t);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,200,0.8)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(tx, sy, 22, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const x = pose.x - 70;
  const y = pose.y - 150;
  ctx.fillStyle = 'rgba(9,15,30,0.7)';
  ctx.beginPath();
  ctx.roundRect(x, y, 140, 16, 8);
  ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + 140, 0);
  g.addColorStop(0, '#7bd389');
  g.addColorStop(0.8, '#f2c14e');
  g.addColorStop(1, '#ff8a3d');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, 136 * state.cast.power, 12, 6);
  ctx.fill();
  ctx.restore();
}

// A landed fish hangs from the rod tip, dripping.
export function drawHeldFish(ctx, state) {
  if (state.mode !== 'card' || !state.card) return;
  const tip = rodTip(state);
  const rec = state.card;
  const len = Math.min(92, rec.len);
  const sway = Math.sin(state.t * 2.4) * 0.12;
  drawFish(ctx, rec.sp, tip.x + Math.sin(sway) * len * 0.5, tip.y + 16 + len * 0.5, len, {
    facing: 1, angle: Math.PI / 2 + sway, t: state.t, thrash: 0.4,
  });
}
