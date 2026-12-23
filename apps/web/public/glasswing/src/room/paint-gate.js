// Stained glass and the exit: the fanlight's counting moons, the rose window's glasswing life cycle, and the Glass Gate with its eight-phase Moon Gate.
import { ROOM, PALETTE as P, FONTS as F, TIMING } from '../config.js';
import { TAU, clamp, easeInOut, makeRandom, rgba } from '../util.js';
import { gl, grs, glow, rr, rrPath, line, star, moon, crescent, ring, plate, leaf, petal, moth, check, text } from './paint-brush.js';
import { MOON_PHASES } from '../locks/moon-gate.js';
import { paintItemIcon } from '../inventory.js';
/* the fanlight: three lancets, each a moon and a count of stars */
export const FANLIGHT_LANCETS = [{ variant: 'crescent', label: 'KHUYẾT' }, { variant: 'half', label: 'BÁN NGUYỆT' }, { variant: 'full', label: 'TRÒN' }];
const STARS = {
  crescent: [[0.75, 0.28, 0.1], [0.25, 0.68, 0.095], [0.72, 0.76, 0.1]],
  half: [[0.2, 0.22, 0.074], [0.8, 0.22, 0.074], [0.2, 0.48, 0.074], [0.8, 0.48, 0.074], [0.2, 0.74, 0.074], [0.8, 0.74, 0.074]],
  full: [[0.22, 0.32, 0.1], [0.78, 0.64, 0.1]],
};
const LAN_BG = { crescent: ['#241a5e', '#4a3aa6', '#161f55'], half: ['#0b4560', '#1e8a90', '#0b2e52'], full: ['#7a4f1a', '#d9a441', '#185a62'] };
function lancetPath(c, x, y, w, h) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w * 0.5); c.quadraticCurveTo(x, y + w * 0.12, x + w * 0.5, y); c.quadraticCurveTo(x + w, y + w * 0.12, x + w, y + w * 0.5); c.lineTo(x + w, y + h); c.closePath(); }
export function paintFanlightLancet(c, x, y, w, h, variant) {
  lancetPath(c, x + 3, y + 4, w, h); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill();
  c.save(); lancetPath(c, x, y, w, h); c.clip();
  c.fillStyle = gl(c, x, y, x + w, y + h, LAN_BG[variant]); c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(x, y + h * 0.1); c.lineTo(x + w * 0.55, y); c.lineTo(x + w * 0.2, y + h * 0.7); c.closePath(); c.fill();
  c.fillStyle = grs(c, x + w * 0.5, y + h * 0.42, 2, x + w * 0.5, y + h * 0.42, w * 0.6, [[0, 'rgba(255,248,220,.32)'], [1, 'rgba(255,248,220,0)']]); c.fillRect(x, y, w, h);
  const mx = x + w * (variant === 'crescent' ? 0.48 : 0.5), my = y + h * 0.43, mr = w * (variant === 'crescent' ? 0.25 : 0.23);
  if (variant === 'full') moon(c, mx, my, mr, 'full', false, { lit: '#fff6d8', glowR: mr * 2.4, glowC: 'rgba(255,236,170,.6)' });
  else moon(c, mx, my, mr, variant === 'crescent' ? 'crescent' : 'quarter', false, { lit: '#fbf5df', dark: variant === 'crescent' ? 'rgba(12,16,52,.55)' : 'rgba(8,24,48,.6)', glowR: mr * 1.9, glowC: 'rgba(247,241,217,.34)' });
  for (const [fx, fy, fr] of STARS[variant]) {
    const sx = x + w * fx, sy = y + h * fy, sr = w * fr;
    glow(c, sx, sy, sr * 2.4, 'rgba(255,226,122,.4)');
    star(c, sx, sy, sr, sr * 0.46, '#ffe27a', 5, -Math.PI / 2, 'rgba(80,48,10,.75)', Math.max(1, w * 0.012));
  }
  c.restore();
  lancetPath(c, x, y, w, h); c.strokeStyle = '#0a1118'; c.lineWidth = Math.max(3, w * 0.045); c.stroke();
  c.strokeStyle = rgba(P.bh, 0.78); c.lineWidth = Math.max(2, w * 0.028); c.stroke();
}
export function paintFanlightClue(c, state) {
  const w = 86, h = 92, sx = 503, y = 92;
  rr(c, sx - 14, y - 10, 302, 124, 12, gl(c, sx, y - 10, sx + 274, y + h, ['#16242e', '#0e1a23', '#0a141b']), rgba(P.br, 0.5), 2);
  star(c, 640, y - 4, 6, 2.6, '#e8c271', 4, 0);
  for (let i = 0; i < 3; i += 1) paintFanlightLancet(c, sx + i * 94, y, w, h, FANLIGHT_LANCETS[i].variant);
  plate(c, 548, y + h + 6, 184, 20, 5);
  text(c, 'Đ Ế M   S A O', 640, y + h + 16.5, `800 11px ${F.ui}`, '#2c1c0a', 'center');
  if (state.observations.fanlight) check(c, 790, 96, 8);
}
/* the rose window: four panes of the glasswing's life */
const SECTORS = [
  { key: 'egg', center: -Math.PI / 2, phase: 'new' }, { key: 'caterpillar', center: 0, phase: 'crescent' },
  { key: 'chrysalis', center: Math.PI / 2, phase: 'quarter' }, { key: 'moth', center: Math.PI, phase: 'full' },
];
const PANE_BG = { egg: ['#0b4b4a', '#1f8a72', '#0b3138'], caterpillar: ['#5a4a16', '#b08a34', '#4a3512'], chrysalis: ['#2c2064', '#6a52c0', '#241a52'], moth: ['#a06c20', '#f0c15a', '#ffeab0'] };
export function paintRoseWindow(c, state) {
  paintRoseWindowAt(c, 1036, 172, 76, { animT: state.animT });
  if (state.observations.rose) check(c, 1096, 112, 8);
}
export function paintRoseWindowAt(c, cx, cy, r, o = {}) {
  const t = o.animT ?? 0;
  glow(c, cx, cy, r * 1.55, 'rgba(255,220,150,.14)');
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(cx + 4, cy + 5, r * 1.14, 0, TAU); c.fill();
  c.fillStyle = grs(c, cx - r * 0.3, cy - r * 0.3, r * 0.5, cx, cy, r * 1.16, [[0, '#31424f'], [0.5, '#18242e'], [1, '#0a1118']]); c.beginPath(); c.arc(cx, cy, r * 1.14, 0, TAU); c.fill();
  ring(c, cx, cy, r * 1.1, r);
  for (const s of SECTORS) {
    c.save(); c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r * 0.995, s.center - Math.PI / 4, s.center + Math.PI / 4, false); c.closePath(); c.clip();
    const ca = Math.cos(s.center), sa = Math.sin(s.center);
    c.fillStyle = gl(c, cx + ca * r, cy + sa * r, cx - ca * r, cy - sa * r, PANE_BG[s.key]); c.fillRect(cx - r, cy - r, r * 2, r * 2);
    const mx = cx + ca * r * 0.73, my = cy + sa * r * 0.73, mr = r * 0.105;
    if (s.key === 'moth') {
      glow(c, mx, my, r * 0.42, `rgba(255,244,200,${(0.75 * (0.86 + 0.14 * Math.sin(t * 2.1))).toFixed(3)})`);
      moon(c, mx, my, mr, 'full', false, { lit: '#fffbe8', glowR: r * 0.3, glowC: 'rgba(255,246,200,.65)' });
      for (let i = 0; i < 6; i += 1) { const a = (i / 6) * TAU + t * 0.15; line(c, mx + Math.cos(a) * mr * 1.35, my + Math.sin(a) * mr * 1.35, mx + Math.cos(a) * mr * 1.8, my + Math.sin(a) * mr * 1.8, 'rgba(255,250,220,.55)', Math.max(1.2, r * 0.018)); }
    } else moon(c, mx, my, mr, s.phase, false, { lit: '#f8f2dc', dark: 'rgba(8,14,36,.55)', rim: 'rgba(248,242,220,.6)', glowR: r * 0.26, glowC: 'rgba(248,242,220,.3)' });
    c.save(); c.translate(cx + ca * r * 0.4, cy + sa * r * 0.4);
    const lw = Math.max(1.2, r * 0.018);
    if (s.key === 'egg') {
      leaf(c, -r * 0.22, r * 0.11, r * 0.46, r * 0.085, -0.25, '#2f8a5e', '#92e6a6');
      c.rotate(-0.25); c.fillStyle = gl(c, -r * 0.1, -r * 0.12, r * 0.1, r * 0.12, ['#fff9e8', '#ecd9b4', '#b89468']);
      c.beginPath(); c.ellipse(0, 0, r * 0.105, r * 0.145, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(60,38,22,.7)'; c.lineWidth = lw; c.stroke();
      c.fillStyle = 'rgba(150,106,62,.7)'; for (const [dx, dy] of [[-0.03, -0.05], [0.035, 0.0], [0, 0.06]]) { c.beginPath(); c.arc(dx * r, dy * r, r * 0.022, 0, TAU); c.fill(); }
    } else if (s.key === 'caterpillar') {
      leaf(c, -r * 0.16, r * 0.16, r * 0.34, r * 0.07, 0.05, '#4a8a45', '#a6dd8f');
      for (const [sx, sy, sr, col] of [[0, -0.15, 0.08, '#93d47a'], [0.01, -0.04, 0.086, '#7cc468'], [-0.01, 0.07, 0.088, '#6bb45c'], [-0.01, 0.18, 0.074, '#5aa452'], [0, 0.24, 0.06, '#c96a5a']]) { c.fillStyle = col; c.beginPath(); c.arc(sx * r, sy * r, sr * r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(22,42,26,.65)'; c.lineWidth = Math.max(1, r * 0.016); c.stroke(); }
    } else if (s.key === 'chrysalis') {
      c.strokeStyle = '#5a3a22'; c.lineWidth = Math.max(2, r * 0.035); c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 0.2, -r * 0.22); c.quadraticCurveTo(0, -r * 0.26, r * 0.2, -r * 0.2); c.stroke();
      line(c, 0, -r * 0.24, 0, -r * 0.13, 'rgba(232,240,230,.75)', lw);
      c.fillStyle = gl(c, -r * 0.1, -r * 0.12, r * 0.1, r * 0.2, ['#a8efd2', '#4fb79b', '#1f6e6c']);
      c.beginPath(); c.moveTo(0, -r * 0.13); c.bezierCurveTo(r * 0.13, -r * 0.04, r * 0.11, r * 0.14, 0, r * 0.21); c.bezierCurveTo(-r * 0.11, r * 0.14, -r * 0.13, -r * 0.04, 0, -r * 0.13); c.closePath(); c.fill(); c.strokeStyle = 'rgba(12,46,48,.75)'; c.lineWidth = lw; c.stroke();
      c.fillStyle = P.heart; for (const [sx, sy] of [[-0.05, 0], [0.05, 0.04], [0, 0.1]]) { c.beginPath(); c.arc(sx * r, sy * r, r * 0.022, 0, TAU); c.fill(); }
    } else { c.rotate(Math.PI / 2); moth(c, -r * 0.02, 0, r * 0.0135, { flap: 0.92, glow: 0.8 }); }
    c.restore(); c.restore();
  }
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4]) {
    line(c, cx - Math.cos(a) * r, cy - Math.sin(a) * r, cx + Math.cos(a) * r, cy + Math.sin(a) * r, '#182531', Math.max(3, r * 0.055));
    line(c, cx - Math.cos(a) * r * 0.98, cy - Math.sin(a) * r * 0.98, cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.98, 'rgba(246,217,138,.55)', Math.max(1.2, r * 0.018));
  }
  ring(c, cx, cy, r * 0.2, r * 0.1);
  c.fillStyle = grs(c, cx - 2, cy - 2, 1, cx, cy, r * 0.1, [[0, '#fff0bd'], [0.6, P.br], [1, P.bl]]); c.beginPath(); c.arc(cx, cy, r * 0.1, 0, TAU); c.fill();
}
/* the Moon Gate ring, shared by the room and the zoom */
export function moonRingLayout(cx, cy, R, phase, ringAngle) {
  const medallions = [];
  for (let i = 0; i < 8; i += 1) { const a = -Math.PI / 2 + (i * TAU) / 8 + ringAngle; medallions.push({ index: i, x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, active: i === phase, phase: MOON_PHASES[i] }); }
  return { cx, cy, R, medallions, socket: { x: cx, y: cy, r: R * 0.34 }, active: medallions[phase] };
}
export function paintMoonRing(c, cx, cy, R, phase, ringAngle, o = {}) {
  const medR = o.medallionR ?? R * 0.145, socketed = o.socketed !== false, t = o.animT ?? 0;
  const layout = moonRingLayout(cx, cy, R, phase, ringAngle);
  c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(cx + 3, cy + 4, R * 1.2 + 10, 0, TAU); c.fill();
  c.fillStyle = grs(c, cx - R * 0.2, cy - R * 0.25, R * 0.1, cx, cy, R * 1.2 + 8, [[0, '#123240'], [0.55, '#0a1d28'], [1, '#061018']]); c.beginPath(); c.arc(cx, cy, R * 1.2 + 8, 0, TAU); c.fill();
  const rand = makeRandom(9911);
  for (let i = 0; i < 14; i += 1) { const a = rand() * TAU, rd = rand() * R * 0.92; c.fillStyle = `rgba(196,226,240,${(0.12 + rand() * 0.3).toFixed(3)})`; c.beginPath(); c.arc(cx + Math.cos(a) * rd, cy + Math.sin(a) * rd, 0.8 + rand() * 1.1, 0, TAU); c.fill(); }
  ring(c, cx, cy, R * 1.2, R * 0.87);
  for (let i = 0; i < 20; i += 1) { const a = (i / 20) * TAU; line(c, cx + Math.cos(a) * R * 1.15, cy + Math.sin(a) * R * 1.15, cx + Math.cos(a) * R * 1.195, cy + Math.sin(a) * R * 1.195, 'rgba(58,38,16,.6)', Math.max(1, R * 0.018)); }
  ring(c, cx, cy, R * 0.89, R * 0.8);
  c.fillStyle = grs(c, cx - R * 0.15, cy - R * 0.18, 2, cx, cy, R * 0.82, [[0, '#12303b'], [0.7, '#0a1d27'], [1, '#061017']]); c.beginPath(); c.arc(cx, cy, R * 0.79, 0, TAU); c.fill();
  for (const m of layout.medallions) {
    c.save(); c.translate(m.x, m.y);
    if (m.active) glow(c, 0, 0, medR * (socketed ? 3 : 2.2), `rgba(255,226,140,${(socketed ? 0.55 + 0.2 * Math.sin(t * 2.6) : 0.2).toFixed(3)})`);
    const dr = m.active ? medR * 1.2 : medR;
    c.fillStyle = grs(c, -dr * 0.3, -dr * 0.35, 1, 0, 0, dr, m.active ? [[0, '#4a3a1e'], [0.7, '#1a130b'], [1, '#060c11']] : [[0, '#1c2c36'], [0.7, '#0d1a22'], [1, '#060c11']]);
    c.beginPath(); c.arc(0, 0, dr, 0, TAU); c.fill();
    c.strokeStyle = m.active ? '#fff0b8' : 'rgba(201,150,63,.75)'; c.lineWidth = m.active ? Math.max(2.6, R * 0.05) : Math.max(1.6, R * 0.028); c.stroke();
    c.globalAlpha = !socketed && !m.active ? 0.55 : 1;
    moon(c, 0, 0, dr * 0.64, m.phase.kind, m.phase.waning, { lit: m.active ? '#fff6cc' : '#e8e2cd', dark: m.active ? 'rgba(12,10,8,.82)' : 'rgba(10,18,26,.85)', rim: 'rgba(232,226,205,.5)' });
    c.restore();
  }
  const py = cy - R * 1.2, pc = socketed ? '#ffe9a8' : '#8a7448';
  c.beginPath(); c.moveTo(cx, py + R * 0.28); c.lineTo(cx - R * 0.12, py + R * 0.02); c.lineTo(cx - R * 0.045, py - R * 0.16); c.lineTo(cx + R * 0.045, py - R * 0.16); c.lineTo(cx + R * 0.12, py + R * 0.02); c.closePath();
  c.fillStyle = pc; c.fill(); c.strokeStyle = 'rgba(44,28,10,.85)'; c.lineWidth = Math.max(1.4, R * 0.022); c.stroke();
  c.fillStyle = socketed ? P.heart : '#a08a5a'; c.beginPath(); c.arc(cx, py - R * 0.02, R * 0.05, 0, TAU); c.fill();
  const sr = layout.socket.r;
  c.fillStyle = grs(c, cx - sr * 0.3, cy - sr * 0.35, 2, cx, cy, sr * 1.1, [[0, P.bh], [0.45, P.br], [1, '#5e3f17']]); c.beginPath(); c.arc(cx, cy, sr * 1.06, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(40,24,8,.85)'; c.lineWidth = Math.max(1.4, R * 0.02); c.stroke();
  c.fillStyle = grs(c, cx, cy, 1, cx, cy, sr, [[0, '#0a1a22'], [1, '#040b10']]); c.beginPath(); c.arc(cx, cy, sr * 0.9, 0, TAU); c.fill();
  if (socketed) {
    glow(c, cx, cy, sr * 2.3, `rgba(214,196,255,${((0.5 + 0.25 * Math.sin(t * 2.4)) * 0.5).toFixed(3)})`);
    c.save(); c.translate(cx, cy); c.rotate(0.5); const sc = 1 + (o.pulse ?? 0) * 0.08; c.scale(sc, sc); paintItemIcon(c, 'moonpetal_key', 0, 0, sr * 1.7, false); c.restore();
    c.strokeStyle = `rgba(255,233,168,${(0.55 + 0.3 * Math.sin(t * 2.4)).toFixed(3)})`; c.lineWidth = Math.max(1.6, R * 0.025); c.beginPath(); c.arc(cx, cy, sr * 0.94, 0, TAU); c.stroke();
  } else {
    c.save(); c.translate(cx, cy); c.rotate(0.5);
    crescent(c, 0, 0, sr * 0.44); c.fillStyle = 'rgba(2,6,10,.96)'; c.fill();
    c.strokeStyle = 'rgba(246,217,138,.5)'; c.lineWidth = Math.max(1.2, R * 0.018); c.setLineDash([5, 4]); c.stroke(); c.restore();
  }
}
/** Curved text along the bottom of a circle, reading left to right. */
export function paintArcText(c, s, cx, cy, radius, centerAngle, font, color) {
  c.save(); c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  let total = 0; const ws = [];
  for (const ch of s) { const w = c.measureText(ch).width + 1.1; ws.push(w); total += w; }
  const delta = total / radius; let cur = 0, i = 0;
  for (const ch of s) {
    const a = centerAngle + delta / 2 - (cur + ws[i] / 2) / radius;
    c.save(); c.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius); c.rotate(a - Math.PI / 2); c.fillText(ch, 0, 0); c.restore();
    cur += ws[i]; i += 1;
  }
  c.restore();
}
/* the Glass Gate */
function gatePath(c) { c.beginPath(); c.moveTo(860, 704); c.lineTo(860, 306); c.quadraticCurveTo(860, 258, 908, 258); c.lineTo(1164, 258); c.quadraticCurveTo(1212, 258, 1212, 306); c.lineTo(1212, 704); c.closePath(); }
export const gateOpening = () => ({ x: 876, y: 272, w: 320, h: 420 });
export function paintGlassGate(c, state) {
  const g = ROOM.gate, gate = state.moonGate, t = state.animT;
  const openT = clamp(state.gateOpenT / (TIMING.doorOpenMs / 1000), 0, 1), eased = easeInOut(openT);
  rr(c, 842, 694, 388, 13, 3, gl(c, 0, 694, 0, 707, ['#61767e', '#2c3c44']));
  rr(c, 832, 706, 408, 14, 3, gl(c, 0, 706, 0, 720, ['#4a5e66', '#1d2b32']));
  c.save(); c.translate(6, 8); gatePath(c); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill(); c.restore();
  gatePath(c); c.fillStyle = gl(c, 860, 258, 1212, 704, ['#34495a', '#1a2a36', '#0b141c']); c.fill();
  const op = gateOpening();
  c.save(); rrPath(c, op.x, op.y, op.w, op.h, 8); c.clip(); paintNightGarden(c, op, openT, t); c.restore();
  if (eased < 0.98) {
    const fold = Math.max(0.035, 1 - eased * 0.965);
    for (const [dx, x, side] of [[op.x, op.x, 'left'], [op.x + op.w, op.x + 162, 'right']]) { c.save(); c.translate(dx, 0); c.scale(fold, 1); c.translate(-dx, 0); paintDoorLeaf(c, x, op.y, 158, op.h, side); c.restore(); }
    if (eased > 0.02) { c.fillStyle = `rgba(3,8,12,${(0.5 * eased).toFixed(3)})`; c.fillRect(op.x, op.y, op.w * 0.08 * eased, op.h); c.fillRect(op.x + op.w * (1 - 0.08 * eased), op.y, op.w * 0.08 * eased, op.h); }
  }
  if (openT > 0) glow(c, 1036, 470, 240, `rgba(190,240,220,${(0.16 * eased).toFixed(3)})`);
  gatePath(c); c.strokeStyle = '#0a1219'; c.lineWidth = 9; c.stroke();
  gatePath(c); c.strokeStyle = 'rgba(201,150,63,.62)'; c.lineWidth = 2.6; c.stroke();
  c.fillStyle = '#e2bd6c';
  for (let sy = 300; sy <= 660; sy += 60) for (const sx of [866, 1206]) { c.beginPath(); c.arc(sx, sy, 2.6, 0, TAU); c.fill(); }
  c.fillStyle = gl(c, 0, 690, 0, 697, [P.bh, P.br, P.bl]); c.fillRect(872, 690, 328, 6);
  const lockA = clamp(1 - openT * 2.2, 0, 1);
  if (lockA > 0.01) {
    c.save(); c.globalAlpha = lockA;
    const ready = gate.socketed && gate.phase === 4 && !gate.unlocked;
    if (ready) glow(c, g.ringX, g.ringY, 170, `rgba(255,226,140,${(0.16 + 0.05 * Math.sin(t * 2.2)).toFixed(3)})`);
    paintEngravedArc(c, g.ringX, g.ringY, g.ringR + 21, 'XOAY TRĂNG ĐẾN GIỜ BƯỚM THỨC');
    paintMoonRing(c, g.ringX, g.ringY, g.ringR, gate.phase, gate.ringAngle, { socketed: gate.socketed, pulse: gate.socketPulse, animT: t });
    paintGateHandle(c, g.handleX, g.handleY, ready, gate.handlePull, t);
    c.restore();
  }
  if (openT > 0.15) paintRisingMoths(c, openT, t);
}
function paintEngravedArc(c, cx, cy, rIn, s) {
  const rOut = rIn + 14, a0 = 0.64, a1 = Math.PI - 0.64;
  c.beginPath(); c.arc(cx, cy, rOut, a0, a1, false); c.arc(cx, cy, rIn, a1, a0, true); c.closePath();
  c.fillStyle = gl(c, cx - rOut, cy, cx + rOut, cy + rOut, ['#e8c271', '#c9963f', '#a4762e', '#6e4a1c']); c.fill();
  c.strokeStyle = 'rgba(44,28,10,.8)'; c.lineWidth = 1.4; c.stroke();
  paintArcText(c, s, cx, cy, rIn + 7.5, Math.PI / 2, `800 10.5px ${F.ui}`, '#2b1c0a');
}
function paintGateHandle(c, cx, cy, ready, pull, t) {
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(cx + 3, cy + 4, 30, 38, 0, 0, TAU); c.fill();
  c.fillStyle = gl(c, cx - 30, cy - 38, cx + 30, cy + 38, ['#e8c271', '#b58538', '#7c5824', '#4f3614']); c.beginPath(); c.ellipse(cx, cy, 29, 37, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(40,24,8,.85)'; c.lineWidth = 1.6; c.stroke();
  c.strokeStyle = 'rgba(255,240,190,.42)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(cx, cy, 25.5, 33.5, 0, 0, TAU); c.stroke();
  if (ready) glow(c, cx, cy, 62, `rgba(255,226,140,${(0.36 + 0.14 * Math.sin(t * 2.8)).toFixed(3)})`);
  rr(c, cx - 14, cy - 27, 28, 10, 3, '#8a6428'); rr(c, cx - 14, cy + 17, 28, 10, 3, '#8a6428');
  c.save(); c.translate(cx, cy - 22); c.rotate(pull > 0 ? -0.22 * pull : 0); c.translate(-cx, -(cy - 22));
  rr(c, cx - 7.5, cy - 24, 15, 50, 7, gl(c, cx - 8, 0, cx + 8, 0, ['#7c5824', P.bh, P.br, '#5e3f17']), 'rgba(40,24,8,.85)', 1.5);
  c.fillStyle = 'rgba(255,248,214,.5)'; c.beginPath(); c.ellipse(cx - 2.4, cy - 6, 2, 13, 0, 0, TAU); c.fill();
  c.restore();
}
function paintDoorLeaf(c, x, y, w, h, side) {
  rr(c, x, y, w, h, 5, gl(c, x, y, x + w, y + h, ['#2a3d4a', '#16242e', '#0b141b']), 'rgba(201,150,63,.42)', 2);
  for (const [px, py, pw, ph, arch] of [[x + 14, y + 18, w - 28, 104, 1], [x + 14, y + 136, w - 28, 118, 0], [x + 14, y + 268, w - 28, 132, 0]]) {
    const pane = () => { c.beginPath(); if (arch) { c.moveTo(px, py + ph); c.lineTo(px, py + 36); c.quadraticCurveTo(px + pw / 2, py - 12, px + pw, py + 36); c.lineTo(px + pw, py + ph); c.closePath(); } else rrPath(c, px, py, pw, ph, 4); };
    c.save(); pane(); c.clip();
    c.fillStyle = gl(c, px, py, px + pw, py + ph, ['rgba(30,88,104,.7)', 'rgba(14,46,66,.78)', 'rgba(6,18,38,.86)']); c.fillRect(px, py, pw, ph);
    c.fillStyle = grs(c, px + pw * 0.5, py + ph * 0.55, 2, px + pw * 0.5, py + ph * 0.55, pw * 0.62, [[0, 'rgba(190,235,220,.26)'], [1, 'rgba(190,235,220,0)']]); c.fillRect(px, py, pw, ph);
    for (let k = -ph; k < pw + ph; k += 40) { line(c, px + k, py, px + k + ph, py + ph, 'rgba(8,16,24,.5)', 2); line(c, px + k, py + ph, px + k + ph, py, 'rgba(8,16,24,.5)', 2); }
    c.fillStyle = 'rgba(210,240,250,.09)'; c.beginPath(); c.moveTo(px + pw * 0.12, py); c.lineTo(px + pw * 0.32, py); c.lineTo(px + pw * 0.02, py + ph); c.lineTo(px - pw * 0.18, py + ph); c.closePath(); c.fill();
    c.restore(); pane(); c.strokeStyle = 'rgba(201,150,63,.55)'; c.lineWidth = 2.2; c.stroke();
  }
  const kx = side === 'left' ? x + w - 18 : x + 18, ky = y + h * 0.62;
  c.fillStyle = grs(c, kx - 2, ky - 2, 1, kx, ky, 8, [[0, '#fff0bd'], [0.5, P.br], [1, '#5e3f17']]); c.beginPath(); c.arc(kx, ky, 7.5, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(40,24,8,.8)'; c.lineWidth = 1.2; c.stroke();
}
function paintNightGarden(c, o, openT, t) {
  const cx = o.x + o.w / 2, X = o.x, Y = o.y, W = o.w, H = o.h;
  c.fillStyle = gl(c, 0, Y, 0, Y + H, ['#081a33', '#0f3a55', '#1c6a70', '#2a8a7a']); c.fillRect(X, Y, W, H);
  const r = makeRandom(3301);
  for (let i = 0; i < 26; i += 1) { c.fillStyle = `rgba(230,244,255,${(0.2 + r() * 0.6).toFixed(3)})`; c.beginPath(); c.arc(X + r() * W, Y + 20 + r() * 190, 0.6 + r() * 1.2, 0, TAU); c.fill(); }
  const mx = cx - 8, my = Y + 150, bright = 0.5 + 0.5 * openT;
  glow(c, mx, my, 130, `rgba(247,241,217,${(0.34 * bright + 0.1).toFixed(3)})`);
  c.fillStyle = grs(c, mx - 10, my - 10, 2, mx, my, 34, [[0, '#fffef5'], [0.6, '#f4ecd2'], [1, '#cfc4a0']]); c.beginPath(); c.arc(mx, my, 33, 0, TAU); c.fill();
  c.fillStyle = '#0d3a3c'; c.beginPath(); c.moveTo(X, Y + 300); c.quadraticCurveTo(X + 70, Y + 250, cx - 30, Y + 282); c.quadraticCurveTo(X + W - 50, Y + 305, X + W, Y + 268); c.lineTo(X + W, Y + H); c.lineTo(X, Y + H); c.closePath(); c.fill();
  c.fillStyle = '#0b2f32';
  for (const [tx, th] of [[X + 34, 118], [X + 68, 84], [X + W - 36, 126], [X + W - 74, 90]]) { c.beginPath(); c.moveTo(tx - 11, Y + 330); c.quadraticCurveTo(tx - 19, Y + 330 - th * 0.55, tx, Y + 330 - th); c.quadraticCurveTo(tx + 19, Y + 330 - th * 0.55, tx + 11, Y + 330); c.closePath(); c.fill(); }
  c.fillStyle = '#0e4238';
  for (const [bx, dir] of [[X, 1], [X + W, -1]]) { c.beginPath(); c.moveTo(bx, Y + 330); c.quadraticCurveTo(bx + dir * 92, Y + 308, bx + dir * 128, Y + 356); c.quadraticCurveTo(bx + dir * 116, Y + 398, bx + dir * 40, Y + 420); c.lineTo(bx, Y + 420); c.closePath(); c.fill(); }
  c.beginPath(); c.moveTo(cx - 14, Y + 290); c.bezierCurveTo(cx + 36, Y + 330, cx - 70, Y + 366, cx - 54, Y + 400); c.lineTo(cx + 62, Y + 400); c.bezierCurveTo(cx + 44, Y + 360, cx + 116, Y + 330, cx + 22, Y + 290); c.closePath();
  c.fillStyle = gl(c, 0, Y + 290, 0, Y + 400, ['rgba(240,238,214,.92)', 'rgba(190,212,200,.78)', 'rgba(140,190,180,.7)']); c.fill();
  c.strokeStyle = 'rgba(232,246,236,.4)'; c.lineWidth = 2; c.stroke();
  const r2 = makeRandom(8802);
  for (let i = 0; i < 30; i += 1) {
    const fx = X + 12 + r2() * (W - 24), fy = Y + 316 + r2() * 90;
    if (Math.abs(fx - cx) < 52 - (fy - Y - 316) * 0.1) continue;
    c.fillStyle = i % 3 === 0 ? 'rgba(226,196,255,.9)' : i % 3 === 1 ? 'rgba(255,226,122,.85)' : 'rgba(146,230,166,.75)'; c.beginPath(); c.arc(fx, fy, 1.6 + r2() * 1.6, 0, TAU); c.fill();
  }
  const vis = 0.4 + 0.6 * openT;
  for (let i = 0; i < 9; i += 1) {
    const fx = X + 20 + ((i * 53) % (W - 40)) + Math.sin(t * 0.7 + i) * 12, fy = Y + 200 + ((i * 37) % 180) + Math.cos(t * 0.6 + i * 1.3) * 10, tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.8 + i * 2));
    c.fillStyle = `rgba(255,226,140,${(0.5 * tw * vis).toFixed(3)})`; c.beginPath(); c.arc(fx, fy, 5, 0, TAU); c.fill();
    c.fillStyle = `rgba(255,248,210,${(0.9 * tw * vis).toFixed(3)})`; c.beginPath(); c.arc(fx, fy, 1.8, 0, TAU); c.fill();
  }
  if (openT > 0.2) for (const [sx, w] of [[cx - 40, 26], [cx + 20, 34], [cx + 80, 18]]) { c.fillStyle = `rgba(220,250,235,${(0.22 * openT).toFixed(3)})`; c.beginPath(); c.moveTo(sx, Y); c.lineTo(sx + w, Y); c.lineTo(sx + w - 70, Y + H); c.lineTo(sx - 70, Y + H); c.closePath(); c.fill(); }
}
function paintRisingMoths(c, openT, t) {
  const visible = clamp((openT - 0.15) / 0.4, 0, 1);
  for (let i = 0; i < 7; i += 1) {
    const u = (t * (0.085 + i * 0.008) + i * 0.143) % 1, alpha = Math.sin(Math.min(1, u * 1.15) * Math.PI) * visible;
    if (alpha <= 0.02) continue;
    moth(c, 1036 + Math.sin(u * 7.2 + i * 2.1) * (62 - u * 28) + (i - 3) * 9, 652 - u * 470, 0.62 + (i % 3) * 0.16 - u * 0.12, { flap: 0.35 + 0.6 * Math.abs(Math.sin(t * 9 + i * 1.7)), rotate: Math.sin(t * 1.4 + i) * 0.35, alpha, glow: 1 });
  }
  if (openT > 0.4) for (let i = 0; i < 5; i += 1) {
    const u = (t * 0.12 + i * 0.19) % 1;
    c.save(); c.translate(975 + i * 32 + Math.sin(t * 1.3 + i) * 18, 690 - u * 420); c.rotate(t * 0.8 + i);
    petal(c, 0, 0, 0, 12, 5, [P.petal1, '#fbf8ff'], 0.75 * Math.sin(u * Math.PI) * visible); c.restore();
  }
}
