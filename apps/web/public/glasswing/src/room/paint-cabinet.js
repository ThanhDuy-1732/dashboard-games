// The left wall: three pressed-flower frames, the arched walnut seed cabinet with its brass LEAF·BUD·BLOOM dial band, and the binding nightshade vine.
import { ROOM, PALETTE as P, FONTS as F } from '../config.js';
import { TAU, clamp, easeOut } from '../util.js';
import { gl, grs, glow, rr, rrPath, line, plate, leaf, petal } from './paint-brush.js';
const LEAVES = [[-13, -21, -0.7], [12, -11, 2.35], [-11, 6, -0.95], [13, 18, 2.1]];
const BUDS = [[-9, -18, 0.25], [9, 12, -0.2]];
const BLOOMS = [[-13, -23, 0.92], [13, -23, 0.92], [-19, 0, 0.95], [0, -1, 1.05], [19, 0, 0.95], [-13, 23, 0.92], [13, 23, 0.92]];
/** Pressed specimens: four leaves, two rose buds or seven blossoms. */
export function paintPressedSpecimen(c, kind, cx, cy, s = 1) {
  c.save(); c.translate(cx, cy); c.scale(s, s);
  if (kind === 'leaf') for (const [x, y, a] of LEAVES) {
    c.save(); c.translate(x, y); c.rotate(a); leaf(c, 0, 0, 25, 7.6, 0, '#67965c', 'rgba(28,54,34,.75)');
    line(c, 4, 0, 10, -4.6, 'rgba(28,54,34,.5)', 0.8); line(c, 4, 0, 10, 4.6, 'rgba(28,54,34,.5)', 0.8); line(c, 10, 0, 16, -4, 'rgba(28,54,34,.5)', 0.8); line(c, 10, 0, 16, 4, 'rgba(28,54,34,.5)', 0.8);
    c.restore();
  }
  else if (kind === 'bud') for (const [x, y, a] of BUDS) {
    c.save(); c.translate(x, y); c.rotate(a); c.scale(1.05, 1.05); line(c, 0, 14, 0, -3, '#4d7350', 1.8);
    leaf(c, 0, 1, 11, 4, 0.5, '#5f8a5a'); leaf(c, 0, 1, 11, 4, Math.PI - 0.5, '#5f8a5a');
    c.beginPath(); c.moveTo(0, -15); c.bezierCurveTo(8.5, -9, 8, 2, 0, 5); c.bezierCurveTo(-8, 2, -8.5, -9, 0, -15); c.closePath();
    c.fillStyle = gl(c, -7, 0, 7, 0, ['#c9737f', '#a84f60', '#7c3445']); c.fill(); c.strokeStyle = 'rgba(68,26,36,.6)'; c.lineWidth = 0.9; c.stroke(); c.restore();
  }
  else for (const [x, y, sc] of BLOOMS) {
    c.save(); c.translate(x, y); c.scale(sc, sc);
    for (let i = 0; i < 5; i += 1) petal(c, 0, 0, -Math.PI / 2 + (i * TAU) / 5 + 0.25, 9.8, 3.8, ['#efe6f7', '#e2d2ee', '#bfa5d8']);
    c.fillStyle = '#d9a441'; c.beginPath(); c.arc(0, 0, 2.7, 0, TAU); c.fill(); c.fillStyle = '#8d5a1d'; c.beginPath(); c.arc(0.6, 0.4, 1.1, 0, TAU); c.fill(); c.restore();
  }
  c.restore();
}
/** A small brass emblem glyph: leaf, bud or bloom. */
export function paintSpecimenIcon(c, kind, cx, cy, size, color = '#3a2610') {
  c.save(); c.translate(cx, cy); c.scale(size / 20, size / 20); c.fillStyle = color; c.strokeStyle = color;
  if (kind === 'leaf') {
    c.rotate(-0.7); c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(0, -8, 9, 0); c.quadraticCurveTo(0, 8, -8, 0); c.closePath(); c.fill(); line(c, -6, 0, 7, 0, 'rgba(246,217,138,.55)', 1.1);
  } else if (kind === 'bud') {
    c.beginPath(); c.moveTo(0, -9); c.bezierCurveTo(7, -4, 6, 3, 0, 5); c.bezierCurveTo(-6, 3, -7, -4, 0, -9); c.closePath(); c.fill(); line(c, 0, 5, 0, 10, color, 2); line(c, -5, 8, 5, 8, color, 1.6);
  } else {
    for (let i = 0; i < 5; i += 1) { const a = -Math.PI / 2 + (i * TAU) / 5; c.beginPath(); c.ellipse(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 4.4, 3, a, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(246,217,138,.85)'; c.beginPath(); c.arc(0, 0, 2.4, 0, TAU); c.fill();
  }
  c.restore();
}
export const glsPaper = (c, x, y, w, h) => grs(c, x + w * 0.45, y + h * 0.4, 4, x + w * 0.5, y + h * 0.5, w * 0.95, [[0, '#f4e9cd'], [0.65, '#e6d5af'], [1, '#c9b184']]);
export function paintPressedFrames(c, state) {
  for (const f of ROOM.frames) {
    rr(c, f.x + 4, f.y + 5, f.w, f.h, 5, 'rgba(0,0,0,.4)');
    rr(c, f.x, f.y, f.w, f.h, 5, gl(c, f.x, f.y, f.x + f.w, f.y + f.h, ['#6c4728', '#4a2f1b', '#281810']), 'rgba(201,150,63,.42)', 1.4);
    rr(c, f.x + 8, f.y + 8, f.w - 16, f.h - 16, 2, glsPaper(c, f.x + 8, f.y + 8, f.w - 16, f.h - 16), 'rgba(90,62,34,.5)', 1);
    c.fillStyle = '#f0cf82'; c.beginPath(); c.arc(f.x + f.w / 2, f.y + 17, 9.4, 0, TAU); c.fill(); c.strokeStyle = 'rgba(58,38,16,.75)'; c.lineWidth = 1.2; c.stroke();
    paintSpecimenIcon(c, f.kind, f.x + f.w / 2, f.y + 17, 14);
    paintPressedSpecimen(c, f.kind, f.x + f.w / 2, f.y + 62, 0.98);
    if (state.observations[f.kind]) { c.fillStyle = 'rgba(143,227,163,.9)'; c.beginPath(); c.arc(f.x + f.w - 7, f.y + 7, 3.4, 0, TAU); c.fill(); }
  }
}
function cabPath(c) { const { x, y, w, h } = ROOM.cabinet; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + 52); c.quadraticCurveTo(x, y + 2, x + 48, y); c.lineTo(x + w - 48, y); c.quadraticCurveTo(x + w, y + 2, x + w, y + 52); c.lineTo(x + w, y + h); c.closePath(); }
export function paintSeedCabinet(c, state) {
  const { x, y, w, h } = ROOM.cabinet, openT = clamp(state.cabinetOpenT, 0, 1);
  c.save(); c.translate(7, 8); cabPath(c); c.fillStyle = 'rgba(0,0,0,.42)'; c.fill(); c.restore();
  cabPath(c); c.fillStyle = gl(c, x, y, x + w, y + h, ['#4e3220', '#3a2517', '#2a1a10', '#1c110b']); c.fill(); c.strokeStyle = 'rgba(201,150,63,.42)'; c.lineWidth = 2; c.stroke();
  c.save(); c.translate(x + w / 2, y + 16); glow(c, 0, 0, 26, 'rgba(255,205,120,.18)'); c.fillStyle = '#e8c271'; c.beginPath(); c.arc(0, 0, 8.5, 0, TAU); c.fill(); c.fillStyle = '#3a2517'; c.beginPath(); c.arc(3.4, -1.2, 7.2, 0, TAU); c.fill(); c.restore();
  // upper bay
  c.save(); rrPath(c, 54, 292, 232, 130, 4); c.clip(); c.fillStyle = gl(c, 54, 292, 54, 422, ['#0a171b', '#0f2428', '#081316']); c.fillRect(54, 292, 232, 130);
  c.fillStyle = grs(c, 170, 322, 4, 170, 332, 160, [[0, 'rgba(255,190,100,.20)'], [1, 'rgba(255,190,100,0)']]); c.fillRect(54, 292, 232, 130);
  c.fillStyle = '#2a1c12'; c.fillRect(54, 388, 232, 8);
  jar(c, 82, 388, 26, 40, '#7fb069'); jar(c, 120, 388, 24, 34, '#e0a458'); jar(c, 156, 388, 26, 44, '#a98bd8'); jar(c, 250, 388, 26, 38, '#c95b6b');
  c.strokeStyle = '#e0b760'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(212, 322); c.lineTo(212, 338); c.quadraticCurveTo(212, 350, 202, 346); c.stroke();
  c.fillStyle = 'rgba(244,238,219,.55)'; c.font = `600 8px ${F.ui}`; c.textAlign = 'center'; c.fillText('CAN', 212, 362); c.restore();
  const rem = Math.max(16, 120 * (1 - easeOut(openT) * 0.86));
  foldDoor(c, 54, 292, rem, 130, 'left', 1, openT); foldDoor(c, 286 - rem, 292, rem, 130, 'right', 1, openT);
  rr(c, 54, 292, 232, 130, 4, null, 'rgba(201,150,63,.4)', 2);
  paintDialBand(c, state);
  // lower bay
  c.save(); rrPath(c, 54, 524, 232, 118, 4); c.clip(); c.fillStyle = gl(c, 54, 524, 54, 642, ['#0d1e21', '#102a2c', '#071214']); c.fillRect(54, 524, 232, 118);
  c.fillStyle = '#2a1c12'; c.fillRect(54, 578, 232, 7); c.fillRect(54, 632, 232, 8);
  pkt(c, 76, 542, 34, 36, '#b3344a', 'DÂY GAI'); pkt(c, 116, 546, 32, 32, '#3da36b', 'DƯƠNG XỈ'); pkt(c, 154, 538, 36, 40, '#9b7be0', 'HOA TRĂNG');
  jar(c, 222, 578, 28, 40, '#8fc2e0'); jar(c, 258, 578, 22, 30, '#d8c27a');
  pkt(c, 84, 592, 36, 38, '#e0a458', 'CÚC VẠN THỌ'); pkt(c, 134, 596, 32, 34, '#7fb069', 'CỎ BA LÁ'); c.restore();
  foldDoor(c, 54, 524, rem, 118, 'left', 0, openT); foldDoor(c, 286 - rem, 524, rem, 118, 'right', 0, openT);
  rr(c, 54, 524, 232, 118, 4, null, 'rgba(201,150,63,.4)', 2);
  if (!state.vineCut) vine(c, state); else cutVine(c, state);
}
function jar(c, cx, baseY, w, h, seed) {
  const x = cx - w / 2, y = baseY - h;
  rr(c, x, y + 6, w, h - 6, 5, gl(c, x, y, x + w, baseY, ['rgba(190,232,234,.42)', 'rgba(120,178,190,.26)', 'rgba(40,84,100,.42)']));
  c.save(); rrPath(c, x + 2, y + 8, w - 4, h - 10, 4); c.clip(); c.fillStyle = seed; c.globalAlpha = 0.82; c.fillRect(x, baseY - (h - 10) * 0.55, w, h); c.restore();
  rr(c, cx - w * 0.3, y - 3, w * 0.6, 9, 2.5, '#b98a55', 'rgba(60,36,16,.7)', 1);
  line(c, x + 4, y + 14, x + 4, baseY - 8, 'rgba(232,250,255,.5)', 1.6);
}
function pkt(c, x, y, w, h, col, label) {
  rr(c, x, y, w, h, 2.5, '#e9dcc0', 'rgba(80,56,30,.5)', 1); rr(c, x + 2, y + 2, w - 4, h * 0.44, 2, col);
  c.fillStyle = 'rgba(42,33,24,.62)'; c.font = `700 4.6px ${F.ui}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label.slice(0, 9), x + w / 2, y + h - 7);
}
function foldDoor(c, dx, y, dw, dh, side, glass, openT) {
  rr(c, dx, y, dw, dh, 3, gl(c, dx, y, dx + dw, y + dh, ['#523420', '#3b2617', '#25160e']), 'rgba(160,120,70,.35)', 1.4);
  if (dw > 44) {
    const gx = dx + 9, gy = y + 10, gw = dw - 18, gh = dh - 20;
    rr(c, gx, gy, gw, gh, 3, gl(c, gx, gy, gx + gw, gy + gh, ['rgba(150,208,204,.42)', 'rgba(96,158,166,.28)', 'rgba(24,66,80,.5)']));
    line(c, gx + gw * 0.18, gy + gh * 0.9, gx + gw * 0.62, gy + gh * 0.1, 'rgba(217,244,255,.28)', 1.4);
    line(c, gx + gw / 2, gy, gx + gw / 2, gy + gh, 'rgba(201,150,63,.5)', 1.6); line(c, gx, gy + gh * 0.46, gx + gw, gy + gh * 0.46, 'rgba(201,150,63,.5)', 1.6);
    rr(c, gx, gy, gw, gh, 3, null, 'rgba(201,150,63,.45)', 1.4);
    if (!glass) {
      rr(c, dx + 14, y + 28, dw - 28, dh - 56, 3, null, 'rgba(20,10,6,.8)', 2);
      const hx = side === 'left' ? dx + dw - 20 : dx + 20, hy = y + dh * 0.5 + 4;
      c.fillStyle = P.bl; c.beginPath(); c.ellipse(hx, hy, 7, 18, 0, 0, TAU); c.fill();
      c.fillStyle = P.br; c.beginPath(); c.ellipse(hx, hy, 5, 15.5, 0, 0, TAU); c.fill();
    }
  } else { c.fillStyle = 'rgba(201,150,63,.5)'; c.fillRect(side === 'left' ? dx + 2 : dx + dw - 5, y + 6, 3, dh - 12); }
  if (!glass && openT < 0.05) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(side === 'left' ? dx + dw - 1.5 : dx, y + 2, 1.5, dh - 4); }
}
export function paintDialBand(c, state) {
  plate(c, 56, 432, 228, 84, 8);
  rr(c, 63, 439, 214, 70, 5, 'rgba(9,24,30,.78)', 'rgba(246,217,138,.4)', 1.2);
  for (let i = 0; i < 3; i += 1) {
    const w = ROOM.wheels[i];
    paintSpecimenIcon(c, w.kind, w.x, 450, 13, P.bh);
    paintDialWheel(c, w.x, w.y, w.r, state.seedDial.wheels[i], { pulse: state.seedDial.spinPulse[i], solved: state.seedDial.solved });
    c.fillStyle = 'rgba(246,217,138,.92)'; c.font = `800 8.5px ${F.ui}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w.label, w.x, 503);
  }
  if (state.seedDial.solved) rr(c, 60, 436, 220, 76, 6, null, 'rgba(143,227,163,.65)', 2);
}
export function paintDialWheel(c, cx, cy, r, value, o = {}) {
  c.save(); c.translate(cx, cy);
  if (o.wobble) c.rotate(Math.sin(o.wobble * 26) * 0.05 * o.wobble);
  c.fillStyle = grs(c, -r * 0.3, -r * 0.35, r * 0.1, 0, 0, r + 6, [[0, '#fff0bd'], [0.4, P.br], [0.8, '#8e6526'], [1, '#553a15']]); c.beginPath(); c.arc(0, 0, r + 4.5, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(40,24,8,.8)'; c.lineWidth = 1.4; c.stroke();
  c.strokeStyle = 'rgba(58,38,16,.6)'; c.lineWidth = Math.max(1, r * 0.035);
  for (let i = 0; i < 10; i += 1) { const a = (i / 10) * TAU - Math.PI / 2; c.beginPath(); c.moveTo(Math.cos(a) * (r + 0.8), Math.sin(a) * (r + 0.8)); c.lineTo(Math.cos(a) * (r + 3.6), Math.sin(a) * (r + 3.6)); c.stroke(); }
  c.fillStyle = grs(c, -r * 0.25, -r * 0.3, r * 0.1, 0, 0, r, [[0, '#2b2219'], [0.55, '#18130e'], [1, '#0a0806']]); c.beginPath(); c.arc(0, 0, r - 0.5, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(246,217,138,.5)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r - 2.6, 0, TAU); c.stroke();
  if (o.solved) glow(c, 0, 0, r * 1.2, 'rgba(143,227,163,.22)');
  if (o.pulse > 0) { c.strokeStyle = `rgba(246,217,138,${(o.pulse * 0.85).toFixed(3)})`; c.lineWidth = Math.max(2, r * 0.06); c.beginPath(); c.arc(0, 0, r + 6 + (1 - o.pulse) * 5, 0, TAU); c.stroke(); }
  c.fillStyle = o.solved ? '#d7f6dc' : '#f8f1df'; c.font = `800 ${Math.round(r * 1.22)}px ${F.ui}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(value), 0, r * 0.06);
  c.fillStyle = '#e8c271'; c.beginPath(); c.arc(0, -r * 0.72, Math.max(1.6, r * 0.075), 0, TAU); c.fill(); c.restore();
}
function vine(c, state) {
  const sw = Math.sin(state.animT * 1.3) * 1.6;
  const paths = [[[62, 520], [98, 470], [150, 456], [196, 478], [246, 462], [284, 500]], [[58, 560], [104, 590], [168, 548], [226, 590], [282, 556]], [[86, 430], [128, 452], [166, 498], [212, 524], [262, 486]]];
  c.save(); c.lineCap = 'round';
  for (const p of paths) {
    const q = p[p.length - 1];
    for (const [col, lw, oy] of [['#0f3326', 7, 0], ['#256b4c', 2.6, -1.6]]) {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(p[0][0], p[0][1] + oy);
      c.bezierCurveTo(p[1][0], p[1][1] + sw + oy, p[2][0], p[2][1] + sw + oy, p[3][0], p[3][1] + oy);
      c.bezierCurveTo(p[4][0], p[4][1] - sw + oy, q[0], q[1] + oy, q[0], q[1] + oy); c.stroke();
    }
  }
  c.fillStyle = '#3c8a63';
  for (const [tx, ty, a] of [[88, 492, -0.7], [132, 462, 0.5], [186, 472, -0.4], [232, 470, 0.8], [116, 588, 0.9], [196, 566, -0.8], [258, 562, 0.3], [152, 528, 0.6]]) { c.save(); c.translate(tx, ty); c.rotate(a); c.beginPath(); c.moveTo(-3, 0); c.lineTo(7, -5); c.lineTo(0, 3); c.closePath(); c.fill(); c.restore(); }
  for (const [x, y, a, l] of [[76, 536, 2.6, 22], [142, 470, -0.5, 20], [206, 474, 0.6, 21], [268, 532, 0.2, 22], [120, 566, 2.2, 19], [226, 548, -0.2, 20]]) leaf(c, x, y, l, 7, a, '#164a37', '#2c7a56');
  ribbon(c, 126, 574, 1, 1); ribbon(c, 214, 574, -1, 1);
  c.restore();
}
function ribbon(c, x, y, dir, s) {
  c.save(); c.translate(x, y); c.scale(dir * s, s); c.fillStyle = P.crimson; c.strokeStyle = P.crimson2; c.lineWidth = 1.4;
  for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sd * 15, -14, sd * 20, -4); c.quadraticCurveTo(sd * 16, 5, 0, 2); c.closePath(); c.fill(); c.stroke(); }
  for (const [sx, sy, ex, ey] of [[-2, 2, -14, 28], [2, 2, 12, 30]]) {
    c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + (sx < 0 ? -8 : 6), sy + 12, ex, ey); c.lineTo(ex + (sx < 0 ? 7 : 5), ey - 4); c.lineTo(ex + (sx < 0 ? 10 : 7), ey - 1); c.quadraticCurveTo(sx + 2, 12, sx + (sx < 0 ? 4 : 2), sy); c.closePath(); c.fill(); c.stroke();
  }
  c.fillStyle = '#cf4a60'; c.beginPath(); c.ellipse(0, 0, 4.6, 5.6, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
}
function cutVine(c, state) {
  const sw = Math.sin(state.animT * 1.5) * 2.2;
  c.save(); c.lineCap = 'round';
  for (const sd of [-1, 1]) {
    const m = sd < 0 ? 62 : 284, my = sd < 0 ? 520 : 514, ex = (sd < 0 ? 78 : 272) + sd * sw, bx = (sd < 0 ? 92 : 258) + sd * sw, by = sd < 0 ? 590 : 598, ey = sd < 0 ? 628 : 636;
    for (const [col, lw, oy] of [['#0f3326', 7, 0], ['#256b4c', 2.4, -1]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(m, my + oy); c.bezierCurveTo(m - sd * 24, 540 + oy, bx, by + oy, ex, ey + oy); c.stroke(); }
    c.fillStyle = P.ok; c.beginPath(); c.ellipse(m + sd * 3, my + 4, 5.5, 3, sd < 0 ? 0.5 : 2.6, 0, TAU); c.fill();
  }
  leaf(c, 86, 566, 20, 7, 1.2, '#164a37', '#2c7a56'); leaf(c, 74, 600, 18, 6, 2.2, '#164a37', '#2c7a56');
  leaf(c, 262, 566, 20, 7, 1.9, '#164a37', '#2c7a56'); leaf(c, 270, 604, 18, 6, 0.9, '#164a37', '#2c7a56');
  ribbon(c, 84, 594 + sw * 0.2, 0.7, 0.9); ribbon(c, 262, 600 - sw * 0.2, -0.7, 0.9);
  c.restore();
}
