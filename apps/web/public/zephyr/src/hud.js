import { CRAFT, INK, FONT, VIEW } from './config.js';
import { KT, FT, DEG, clamp, wrap360, wrapPi, fmtInt, rgba, TAU, smoothstep } from './util.js';
import { project } from './camera.js';
import { panel, text, pill, roundButton, soundGlyph, pauseGlyph, diamond, planeGlyph, divider } from './ui.js';
export const HUD_BUTTONS = { mute: { x: 924, y: 52, r: 20 }, pause: { x: 970, y: 52, r: 20 } };
const DS = Math.PI * 0.75, DW = Math.PI * 1.5;
const polar = (x, y, r, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
const T = text;
// Chữ trên canvas điện thoại bị thu nhỏ theo khung, nên phóng riêng phần chữ quanh một điểm.
const zoomAt = (c, x, y, k) => { c.translate(x, y); c.scale(k, k); c.translate(-x, -y); };
function dial(c, cx, cy, r, o) {
  c.save();
  const bez = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  bez.addColorStop(0, '#f6d797'); bez.addColorStop(0.35, '#c09050'); bez.addColorStop(0.65, '#8a5e30'); bez.addColorStop(1, '#e2b672');
  c.beginPath(); c.arc(cx, cy, r + 6, 0, TAU); c.fillStyle = bez; c.fill();
  c.beginPath(); c.arc(cx, cy, r + 1.5, 0, TAU); c.fillStyle = '#0a1222'; c.fill();
  const face = c.createRadialGradient(cx - r * 0.32, cy - r * 0.38, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#20314f'); face.addColorStop(0.55, '#111d35'); face.addColorStop(1, '#080f1f');
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = face; c.fill();
  c.strokeStyle = 'rgba(255,223,170,0.2)'; c.lineWidth = 1; c.stroke();
  for (const a of o.arcs || []) { c.beginPath(); c.arc(cx, cy, r - 7, DS + a.from * DW, DS + a.to * DW); c.strokeStyle = a.color; c.lineWidth = a.width || 4.5; c.lineCap = 'round'; c.stroke(); }
  const majors = o.majors || 9, minors = o.minorsPer ?? 3, total = majors * minors;
  for (let i = 0; i <= total; i++) {
    const a = DS + (i / total) * DW, major = i % minors === 0, [x0, y0] = polar(cx, cy, r - (major ? 16 : 10), a), [x1, y1] = polar(cx, cy, r - 5, a);
    c.strokeStyle = major ? 'rgba(255,244,220,0.88)' : 'rgba(255,244,220,0.42)'; c.lineWidth = major ? 1.8 : 1;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    if (major && o.labels && o.labels[i / minors] !== undefined) {
      const [lx, ly] = polar(cx, cy, r - 25, a);
      c.fillStyle = 'rgba(255,244,220,0.62)'; c.font = `600 ${Math.max(8, r * 0.16)}px ${FONT.ui}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.labels[i / minors], lx, ly);
    }
  }
  if (o.fraction !== undefined && o.fraction !== null) {
    const a = DS + clamp(o.fraction, 0, 1) * DW;
    c.save(); c.shadowColor = o.needleGlow || 'rgba(255,190,110,0.7)'; c.shadowBlur = 8;
    const [nx, ny] = polar(cx, cy, r - 11, a), [bx, by] = polar(cx, cy, -r * 0.16, a);
    c.strokeStyle = o.needleColor || '#ffd27a'; c.lineWidth = Math.max(2.2, r * 0.055); c.lineCap = 'round';
    c.beginPath(); c.moveTo(bx, by); c.lineTo(nx, ny); c.stroke(); c.restore();
    c.beginPath(); c.arc(cx, cy, Math.max(4, r * 0.1), 0, TAU); c.fillStyle = '#f0c987'; c.fill();
    c.beginPath(); c.arc(cx, cy, Math.max(1.8, r * 0.045), 0, TAU); c.fillStyle = '#5c3f1d'; c.fill();
  }
  c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r - 2, Math.PI * 1.12, Math.PI * 1.46); c.stroke();
  c.restore();
}
export function drawHud(c, world, f, view, cam, opts = {}) {
  const t = opts.t || 0, mission = world.mission, hdgDeg = wrap360(f.hdg / DEG), speedKt = f.speed * KT, altFt = Math.max(0, f.y * FT), rw = world.runway;
  const pointer = opts.pointer || { x: -999, y: -999 }, hover = (b) => Math.hypot(pointer.x - b.x, pointer.y - b.y) < b.r + 4;
  c.save();
  drawMarkers(c, world, f, cam, opts);
  if (opts.compact) {
    if (f.activeRing >= world.rings.length && f.phase === 'fly') { c.save(); zoomAt(c, 640, 734, 1.6); drawLandingChecks(c, world, f); c.restore(); }
    zoomAt(c, 640, 150, 1.6);
    drawToasts(c, f);
    c.restore();
    return;
  }
  const ax = 96, ay = 98, r = 62, overLanding = f.activeRing >= world.rings.length;
  dial(c, ax, ay, r, { fraction: speedKt / 300, arcs: [{ from: 0.12, to: 0.43, color: 'rgba(143,232,189,0.55)', width: 5 }, { from: 0.55, to: 0.82, color: 'rgba(255,207,120,0.42)', width: 4 }], labels: ['0', '1', '2', '3'], majors: 6, minorsPer: 2 });
  T(c, 'TỐC ĐỘ', ax, ay - 26, { size: 9.5, weight: 700, ls: 1.6, color: INK.dim, align: 'center' });
  T(c, String(Math.round(speedKt)), ax, ay + 14, { size: 30, weight: 800, color: INK.cream, align: 'center', shadow: 'rgba(0,0,0,0.5)' });
  T(c, 'KT', ax, ay + 27, { size: 9, weight: 700, ls: 1.4, color: INK.dim, align: 'center' });
  const thr = f.throttle, thrLabel = thr === 'boost' ? 'TĂNG' : thr === 'brake' ? 'GIẢM' : thr === 'glide' ? 'LƯỢN' : 'ĐỀU';
  const thrCol = thr === 'boost' ? INK.amber : thr === 'brake' ? INK.aqua : thr === 'glide' ? INK.coral : 'rgba(255,244,220,0.75)';
  pill(c, ax - 32, ay + 37, 64, 16, { fill: rgba(thr === 'boost' ? '#ffb347' : thr === 'brake' ? '#7fe3e0' : '#ffffff', 0.14), stroke: rgba(thrCol === INK.coral ? '#ff7d6b' : '#ffcf78', 0.45) });
  T(c, thrLabel, ax, ay + 48.5, { size: 8.5, weight: 800, ls: 1.2, color: thrCol, align: 'center' });
  const rx = 388, ry = 14, rwW = 508, rwH = 72, x0 = rx + 22, x1 = rx + rwW - 78, mid = (x0 + x1) / 2, ppd = 4.1;
  panel(c, rx, ry, rwW, rwH, 16, { fill: 'rgba(8,14,30,0.66)' });
  c.save(); c.beginPath(); c.rect(x0, ry + 6, x1 - x0, rwH - 12); c.clip();
  const sd = Math.floor((hdgDeg - 60) / 5) * 5;
  for (let d = sd; d <= hdgDeg + 60; d += 5) {
    const x = mid + (d - hdgDeg) * ppd, dd = wrap360(d), card = dd % 90 === 0, thirty = dd % 30 === 0, ten = dd % 10 === 0, h = card ? 16 : thirty ? 12 : ten ? 7 : 4;
    c.strokeStyle = card ? 'rgba(255,244,220,0.95)' : thirty ? 'rgba(255,244,220,0.7)' : 'rgba(255,244,220,0.34)'; c.lineWidth = card ? 2 : 1.2;
    c.beginPath(); c.moveTo(x, ry + 22); c.lineTo(x, ry + 22 + h); c.stroke();
    if (card) T(c, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[dd], x, ry + 54, { size: 13, weight: 800, color: dd === 0 ? INK.amber : INK.cream, align: 'center' });
    else if (thirty) T(c, String(dd / 10).padStart(2, '0'), x, ry + 52, { size: 10, weight: 700, color: INK.dim, align: 'center' });
  }
  if (opts.bearing !== null && opts.bearing !== undefined) diamond(c, clamp(mid + wrapPi(opts.bearing - f.hdg) / DEG * ppd, x0 + 6, x1 - 6), ry + 15, 6.5, INK.gold, 'rgba(255,179,71,0.9)');
  c.restore();
  c.fillStyle = INK.amber; c.beginPath(); c.moveTo(mid, ry + 70); c.lineTo(mid - 6, ry + 78); c.lineTo(mid + 6, ry + 78); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,223,170,0.16)'; c.beginPath(); c.moveTo(rx + rwW - 72, ry + 12); c.lineTo(rx + rwW - 72, ry + rwH - 12); c.stroke();
  T(c, 'HƯỚNG', rx + rwW - 40, ry + 22, { size: 8.5, weight: 700, ls: 1.5, color: INK.dim, align: 'center' });
  T(c, `${String(Math.round(hdgDeg) % 360).padStart(3, '0')}°`, rx + rwW - 40, ry + 49, { size: 22, weight: 800, color: INK.cream, align: 'center' });
  T(c, 'LA BÀN', rx + rwW - 40, ry + 62, { size: 7.5, weight: 700, ls: 1.4, color: INK.faint, align: 'center' });
  if (mission.mode === 'storm') {
    const danger = f.stormLeft < 15, pulse = 0.75 + 0.25 * Math.sin(t * 7), bw = 236, bx = 640 - bw / 2, by = 96, bxx = bx + 112, bwid = bx + bw - 14 - bxx;
    panel(c, bx, by, bw, 40, 14, { fill: danger ? 'rgba(60,14,20,0.8)' : 'rgba(40,18,20,0.7)', edge: danger ? rgba('#ff7d6b', 0.85) : 'rgba(255,150,110,0.45)' });
    T(c, 'BÃO ĐANG ĐẾN', bx + 14, by + 17, { size: 8.5, weight: 800, ls: 1.4, color: danger ? INK.coral : '#ffb08a' });
    T(c, `${Math.max(0, f.stormLeft).toFixed(1)}s`, bx + 14, by + 33, { size: 16, weight: 800, color: danger ? rgba('#ffb3a6', pulse) : INK.cream });
    pill(c, bxx, by + 15, bwid, 10, { fill: 'rgba(255,255,255,0.08)', r: 5 });
    pill(c, bxx, by + 15, Math.max(4, bwid * clamp(f.stormLeft / 90, 0, 1)), 10, { fill: danger ? INK.coral : '#ff9a5e', r: 5 });
    T(c, '+7s MỖI VÒNG', bx + bw - 14, by + 34, { size: 8, weight: 700, ls: 1.2, color: INK.dim, align: 'right' });
  }
  for (const [key, b] of Object.entries(HUD_BUTTONS)) {
    const hv = hover(b);
    roundButton(c, b.x, b.y, b.r, hv);
    if (key === 'mute') soundGlyph(c, b.x, b.y, 19, !opts.soundOn, hv ? INK.amber : INK.cream);
    else pauseGlyph(c, b.x, b.y, 15, hv ? INK.amber : INK.cream);
  }
  const sx = 1006, sy = 14, sw = 258, sh = 148;
  panel(c, sx, sy, sw, sh, 16, { fill: 'rgba(8,14,30,0.68)' });
  T(c, 'ĐIỂM', sx + 16, sy + 24, { size: 9.5, weight: 800, ls: 2, color: INK.dim });
  T(c, fmtInt(f.score), sx + sw - 16, sy + 38, { size: 34, weight: 800, color: INK.cream, align: 'right', shadow: 'rgba(0,0,0,0.5)' });
  divider(c, sx + 14, sy + 50, sw - 28);
  T(c, 'VÒNG', sx + 16, sy + 70, { size: 8.5, weight: 800, ls: 1.6, color: INK.dim });
  const nR = world.rings.length;
  for (let i = 0; i < nR; i++) {
    const px = sx + sw - 16 - (nR - 1 - i) * 19, got = i < f.ringsHit, active = i === f.activeRing;
    c.beginPath(); c.arc(px, sy + 67, 5.4, 0, TAU);
    if (got) { c.fillStyle = INK.gold; c.fill(); c.strokeStyle = 'rgba(255,240,200,0.9)'; }
    else { c.fillStyle = active ? 'rgba(255,207,120,0.18)' : 'rgba(255,255,255,0.05)'; c.fill(); c.strokeStyle = active ? INK.amber : INK.faint; }
    c.lineWidth = 1.4; c.stroke();
  }
  T(c, 'THÂN', sx + 16, sy + 94, { size: 8.5, weight: 800, ls: 1.6, color: INK.dim });
  for (let i = 0; i < 3; i++) {
    const on = i < f.hull;
    c.save(); c.translate(sx + sw - 16 - (2 - i) * 19, sy + 91);
    c.beginPath(); c.moveTo(0, -6.5); c.lineTo(5.6, -4.2); c.lineTo(5.2, 2.2); c.quadraticCurveTo(0, 7.4, -5.2, 2.2); c.lineTo(-5.6, -4.2); c.closePath();
    c.fillStyle = on ? (f.hull === 1 ? INK.coral : INK.mint) : 'rgba(255,255,255,0.1)'; c.fill();
    if (on) { c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1; c.stroke(); }
    c.restore();
  }
  const lowFuel = f.fuel < 20, fbX = sx + 66, fbW = sw - 128;
  T(c, 'XĂNG', sx + 16, sy + 120, { size: 8.5, weight: 800, ls: 1.6, color: INK.dim });
  pill(c, fbX, sy + 112, fbW, 10, { fill: 'rgba(255,255,255,0.08)', r: 5 });
  const fcol = f.fuel < 10 ? INK.coral : lowFuel ? (Math.sin(t * 8) > 0 ? INK.coral : '#ffb08a') : INK.amber;
  pill(c, fbX, sy + 112, Math.max(4, (fbW * f.fuel) / 100), 10, { fill: fcol, r: 5 });
  T(c, `${Math.round(f.fuel)}%`, sx + sw - 16, sy + 122, { size: 12, weight: 800, color: lowFuel ? INK.coral : INK.cream, align: 'right' });
  const lx = 96, ly = 696;
  dial(c, lx, ly, r, { fraction: clamp(altFt / 3200, 0, 1), arcs: [{ from: 0.0, to: 0.06, color: 'rgba(255,125,107,0.6)', width: 4.5 }, { from: 0.06, to: 0.22, color: 'rgba(255,207,120,0.5)', width: 4.5 }], labels: ['0', '1', '2', '3'], majors: 6, minorsPer: 2, needleColor: '#9fe6ff', needleGlow: 'rgba(120,200,255,0.7)' });
  T(c, 'ĐỘ CAO', lx, ly - 26, { size: 9.5, weight: 700, ls: 1.6, color: INK.dim, align: 'center' });
  T(c, fmtInt(Math.round(altFt / 10) * 10), lx, ly + 12, { size: 22, weight: 800, color: INK.cream, align: 'center', shadow: 'rgba(0,0,0,0.5)' });
  T(c, 'FT', lx, ly + 24, { size: 9, weight: 700, ls: 1.4, color: INK.dim, align: 'center' });
  T(c, `${f.vy >= 0 ? '▲' : '▼'} ${Math.abs(f.vy).toFixed(1)} M/S`, lx, ly + 46, { size: 10, weight: 800, ls: 0.6, color: f.vy < -8 ? INK.coral : INK.mint, align: 'center' });
  const mx = 1060, my = 634, mw = 204, mh = 150, ccx = mx + mw / 2, ccy = my + 64, cr = 46, mapScale = (cr - 5) / 1900;
  panel(c, mx, my, mw, mh, 16, { fill: 'rgba(8,14,30,0.68)' });
  c.save(); c.beginPath(); c.arc(ccx, ccy, cr, 0, TAU); c.fillStyle = 'rgba(6,12,26,0.75)'; c.fill(); c.strokeStyle = 'rgba(255,223,170,0.24)'; c.lineWidth = 1.2; c.stroke();
  c.beginPath(); c.arc(ccx, ccy, cr * 0.5, 0, TAU); c.strokeStyle = 'rgba(255,223,170,0.1)'; c.stroke(); c.restore();
  T(c, 'N', ccx, ccy - cr + 11, { size: 8, weight: 800, color: INK.faint, align: 'center' });
  const toMap = (wx, wz) => { const dx = wx - f.x, dz = wz - f.z; return [ccx + (dx * Math.cos(f.hdg) - dz * Math.sin(f.hdg)) * mapScale, ccy - (dx * Math.sin(f.hdg) + dz * Math.cos(f.hdg)) * mapScale]; };
  c.save(); c.beginPath(); c.arc(ccx, ccy, cr - 1, 0, TAU); c.clip();
  c.strokeStyle = 'rgba(255,207,120,0.3)'; c.lineWidth = 1.4; c.beginPath();
  world.path.forEach((p, i) => { const [qx, qy] = toMap(p.x, p.z); if (i === 0) c.moveTo(qx, qy); else c.lineTo(qx, qy); }); c.stroke();
  {
    const [ax2, ay2] = toMap(rw.x, rw.z), [bx2, by2] = toMap(rw.endX, rw.endZ);
    c.strokeStyle = INK.mint; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax2, ay2); c.lineTo(bx2, by2); c.stroke();
  }
  world.rings.forEach((ring) => {
    const [qx, qy] = toMap(ring.x, ring.z), got = ring.i < f.activeRing, active = ring.i === f.activeRing;
    c.beginPath(); c.arc(qx, qy, active ? 4.4 + Math.sin(t * 5) * 0.8 : 3.2, 0, TAU);
    c.fillStyle = got ? 'rgba(255,207,120,0.45)' : active ? INK.amber : INK.gold; c.fill();
    if (active) { c.strokeStyle = rgba('#fff4dc', 0.8); c.lineWidth = 1.2; c.stroke(); }
  });
  c.restore();
  planeGlyph(c, ccx, ccy + 1, 7, 0, INK.cream);
  const nxt = f.activeRing < world.rings.length ? world.rings[f.activeRing] : null, tx = nxt ? nxt.x : rw.x, tz = nxt ? nxt.z : rw.z, tdist = Math.round(Math.hypot(tx - f.x, tz - f.z));
  T(c, nxt ? `VÒNG ${nxt.i + 1}/${world.rings.length}` : 'Đ.BĂNG', mx + 14, my + 20, { size: 9, weight: 800, ls: 1.5, color: INK.dim });
  T(c, `${fmtInt(tdist)} M`, mx + mw - 14, my + 21, { size: 13, weight: 800, color: INK.amber, align: 'right' });
  T(c, nxt ? 'VÒNG TIẾP' : rw.name.toUpperCase(), ccx, my + mh - 9, { size: 8, weight: 700, ls: 1.3, color: INK.faint, align: 'center' });
  if (overLanding && f.phase === 'fly') drawLandingChecks(c, world, f);
  const ox = 330, oy = 742, ow = 700;
  panel(c, ox, oy, ow, 46, 14, { fill: 'rgba(8,14,30,0.7)' });
  let kick, main, rightVal, rightCap;
  if (nxt) {
    kick = mission.mode === 'storm' ? `VƯỢT BÃO · VÒNG ${nxt.i + 1}/${world.rings.length}` : mission.mode === 'night' ? `THƯ ĐÊM · VÒNG ${nxt.i + 1}/${world.rings.length}` : `VÒNG ${nxt.i + 1}/${world.rings.length}`;
    main = mission.mode === 'storm' ? `XUYÊN VÒNG · THÊM ${mission.stormPerRing}s` : mission.mode === 'night' ? 'XUYÊN VÒNG XANH · NẠP XĂNG' : 'XUYÊN VÒNG VÀNG';
    rightVal = `${fmtInt(tdist)} M`;
    rightCap = `HƯỚNG ${String(Math.round(wrap360(Math.atan2(tx - f.x, tz - f.z) / DEG))).padStart(3, '0')}°`;
  } else {
    kick = `HẠ CÁNH · ${rw.name.toUpperCase()}`; main = `GIẢM DƯỚI ${mission.landing.maxKt} KT VÀ HẠ NHẸ`;
    rightVal = `${fmtInt(Math.hypot(rw.x - f.x, rw.z - f.z))} M`; rightCap = 'TỚI Đ.BĂNG';
  }
  T(c, kick, ox + 18, oy + 17, { size: 9, weight: 800, ls: 1.7, color: INK.amber });
  T(c, main, ox + 18, oy + 34, { size: 13.5, weight: 700, color: INK.cream, ls: 0.3 });
  T(c, rightVal, ox + ow - 18, oy + 27, { size: 18, weight: 800, color: INK.cream, align: 'right' });
  T(c, rightCap, ox + ow - 18, oy + 39, { size: 7.5, weight: 800, ls: 1.3, color: INK.dim, align: 'right' });
  T(c, 'P DỪNG · M ÂM THANH · R BAY LẠI', 178, 792, { size: 9, weight: 700, ls: 1.2, color: 'rgba(255,244,220,0.5)' });
  T(c, 'SPACE TĂNG · Z GIẢM TỐC', 1048, 792, { size: 9, weight: 700, ls: 1.2, color: 'rgba(255,244,220,0.5)', align: 'right' });
  let warning = null;
  if (f.phase === 'fly') {
    if (f.stalled) warning = 'MẤT LỰC NÂNG · HẠ MŨI';
    else if (f.fuel <= 0) warning = 'HẾT XĂNG · LƯỢN XUỐNG';
    else if (f.fuel < 12) warning = 'ÍT XĂNG';
    else if (f.y < 14 && f.vy < -6 && !overLanding) warning = 'KÉO LÊN';
  }
  if (warning) {
    panel(c, 475, 166, 330, 34, 17, { fill: 'rgba(72,16,18,0.82)', edge: rgba('#ff7d6b', 0.85) });
    T(c, warning, 640, 188, { size: 13, weight: 800, ls: 1.6, color: rgba('#ffd0c8', 0.72 + 0.28 * Math.sin(t * 9)), align: 'center' });
  }
  drawToasts(c, f);
  c.save(); c.strokeStyle = 'rgba(255,244,220,0.35)'; c.lineWidth = 1.1;
  c.beginPath(); c.arc(640, 356, 7, 0, TAU); c.stroke();
  c.beginPath(); c.moveTo(640, 344); c.lineTo(640, 348); c.moveTo(640, 364); c.lineTo(640, 368); c.stroke();
  c.restore();
  c.restore();
}
function drawToasts(c, f) {
  let y = 150;
  for (let i = f.toasts.length - 1; i >= 0 && i >= f.toasts.length - 2; i--) {
    const tt = f.toasts[i], age = tt.max - tt.t, aIn = smoothstep(0, 0.16, age), aOut = smoothstep(0, 0.28, tt.t), a = Math.min(aIn, aOut), yOff = (1 - aIn) * -8;
    const col = tt.tone === 'coral' ? INK.coral : tt.tone === 'mint' ? INK.mint : tt.tone === 'gold' ? '#ffe09a' : INK.amber;
    c.save(); c.globalAlpha = a;
    panel(c, 490, y + yOff, 300, 46, 14, { fill: 'rgba(8,14,30,0.82)', edge: rgba(col, 0.5) });
    T(c, tt.title, 640, y + yOff + 20, { size: 13, weight: 800, ls: 1.8, color: col, align: 'center' });
    T(c, tt.sub, 640, y + yOff + 36, { size: 11.5, weight: 600, color: INK.cream, align: 'center', alpha: 0.86 });
    c.restore(); y += 54;
  }
}
function drawLandingChecks(c, world, f) {
  const mission = world.mission, rw = world.runway, speedKt = f.speed * KT, off = Math.abs(wrapPi(f.hdg - rw.hdg)) / DEG;
  const across = (f.x - rw.x) * rw.rightX + (f.z - rw.z) * rw.rightZ, sink = -f.vy;
  const chips = [
    { label: 'TỐC', val: `${Math.round(speedKt)} KT`, ok: speedKt <= mission.landing.maxKt },
    { label: 'HƯỚNG', val: `${Math.abs(Math.round(across))} M`, ok: Math.abs(across) <= rw.width * 0.42 && off <= 14 },
    { label: 'HẠ', val: `${Math.max(0, sink).toFixed(1)} M/S`, ok: sink <= CRAFT.landMaxSink && sink > -0.5 },
  ];
  panel(c, 466, 688, 348, 46, 14, { fill: 'rgba(8,14,30,0.72)', edge: 'rgba(143,232,189,0.32)' });
  T(c, 'KIỂM TRA HẠ CÁNH', 480, 704, { size: 8.5, weight: 800, ls: 1.6, color: INK.dim });
  chips.forEach((ch, i) => {
    const cx = 478 + i * 110, cy = 709;
    pill(c, cx, cy, 106, 21, { fill: ch.ok ? 'rgba(143,232,189,0.14)' : 'rgba(255,125,107,0.16)', stroke: ch.ok ? 'rgba(143,232,189,0.55)' : 'rgba(255,125,107,0.65)', r: 10 });
    T(c, ch.label, cx + 9, cy + 14, { size: 8, weight: 800, ls: 1.2, color: ch.ok ? INK.mint : INK.coral });
    T(c, ch.val, cx + 97, cy + 15, { size: 11, weight: 800, color: INK.cream, align: 'right' });
    if (ch.ok) {
      c.save(); c.strokeStyle = INK.mint; c.lineWidth = 1.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx + 44, cy + 11); c.lineTo(cx + 47.5, cy + 14.5); c.lineTo(cx + 53, cy + 8); c.stroke(); c.restore();
    }
  });
}
function drawMarkers(c, world, f, cam, opts) {
  const cur = f.activeRing < world.rings.length ? world.rings[f.activeRing] : null, rw = world.runway;
  if (cur) labelMarker(c, project(cam, cur.x, cur.y + cur.r + 7, cur.z), 'VÒNG ' + (cur.i + 1) + '/' + world.rings.length, Math.round(Math.hypot(cur.x - f.x, cur.z - f.z)) + ' M', world.mission.ringColors.main, f, cur, opts);
  else labelMarker(c, project(cam, rw.x, 14, rw.z), rw.name.toUpperCase(), Math.round(Math.hypot(rw.x - f.x, rw.z - f.z)) + ' M', INK.mint, f, { x: rw.x, z: rw.z }, opts);
}
function labelMarker(c, p, label, dist, color, f, target, { portrait, compact }) {
  let x, y, offEdge = false;
  const margin = portrait ? 440 : 90;
  if (p.ok && p.x > margin && p.x < VIEW.w - margin && p.y > 128 && p.y < 680) { x = p.x; y = p.y - 34; }
  else {
    const ang = wrapPi(Math.atan2(target.x - f.x, target.z - f.z) - f.hdg) - Math.PI / 2;
    x = clamp(640 + Math.cos(ang) * 470, margin, VIEW.w - margin); y = clamp(400 + Math.sin(ang) * 230, 150, 660); offEdge = true;
    const ax = clamp(640 + Math.cos(ang) * 408, margin, VIEW.w - margin), ay = clamp(400 + Math.sin(ang) * 188, 160, 650);
    c.save(); c.translate(ax, ay); c.rotate(ang + Math.PI / 2); c.fillStyle = color;
    c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 8); c.lineTo(-8, 8); c.closePath(); c.fill(); c.restore();
  }
  c.save();
  c.font = `800 10px ${FONT.ui}`; c.letterSpacing = '1.3px';
  const tw1 = c.measureText(label).width + 1.3;
  c.font = `800 11px ${FONT.ui}`; c.letterSpacing = '0.4px';
  const tw2 = c.measureText(dist).width;
  c.restore();
  const w = Math.max(tw1, tw2) + 26, h = 36, px = clamp(x - w / 2, margin - 65, VIEW.w - margin + 65 - w), py = clamp(y - h, 126, 700);
  c.save();
  if (compact) zoomAt(c, x, y, 1.5);
  pill(c, px, py, w, h, { fill: 'rgba(8,14,30,0.72)', stroke: rgba(color, 0.55), r: 12 });
  T(c, label, px + w / 2, py + 15, { size: 9.5, weight: 800, ls: 1.3, color, align: 'center' });
  T(c, dist, px + w / 2, py + 29, { size: 11, weight: 800, color: INK.cream, align: 'center' });
  if (!offEdge) {
    c.save(); c.fillStyle = rgba(color, 0.9); c.beginPath(); c.moveTo(x, py + h + 6); c.lineTo(x - 6, py + h - 1); c.lineTo(x + 6, py + h - 1); c.closePath(); c.fill(); c.restore();
  }
  c.restore();
}
export function drawDim(c, alpha = 0.55) { c.save(); c.fillStyle = `rgba(5,8,18,${alpha})`; c.fillRect(0, 0, VIEW.w, VIEW.h); c.restore(); }
