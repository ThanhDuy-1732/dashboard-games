// Full-screen cards and menus: the Title / Route Select screen (logo, six-kart grid diorama,
// three route cards with painted thumbnails, stars, bests and par, how-to strip, sound toggle and
// pulsing Start button), the How to Play overlay, the Pause card, the Win podium card (stars,
// final time, best lap, NEW BEST ribbon, podium karts, confetti-ready layout, next/retry/routes)
// and the Lose card with a coaching tip. Also exports every clickable rect for mouse parity.
import { STAGE, PALETTE, ITEMS, LAPS, DRIFT_LEVELS } from './config.js';
import { clamp, formatTime, formatClock, ordinal, panel, roundRect, TAU } from './util.js';
import { paintBackdrop, paintRouteThumb } from './paint-sky.js';
import { paintKart, paintGridDiorama } from './paint-karts.js';
import { paintItemIcon } from './hud.js';
import { ROUTES, routeById, routeIndex } from './track-data.js';

const INK = PALETTE.ink, W = STAGE.W, H = STAGE.H;
const FONT = '"Arial Black", "Arial Bold", Impact, "Helvetica Neue", sans-serif';

export function titleButtons() {
  return {
    cards: [{ x: 804, y: 176, w: 440, h: 124 }, { x: 804, y: 308, w: 440, h: 124 }, { x: 804, y: 440, w: 440, h: 124 }],
    howto: { x: 804, y: 574, w: 214, h: 50 },
    mute: { x: 1030, y: 574, w: 214, h: 50 },
    start: { x: 804, y: 636, w: 440, h: 120 },
  };
}
export function howtoCloseRect() { return { x: 1060, y: 86, w: 54, h: 54 }; }
export function pauseButtons() {
  return {
    resume: { x: 400, y: 300, w: 480, h: 68 },
    restart: { x: 400, y: 384, w: 480, h: 68 },
    routes: { x: 400, y: 468, w: 480, h: 68 },
    sound: { x: 400, y: 552, w: 480, h: 68 },
  };
}
export function winButtons(card) {
  if (!card.hasNext) return [
    { id: 'retry', label: 'CHƠI LẠI ▶', x: 390, y: 648, w: 230, h: 68, primary: true },
    { id: 'routes', label: 'CHỌN ĐƯỜNG', x: 660, y: 648, w: 230, h: 68 },
  ];
  return [
    { id: 'next', label: 'ĐƯỜNG KẾ ▶', x: 520, y: 648, w: 240, h: 68, primary: true },
    { id: 'retry', label: 'CHƠI LẠI', x: 316, y: 648, w: 190, h: 68 },
    { id: 'routes', label: 'CHỌN ĐƯỜNG', x: 774, y: 648, w: 190, h: 68 },
  ];
}
export function loseButtons() {
  return [
    { id: 'retry', label: 'CHƠI LẠI ▶', x: 430, y: 552, w: 200, h: 68, primary: true },
    { id: 'routes', label: 'CHỌN ĐƯỜNG', x: 650, y: 552, w: 200, h: 68 },
  ];
}

