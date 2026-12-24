// The potting bench with pots and hanging tag, the brass Potting Locker keypad box, and the moonpetal urn that blooms.
import { ROOM, PALETTE as P, FONTS as F, TIMING } from '../config.js';
import { TAU, clamp, easeOut } from '../util.js';
import { gl, gr, grs, glow, rr, rrPath, line, plate, leaf, petal, check } from './paint-brush.js';
import { paintItemIcon } from '../inventory.js';
export function paintPottingBench(c, state) {
  const b = ROOM.bench, t = state.animT;
  rr(c, b.x + 12, 462, b.w - 24, 78, 4, gl(c, b.x, 462, b.x, 540, ['#3a2617', '#2a1b11', '#1d120b']));
  for (const gx of [b.x + 92, b.x + 250, b.x + 330]) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(gx, 466, 2, 70); }
  c.fillStyle = '#4a301d'; c.fillRect(676, 512, 128, 7); c.fillStyle = 'rgba(255,214,150,.25)'; c.fillRect(676, 512, 128, 1.4);
  pot(c, 708, 512, 46, 38, 0.9);
  c.save(); c.translate(708, 476);
  for (const [a, len, wid] of [[-1.15 + Math.sin(t * 1.1) * 0.05, 30, 8], [-2.1, 26, 7], [-1.56, 34, 8]]) { c.save(); c.rotate(a + Math.PI / 2); leaf(c, 0, 0, len, wid, 0, '#2f8a5e', '#7fd19b'); c.restore(); }
  c.restore(); pot(c, 754, 512, 30, 22, 0.8);
  c.save(); c.translate(756, 494); c.rotate(-0.25); pot(c, 0, 0, 26, 18, 0.72); c.restore();
  c.fillStyle = grs(c, 786, 500, 2, 792, 504, 16, [[0, '#e3c896'], [0.6, '#b99864'], [1, '#6f5632']]); c.beginPath(); c.arc(792, 502, 12.5, 0, TAU); c.fill();
  rr(c, b.x + 6, 548, b.w, 24, 5, 'rgba(0,0,0,.4)');
  rr(c, b.x - 6, b.y, b.w + 12, 22, 5, gl(c, b.x, b.y, b.x, b.y + 22, ['#8a5c38', '#6a4428', '#3d2716']));
  c.fillStyle = 'rgba(255,222,170,.3)'; c.fillRect(b.x - 2, b.y + 1.5, b.w + 4, 2);
  rr(c, b.x + 10, b.y + 22, b.w - 20, 28, [0, 0, 5, 5], gl(c, b.x, 560, b.x, 588, ['#4a2f1b', '#352214', '#22150c']));
  rr(c, b.x + 60, b.y + 28, 120, 16, 3, null, 'rgba(18,10,5,.7)', 1.4);
  c.fillStyle = '#e0b760'; c.beginPath(); c.arc(b.x + 120, b.y + 36, 4.4, 0, TAU); c.fill();
  for (const lx of [b.x + 14, b.x + b.w - 40]) { rr(c, lx, b.y + 50, 26, 134, 4, gl(c, lx, 0, lx + 26, 0, ['#1f130c', '#4a2f1b', '#33200f', '#1a100a'])); c.fillStyle = 'rgba(201,150,63,.45)'; c.fillRect(lx + 2, b.y + 52, 22, 2.4); rr(c, lx - 3, b.y + 178, 32, 8, 3, '#24160d'); }
  c.fillStyle = '#2d1c11'; c.fillRect(b.x + 38, 668, b.w - 76, 9);
  line(c, b.x + b.w + 6, 264, 748, 262, '#4a2f1b', 7);
  paintHangingTag(c, state);
}
function pot(c, cx, baseY, w, h, shade) {
  const x = cx - w / 2, y = baseY - h;
  c.save(); c.globalAlpha = shade; c.beginPath(); c.moveTo(x + w * 0.08, y + h * 0.22); c.lineTo(x + w * 0.92, y + h * 0.22); c.lineTo(x + w * 0.8, baseY); c.lineTo(x + w * 0.2, baseY); c.closePath();
  c.fillStyle = gl(c, x, y, x + w, baseY, ['#c97a4a', '#a85a34', '#7d3f24', '#4e2616']); c.fill(); c.strokeStyle = 'rgba(58,26,14,.7)'; c.lineWidth = 1.2; c.stroke();
  rr(c, x, y, w, h * 0.26, 3, gl(c, x, y, x + w, y + h * 0.26, ['#d98d5b', '#b2653c', '#7c4025'])); c.restore();
}
function paintHangingTag(c, state) {
  const tg = ROOM.tag, w = tg.w, h = tg.h;
  c.save(); c.strokeStyle = '#c9b184'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(748, 266); c.quadraticCurveTo(754, 286, tg.x, tg.y - h / 2 + 4); c.stroke();
  c.fillStyle = '#e0b760'; c.beginPath(); c.arc(748, 266, 3.4, 0, TAU); c.fill();
  c.translate(tg.x, tg.y); c.rotate(-0.045 + Math.sin(state.animT * 0.9) * 0.016);
  rr(c, -w / 2 + 4, -h / 2 + 5, w, h, 7, 'rgba(0,0,0,.4)');
  rr(c, -w / 2, -h / 2, w, h, 7, gl(c, -w / 2, -h / 2, w / 4, h / 2, ['#f6ecd2', '#ead9b4', '#cdb688']), 'rgba(96,68,36,.65)', 1.4);
  c.save(); rrPath(c, -w / 2, -h / 2, w, h, 7); c.clip(); c.fillStyle = 'rgba(179,52,74,.9)'; c.fillRect(-w / 2, -h / 2, w, 7); c.restore();
  c.fillStyle = P.br; c.beginPath(); c.arc(0, -h / 2 + 4, 4.6, 0, TAU); c.fill();
  text2(c, 'Hoa trăng', 0, -14); text2(c, 'uống nước', 0, 1); text2(c, 'lúc nửa đêm.', 0, 16);
  c.fillStyle = 'rgba(42,123,127,.8)'; c.beginPath(); c.moveTo(0, 25); c.quadraticCurveTo(5, 31, 0, 34); c.quadraticCurveTo(-5, 31, 0, 25); c.closePath(); c.fill();
  c.restore();
}
function text2(c, s, x, y) { c.fillStyle = '#2f2418'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `italic 700 13.5px ${F.title}`; c.fillText(s, x, y); }
export function paintPottingLocker(c, state) {
  const b = ROOM.lockbox, kp = state.keypad, open = kp.solved, ws = kp.wrongShake;
  c.save(); c.translate(ws > 0 ? Math.sin(ws * 34) * 4.5 * ws : 0, 0);
  rr(c, b.x + 6, b.y + 8, b.w, b.h, 10, 'rgba(0,0,0,.45)');
  if (open) {
    const lift = easeOut(clamp(kp.solvedAt * 5, 0, 1)) * 26;
    c.beginPath(); c.moveTo(b.x + 4, b.y + 6); c.lineTo(b.x + b.w - 4, b.y + 6); c.lineTo(b.x + b.w - 16, b.y + 6 - lift); c.lineTo(b.x + 16, b.y + 6 - lift); c.closePath();
    c.fillStyle = gl(c, 0, b.y - lift, 0, b.y + 6, ['#2b3b44', '#17242c']); c.fill(); c.strokeStyle = 'rgba(246,217,138,.6)'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(b.x + 18, b.y + 2); c.lineTo(b.x + b.w - 18, b.y + 2); c.lineTo(b.x + b.w - 26, b.y + 12 - lift); c.lineTo(b.x + 26, b.y + 12 - lift); c.closePath();
    c.fillStyle = 'rgba(120,36,48,.75)'; c.fill(); glow(c, b.x + 102, b.y + 8, 120, 'rgba(255,205,120,.22)');
  }
  rr(c, b.x, b.y, b.w, b.h, 10, gl(c, b.x, b.y, b.x + b.w * 0.35, b.y + b.h, ['#324a55', '#1f333d', '#132029', '#0a1319']), 'rgba(201,150,63,.55)', 1.8);
  for (const [cx, cy, rot] of [[b.x, b.y, 0], [b.x + b.w, b.y, Math.PI / 2], [b.x + b.w, b.y + b.h, Math.PI], [b.x, b.y + b.h, -Math.PI / 2]]) {
    c.save(); c.translate(cx, cy); c.rotate(rot); c.beginPath(); c.moveTo(0, 0); c.lineTo(24, 0); c.lineTo(24, 6); c.lineTo(8, 8); c.lineTo(6, 24); c.lineTo(0, 24); c.closePath();
    c.fillStyle = gl(c, 0, 0, 22, 18, [P.bh, P.br, P.bl]); c.fill(); c.restore();
  }
  if (!open) { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(b.x + 12, b.y + 11, b.w - 24, 2); rr(c, b.x + b.w / 2 - 12, b.y + 6, 24, 13, 4, P.br, 'rgba(40,24,8,.7)', 1); }
  const px = b.x + 14, py = b.y + 14, pw = b.w - 28, ph = 52;
  rr(c, px - 3, py - 3, pw + 6, ph + 6, 7, gl(c, px, py, px + pw, py + ph, [P.bh, P.br, P.bl]));
  rr(c, px, py, pw, ph, 5, 'rgba(6,14,18,.96)', 'rgba(143,227,163,.16)', 1);
  for (let i = 0; i < 3; i += 1) {
    const wx = px + 15 + i * 48, wy = py + 5;
    rr(c, wx, wy, 42, ph - 10, 4, 'rgba(2,7,10,.92)', ws > 0 ? `rgba(224,100,90,${(0.4 + ws * 0.6).toFixed(3)})` : kp.successGlow > 0 || open ? 'rgba(143,227,163,.7)' : 'rgba(246,217,138,.34)', 1.6);
    const d = kp.digits[i];
    if (d !== undefined) {
      c.fillStyle = ws > 0 ? '#ff9388' : open ? '#c9f7d2' : '#f8f1df'; c.font = `800 36px ${F.ui}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = ws > 0 ? 'rgba(224,100,90,.8)' : 'rgba(246,217,138,.35)'; c.shadowBlur = 8; c.fillText(d, wx + 21, wy + 23); c.shadowColor = 'transparent'; c.shadowBlur = 0;
    } else { c.fillStyle = 'rgba(246,217,138,.3)'; c.fillRect(wx + 13, wy + 19.5, 16, 3); }
  }
  plate(c, b.x + 14, b.y + 76, 112, 22, 4);
  c.fillStyle = '#2c1c0a'; c.font = `800 9.5px ${F.ui}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TỦ DỤNG CỤ', b.x + 70, b.y + 87.5);
  for (let r = 0; r < 4; r += 1) for (let k = 0; k < 3; k += 1) {
    const x = b.x + 136 + k * 16, y = b.y + 74 + r * 11;
    rr(c, x, y, 13.5, 8.6, 2.4, open ? 'rgba(120,150,140,.5)' : '#caa04c', 'rgba(40,24,8,.6)', 0.8);
    if (!open) { c.fillStyle = 'rgba(60,38,14,.75)'; c.beginPath(); c.arc(x + 6.75, y + 4.3, 1.15, 0, TAU); c.fill(); }
  }
  if (open) check(c, b.x + b.w - 20, b.y + 22, 9);
  c.restore();
}
export function paintMoonpetalUrn(c, state) {
  const u = ROOM.urn, urn = state.urn, t = state.animT;
  rr(c, u.x - 40, 676, 80, 44, 4, gl(c, u.x - 40, 676, u.x + 40, 720, ['#7b8f96', '#4e6169', '#2b3a41']));
  rr(c, u.x - 34, 668, 68, 12, 4, gl(c, u.x - 34, 668, u.x + 34, 680, ['#9db2b8', '#63777f', '#3a4b53']));
  c.beginPath(); c.moveTo(u.x - 46, 604); c.bezierCurveTo(u.x - 46, 634, u.x - 28, 654, u.x - 16, 660); c.lineTo(u.x - 15, 672); c.lineTo(u.x + 15, 672); c.lineTo(u.x + 16, 660); c.bezierCurveTo(u.x + 28, 654, u.x + 46, 634, u.x + 46, 604); c.closePath();
  c.fillStyle = gl(c, u.x - 46, 604, u.x + 46, 672, ['#9db2b8', '#6a7f87', '#42555d', '#243339']); c.fill(); c.strokeStyle = 'rgba(12,24,30,.7)'; c.lineWidth = 1.6; c.stroke();
  c.strokeStyle = 'rgba(220,240,244,.5)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(u.x - 42, 610); c.bezierCurveTo(u.x - 42, 632, u.x - 28, 650, u.x - 16, 657); c.stroke();
  c.beginPath(); c.ellipse(u.x, 604, 47, 10, 0, 0, TAU); c.fillStyle = gl(c, u.x - 47, 596, u.x + 47, 612, ['#a9bec4', '#6f858d', '#3a4c54']); c.fill(); c.strokeStyle = 'rgba(12,24,30,.75)'; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.ellipse(u.x, 604, 39, 6.6, 0, 0, TAU);
  c.fillStyle = urn.watered ? gl(c, u.x - 39, 598, u.x + 39, 611, ['#3a2a1d', '#1d140d']) : gl(c, u.x - 39, 598, u.x + 39, 611, ['#7a6248', '#4a3826']); c.fill();
  if (!urn.watered) for (const [x0, y0, x1, y1] of [[-24, 603, -12, 606], [8, 605, 22, 603], [16, 608, 28, 606]]) line(c, u.x + x0, y0, u.x + x1, y1, 'rgba(26,18,10,.75)', 1.1);
  if (urn.bloomed) moonpetalBloom(c, u.x, 584, t, urn.keyTaken);
  else { dryBud(c, u.x, 604, t, urn); if (urn.watered && urn.bloomT > 0) moonpetalPetals(c, u.x, 584, easeOut(urn.bloomT / (TIMING.bloomMs / 1000)), t); }
  if (urn.watered && urn.pourT > 0) {
    const lim = TIMING.pourMs / 1000, a = urn.pourT >= lim ? clamp(1 - (urn.bloomT / (TIMING.bloomMs / 1000)) * 1.6, 0, 1) : 1;
    if (a > 0.01) paintPour(c, u.x, t, a);
  }
}
function dryBud(c, x, y, t, urn) {
  const sh = urn.watered && urn.pourT > 0 ? Math.sin(t * 24) * 1.6 : Math.sin(t * 1.2) * 0.8;
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.strokeStyle = '#4f7f6c'; c.lineWidth = 3.2;
  c.beginPath(); c.moveTo(-2, -2); c.bezierCurveTo(-4, -22, 12, -32, 26 + sh, -22); c.bezierCurveTo(32 + sh, -17, 32 + sh, -8, 27 + sh, -2); c.stroke();
  leaf(c, 2, -6, 26, 8, 2.5, '#3f6f5e', '#8ab7a4'); leaf(c, 5, -14, 22, 7, -0.5, '#497d69', '#9cc9b5');
  c.save(); c.translate(27 + sh, -2); c.rotate(0.25 + sh * 0.03);
  c.beginPath(); c.moveTo(0, -24); c.bezierCurveTo(10, -16, 11, -3, 0, 8); c.bezierCurveTo(-11, -3, -10, -16, 0, -24); c.closePath();
  c.fillStyle = gl(c, -8, 0, 8, 0, ['#d9d4ea', '#a9a2c4', '#7a7498']); c.fill(); c.strokeStyle = 'rgba(44,38,72,.65)'; c.lineWidth = 1.2; c.stroke();
  c.restore(); c.restore();
}
function moonpetalPetals(c, cx, cy, p, t) {
  const auraR = 150 + 10 * (0.5 + 0.5 * Math.sin(t * 1.5));
  c.fillStyle = grs(c, cx, cy, 10, cx, cy, auraR, [[0, `rgba(210,190,255,${(0.42 * p).toFixed(3)})`], [0.45, `rgba(185,166,255,${(0.22 * p).toFixed(3)})`], [1, 'rgba(185,166,255,0)']]); c.beginPath(); c.arc(cx, cy, auraR, 0, TAU); c.fill();
  c.fillStyle = gr(c, cx, cy, 280, [`rgba(185,166,255,${(0.16 * p).toFixed(3)})`, 'rgba(185,166,255,0)']); c.beginPath(); c.arc(cx, cy, 280, 0, TAU); c.fill();
  c.save(); c.lineCap = 'round'; c.strokeStyle = '#3f8470'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(cx, cy + 28); c.quadraticCurveTo(cx - 2, cy + 40, cx + 1, cy + 52); c.stroke();
  leaf(c, cx - 4, cy + 44, 40 * (0.4 + 0.6 * p), 12, Math.PI - 0.25, '#2f7a66', '#8fe3c0'); leaf(c, cx + 4, cy + 44, 40 * (0.4 + 0.6 * p), 12, 0.25, '#2f7a66', '#8fe3c0'); c.restore();
  const rings = [[8, 50, 15, 10, 0.12, ['#8f6cd9', '#c7b0fb', '#efe8ff', '#ffffff']], [6, 36, 12, 8, 0.52, ['#c9b3fb', '#ece3ff', '#ffffff']], [5, 22, 9, 5, 0.95, ['#ffffff', '#f4eeff']]];
  for (let r = 0; r < 3; r += 1) {
    const [n, len, wid, base, off, cols] = rings[r];
    for (let i = 0; i < n; i += 1) {
      const local = clamp((p * 1.3 - 0.02 - r * 0.16 - i * 0.035) / 0.5, 0, 1);
      if (local <= 0.01) continue;
      const grow = easeOut(local), a = -Math.PI / 2 + (i * TAU) / n + off;
      petal(c, cx + Math.cos(a) * base, cy + Math.sin(a) * base, a, len * grow, wid * grow, cols, 0.98);
    }
  }
  if (p > 0.5) {
    const heart = clamp((p - 0.5) / 0.5, 0, 1), hr = (7 + 3 * heart) * (1 + 0.06 * Math.sin(t * 2.2));
    glow(c, cx, cy, 40 * heart, 'rgba(255,240,170,.75)', 'rgba(255,226,122,0)');
    c.fillStyle = grs(c, cx - 2, cy - 2, 0.5, cx, cy, hr, [[0, '#fffbe6'], [0.45, '#ffe27a'], [1, '#e0a93a']]); c.beginPath(); c.arc(cx, cy, hr, 0, TAU); c.fill();
  }
  for (let i = 0; i < 10; i += 1) {
    const a = i * 0.9 + t * (0.25 + (i % 3) * 0.12), rad = 54 + Math.sin(i * 2.3) * 22 + 8 * Math.sin(t * 1.2 + i), tw = 0.45 + 0.55 * Math.sin(t * 2.2 + i * 1.7);
    if (tw <= 0.05) continue;
    const sz = 3.2 + (i % 3) * 1.4;
    c.fillStyle = i % 2 === 0 ? `rgba(255,232,150,${(0.85 * tw * p).toFixed(3)})` : `rgba(220,205,255,${(0.9 * tw * p).toFixed(3)})`;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.82 - sz); c.lineTo(cx + Math.cos(a) * rad + sz, cy + Math.sin(a) * rad * 0.82); c.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.82 + sz); c.lineTo(cx + Math.cos(a) * rad - sz, cy + Math.sin(a) * rad * 0.82); c.closePath(); c.fill();
  }
}
function moonpetalBloom(c, cx, cy, t, keyTaken) {
  moonpetalPetals(c, cx, cy, 1, t);
  if (!keyTaken) {
    c.save(); c.translate(cx, cy - 8); c.rotate(-0.5); const sc = 1 + 0.05 * Math.sin(t * 3); c.scale(sc, sc);
    glow(c, 0, 0, 34, 'rgba(255,246,200,.55)'); paintItemIcon(c, 'moonpetal_key', 0, 0, 46, false); c.restore();
  } else { c.fillStyle = `rgba(255,244,196,${(0.55 * (0.5 + 0.5 * Math.sin(t * 2.4))).toFixed(3)})`; c.beginPath(); c.arc(cx + 2, cy - 3, 2.6, 0, TAU); c.fill(); }
}
function paintPour(c, ux, t, alpha) {
  c.save(); c.globalAlpha = alpha;
  c.save(); c.translate(ux + 84, 496); c.rotate(-0.35); paintItemIcon(c, 'watering_can', 0, 0, 70, false); c.restore();
  const sx = ux + 58, sy = 490, ex = ux + 6, ey = 602, cx = ux + 46, cy = 524;
  c.lineCap = 'round';
  for (let i = 0; i < 7; i += 1) {
    const edge = i === 0 || i === 6;
    c.strokeStyle = edge ? 'rgba(190,232,250,.55)' : 'rgba(232,250,255,.88)'; c.lineWidth = edge ? 2 : 4.2 - Math.abs(i - 3) * 0.7;
    c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(cx + (i - 3) * 1.8, cy, ex + (i - 3) * 2.2, ey); c.stroke();
  }
  for (let i = 0; i < 6; i += 1) {
    const u = (t * 1.9 + i * 0.17) % 1;
    c.fillStyle = `rgba(255,255,255,${(0.85 * (1 - u * 0.4)).toFixed(3)})`;
    c.beginPath(); c.arc((1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * ex + (i % 3 - 1) * 3, (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ey, 2.1 - u, 0, TAU); c.fill();
  }
  const rip = (t * 1.6) % 1;
  c.strokeStyle = `rgba(210,240,255,${(0.6 * (1 - rip)).toFixed(3)})`; c.lineWidth = 1.8; c.beginPath(); c.ellipse(ux, 603, 12 + rip * 22, 3 + rip * 5, 0, 0, TAU); c.stroke();
  c.restore();
}
