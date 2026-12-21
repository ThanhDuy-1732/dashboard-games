import { INK, FONT, VIEW, KEY_HELP } from './config.js';
import { clamp, fmtInt, fmtTime, easeOutCubic, easeOutBack, TAU, smoothstep } from './util.js';
import { MISSIONS, TOTAL_STARS } from './missions.js';
import { panel, text, pill, badge, star, roundButton, soundGlyph, checkMark, divider, arrowGlyph, playGlyph } from './ui.js';
import { drawConfetti, makeConfetti } from './particles.js';
import { tipForLoss } from './flight.js';
const CONFETTI = makeConfetti(20261220, 120);
const T = text, P = panel;
function wrapLine(c, str, maxW) {
  const out = [];
  let line = '';
  for (const w of str.split(' ')) { const test = line ? line + ' ' + w : w; if (c.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test; }
  if (line) out.push(line);
  return out;
}
function para(c, str, x, y, maxW, lh, o = {}) {
  c.save(); c.font = `${o.weight || 600} ${o.size || 13}px ${o.family || FONT.ui}`;
  const lines = wrapLine(c, str, maxW);
  c.restore();
  lines.forEach((ln, i) => T(c, ln, x, y + i * lh, { ...o, align: o.align || 'left' }));
}
function barBut(c, r, hovered, primary) {
  if (primary) {
    c.save();
    if (hovered) { c.shadowColor = 'rgba(255,179,71,0.6)'; c.shadowBlur = 18; }
    const bg = c.createLinearGradient(0, r.y, 0, r.y + r.h);
    bg.addColorStop(0, hovered ? '#ffe3a6' : '#ffd17e'); bg.addColorStop(1, hovered ? '#ffb347' : '#f09a3e');
    c.fillStyle = bg; c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 14); c.fill(); c.restore();
  } else P(c, r.x, r.y, r.w, r.h, 14, { fill: hovered ? 'rgba(30,42,74,0.92)' : 'rgba(16,25,48,0.86)', edge: hovered ? 'rgba(255,207,120,0.7)' : 'rgba(255,223,170,0.32)' });
}
const inR = (p, r) => p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
export function titleHits() {
  return {
    cards: [0, 1, 2].map((i) => ({ x: 650, y: 92 + i * 190, w: 578, h: 176 })),
    fly: { x: 64, y: 350, w: 396, h: 62 },
    sound: { x: 1234, y: 44, r: 19 },
  };
}
export function drawTitle(c, st) {
  const { save, thumbs, selected, pointer } = st, hits = titleHits(), mission = MISSIONS[selected];
  const hoverC = (r) => pointer && Math.hypot(pointer.x - r.x, pointer.y - r.y) <= r.r + 4;
  let g = c.createLinearGradient(0, 0, 920, 0);
  g.addColorStop(0, 'rgba(7,11,25,0.9)'); g.addColorStop(0.52, 'rgba(8,13,28,0.64)'); g.addColorStop(0.78, 'rgba(8,13,28,0.24)'); g.addColorStop(1, 'rgba(8,13,28,0.42)');
  c.fillStyle = g; c.fillRect(0, 0, VIEW.w, VIEW.h);
  g = c.createLinearGradient(0, 560, 0, 800); g.addColorStop(0, 'rgba(6,10,22,0)'); g.addColorStop(1, 'rgba(6,10,22,0.78)');
  c.fillStyle = g; c.fillRect(0, 560, VIEW.w, 240);
  badge(c, 'BA CHUYẾN BAY ĐƯA THƯ', 64, 48, { size: 10.5, ls: 2.1, h: 26, padX: 14 });
  T(c, 'BƯU ĐIỆN', 60, 170, { size: 76, weight: 700, family: FONT.display, color: INK.cream, ls: 3, shadow: 'rgba(4,7,16,0.65)', shadowX: 0, shadowY: 6 });
  T(c, 'TRÊN KHÔNG', 66, 250, { size: 51, weight: 700, family: FONT.display, italic: true, color: INK.amber, ls: 7, shadow: 'rgba(4,7,16,0.55)', shadowX: 0, shadowY: 5 });
  T(c, 'Giao thư qua ba vùng trời.', 66, 288, { size: 25, weight: 600, family: FONT.display, italic: true, color: INK.cream });
  para(c, 'Lái máy bay Hornbill xuyên qua vòng sáng, giữ nhiên liệu và hạ cánh nhẹ nhàng.', 66, 316, 500, 19, { size: 13.5, weight: 500, color: 'rgba(255,244,220,0.84)' });
  {
    const r = hits.fly, hv = inR(pointer, r) || st.pulseFly;
    c.save(); if (hv) { c.shadowColor = 'rgba(255,179,71,0.65)'; c.shadowBlur = 26; }
    const bg = c.createLinearGradient(0, r.y, 0, r.y + r.h); bg.addColorStop(0, hv ? '#ffe0a0' : '#ffd17e'); bg.addColorStop(1, hv ? '#ffb347' : '#f09a3e');
    c.fillStyle = bg; c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 18); c.fill(); c.restore();
    playGlyph(c, r.x + 40, r.y + r.h / 2, 22, '#241505');
    T(c, `BAY MÀN ${mission.numeral} · ${mission.name.toUpperCase()}`, r.x + 70, r.y + 38, { size: 15, weight: 800, ls: 0.5, color: '#221404' });
    pill(c, r.x + r.w + 14, r.y + 16, 74, 30, { fill: 'rgba(8,14,30,0.66)', stroke: 'rgba(255,223,170,0.4)', r: 9 });
    T(c, 'ENTER', r.x + r.w + 51, r.y + 35.5, { size: 11, weight: 800, ls: 1.5, color: INK.amber, align: 'center' });
    T(c, 'hoặc bấm', r.x + r.w + 100, r.y + 36, { size: 11, weight: 600, color: INK.dim });
  }
  const how = [
    { icon: 'bank', head: 'ĐIỀU KHIỂN', lines: ['← → hoặc A / D để rẽ', '↑ ↓ hoặc W / S lên/xuống'] },
    { icon: 'ring', head: 'XUYÊN VÒNG', lines: ['Mỗi vòng nạp thêm xăng', 'và thêm điểm'] },
    { icon: 'land', head: 'HẠ CÁNH', lines: ['Z giảm tốc dưới', '120 kt, hạ nhẹ'] },
  ];
  how.forEach((h, i) => {
    const x = 64 + i * 164, y = 440;
    P(c, x, y, 154, 112, 14, { fill: 'rgba(9,15,32,0.72)' });
    c.save(); c.translate(x + 26, y + 30); c.strokeStyle = INK.amber; c.fillStyle = INK.amber; c.lineWidth = 2; c.lineCap = 'round';
    if (h.icon === 'bank') { c.beginPath(); c.moveTo(-10, 3); c.lineTo(0, -7); c.lineTo(10, 3); c.moveTo(-7, 6); c.lineTo(7, 6); c.stroke(); }
    else if (h.icon === 'ring') { c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fill(); }
    else { c.beginPath(); c.moveTo(-11, 9); c.lineTo(11, 9); c.moveTo(-11, 4); c.lineTo(-4, 4); c.lineTo(-4, 9); c.moveTo(4, 4); c.lineTo(11, 4); c.lineTo(11, 9); c.moveTo(-3, -3); c.lineTo(0, 1); c.lineTo(3, -3); c.stroke(); }
    c.restore();
    T(c, h.head, x + 44, y + 33, { size: 9, weight: 800, ls: 0.9, color: INK.cream });
    h.lines.forEach((ln, k) => T(c, ln, x + 14, y + 60 + k * 18, { size: 10.5, weight: 500, color: INK.dim }));
  });
  const earned = Object.values(save.best || {}).reduce((s, b) => s + (b.stars || 0), 0), py = 584;
  T(c, `${earned}/${TOTAL_STARS} sao`, 64, py + 14, { size: 15, weight: 700, color: INK.cream });
  T(c, `${Object.keys(save.best || {}).length}/3 màn hoàn thành`, 552, py + 14, { size: 11.5, weight: 600, color: INK.dim, align: 'right' });
  pill(c, 64, py + 26, 488, 8, { fill: 'rgba(255,255,255,0.1)', r: 4 });
  pill(c, 64, py + 26, Math.max(6, (488 * earned) / TOTAL_STARS), 8, { fill: INK.amber, r: 4 });
  T(c, 'Điểm cao và sao lưu trên thiết bị.', 64, py + 56, { size: 11, weight: 500, color: INK.faint });
  T(c, 'CHƠI HOÀN TOÀN OFFLINE', 64, 778, { size: 9, weight: 700, ls: 1.7, color: 'rgba(255,244,220,0.42)' });
  T(c, 'CHỌN CHUYẾN BAY', 654, 74, { size: 10, weight: 800, ls: 2.1, color: INK.amber });
  T(c, 'CHỌN MÀN HOẶC NHẤN 1 – 3', 1228, 74, { size: 9.5, weight: 700, ls: 1.4, color: INK.faint, align: 'right' });
  MISSIONS.forEach((m, i) => {
    const r = hits.cards[i], hv = inR(pointer, r), sel = i === selected, best = save.best ? save.best[m.id] : null;
    P(c, r.x, r.y, r.w, r.h, 18, { fill: sel ? 'rgba(15,24,48,0.86)' : 'rgba(9,15,32,0.76)', edge: sel ? 'rgba(255,207,120,0.85)' : hv ? 'rgba(255,223,170,0.55)' : INK.edgeSoft, lineWidth: sel ? 2 : 1.2, glow: sel ? 'rgba(255,179,71,0.28)' : null, glowBlur: 22 });
    const tx = r.x + 14, ty = r.y + 14, tw = 196, th = 148, img = thumbs && thumbs[i];
    c.save(); c.beginPath(); c.roundRect(tx, ty, tw, th, 12); c.clip();
    if (img) c.drawImage(img, tx, ty, tw, th);
    else { const pg = c.createLinearGradient(0, ty, 0, ty + th); pg.addColorStop(0, m.palette.sky[0]); pg.addColorStop(1, m.palette.sky[4]); c.fillStyle = pg; c.fillRect(tx, ty, tw, th); }
    const sh = c.createLinearGradient(0, ty + th - 46, 0, ty + th); sh.addColorStop(0, 'rgba(4,8,18,0)'); sh.addColorStop(1, 'rgba(4,8,18,0.55)');
    c.fillStyle = sh; c.fillRect(tx, ty + th - 46, tw, 46);
    c.restore();
    c.strokeStyle = sel ? 'rgba(255,207,120,0.7)' : 'rgba(255,223,170,0.22)'; c.lineWidth = 1.2; c.beginPath(); c.roundRect(tx, ty, tw, th, 12); c.stroke();
    pill(c, tx + 8, ty + 8, 88, 20, { fill: 'rgba(6,10,22,0.72)', stroke: 'rgba(255,223,170,0.35)', r: 10 });
    T(c, `MÀN ${m.numeral}`, tx + 52, ty + 22, { size: 9, weight: 800, ls: 1.4, color: INK.amber, align: 'center' });
    const cxs = tx + tw + 18, cw = r.x + r.w - cxs - 60;
    T(c, m.kicker, cxs, r.y + 32, { size: 9.5, weight: 800, ls: 1.8, color: INK.amber });
    T(c, m.name, cxs, r.y + 70, { size: 31, weight: 700, family: FONT.display, color: INK.cream, shadow: 'rgba(0,0,0,0.45)' });
    T(c, m.tagline, cxs, r.y + 93, { size: 12.5, weight: 500, family: FONT.display, italic: true, color: 'rgba(255,244,220,0.8)' });
    const strip = m.id === 'dawn' ? 'Đ.BĂNG HOA' : m.id === 'ember' ? 'Đ.BĂNG TRO' : 'Đ.BĂNG BĂNG';
    const meta = m.mode === 'storm' ? `${m.segments.length} VÒNG · VƯỢT BÃO · ĐÁP ${strip}` : m.mode === 'night' ? `${m.segments.length} VÒNG · XĂNG ${m.fuel}% · ĐÁP ${strip}` : `${m.segments.length} VÒNG · XĂNG ${m.fuel}% · ĐÁP ${strip}`;
    c.save(); c.font = `700 8.8px ${FONT.ui}`; c.letterSpacing = '0.8px';
    const metaFit = wrapLine(c, meta, cw + 26)[0];
    c.restore();
    T(c, metaFit, cxs, r.y + 118, { size: 8.8, weight: 700, ls: 0.8, color: INK.dim });
    const got = best ? best.stars : 0;
    for (let k = 0; k < 3; k++) star(c, cxs + 12 + k * 28, r.y + 143, 10.5, 4.6, { fill: k < got ? INK.gold : 'rgba(255,255,255,0.07)', stroke: k < got ? '#fff0c8' : 'rgba(255,223,170,0.35)', lineWidth: 1.4, glow: k < got ? 'rgba(255,179,71,0.6)' : null, glowBlur: 8 });
    T(c, best ? `KỶ LỤC ${fmtInt(best.score)}` : 'CHƯA BAY', cxs + 104, r.y + 147, { size: 10.5, weight: 700, ls: 1.2, color: best ? INK.cream : INK.faint });
    const ax = r.x + r.w - 42, ay = r.y + r.h / 2;
    c.save(); c.beginPath(); c.arc(ax, ay, 21, 0, TAU); c.fillStyle = sel || hv ? '#ffcf78' : 'rgba(255,207,120,0.18)'; c.fill(); c.strokeStyle = 'rgba(255,223,170,0.6)'; c.lineWidth = 1.2; c.stroke(); c.restore();
    arrowGlyph(c, ax + 2, ay, 17, sel || hv ? '#221404' : INK.amber, 0);
  });
  const sb = hits.sound;
  roundButton(c, sb.x, sb.y, sb.r, hoverC(sb));
  soundGlyph(c, sb.x, sb.y, 19, !st.soundOn, hoverC(sb) ? INK.amber : INK.cream);
  T(c, '1 2 3 CHỌN MÀN · ENTER BAY · M ÂM THANH', 1228, 778, { size: 9.5, weight: 700, ls: 1.6, color: 'rgba(255,244,220,0.5)', align: 'right' });
}
export function pauseHits() {
  return { resume: { x: 430, y: 472, w: 200, h: 46 }, restart: { x: 642, y: 472, w: 200, h: 46 }, quit: { x: 536, y: 530, w: 200, h: 42 } };
}
export function drawPause(c, st) {
  const { mission, pointer } = st, hits = pauseHits();
  c.fillStyle = 'rgba(5,8,18,0.62)'; c.fillRect(0, 0, VIEW.w, VIEW.h);
  P(c, 390, 176, 500, 444, 24, { fill: 'rgba(9,15,33,0.94)', glow: 'rgba(255,179,71,0.18)', glowBlur: 30 });
  T(c, `MÀN ${mission.numeral} · ${mission.region.toUpperCase()}`, 640, 214, { size: 10, weight: 800, ls: 2, color: INK.amber, align: 'center' });
  T(c, 'Tạm dừng', 640, 264, { size: 46, weight: 700, family: FONT.display, color: INK.cream, align: 'center' });
  T(c, 'Chuyến bay đang tạm dừng.', 640, 290, { size: 13, weight: 500, family: FONT.display, italic: true, color: INK.dim, align: 'center' });
  divider(c, 430, 308, 420);
  KEY_HELP.forEach(([k, v], i) => {
    T(c, k, 434, 334 + i * 20, { size: 11.5, weight: 700, color: INK.cream });
    T(c, v, 846, 334 + i * 20, { size: 11.5, weight: 500, color: INK.dim, align: 'right' });
  });
  const btn = (r, label, primary) => {
    const hovered = inR(pointer, r);
    barBut(c, r, hovered, primary);
    T(c, label, r.x + r.w / 2, r.y + r.h / 2 + 5, { size: 14, weight: 800, ls: 1.2, color: primary ? '#221404' : INK.cream, align: 'center' });
  };
  btn(hits.resume, 'TIẾP TỤC (P)', true); btn(hits.restart, 'BAY LẠI (R)', false); btn(hits.quit, 'CHỌN MÀN (Q)', false);
}
export function winHits(routeIndex) {
  return { next: { x: 316, y: 610, w: 250, h: 50 }, again: { x: 580, y: 610, w: 190, h: 50 }, title: { x: 784, y: 610, w: 180, h: 50 }, nextIndex: (routeIndex + 1) % MISSIONS.length };
}
export function drawWin(c, st) {
  const { world, f, run, t, pointer, routeIndex } = st, mission = world.mission, hits = winHits(routeIndex);
  const b = f.breakdown || { rings: f.ringsHit, ringPts: f.ringsHit * 250, perfects: f.perfects, perfectPts: f.perfects * 100, landingPts: 500, greased: false, hull: f.hull, hullBonus: f.hull * 150, fuel: f.fuel, fuelBonus: 0, stormBonus: 0, stormLeft: 0 };
  const g = c.createRadialGradient(640, 400, 240, 640, 400, 860); g.addColorStop(0, 'rgba(5,8,18,0.5)'); g.addColorStop(1, 'rgba(5,8,18,0.82)');
  c.fillStyle = g; c.fillRect(0, 0, VIEW.w, VIEW.h);
  const px = 270, py = 70, pw = 740, ph = 660;
  P(c, px, py, pw, ph, 26, { fill: 'rgba(10,17,36,0.93)', edge: 'rgba(255,207,120,0.55)', glow: 'rgba(255,179,71,0.28)', glowBlur: 36, lineWidth: 1.6 });
  T(c, `GIAO THƯ THÀNH CÔNG  ·  MÀN ${mission.numeral}  ·  ${mission.region.toUpperCase()}`, 640, py + 38, { size: 10.5, weight: 800, ls: 2.2, color: INK.amber, align: 'center' });
  T(c, mission.name, 640, py + 92, { size: 50, weight: 700, family: FONT.display, color: INK.cream, align: 'center', shadow: 'rgba(0,0,0,0.5)' });
  T(c, mission.tagline, 640, py + 118, { size: 15, weight: 500, family: FONT.display, italic: true, color: INK.dim, align: 'center' });
  if (run && run.newBest) {
    c.save(); c.translate(px + pw - 104, py + 44); c.rotate(-0.09);
    const sc = easeOutBack(clamp(t / 0.5, 0, 1)); c.scale(sc, sc);
    c.shadowColor = 'rgba(255,179,71,0.65)'; c.shadowBlur = 20;
    const bg = c.createLinearGradient(-70, -15, 70, 15); bg.addColorStop(0, '#ffe4a8'); bg.addColorStop(1, '#ffb347');
    c.fillStyle = bg; c.beginPath(); c.roundRect(-76, -17, 152, 34, 10); c.fill(); c.shadowBlur = 0;
    T(c, '★ KỶ LỤC', 0, 5, { size: 13.5, weight: 800, ls: 1.2, color: '#2a1704', align: 'center' });
    c.restore();
  }
  const starY = py + 178, stars = f.stars || [true, false, false];
  for (let i = 0; i < 3; i++) {
    const p = clamp((t - (0.55 + i * 0.26)) / 0.32, 0, 1), sc = p <= 0 ? 0 : easeOutBack(p), cx = 640 + (i - 1) * 92, earned = stars[i];
    if (earned) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const glow = c.createRadialGradient(cx, starY, 4, cx, starY, 66 * sc + 1); glow.addColorStop(0, 'rgba(255,200,100,0.4)'); glow.addColorStop(1, 'rgba(255,200,100,0)');
      c.fillStyle = glow; c.beginPath(); c.arc(cx, starY, 66 * sc + 1, 0, TAU); c.fill(); c.restore();
    }
    star(c, cx, starY, 34, 15, { scale: sc || 0.0001, fill: earned ? '#ffc85a' : 'rgba(255,255,255,0.06)', stroke: earned ? '#fff3cf' : 'rgba(255,223,170,0.34)', lineWidth: earned ? 2 : 1.6, sheen: earned ? 'rgba(255,246,214,0.5)' : null, glow: earned ? 'rgba(255,179,71,0.9)' : null, glowBlur: 22, rot: (1 - p) * -0.5 });
  }
  const critY = py + 232;
  mission.stars.forEach((line, i) => {
    const on = !!stars[i], y = critY + i * 23;
    checkMark(c, 404, y - 4, 8.5, on);
    T(c, line, 424, y, { size: 12.5, weight: 600, color: on ? INK.cream : 'rgba(255,244,220,0.48)' });
  });
  const scoreY = py + 366;
  T(c, fmtInt(Math.round(f.score * easeOutCubic(clamp(t / 1.1, 0, 1)))), 640, scoreY, { size: 72, weight: 700, family: FONT.display, color: INK.cream, align: 'center', ls: 2, shadow: 'rgba(0,0,0,0.55)', shadowY: 4 });
  T(c, 'ĐIỂM', 640, scoreY + 22, { size: 9.5, weight: 800, ls: 3, color: INK.dim, align: 'center' });
  const bx = px + 46, by = py + 402, bw = pw - 92;
  P(c, bx, by, bw, 96, 14, { fill: 'rgba(6,11,24,0.55)', edge: 'rgba(255,223,170,0.14)' });
  const rowsL = [['Vòng sáng', `${b.rings} / ${world.rings.length}`, `+${fmtInt(b.ringPts)}`], ['Vòng chuẩn', `× ${b.perfects}`, `+${fmtInt(b.perfectPts)}`], [b.greased ? 'Hạ cánh êm' : 'Hạ cánh', `${Math.round(b.landingPts || 0)} pts`, '']];
  const rowsR = [['Thân nguyên vẹn', `${b.hull} / 3`, `+${fmtInt(b.hullBonus)}`], ['Xăng còn', `${Math.round(b.fuel)}%`, `+${fmtInt(b.fuelBonus)}`], mission.mode === 'storm' ? ['Thời gian dư', `${(b.stormLeft || 0).toFixed(1)}s`, `+${fmtInt(b.stormBonus)}`] : ['Thời gian bay', `${fmtTime(f.time)} s`, '']];
  const row = (label, mid, pts, x, y, dimPts) => {
    T(c, label, x, y, { size: 12, weight: 500, color: INK.dim });
    T(c, mid, x + 142, y, { size: 12, weight: 700, color: INK.cream });
    if (pts) T(c, pts, x + 286, y, { size: 12.5, weight: 800, color: dimPts ? INK.faint : INK.amber, align: 'right' });
  };
  rowsL.forEach((r, i) => row(r[0], r[1], r[2], bx + 18, by + 26 + i * 24));
  rowsR.forEach((r, i) => row(r[0], r[1], r[2], bx + 336, by + 26 + i * 24, mission.mode !== 'storm' && i === 2));
  c.strokeStyle = 'rgba(255,223,170,0.12)'; c.beginPath(); c.moveTo(bx + bw / 2, by + 12); c.lineTo(bx + bw / 2, by + 84); c.stroke();
  let remark;
  if (mission.mode === 'storm') remark = `Vượt bão với ${(b.stormLeft || 0).toFixed(1)} giây còn lại.`;
  else if (mission.mode === 'night') remark = b.greased ? 'Hạ cánh êm ái sau chuyến bay cực quang.' : 'Thư đã tới nơi giữa đêm cực quang.';
  else remark = b.greased ? 'Hạ cánh êm ái, thư buổi sáng đã tới nơi.' : 'Hạ cánh an toàn, thư đã tới nơi.';
  T(c, remark, 640, py + 524, { size: 14, weight: 500, family: FONT.display, italic: true, color: 'rgba(255,244,220,0.85)', align: 'center' });
  const nextM = MISSIONS[hits.nextIndex];
  const btn = (r, label, primary, sub) => {
    const hovered = inR(pointer, r);
    barBut(c, r, hovered, primary);
    T(c, label, r.x + r.w / 2, r.y + (sub ? 23 : r.h / 2 + 5), { size: 13.5, weight: 800, ls: 1.1, color: primary ? '#221404' : INK.cream, align: 'center' });
    if (sub) T(c, sub, r.x + r.w / 2, r.y + 38, { size: 9.5, weight: 600, color: primary ? 'rgba(40,22,4,0.72)' : INK.dim, align: 'center' });
  };
  btn(hits.next, `MÀN TIẾP: ${nextM.name.toUpperCase()} ▸`, true, `MÀN ${nextM.numeral}`);
  btn(hits.again, 'BAY LẠI (R)', false); btn(hits.title, 'CHỌN MÀN (ESC)', false);
  T(c, 'ENTER MÀN TIẾP · R BAY LẠI · ESC CHỌN MÀN', 640, py + ph - 18, { size: 9.5, weight: 700, ls: 1.8, color: INK.faint, align: 'center' });
  if (t > 0.35) drawConfetti(c, CONFETTI, t, VIEW.w, VIEW.h, smoothstep(0.35, 0.9, t) * 0.92);
}
export function loseHits() {
  return { retry: { x: 372, y: 566, w: 250, h: 50 }, title: { x: 658, y: 566, w: 190, h: 50 } };
}
export function drawLose(c, st) {
  const { world, f, t, pointer } = st, mission = world.mission, outcome = f.outcome || { kind: 'crash', title: 'Máy bay gặp sự cố', detail: 'Chuyến bay kết thúc.' }, hits = loseHits();
  const tip = tipForLoss(outcome, mission), appear = easeOutCubic(clamp((t || 0) / 0.45, 0, 1));
  c.fillStyle = `rgba(7,7,16,${(0.62 * appear).toFixed(3)})`; c.fillRect(0, 0, VIEW.w, VIEW.h);
  c.save(); c.globalAlpha = appear; c.translate(0, (1 - appear) * 16);
  const px = 310, py = 148, pw = 660, ph = 494;
  P(c, px, py, pw, ph, 26, { fill: 'rgba(12,15,32,0.94)', edge: 'rgba(255,125,107,0.55)', glow: 'rgba(255,95,80,0.2)', glowBlur: 30, lineWidth: 1.5 });
  T(c, `CHUYẾN BAY THẤT BẠI  ·  MÀN ${mission.numeral}  ·  ${mission.region.toUpperCase()}`, 640, py + 38, { size: 10.5, weight: 800, ls: 2.2, color: INK.coral, align: 'center' });
  let hs = 40;
  c.save(); c.font = `700 ${hs}px ${FONT.display}`; while (c.measureText(outcome.title).width > pw - 88 && hs > 22) { hs -= 2; c.font = `700 ${hs}px ${FONT.display}`; } c.restore();
  T(c, outcome.title, 640, py + 92, { size: hs, weight: 700, family: FONT.display, color: INK.cream, align: 'center', shadow: 'rgba(0,0,0,0.5)' });
  c.save(); c.font = `500 13.5px ${FONT.ui}`; const dLines = wrapLine(c, outcome.detail, 520); c.restore();
  dLines.slice(0, 2).forEach((ln, i) => T(c, ln, 640, py + 124 + i * 20, { size: 13.5, weight: 500, color: 'rgba(255,244,220,0.8)', align: 'center' }));
  const sy = py + 186;
  P(c, px + 44, sy, pw - 88, 74, 14, { fill: 'rgba(6,11,24,0.55)', edge: 'rgba(255,223,170,0.14)' });
  const stat = (label, val, x) => { T(c, label, x, sy + 28, { size: 8.5, weight: 800, ls: 1.6, color: INK.dim, align: 'center' }); T(c, val, x, sy + 54, { size: 22, weight: 800, color: INK.cream, align: 'center' }); };
  const rw = world.runway;
  stat('VÒNG ĐÃ QUA', `${f.ringsHit} / ${world.rings.length}`, px + 44 + (pw - 88) / 6);
  stat('THỜI GIAN', `${fmtTime(f.time)} s`, px + 44 + (pw - 88) / 2);
  stat('CÁCH Đ.BĂNG', `${fmtInt(Math.round(Math.max(0, Math.hypot(rw.x - f.x, rw.z - f.z)) / 10) * 10)} m`, px + 44 + ((pw - 88) * 5) / 6);
  const ty2 = sy + 96;
  P(c, px + 44, ty2, pw - 88, 90, 14, { fill: 'rgba(255,125,107,0.08)', edge: 'rgba(255,125,107,0.32)' });
  T(c, 'MẸO BAY', px + 62, ty2 + 24, { size: 9, weight: 800, ls: 1.8, color: INK.coral });
  para(c, tip, px + 62, ty2 + 46, pw - 88 - 36, 19, { size: 12.5, weight: 500, color: 'rgba(255,244,220,0.88)' });
  const btn = (r, label, primary) => {
    barBut(c, r, inR(pointer, r), primary);
    T(c, label, r.x + r.w / 2, r.y + r.h / 2 + 5, { size: 14, weight: 800, ls: 1.2, color: primary ? '#221404' : INK.cream, align: 'center' });
  };
  btn(hits.retry, 'THỬ LẠI (R)', true); btn(hits.title, 'CHỌN MÀN (ESC)', false);
  T(c, `Màn ${mission.numeral} · ${mission.name} · thư vẫn đang chờ.`, 640, py + ph - 18, { size: 10, weight: 600, family: FONT.display, italic: true, color: INK.faint, align: 'center' });
  c.restore();
}
export { MISSIONS };
export const ROUTE_COUNT = MISSIONS.length, TITLE_FOOTER = 'BƯU ĐIỆN TRÊN KHÔNG';
