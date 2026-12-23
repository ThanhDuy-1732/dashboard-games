// Close-up overlays for the three locks — keypad, seed dial and Moon Gate — with layout, hit-testing, key and wheel handling, and drawing.
import { PALETTE as P, FONTS as F } from './config.js';
import { ZOOM_COPY } from './story.js';
import { TAU, clamp, easeOut, dist2, pointInRect, rgba } from './util.js';
import { gl, grs, glow, rr, plate, check, caps, text } from './room/paint-brush.js';
import { paintMoonRing, moonRingLayout } from './room/paint-gate.js';
import { paintPressedSpecimen, paintSpecimenIcon, paintDialWheel } from './room/paint-cabinet.js';
import { paintHudTop, paintToast, paintInventoryBar, paintZoomCloseButton } from './room/paint-hud.js';
import { keypadDisplay } from './locks/potting-keypad.js';
import { MOON_PHASES } from './locks/moon-gate.js';
import { paintItemIcon } from './inventory.js';
export const ZOOM_KINDS = ['keypad', 'dial', 'moon-gate'];
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'enter'];
const closeAt = (x, y) => ({ x, y, w: 58, h: 34 });
export const createZoom = (kind) => ({ kind, hover: null, focusWheel: 0, wobble: 0, spinT: [0, 0, 0], shiver: 0 });
export function zoomLayout(kind) {
  if (kind === 'keypad') {
    return {
      kind, card: { x: 240, y: 92, w: 800, h: 590 }, keys: KEYS.map((id, i) => ({ id, x: 692 + (i % 3) * 106, y: 214 + Math.floor(i / 3) * 86, w: 96, h: 76 })),
      windows: [0, 1, 2].map((i) => ({ x: 303 + i * 110, y: 225, w: 98, h: 102 })), close: closeAt(962, 108), footerY: 658,
    };
  }
  if (kind === 'dial') {
    const wheels = [0, 1, 2].map((i) => ({ index: i, x: 286 + i * 152, y: 326, r: 58, label: ['LÁ', 'NỤ', 'HOA'][i], kind: ['leaf', 'bud', 'bloom'][i] })), arrows = [];
    for (const w of wheels) arrows.push({ id: `prev:${w.index}`, wheel: w.index, dir: -1, x: w.x - 44, y: 404, w: 40, h: 30 }, { id: `next:${w.index}`, wheel: w.index, dir: 1, x: w.x + 4, y: 404, w: 40, h: 30 });
    return { kind, card: { x: 146, y: 76, w: 988, h: 624 }, wheels, arrows, handle: { x: 273, y: 512, w: 330, h: 54 }, cluePanel: { x: 682, y: 180, w: 426, h: 470 }, close: closeAt(1056, 92), footerY: 680 };
  }
  return {
    kind, card: { x: 270, y: 60, w: 740, h: 642 }, ring: { cx: 640, cy: 366, R: 132, medallionR: 23 },
    arrows: [{ id: 'prev', x: 436, y: 342, w: 48, h: 48, dir: -1 }, { id: 'next', x: 796, y: 342, w: 48, h: 48, dir: 1 }],
    handle: { x: 512, y: 580, w: 256, h: 52 }, close: closeAt(932, 76), labelY: 552, footerY: 688,
  };
}
/** Which zoom control sits under (x, y), or null. */
export function zoomHit(game, x, y) {
  const z = game.zoom; if (!z) return null;
  const l = zoomLayout(z.kind);
  if (pointInRect(x, y, l.close)) return 'close';
  if (z.kind === 'keypad') { for (const k of l.keys) if (pointInRect(x, y, k)) return `key:${k.id}`; return null; }
  if (z.kind === 'dial') {
    if (pointInRect(x, y, l.handle)) return 'handle';
    for (const a of l.arrows) if (pointInRect(x, y, a)) return a.id;
    for (const w of l.wheels) if (dist2(x, y, w.x, w.y) <= (w.r + 10) ** 2) return `wheel:${w.index}`;
    return null;
  }
  if (pointInRect(x, y, l.handle)) return 'handle';
  for (const a of l.arrows) if (pointInRect(x, y, a)) return a.id;
  const g = game.state.moonGate, r = moonRingLayout(l.ring.cx, l.ring.cy, l.ring.R, g.phase, g.ringAngle);
  if (dist2(x, y, r.cx, r.cy) <= 2304) return 'socket';
  for (const m of r.medallions) if (dist2(x, y, m.x, m.y) <= 1024) return `med:${m.index}`;
  return null;
}
export function clickZoomOverlay(game, x, y, act) { const hit = zoomHit(game, x, y); if (!hit) return false; handleZoomControl(game, hit, act); return true; }
export function handleZoomControl(game, hit, act) {
  const z = game.zoom; if (!z) return;
  if (hit === 'close') return act.closeZoom();
  if (z.kind === 'keypad') { if (hit.startsWith('key:')) act.keypadKey(hit.slice(4)); return; }
  if (z.kind === 'dial') {
    if (hit === 'handle') return act.dialHandle();
    if (hit.startsWith('wheel:')) { const i = +hit.slice(6); act.dialFocus(i); return act.dialStep(i, 1); }
    if (hit.startsWith('prev:') || hit.startsWith('next:')) { const [d, i] = hit.split(':'); return act.dialStep(+i, d === 'next' ? 1 : -1); }
    return;
  }
  if (hit === 'handle') act.pullHandle(); else if (hit === 'prev') act.stepPhase(-1); else if (hit === 'next') act.stepPhase(1);
  else if (hit === 'socket') act.socketKey(); else if (hit.startsWith('med:')) act.setPhase(+hit.slice(4));
}
export function handleZoomKey(game, key, code, act) {
  const z = game.zoom; if (!z) return false;
  const esc = key === 'Escape', arrow = ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'].includes(key), back = key === 'ArrowLeft' || key === 'ArrowDown';
  if (z.kind === 'keypad') {
    if (key.length === 1 && key >= '0' && key <= '9') { act.keypadKey(key); return true; }
    if (key === 'Backspace' || key === 'Delete') { act.keypadKey('back'); return true; }
    if (key === 'Enter') { act.keypadKey('enter'); return true; }
    return esc && (act.closeZoom(), true);
  }
  if (z.kind === 'dial') {
    if (arrow) { act.dialStep(z.focusWheel, back ? -1 : 1); return true; }
    if (key >= '1' && key <= '3') { act.dialFocus(+key - 1); return true; }
    if (key === 'Enter') { act.dialHandle(); return true; }
    return esc && (act.closeZoom(), true);
  }
  if (arrow) { act.stepPhase(back ? -1 : 1); return true; }
  if (key === ' ' || key === 'Spacebar' || code === 'Space') { act.socketKey(); return true; }
  if (key === 'Enter') { act.pullHandle(); return true; }
  return esc && (act.closeZoom(), true);
}
export function handleZoomWheel(game, x, y, dy, act) {
  const z = game.zoom; if (!z) return false;
  if (z.kind === 'dial') { for (const w of zoomLayout('dial').wheels) if (dist2(x, y, w.x, w.y) <= (w.r + 22) ** 2) { act.dialFocus(w.index); act.dialStep(w.index, dy < 0 ? 1 : -1); return true; } }
  else if (z.kind === 'moon-gate') { act.stepPhase(dy < 0 ? 1 : -1); return true; }
  return false;
}
export function drawOverlayDim(c, alpha = 0.68) {
  c.fillStyle = `rgba(3,9,16,${alpha})`; c.fillRect(0, 0, 1280, 800);
  c.fillStyle = grs(c, 640, 400, 180, 640, 400, 760, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]); c.fillRect(0, 0, 1280, 800);
}
export function drawZoomOverlay(c, game) {
  const z = game.zoom; if (!z) return;
  const l = zoomLayout(z.kind), k = l.card, cl = l.close;
  c.save(); drawOverlayDim(c, 0.66);
  rr(c, k.x + 8, k.y + 12, k.w, k.h, 20, 'rgba(0,0,0,.5)');
  rr(c, k.x, k.y, k.w, k.h, 20, gl(c, k.x, k.y, k.x + k.w * 0.4, k.y + k.h, ['rgba(12,34,46,.985)', 'rgba(8,24,34,.985)', 'rgba(4,14,22,.99)']), rgba(P.br, 0.78), 2.6);
  rr(c, k.x + 7, k.y + 7, k.w - 14, k.h - 14, 14, null, 'rgba(246,217,138,.22)', 1);
  for (const [x, y, dx, dy] of [[k.x + 16, k.y + 16, 1, 1], [k.x + k.w - 16, k.y + 16, -1, 1], [k.x + 16, k.y + k.h - 16, 1, -1], [k.x + k.w - 16, k.y + k.h - 16, -1, -1]]) {
    c.fillStyle = 'rgba(246,217,138,.75)'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); c.strokeStyle = 'rgba(201,150,63,.6)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(x + dx * 7, y); c.lineTo(x + dx * 22, y); c.moveTo(x, y + dy * 7); c.lineTo(x, y + dy * 22); c.stroke();
  }
  c.save(); c.translate(cl.x - 1182, cl.y - 76); paintZoomCloseButton(c, z.hover === 'close'); c.restore();
  if (z.kind === 'keypad') keypadZoom(c, game, l); else if (z.kind === 'dial') dialZoom(c, game, l); else gateZoom(c, game, l);
  paintHudTop(c, game); paintToast(c, game.state); paintInventoryBar(c, game);
  c.restore();
}
function header(c, k, title, sub) {
  text(c, title, k.x + 44, k.y + 46, `700 34px ${F.title}`, '#f8f2e0');
  if (sub) text(c, sub, k.x + 46, k.y + 80, `500 17.5px ${F.ui}`, 'rgba(190,212,214,.92)');
}
function keypadZoom(c, game, l) {
  const kp = game.state.keypad, z = game.zoom, sh = kp.wrongShake;
  header(c, l.card, ZOOM_COPY.keypadTitle, ZOOM_COPY.keypadSub);
  c.save(); c.translate(sh > 0 ? Math.sin(sh * 32) * 6 * sh : 0, 0);
  rr(c, 279, 209, 376, 134, 12, gl(c, 284, 214, 650, 338, [P.bh, P.br, '#8a6226', '#5e3f17']));
  rr(c, 284, 214, 366, 124, 8, 'rgba(3,9,13,.97)');
  const digits = keypadDisplay(kp);
  l.windows.forEach((w, i) => {
    rr(c, w.x, w.y, w.w, w.h, 8, 'rgba(1,5,8,.95)', sh > 0 ? `rgba(224,100,90,${(0.45 + sh * 0.55).toFixed(3)})` : kp.solved ? 'rgba(143,227,163,.85)' : 'rgba(246,217,138,.34)', 2);
    if (digits[i] !== null) text(c, digits[i], w.x + 49, w.y + 55, `800 78px ${F.ui}`, sh > 0 ? '#ff9a8e' : kp.solved ? '#c9f7d2' : '#f8f1df', 'center');
    else { c.fillStyle = 'rgba(246,217,138,.25)'; c.fillRect(w.x + 33, w.y + 48, 32, 6); }
  });
  c.restore();
  const m = kp.solved ? [ZOOM_COPY.keypadSolved, P.ok] : sh > 0 ? [ZOOM_COPY.keypadWrong, '#ff9a8e'] : kp.digits.length ? [`${kp.digits.length} of 3 digits — Enter or ✓ to try`, '#ffe9a8'] : [ZOOM_COPY.keypadIdle, 'rgba(190,212,214,.9)'];
  text(c, m[0], 467, 374, `600 18px ${F.ui}`, m[1], 'center');
  if (kp.solved) { glow(c, 467, 434, 80, 'rgba(143,227,163,.18)'); paintItemIcon(c, 'shears', 381, 434, 54, false); text(c, 'Kéo → vật phẩm', 419, 426, `700 17px ${F.ui}`, '#d6f0de'); text(c, 'Ô 1 · cắt dây leo gai', 419, 450, `500 14px ${F.ui}`, 'rgba(190,212,214,.85)'); }
  else { text(c, 'Ba vầng trăng đếm sao từ trái sang phải.', 467, 428, `500 15.5px ${F.ui}`, 'rgba(156,179,184,.85)', 'center'); text(c, 'khuyết · bán nguyệt · tròn', 467, 456, `600 14px ${F.ui}`, 'rgba(246,217,138,.8)', 'center'); }
  for (const k of l.keys) {
    const hov = z.hover === `key:${k.id}`, off = kp.solved, en = k.id === 'enter', bk = k.id === 'back';
    rr(c, k.x, k.y + (hov && !off ? 2 : 0), k.w, k.h - 4, 11, off ? 'rgba(40,60,60,.45)' : gl(c, k.x, k.y, k.x + k.w * 0.3, k.y + k.h, en ? ['#c9f0d4', '#7fc998', '#2f7a55'] : bk ? ['#e8c271', '#b58538', '#6e4a1c'] : [P.bh, P.br, '#8a6226', '#5e3f17']), 'rgba(44,28,10,.75)', 1.6);
    text(c, bk ? '⌫ xóa' : en ? '✓' : k.id, k.x + 48, k.y + k.h / 2 + (en ? 3 : 1), bk ? `800 15px ${F.ui}` : en ? `800 20px ${F.ui}` : `800 34px ${F.ui}`, en ? '#06281a' : '#2c1c0a', 'center');
  }
  text(c, ZOOM_COPY.keypadHint, 640, l.footerY, `500 14px ${F.ui}`, 'rgba(156,179,184,.85)', 'center');
}
function dialZoom(c, game, l) {
  const d = game.state.seedDial, z = game.zoom;
  header(c, l.card, ZOOM_COPY.dialTitle, ZOOM_COPY.dialSub);
  for (const w of l.wheels) {
    plate(c, w.x - 56, w.y - 142, 112, 42, 8);
    paintSpecimenIcon(c, w.kind, w.x - 28, w.y - 121, 24, '#2c1c0a');
    text(c, w.label, w.x + 18, w.y - 120, `800 17px ${F.ui}`, '#2c1c0a', 'center');
    const wob = d.wrongShake ? Math.sin(d.wrongShake * 28 + w.index) * 0.06 * d.wrongShake : 0;
    c.save(); c.translate(w.x, w.y); c.rotate(wob);
    if (z.focusWheel === w.index) {
      glow(c, 0, 0, w.r + 46, 'rgba(255,226,140,.16)');
      c.strokeStyle = 'rgba(255,233,168,.9)'; c.lineWidth = 3; c.setLineDash([10, 7]); c.beginPath(); c.arc(0, 0, w.r + 14, 0, TAU); c.stroke(); c.setLineDash([]);
    }
    paintDialWheel(c, 0, 0, w.r, d.wheels[w.index], { pulse: d.spinPulse[w.index], solved: d.solved });
    const spin = z.spinT[w.index];
    if (spin > 0) {
      const p = clamp(spin / 0.32, 0, 1), a = -Math.PI * 0.68 + 0.9 * easeOut(1 - p) + 0.25;
      c.strokeStyle = `rgba(255,233,168,${(0.35 + 0.65 * p).toFixed(3)})`; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, w.r + 26, -Math.PI * 0.68, a); c.stroke();
      c.save(); c.translate(Math.cos(a) * (w.r + 26), Math.sin(a) * (w.r + 26)); c.rotate(a + Math.PI / 2);
      c.fillStyle = `rgba(255,233,168,${(0.4 + 0.6 * p).toFixed(3)})`; c.beginPath(); c.moveTo(9, 0); c.lineTo(-5, -7); c.lineTo(-5, 7); c.closePath(); c.fill(); c.restore();
    }
    c.restore();
    for (const a of l.arrows.filter((v) => v.wheel === w.index)) {
      const hov = z.hover === a.id, mx = a.x + 20, my = a.y + 15;
      rr(c, a.x, a.y, a.w, a.h, 9, hov ? 'rgba(58,82,88,.95)' : gl(c, a.x, a.y, a.x + a.w, a.y + a.h, ['#e8c271', '#b58538', '#6e4a1c']), hov ? '#fff3c8' : 'rgba(44,28,10,.78)', 1.5);
      c.fillStyle = '#2c1c0a'; c.beginPath();
      if (a.dir < 0) { c.moveTo(mx - 7, my); c.lineTo(mx + 6, my - 8); c.lineTo(mx + 6, my + 8); } else { c.moveTo(mx + 7, my); c.lineTo(mx - 6, my - 8); c.lineTo(mx - 6, my + 8); }
      c.closePath(); c.fill();
    }
  }
  const hb = l.handle, hov = z.hover === 'handle';
  c.save();
  if (d.solved) {
    rr(c, hb.x, hb.y, hb.w, hb.h, 13, gl(c, hb.x, hb.y, hb.x, hb.y + hb.h, ['rgba(40,96,70,.95)', 'rgba(16,52,38,.97)']), 'rgba(143,227,163,.85)', 2);
    check(c, hb.x + 34, hb.y + 27, 11);
    text(c, ZOOM_COPY.dialSolved, hb.x + 56, hb.y + 28, `700 17px ${F.ui}`, '#d6f0de');
    paintItemIcon(c, 'watering_can', hb.x + hb.w - 42, hb.y + 27, 42, false);
  } else {
    c.translate(d.wrongShake ? Math.sin(d.wrongShake * 30) * 5 * d.wrongShake : 0, hov ? -1.5 : 0);
    rr(c, hb.x, hb.y, hb.w, hb.h, 13, hov ? gl(c, hb.x, hb.y, hb.x, hb.y + hb.h, ['#fff0bd', '#e0b45c', '#8a6226']) : gl(c, hb.x, hb.y, hb.x, hb.y + hb.h, [P.bh, P.br, '#8a6226', '#5e3f17']), 'rgba(44,28,10,.85)', 2);
    c.fillStyle = 'rgba(255,248,214,.3)'; c.beginPath(); c.ellipse(hb.x + 165, hb.y + 8, 105, 3.2, 0, 0, TAU); c.fill();
    c.strokeStyle = '#2c1c0a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(377, 550); c.lineTo(377, 531); c.lineTo(393, 527); c.stroke();
    text(c, ZOOM_COPY.dialHandle, 469, 540, `800 21px ${F.ui}`, '#2c1c0a', 'center');
  }
  c.restore();
  const p = l.cluePanel;
  rr(c, p.x, p.y, p.w, p.h, 12, gl(c, p.x, p.y, p.x + p.w, p.y + p.h, ['#f4e9cd', '#e7d6b0', '#cdb689']), 'rgba(74,50,26,.75)', 2);
  caps(c, ZOOM_COPY.dialClueTitle, p.x + 213, p.y + 30, { size: 12, spacing: 1.6, weight: 800, align: 'center', color: '#5a3d1e' });
  c.fillStyle = 'rgba(90,62,34,.35)'; c.fillRect(p.x + 24, p.y + 48, 378, 1.4);
  for (let i = 0; i < 3; i += 1) {
    const cy = p.y + 114 + i * 130, kind = ['leaf', 'bud', 'bloom'][i];
    if (i) { c.fillStyle = 'rgba(90,62,34,.28)'; c.fillRect(p.x + 24, cy - 65, 378, 1.2); }
    c.save(); c.translate(p.x + 102, cy); c.fillStyle = 'rgba(110,78,40,.1)'; c.beginPath(); c.arc(0, 0, 58, 0, TAU); c.fill(); paintPressedSpecimen(c, kind, 0, 0, 2.08); c.restore();
    paintSpecimenIcon(c, kind, p.x + 200, cy - 36, 30, '#6a4520');
    text(c, ['LÁ', 'NỤ', 'HOA'][i], p.x + 224, cy - 35, `800 22px ${F.ui}`, '#3a2a18');
    text(c, `× ${[4, 2, 7][i]}`, p.x + 200, cy + 16, `700 46px ${F.title}`, '#8a3a2a');
  }
  text(c, 'Theo các khung hoa ép.', p.x + 213, p.y + p.h - 22, `italic 600 15.5px ${F.title}`, 'rgba(90,62,34,.85)', 'center');
  text(c, ZOOM_COPY.dialHint, 640, l.footerY, `500 13.5px ${F.ui}`, 'rgba(156,179,184,.85)', 'center');
}
function gateZoom(c, game, l) {
  const s = game.state, g = s.moonGate, z = game.zoom, r = l.ring, k = l.card;
  header(c, k, ZOOM_COPY.gateTitle, null);
  caps(c, ZOOM_COPY.gateSub, k.x + 46, k.y + 82, { size: 11, spacing: 2.2, weight: 800, color: 'rgba(246,217,138,.9)' });
  c.save(); c.translate(g.wrongShiver ? Math.sin(g.wrongShiver * 30) * 5 * g.wrongShiver : 0, 0);
  paintMoonRing(c, r.cx, r.cy, r.R, g.phase, g.ringAngle, { medallionR: r.medallionR, socketed: g.socketed, pulse: g.socketPulse, animT: s.animT });
  for (const a of l.arrows) {
    const hov = z.hover === a.id, x = a.x + 24, y = a.y + 24;
    c.fillStyle = hov ? 'rgba(46,72,80,.96)' : 'rgba(10,28,38,.92)'; c.beginPath(); c.arc(x, y, 23, 0, TAU); c.fill(); c.strokeStyle = hov ? '#fff3c8' : 'rgba(201,150,63,.8)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = hov ? '#fff3c8' : P.bh; c.beginPath();
    if (a.dir < 0) { c.moveTo(x - 8, y); c.lineTo(x + 7, y - 10); c.lineTo(x + 7, y + 10); } else { c.moveTo(x + 8, y); c.lineTo(x - 7, y - 10); c.lineTo(x - 7, y + 10); }
    c.closePath(); c.fill();
  }
  if ((s.selectedItem === 'moonpetal_key' && !g.socketed) || z.hover === 'socket') {
    c.strokeStyle = `rgba(255,233,168,${(0.45 + 0.45 * (0.5 + 0.5 * Math.sin(s.animT * 4))).toFixed(3)})`; c.lineWidth = 3; c.setLineDash([7, 6]); c.beginPath(); c.arc(r.cx, r.cy, 52, 0, TAU); c.stroke(); c.setLineDash([]);
  }
  text(c, g.socketed ? 'ĐÃ GẮN' : 'KHE KHÓA', r.cx, r.cy + 68, `700 11px ${F.ui}`, g.socketed ? 'rgba(255,233,168,.95)' : 'rgba(190,212,214,.85)', 'center');
  c.restore();
  const full = g.phase === 4, ready = g.socketed && full && !g.unlocked, hb = l.handle, y = hb.y - (z.hover === 'handle' ? 1.5 : 0);
  text(c, MOON_PHASES[g.phase].short, r.cx, l.labelY, `800 23px ${F.ui}`, !g.socketed ? 'rgba(156,179,184,.8)' : full ? '#ffe9a8' : P.cream, 'center');
  if (!g.socketed) text(c, ZOOM_COPY.gateLocked, r.cx, l.labelY + 20, `500 13.5px ${F.ui}`, 'rgba(156,179,184,.8)', 'center');
  if (ready) glow(c, 640, 606, 170, `rgba(255,226,140,${(0.24 + 0.1 * Math.sin(s.animT * 3)).toFixed(3)})`);
  rr(c, hb.x, y, hb.w, hb.h, 13, ready ? gl(c, hb.x, hb.y, hb.x, hb.y + hb.h, [z.hover === 'handle' ? '#fff6d2' : '#ffe9a8', '#e0b45c', '#8a6226']) : gl(c, hb.x, hb.y, hb.x, hb.y + hb.h, ['#b9a887', '#8b7a5e', '#4c4030']), ready ? 'rgba(60,38,12,.85)' : 'rgba(40,34,24,.8)', 2);
  c.strokeStyle = ready ? '#2c1c0a' : 'rgba(30,24,16,.75)'; c.lineWidth = 3.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(552, y + 15); c.lineTo(552, y + 33); c.stroke(); c.beginPath(); c.arc(552, y + 29, 8, Math.PI * 0.1, Math.PI * 1.1, true); c.stroke();
  text(c, ready ? `${ZOOM_COPY.handle} — the moon is full` : ZOOM_COPY.handle, 654, y + 27, `800 19px ${F.ui}`, ready ? '#2c1c0a' : 'rgba(30,24,16,.75)', 'center');
  text(c, ZOOM_COPY.gateHint, 640, l.footerY, `500 13.5px ${F.ui}`, 'rgba(156,179,184,.85)', 'center');
}