function starPath(ctx, cx, cy, r, points = 5) {
  ctx.beginPath();
  for (let k = 0; k < points * 2; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / points;
    const rr = k % 2 === 0 ? r : r * 0.46;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawStar(ctx, cx, cy, r, lit, pop = 1) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(pop, pop);
  starPath(ctx, 0, 0, r);
  ctx.fillStyle = lit ? '#FFD257' : 'rgba(18,38,58,0.16)'; ctx.fill();
  ctx.lineWidth = Math.max(3, r * 0.18); ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  if (lit) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.ellipse(-r * 0.22, -r * 0.28, r * 0.16, r * 0.09, -0.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function keycap(ctx, x, y, label, size = 17) {
  ctx.font = `900 ${size}px ${FONT}`;
  const w = Math.max(34, ctx.measureText(label).width + 20), h = size + 16;
  panel(ctx, x, y, w, h, 9, '#FFF3DC', INK, 3);
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  return x + w + 8;
}

function lockIcon(ctx, cx, cy, s) {
  ctx.fillStyle = INK;
  roundRect(ctx, cx - s * 0.5, cy - s * 0.08, s, s * 0.72, s * 0.14); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = s * 0.16;
  ctx.beginPath(); ctx.arc(cx, cy - s * 0.08, s * 0.3, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = PALETTE.cream; ctx.beginPath(); ctx.arc(cx, cy + s * 0.26, s * 0.1, 0, TAU); ctx.fill();
}

export function paintTitle(ctx, save, selected, animT, opts = {}) {
  const route = routeById(selected);
  const pal = ROUTES[0].palette;
  paintBackdrop(ctx, 'day', pal, animT);
  // dim the lower half slightly for card contrast
  const fade = ctx.createLinearGradient(0, 120, 0, H);
  fade.addColorStop(0, 'rgba(18,38,58,0)'); fade.addColorStop(1, 'rgba(18,38,58,0.34)');
  ctx.fillStyle = fade; ctx.fillRect(0, 120, W, H - 120);

  // ---- wordmark: chunky single-line logo with ink outline, cream fill and coral shadow ----
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  const logo = (txt, x, y, size, fill, shadow, maxW) => {
    ctx.font = `900 ${size}px ${FONT}`;
    ctx.fillStyle = shadow; ctx.fillText(txt, x + 6, y + 8, maxW);
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(8, size * 0.14); ctx.strokeText(txt, x, y, maxW);
    ctx.fillStyle = fill; ctx.fillText(txt, x, y, maxW);
  };
  logo('ĐUA XE', 44, 108, 70, PALETTE.cream, '#F0553D', 290);
  // measure the first word to place the second in lemon beside it
  ctx.font = `900 70px ${FONT}`;
  const tw = Math.min(290, ctx.measureText('ĐUA XE').width);
  logo('THỦY TRIỀU', 44 + tw + 18, 108, 70, PALETTE.lemon, '#F0553D', 450);
  ctx.font = `900 70px ${FONT}`;
  const rw2 = ctx.measureText('THỦY TRIỀU').width;
  // shell emblem after the wordmark
  ctx.save();
  ctx.translate(Math.min(1234, 44 + tw + 18 + Math.min(450, rw2) + 54), 66); ctx.rotate(-0.2);
  ctx.fillStyle = PALETTE.coral; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 28, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFF3DC'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
  ctx.beginPath(); for (let a = 0; a < 6.2; a += 0.25) { const rr = 2 + a * 2.5; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke();
  ctx.restore();
  // subtitle pill
  panel(ctx, 48, 122, 366, 38, 18, '#F0553D', INK, 4);
  ctx.fillStyle = '#FFF3DC'; ctx.font = `900 21px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('GIẢI ĐUA CUA ỐC', 231, 142);
  // Tide Cup Champion ribbon
  if (opts.champion) {
    panel(ctx, 438, 120, 342, 38, 18, '#FFD257', INK, 4);
    ctx.fillStyle = INK; ctx.font = `900 20px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★ VÔ ĐỊCH CÚP THỦY TRIỀU ★', 609, 140, 320);
  }
  ctx.restore();

  // ---- hero grid diorama ----
  ctx.fillStyle = 'rgba(10, 22, 38, 0.35)';
  roundRect(ctx, 44, 182, 742, 466, 32); ctx.fill();
  panel(ctx, 38, 174, 742, 466, 32, PALETTE.cream, INK, 8);
  paintGridDiorama(ctx, 48, 184, 722, 446, animT);

  // ---- route cards ----
  const btns = titleButtons();
  for (let i = 0; i < ROUTES.length; i++) {
    const r = ROUTES[i], rect = btns.cards[i];
    const unlocked = !!opts.allUnlocked || save.unlocked.includes(r.id);
    const best = (opts.bests && opts.bests[r.id]) || save.best[r.id] || null;
    const sel = r.id === selected;
    const ox = sel ? -8 : 0;
    if (sel) {
      ctx.fillStyle = 'rgba(255, 210, 87, 0.6)';
      roundRect(ctx, rect.x + ox - 7, rect.y - 7, rect.w + 14, rect.h + 14, 26); ctx.fill();
    }
    ctx.fillStyle = 'rgba(10, 22, 38, 0.28)';
    roundRect(ctx, rect.x + ox + 4, rect.y + 6, rect.w, rect.h, 22); ctx.fill();
    panel(ctx, rect.x + ox, rect.y, rect.w, rect.h, 22, sel ? '#FFF8E8' : PALETTE.cream, sel ? '#F0553D' : INK, sel ? 7 : 5);
    paintRouteThumb(ctx, r, rect.x + ox + 12, rect.y + 16, 142, 92, animT + i * 1.7);
    ctx.strokeStyle = INK; ctx.lineWidth = 4; roundRect(ctx, rect.x + ox + 12, rect.y + 16, 142, 92, 12); ctx.stroke();
    if (!unlocked) {
      ctx.fillStyle = 'rgba(18, 38, 58, 0.55)';
      roundRect(ctx, rect.x + ox + 12, rect.y + 16, 142, 92, 12); ctx.fill();
      lockIcon(ctx, rect.x + ox + 60, rect.y + 54, 28);
      ctx.fillStyle = '#FFF3DC'; ctx.textAlign = 'center'; ctx.font = `900 20px ${FONT}`; ctx.textBaseline = 'middle';
      ctx.fillText('KHÓA', rect.x + ox + 60, rect.y + 94);
      const prevName = i > 0 ? ROUTES[i - 1].name.toUpperCase() : '';
      ctx.textAlign = 'left';
      ctx.fillStyle = INK; ctx.font = `900 23px ${FONT}`;
      ctx.fillText(r.name, rect.x + ox + 168, rect.y + 40, 256);
      ctx.fillStyle = '#42596B'; ctx.font = `900 18px ${FONT}`;
      ctx.fillText('VỀ TỐP 3 Ở ĐƯỜNG', rect.x + ox + 168, rect.y + 72);
      ctx.fillStyle = '#F0553D';
      ctx.fillText(prevName, rect.x + ox + 168, rect.y + 96, 256);
      ctx.fillStyle = INK; ctx.font = `800 16px ${FONT}`;
      ctx.fillText('ĐỂ MỞ KHÓA  ·  ' + `I${'I'.repeat(i)}`, rect.x + ox + 168, rect.y + 113, 262);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    } else {
      ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = `900 25px ${FONT}`;
      ctx.fillText(r.name, rect.x + ox + 168, rect.y + 38, 256);
      ctx.fillStyle = '#F0553D'; ctx.font = `900 16px ${FONT}`;
      ctx.fillText(`${['I', 'II', 'III'][i]} · ${r.tag.toUpperCase()}  ·  ${r.hint ? r.hint.toUpperCase() : '3 VÒNG'}`, rect.x + ox + 168, rect.y + 58, 256);
      const st = best ? best.stars : 0;
      for (let k = 0; k < 3; k++) drawStar(ctx, rect.x + ox + 184 + k * 38, rect.y + 84, 16, k < st);
      ctx.fillStyle = INK; ctx.font = `800 17px ${FONT}`;
      const bestTxt = best && best.bestTotalMs ? `KỶ LỤC ${formatTime(best.bestTotalMs)}` : 'CHƯA CHẠY';
      ctx.fillText(`${bestTxt}  ·  CHUẨN ${formatTime(r.parMs)}`, rect.x + ox + 168, rect.y + 114, 262);
    }
    if (unlocked && sel) {
      panel(ctx, rect.x + ox + rect.w - 106, rect.y - 14, 106, 30, 14, '#F0553D', INK, 3.5);
      ctx.fillStyle = '#FFF3DC'; ctx.font = `900 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ĐANG CHỌN', rect.x + ox + rect.w - 53, rect.y + 2, 96);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }
  }

  // ---- how-to strip ----
  panel(ctx, 38, 654, 742, 128, 24, 'rgba(255, 243, 220, 0.97)', INK, 5);
  let hx = 56, hy = 664;
  const hint = (key, label) => {
    hx = keycap(ctx, hx, hy, key, 16);
    ctx.fillStyle = INK; ctx.font = `900 17px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(label, hx, hy + 16);
    hx += ctx.measureText(label).width + 14;
  };
  hint('◀ ▶', 'LÁI'); hint('SHIFT', 'TRƯỢT'); hint('E', 'VẬT PHẨM'); hint('P', 'TẠM DỪNG');
  hy = 700;
  hx = 56;
  hx = keycap(ctx, hx, hy, 'CHUỘT', 14);
  ctx.fillStyle = INK; ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('BẤM NÚT ĐỂ CHỌN · GIỮ NỬA MÀN HÌNH ĐỂ LÁI', hx, hy + 15, 620);
  const legend = ['conch', 'kelp', 'shield', 'riptide'];
  let lx = 64;
  for (const id of legend) {
    ctx.fillStyle = ITEMS[id].color; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(lx + 14, 751, 15, 0, TAU); ctx.fill(); ctx.stroke();
    paintItemIcon(ctx, id, lx + 14, 751, 11);
    ctx.fillStyle = INK; ctx.font = `900 15px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(ITEMS[id].name.toUpperCase(), lx + 35, 752);
    lx += 35 + ctx.measureText(ITEMS[id].name.toUpperCase()).width + 20;
  }

  // ---- right buttons ----
  panel(ctx, btns.howto.x, btns.howto.y, btns.howto.w, btns.howto.h, 18, PALETTE.cream, INK, 4.5);
  ctx.fillStyle = INK; ctx.font = `900 19px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CÁCH CHƠI (H)', btns.howto.x + btns.howto.w / 2, btns.howto.y + 26);
  panel(ctx, btns.mute.x, btns.mute.y, btns.mute.w, btns.mute.h, 18, PALETTE.cream, INK, 4.5);
  ctx.fillStyle = save.muted ? '#F0553D' : INK;
  ctx.fillText(save.muted ? 'ÂM THANH: TẮT (M)' : 'ÂM THANH: BẬT (M)', btns.mute.x + btns.mute.w / 2, btns.mute.y + 26, 194);
  // start button pulsing
  const pulse = 1 + 0.025 * Math.sin(animT * 5.2);
  const sx = btns.start.x, sy = btns.start.y, sw = btns.start.w, sh = btns.start.h;
  ctx.save();
  ctx.translate(sx + sw / 2, sy + sh / 2); ctx.scale(pulse, pulse); ctx.translate(-(sx + sw / 2), -(sy + sh / 2));
  ctx.fillStyle = 'rgba(10, 22, 38, 0.35)'; roundRect(ctx, sx + 4, sy + 8, sw, sh, 32); ctx.fill();
  panel(ctx, sx, sy, sw, sh, 32, '#F0553D', INK, 6);
  panel(ctx, sx + 10, sy + 10, sw - 20, 30, 14, 'rgba(255,255,255,0.22)', INK, 0);
  ctx.fillStyle = '#FFF3DC'; ctx.font = `900 46px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('BẮT ĐẦU ▶', sx + sw / 2, sy + 48);
  ctx.fillStyle = 'rgba(255,243,220,0.92)'; ctx.font = `800 20px ${FONT}`;
  ctx.fillText('NHẤN ENTER', sx + sw / 2, sy + 90);
  ctx.restore();
  void route;
}

export function paintHowTo(ctx, animT) {
  ctx.fillStyle = 'rgba(10, 22, 38, 0.62)'; ctx.fillRect(0, 0, W, H);
  const x = 130, y = 70, w = 1020, h = 660;
  panel(ctx, x, y, w, h, 34, PALETTE.cream, INK, 8);
  ctx.fillStyle = INK; ctx.font = `900 46px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('CÁCH CHƠI', x + 40, y + 68);
  ctx.fillStyle = '#F0553D'; ctx.font = `900 20px ${FONT}`;
  ctx.fillText('ĐUA XE THỦY TRIỀU · VỀ TỐP 3 ĐỂ MỞ ĐƯỜNG MỚI', x + 42, y + 96);
  // close button
  const cr = howtoCloseRect();
  panel(ctx, cr.x, cr.y, cr.w, cr.h, 16, '#F0553D', INK, 4.5);
  ctx.fillStyle = '#FFF3DC'; ctx.font = `900 28px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('X', cr.x + cr.w / 2, cr.y + cr.h / 2 + 1);
  // column 1: controls + drift
  let cy = y + 140;
  const colX = x + 42;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#17A7A0'; ctx.font = `900 24px ${FONT}`;
  ctx.fillText('LÁI XE', colX, cy);
  const rows = [
    ['◀ ▶ / A D', 'rẽ trái / phải'], ['▲ / W', 'tăng tốc'], ['▼ / S', 'phanh và lùi'],
    ['SHIFT / SPACE', 'giữ khi rẽ để trượt'], ['E / X', 'dùng vật phẩm'], ['P / ESC · R · M', 'dừng · đua lại · tắt tiếng'],
  ];
  cy += 14;
  for (const [k, d] of rows) {
    const nx = keycap(ctx, colX, cy, k, 15);
    ctx.fillStyle = INK; ctx.font = `800 18px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(d, nx + 2, cy + 16); cy += 36;
  }
  // spark charge explainer
  cy += 34;
  ctx.fillStyle = '#17A7A0'; ctx.font = `900 24px ${FONT}`; ctx.textBaseline = 'alphabetic';
  ctx.fillText('TRƯỢT ĐỂ TÍCH LỰC', colX, cy);
  cy += 12;
  const levels = [[DRIFT_LEVELS[1], 'Sủi Bọt', '0,55 giây · nhanh hơn 22%'], [DRIFT_LEVELS[2], 'Lách Tách', '1,35 giây · nhanh hơn 30%'], [DRIFT_LEVELS[3], 'Sóng Lớn', '2,4 giây · nhanh hơn 38%']];
  for (const [lv, name, desc] of levels) {
    panel(ctx, colX, cy + 4, 26, 26, 8, lv.color, INK, 3);
    ctx.fillStyle = INK; ctx.font = `800 18px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`${name}: ${desc}`, colX + 38, cy + 17); cy += 36;
  }
  // column 2: items
  const c2 = x + 530;
  ctx.fillStyle = '#17A7A0'; ctx.font = `900 24px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('VẬT PHẨM TRONG BONG BÓNG', c2, y + 140);
  let iy = y + 168;
  for (const id of ['conch', 'kelp', 'shield', 'riptide']) {
    const meta = ITEMS[id];
    panel(ctx, c2, iy, 64, 64, 18, meta.color + '44', INK, 4);
    paintItemIcon(ctx, id, c2 + 32, iy + 32, 24);
    ctx.fillStyle = INK; ctx.font = `900 21px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(meta.name.toUpperCase(), c2 + 80, iy + 26);
    ctx.font = `700 17px "Helvetica Neue", Arial, sans-serif`; ctx.fillStyle = '#2A4055';
    ctx.fillText(meta.blurb, c2 + 80, iy + 50, 372);
    iy += 82;
  }
  // shortcuts & tide jets
  ctx.fillStyle = '#17A7A0'; ctx.font = `900 22px ${FONT}`; ctx.textBaseline = 'alphabetic';
  ctx.fillText('LỐI TẮT & Ô TĂNG TỐC', c2, iy + 14);
  ctx.fillStyle = '#2A4055'; ctx.font = `700 18px "Helvetica Neue", Arial, sans-serif`;
  const tips = [
    'Khe San Hô: rẽ vào giữa hai biển vàng ở khúc cua đầu.',
    'Rèm Tảo: lách qua khe lấp lánh giữa màn tảo.',
    'Khe Sóng: lao hết tốc lực lên dốc viền xanh bên trái.',
    'Mũi tên xanh trên đường giúp xe nhanh hơn 28%.',
  ];
  tips.forEach((t, i) => ctx.fillText('• ' + t, c2, iy + 46 + i * 30, 448));
  ctx.fillStyle = INK; ctx.font = `900 19px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('NHẤN H, ESC, ENTER HOẶC BẤM CHUỘT ĐỂ ĐÓNG', x + 270, y + h - 34, 450);
  void animT;
}

export function paintPause(ctx, race, animT, muted) {
  ctx.fillStyle = 'rgba(10, 22, 38, 0.6)'; ctx.fillRect(0, 0, W, H);
  const x = 360, y = 140, w = 560, h = 520;
  panel(ctx, x, y, w, h, 34, PALETTE.cream, INK, 8);
  ctx.fillStyle = INK; ctx.font = `900 62px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('TẠM DỪNG', W / 2, y + 92);
  ctx.fillStyle = '#F0553D'; ctx.font = `900 20px ${FONT}`;
  ctx.fillText(`${race.track.route.name.toUpperCase()} · VÒNG ${clamp(Math.floor(race.player.prog / race.track.length) + 1, 1, LAPS)}/${LAPS}`, W / 2, y + 124);
  const b = pauseButtons();
  const labels = [
    ['resume', '▶  TIẾP TỤC   (P / ESC)', '#17A7A0', '#FFF3DC'],
    ['restart', '↻  ĐUA LẠI   (R)', PALETTE.cream, INK],
    ['routes', '⌂  CHỌN ĐƯỜNG ĐUA   (Q)', PALETTE.cream, INK],
    ['sound', muted ? '♪  ÂM THANH: TẮT   (M)' : '♪  ÂM THANH: BẬT   (M)', PALETTE.cream, INK],
  ];
  ctx.font = `900 26px ${FONT}`; ctx.textBaseline = 'middle';
  for (const [id, label, fill, txt] of labels) {
    const r = b[id];
    panel(ctx, r.x, r.y, r.w, r.h, 22, fill, INK, 4.5);
    ctx.fillStyle = txt; ctx.textAlign = 'center';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
  }
  ctx.fillStyle = '#42596B'; ctx.font = `800 17px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('Thủy triều sẽ đợi bạn quay lại.', W / 2, y + h - 26);
  void animT;
}

function drawPodium(ctx, podium, cx, topY, animT) {
  const stepC = ['#FFD257', '#C9D6E2', '#E09B6A'];
  const places = [podium[0], podium[1], podium[2]];
  const layout = [
    { x: cx, w: 214, h: 92, ks: 136 },
    { x: cx - 198, w: 186, h: 68, ks: 104 },
    { x: cx + 198, w: 186, h: 52, ks: 104 },
  ];
  for (const L of layout) L.ky = topY - L.h;
  // steps with name plates
  for (let i = 0; i < 3; i++) {
    const L = layout[i];
    if (!places[i]) continue;
    ctx.fillStyle = 'rgba(10,22,38,0.25)'; roundRect(ctx, L.x - L.w / 2 + 3, topY - L.h + 4, L.w, L.h, 16); ctx.fill();
    panel(ctx, L.x - L.w / 2, topY - L.h, L.w, L.h, 16, stepC[i], INK, 5);
    ctx.fillStyle = INK; ctx.font = `900 19px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${i + 1}. ${places[i].kart.toUpperCase()}`, L.x, topY - L.h + 24, L.w - 20);
    ctx.font = `800 15px ${FONT}`; ctx.fillStyle = 'rgba(18,38,58,0.8)';
    ctx.fillText(places[i].driver.toUpperCase(), L.x, topY - L.h + 44, L.w - 24);
  }
  // karts standing on their steps (2nd, 3rd, then the winner on top)
  for (const i of [1, 2, 0]) {
    const L = layout[i], p = places[i];
    if (!p) continue;
    const bob = Math.sin(animT * 3 + i) * 2.2;
    ctx.save();
    ctx.translate(L.x, L.ky + bob);
    ctx.fillStyle = 'rgba(10, 22, 38, 0.25)';
    ctx.beginPath(); ctx.ellipse(0, -2, L.ks * 0.5, L.ks * 0.11, 0, 0, TAU); ctx.fill();
    ctx.scale(L.ks, L.ks);
    paintKart(ctx, p.id, { animT: animT + i, driftDir: 0, driftLevel: 0, boostPower: 0, boostKind: '', shield: false });
    ctx.restore();
    if (i === 0) {
      const cy = L.ky - L.ks * 0.97 + bob - 6;
      ctx.fillStyle = '#FFD257'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(L.x - 24, cy + 12); ctx.lineTo(L.x - 28, cy - 12); ctx.lineTo(L.x - 11, cy); ctx.lineTo(L.x, cy - 18);
      ctx.lineTo(L.x + 11, cy); ctx.lineTo(L.x + 28, cy - 12); ctx.lineTo(L.x + 24, cy + 12); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F0553D'; ctx.beginPath(); ctx.arc(L.x, cy + 3, 4.5, 0, TAU); ctx.fill();
    }
  }
}

export function paintWinCard(ctx, card, animT) {
  ctx.fillStyle = 'rgba(10, 22, 38, 0.42)'; ctx.fillRect(0, 0, W, H);
  const x = 240, y = 44, w = 800, h = 712;
  ctx.fillStyle = 'rgba(10,22,38,0.4)'; roundRect(ctx, x + 6, y + 10, w, h, 42); ctx.fill();
  panel(ctx, x, y, w, h, 42, PALETTE.cream, INK, 8);
  ctx.strokeStyle = '#FFD257'; ctx.lineWidth = 5; roundRect(ctx, x + 16, y + 16, w - 32, h - 32, 32); ctx.stroke();
  // header strip
  ctx.fillStyle = '#42596B'; ctx.font = `900 17px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(`ĐUA XE THỦY TRIỀU  ·  ${card.routeName.toUpperCase()}  ·  VỀ ĐÍCH`, W / 2 - 20, y + 36);
  // place headline
  const placeWord = ['VỀ NHẤT!', 'VỀ NHÌ!', 'VỀ BA!'][card.place - 1];
  ctx.save();
  ctx.translate(W / 2 - 16, y + 130); ctx.rotate(-0.02);
  ctx.font = `900 70px ${FONT}`; ctx.lineJoin = 'round';
  const fill = card.place === 1 ? '#F0553D' : '#17A7A0';
  ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.strokeText(placeWord, 0, 0, 560);
  ctx.fillStyle = fill; ctx.fillText(placeWord, 0, 0, 560);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillText(placeWord, -4, -4, 560);
  ctx.fillStyle = fill; ctx.fillText(placeWord, 0, 0, 560);
  ctx.restore();
  // NEW BEST ribbon on the top-right corner
  if (card.newBest) {
    ctx.save();
    ctx.translate(x + w - 96, y + 40); ctx.rotate(0.13);
    panel(ctx, -88, -22, 176, 44, 14, '#FFD257', INK, 4.5);
    ctx.fillStyle = '#F0553D'; ctx.font = `900 24px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('KỶ LỤC MỚI!', 0, 1, 160);
    ctx.restore();
  }
  // Champion ribbon
  if (card.champion) {
    panel(ctx, W / 2 - 236, y + 146, 472, 38, 18, '#FFD257', INK, 4);
    ctx.fillStyle = INK; ctx.font = `900 19px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★ VÔ ĐỊCH CÚP THỦY TRIỀU — ĐỦ 3 ĐƯỜNG ★', W / 2, y + 166, 450);
  }
  // stars
  for (let k = 0; k < 3; k++) {
    const lit = k < card.stars;
    const pop = lit ? 1 + 0.12 * Math.sin(clamp((card.age - k * 0.16) / 0.3, 0, 1) * Math.PI) : 1;
    drawStar(ctx, W / 2 - 92 + k * 92, y + 234, 35, lit, pop);
  }
  // times row
  ctx.fillStyle = INK; ctx.font = `900 33px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(`THỜI GIAN ${formatTime(card.totalMs)}   ·   VÒNG NHANH NHẤT ${formatClock(card.bestLapMs)}`, W / 2, y + 302, 660);
  ctx.font = `800 20px ${FONT}`; ctx.fillStyle = '#42596B';
  ctx.fillText(`CHUẨN ${formatTime(card.parMs)}  ·  ${card.stars === 3 ? 'NHANH HƠN CHUẨN, HOÀN HẢO!' : card.stars === 2 ? 'CHẠY NHANH HƠN CHUẨN ĐỂ ĐẠT 3 SAO' : 'ĐÃ LÊN BỤC!'}`, W / 2, y + 330, 660);
  // podium
  drawPodium(ctx, card.podium, W / 2, y + 572, animT);
  // buttons
  for (const b of winButtons(card)) {
    const primary = !!b.primary;
    ctx.fillStyle = 'rgba(10,22,38,0.28)'; roundRect(ctx, b.x + 3, b.y + 5, b.w, b.h, 22); ctx.fill();
    panel(ctx, b.x, b.y, b.w, b.h, 22, primary ? '#F0553D' : PALETTE.cream, INK, 5);
    ctx.fillStyle = primary ? '#FFF3DC' : INK; ctx.font = `900 ${primary ? 25 : 24}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 20);
  }
}

export function paintLoseCard(ctx, card, animT) {
  ctx.fillStyle = 'rgba(10, 22, 38, 0.45)'; ctx.fillRect(0, 0, W, H);
  const x = 300, y = 110, w = 680, h = 580;
  ctx.fillStyle = 'rgba(10,22,38,0.4)'; roundRect(ctx, x + 6, y + 10, w, h, 40); ctx.fill();
  panel(ctx, x, y, w, h, 40, PALETTE.cream, INK, 8);
  ctx.fillStyle = '#42596B'; ctx.font = `900 18px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(`ĐUA XE THỦY TRIỀU  ·  ${card.routeName.toUpperCase()}  ·  VỀ ĐÍCH`, W / 2, y + 38);
  ctx.save();
  ctx.translate(W / 2, y + 116); ctx.rotate(-0.02);
  ctx.font = `900 86px ${FONT}`; ctx.lineJoin = 'round';
  const head = ordinal(card.place);
  ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.strokeText(head, 0, 0, 590);
  ctx.fillStyle = '#9B7EDE'; ctx.fillText(head, 0, 0, 590);
  ctx.restore();
  ctx.fillStyle = INK; ctx.font = `900 24px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('TIẾC QUÁ, SUÝT NỮA LÀ ĐƯỢC!', W / 2, y + 166, 600);
  // cute Kettle kart beside the tip
  ctx.save();
  ctx.translate(x + 118, y + 392); ctx.scale(130, 130); ctx.rotate(-0.04);
  paintKart(ctx, 'kettle', { animT, driftDir: 0, driftLevel: 0, boostPower: 0, boostKind: '', shield: false });
  ctx.restore();
  // tip panel
  panel(ctx, x + 204, y + 184, 444, 246, 24, '#FFF8E8', INK, 4.5);
  ctx.fillStyle = '#17A7A0'; ctx.font = `900 21px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('MẸO NHỎ', x + 226, y + 218);
  ctx.fillStyle = INK; ctx.font = `800 19px "Helvetica Neue", Arial, sans-serif`;
  const lines = card.tip.split('\n');
  lines.forEach((ln, i) => ctx.fillText(ln, x + 226, y + 250 + i * 28, 402));
  ctx.fillStyle = '#42596B'; ctx.font = `900 20px ${FONT}`;
  ctx.fillText(`THỜI GIAN ${formatTime(card.totalMs)}  ·  VÒNG NHANH NHẤT ${formatClock(card.bestLapMs)}`, x + 226, y + 388, 402);
  ctx.fillStyle = '#42596B'; ctx.font = `800 16px ${FONT}`;
  ctx.fillText(`Về tốp 3 để lên bục. CHUẨN ${formatTime(card.parMs)}.`, x + 226, y + 416, 402);
  for (const b of loseButtons()) {
    const primary = !!b.primary;
    ctx.fillStyle = 'rgba(10,22,38,0.28)'; roundRect(ctx, b.x + 3, b.y + 5, b.w, b.h, 22); ctx.fill();
    panel(ctx, b.x, b.y, b.w, b.h, 22, primary ? '#17A7A0' : PALETTE.cream, INK, 5);
    ctx.fillStyle = primary ? '#FFF3DC' : INK; ctx.font = `900 25px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w - 20);
  }
  void routeIndex;
}
