// Full-screen cards: title with key art and how-to cards, win card with stars and petals, Moonset, pause, notes and the lantern hint.
import { PALETTE as P, FONTS as F } from './config.js';
import { TITLE_COPY, HOW_TO_CARDS, OBSERVATIONS, WIN_COPY, LOSE_COPY, PAUSE_COPY, NOTES_COPY } from './story.js';
import { TAU, clamp, easeOutBack, formatMoonset, makeRandom, pointInRect } from './util.js';
import { gl, grs, glow, rr, ring, star, moon, petal, leaf, moth, check, caps, text, wrapText } from './room/paint-brush.js';
import { paintGlasshouseBackdrop, paintForegroundFerns } from './room/paint-glasshouse.js';
import { paintLanternIcon } from './room/paint-hud.js';
export const titleLayout = () => ({ start: { x: 68, y: 492, w: 312, h: 68 }, mute: { x: 1204, y: 8, w: 44, h: 36 } });
export const titleButtonAt = (x, y) => (pointInRect(x, y, titleLayout().mute) ? 'mute' : 'start');
export function drawTitleScreen(c, game) {
  const s = game.state, t = s.animT;
  paintGlasshouseBackdrop(c, s);
  glow(c, 644, 298, 190, 'rgba(3,9,17,.96)', 'rgba(3,9,17,0)');
  c.fillStyle = gl(c, 0, 0, 1280, 0, ['rgba(3,9,17,.96)', 'rgba(3,10,18,.92)', 'rgba(4,14,24,.62)', 'rgba(4,14,24,.18)', 'rgba(3,10,18,.42)']); c.fillRect(0, 0, 1280, 800);
  c.fillStyle = gl(c, 0, 560, 0, 800, ['rgba(3,9,16,0)', 'rgba(3,9,16,.7)']); c.fillRect(0, 560, 1280, 240);
  titleArt(c, t); paintForegroundFerns(c, s); titleWords(c, game); titleCards(c); titleMute(c, game);
}
function titleArt(c, t) {
  const cx = 1002, cy = 542;
  for (const [lw, col] of [[16, 'rgba(10,20,30,.88)'], [2.6, 'rgba(201,150,63,.55)']]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); c.arc(cx, 402, 238, Math.PI, 0); c.stroke(); }
  glow(c, cx, 268, 320, 'rgba(247,241,217,.26)');
  c.fillStyle = grs(c, cx - 34, 236, 8, cx, 268, 100, [[0, '#fffef7'], [0.35, '#fbf6e4'], [0.68, '#efe6c8'], [0.9, '#d8cca8'], [1, '#bfb28e']]); c.beginPath(); c.arc(cx, 268, 94, 0, TAU); c.fill();
  const rd = makeRandom(4412);
  for (let i = 0; i < 6; i += 1) { const a = rd() * TAU, d = rd() * 62; c.fillStyle = 'rgba(166,150,118,.16)'; c.beginPath(); c.arc(cx + Math.cos(a) * d, 268 + Math.sin(a) * d, 5 + rd() * 13, 0, TAU); c.fill(); }
  moth(c, cx - 146, 356, 2.15, { flap: 0.86 + 0.08 * Math.sin(t * 3), rotate: -0.3 + Math.sin(t * 1.2) * 0.06, glow: 1 });
  moth(c, cx + 152, 372, 1.6, { flap: 0.72 + 0.14 * Math.sin(t * 3.6 + 1), rotate: 0.34 + Math.sin(t * 1.4 + 1) * 0.07, glow: 0.9 });
  moth(c, cx + 46, 182, 0.95, { flap: 0.6 + 0.2 * Math.sin(t * 4.2 + 2), rotate: 0.2, glow: 0.7 });
  c.fillStyle = grs(c, cx, cy, 10, cx, cy, 250, [[0, `rgba(214,196,255,${(0.44 + 0.06 * Math.sin(t * 1.4)).toFixed(3)})`], [0.42, 'rgba(185,166,255,.22)'], [1, 'rgba(185,166,255,0)']]); c.beginPath(); c.arc(cx, cy, 250, 0, TAU); c.fill();
  c.save(); c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = '#3f8470'; c.beginPath(); c.moveTo(cx, cy + 40); c.quadraticCurveTo(cx - 4, cy + 80, cx + 4, cy + 130); c.stroke();
  leaf(c, cx - 6, cy + 86, 70, 20, Math.PI - 0.3, '#2f7a66', '#8fe3c0'); leaf(c, cx + 6, cy + 86, 70, 20, 0.3, '#2f7a66', '#8fe3c0');
  for (const [n, off, len, wid, base, cols] of [[9, 0.1, 104, 30, 16, ['#8f6cd9', '#c7b0fb', '#efe8ff', '#ffffff']], [7, 0.5, 74, 24, 12, ['#c9b3fb', '#ece3ff', '#ffffff']], [5, 0.95, 44, 17, 8, ['#ffffff', '#f4eeff']]]) for (let i = 0; i < n; i += 1) { const a = -Math.PI / 2 + (i * TAU) / n + off; petal(c, cx + Math.cos(a) * base, cy + Math.sin(a) * base, a, len, wid, cols); }
  glow(c, cx, cy, 70, 'rgba(255,240,170,.8)', 'rgba(255,226,122,0)');
  c.fillStyle = grs(c, cx - 4, cy - 4, 1, cx, cy, 17, [[0, '#fffbe6'], [0.45, '#ffe27a'], [1, '#e0a93a']]); c.beginPath(); c.arc(cx, cy, 17, 0, TAU); c.fill();
  for (let i = 0; i < 8; i += 1) { const a = i * 0.9 + t * (0.2 + (i % 3) * 0.1), rad = 112 + Math.sin(i * 2.1) * 34 + 8 * Math.sin(t * 1.2 + i), tw = 0.45 + 0.55 * Math.sin(t * 2.1 + i * 1.6); if (tw > 0.05) star(c, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.82, 4 + (i % 3) * 2, 1.2, i % 2 ? `rgba(224,210,255,${(0.9 * tw).toFixed(3)})` : `rgba(255,232,150,${(0.85 * tw).toFixed(3)})`, 4, 0); }
  c.restore();
}
function titleWords(c, game) {
  c.save();
  c.fillStyle = '#07141d'; c.beginPath(); c.arc(94, 84, 26, 0, TAU); c.fill(); ring(c, 94, 84, 27, 22);
  c.fillStyle = P.heart; c.beginPath(); c.arc(92, 84, 13, 0, TAU); c.fill(); c.fillStyle = '#07141d'; c.beginPath(); c.arc(99, 82, 11, 0, TAU); c.fill();
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = `700 96px ${F.title}`;
  c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(TITLE_COPY.wordmarkTop, 68, 240);
  c.fillStyle = gl(c, 64, 140, 64, 246, ['#fffaf0', '#f4eedb', '#d9c9a8']); c.fillText(TITLE_COPY.wordmarkTop, 64, 236);
  c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(TITLE_COPY.wordmarkBottom, 68, 354);
  c.fillStyle = gl(c, 64, 260, 64, 360, ['#fff3c8', '#f6d98a', '#c9963f']); c.fillText(TITLE_COPY.wordmarkBottom, 64, 350);
  const hw = c.measureText(TITLE_COPY.wordmarkBottom).width;
  c.save(); c.translate(64 + hw + 44, 318);
  c.fillStyle = P.heart; c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.fill(); c.fillStyle = '#07131b'; c.beginPath(); c.arc(8, -3, 17, 0, TAU); c.fill();
  star(c, 32, -14, 7, 3.2, P.heart); star(c, 48, 2, 5, 2.3, P.heart); star(c, 30, 16, 4.2, 1.9, P.heart);
  c.strokeStyle = 'rgba(201,150,63,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(66, 0); c.lineTo(150, 0); c.stroke(); c.restore();
  text(c, TITLE_COPY.subtitle, 68, 412, `italic 600 31px ${F.title}`, '#d9ccff', 'left', 'alphabetic');
  text(c, TITLE_COPY.tagline, 70, 450, `500 19.5px ${F.ui}`, 'rgba(232,240,238,.94)', 'left', 'alphabetic');
  const b = titleLayout().start, hov = game.hoverTitle === 'start';
  c.save(); if (hov) c.translate(0, -1.5);
  glow(c, 224, 526, 190, hov ? 'rgba(255,214,130,.34)' : 'rgba(255,214,130,.18)');
  rr(c, b.x, b.y, b.w, b.h, 15, hov ? gl(c, b.x, b.y, b.x, b.y + b.h, ['#fff6d4', '#f0cc7a', '#c9963f', '#8a6226']) : gl(c, b.x, b.y, b.x, b.y + b.h, ['#fbe7aa', '#dcae55', '#b68434', '#7c5824']), 'rgba(44,28,10,.85)', 2.2);
  rr(c, b.x + 5.5, b.y + 5.5, b.w - 11, b.h - 11, 10, null, 'rgba(255,248,214,.42)', 1.2);
  text(c, game.hasSave ? "Tiếp tục" : TITLE_COPY.start, b.x + 34, b.y + 35, `800 26px ${F.ui}`, '#22150a');
  c.strokeStyle = '#22150a'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(316, 526); c.lineTo(346, 526); c.moveTo(334, 516); c.lineTo(346, 526); c.lineTo(334, 536); c.stroke(); c.restore();
  rr(c, 394, 512, 98, 28, 14, 'rgba(8,24,34,.86)', 'rgba(201,150,63,.7)', 1.4);
  text(c, 'Enter ↵', 443, 527, `700 13px ${F.ui}`, P.bh, 'center');
  if (game.best) {
    const rec = game.best, line = `${TITLE_COPY.bestPrefix}  ${formatMoonset(rec.remainingMs)}`;
    text(c, line, 72, 590, `600 16.5px ${F.ui}`, 'rgba(246,217,138,.95)'); c.font = `600 16.5px ${F.ui}`;
    const lw = c.measureText(line).width;
    for (let i = 0; i < 3; i += 1) star(c, 72 + lw + 22 + i * 22, 590, 8.5, 3.8, i < rec.stars ? P.heart : 'rgba(246,217,138,.22)');
    text(c, `${rec.hints} gợi ý · ${rec.falseTurns} lần sai`, 168 + lw, 591, `500 14px ${F.ui}`, 'rgba(156,179,184,.9)');
  } else text(c, TITLE_COPY.bestNone, 72, 590, `600 16.5px ${F.ui}`, 'rgba(190,212,214,.85)');
  text(c, TITLE_COPY.credits, 72, 618, `italic 500 14px ${F.title}`, 'rgba(156,179,184,.66)');
  c.restore();
}
function titleCards(c) {
  for (let i = 0; i < 3; i += 1) {
    const k = HOW_TO_CARDS[i], x = 64 + i * 384, y = 650;
    rr(c, x + 4, y + 6, 368, 116, 16, 'rgba(0,0,0,.4)');
    rr(c, x, y, 368, 116, 16, gl(c, x, y, x + 368, y + 116, ['rgba(11,32,44,.94)', 'rgba(5,17,26,.95)']), 'rgba(201,150,63,.6)', 1.8);
    c.fillStyle = 'rgba(201,150,63,.16)'; c.beginPath(); c.arc(x + 48, y + 46, 25, 0, TAU); c.fill(); ring(c, x + 48, y + 46, 25, 22.5);
    const cx = x + 48, cy = y + 46;
    if (k.key === 'look') {
      c.strokeStyle = P.heart; c.lineWidth = 2.6; c.beginPath(); c.moveTo(cx - 13, cy); c.quadraticCurveTo(cx, cy - 12, cx + 13, cy); c.quadraticCurveTo(cx, cy + 12, cx - 13, cy); c.stroke();
      c.fillStyle = P.heart; c.beginPath(); c.arc(cx, cy, 4.6, 0, TAU); c.fill(); c.fillStyle = '#0b202c'; c.beginPath(); c.arc(cx, cy, 2, 0, TAU); c.fill();
    } else if (k.key === 'solve') {
      c.fillStyle = P.heart; c.beginPath(); c.arc(cx - 6, cy, 6.5, 0, TAU); c.fill(); c.fillStyle = '#0b202c'; c.beginPath(); c.arc(cx - 6, cy, 2.6, 0, TAU); c.fill();
      c.fillStyle = P.heart; c.fillRect(cx - 1, cy - 2.4, 15, 4.8); c.fillRect(cx + 8, cy + 2, 3.4, 5.4); c.fillRect(cx + 13, cy + 2, 3.4, 5.4);
    } else paintLanternIcon(c, cx, cy + 1, true, 1.2);
    caps(c, k.title, x + 86, y + 30, { size: 21, spacing: 3, weight: 800, color: P.bh });
    c.fillStyle = 'rgba(232,240,238,.94)'; c.font = `500 15.5px ${F.ui}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    wrapText(c, k.body, x + 86, y + 58, 262, 20, 3);
  }
}
function titleMute(c, game) {
  const b = titleLayout().mute, hov = game.hoverTitle === 'mute', cx = b.x + 22, cy = b.y + 18;
  c.fillStyle = hov ? 'rgba(40,58,66,.95)' : 'rgba(8,22,32,.85)'; c.beginPath(); c.arc(cx, cy, 18, 0, TAU); c.fill(); c.strokeStyle = hov ? '#fff3c8' : 'rgba(201,150,63,.7)'; c.lineWidth = 1.8; c.stroke();
  c.fillStyle = game.muted ? '#8fa3a8' : P.cream; c.beginPath(); c.moveTo(cx - 8, cy - 3); c.lineTo(cx - 4, cy - 3); c.lineTo(cx + 1, cy - 7); c.lineTo(cx + 1, cy + 7); c.lineTo(cx - 4, cy + 3); c.lineTo(cx - 8, cy + 3); c.closePath(); c.fill();
  c.strokeStyle = game.muted ? P.wrong : P.bh; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
  if (game.muted) { c.moveTo(cx + 4, cy - 4); c.lineTo(cx + 10, cy + 4); c.moveTo(cx + 10, cy - 4); c.lineTo(cx + 4, cy + 4); } else c.arc(cx + 2, cy, 5, -0.8, 0.8);
  c.stroke();
  text(c, TITLE_COPY.muteHint, b.x - 8, cy + 1, `600 12.5px ${F.ui}`, 'rgba(156,179,184,.8)', 'right');
}
export const winLayout = () => ({ card: { x: 150, y: 84, w: 860, h: 624 }, again: { x: 348, y: 590, w: 222, h: 52 }, title: { x: 582, y: 590, w: 146, h: 52 }, cx: 580 });
export function winButtonAt(x, y) { const l = winLayout(); return pointInRect(x, y, l.again) ? 'again' : pointInRect(x, y, l.title) ? 'title' : null; }
export const winStarCenters = () => [{ x: 492, y: 348 }, { x: 580, y: 330 }, { x: 668, y: 348 }];
let pieces = null;
export function drawWinConfetti(c, t, front) {
  if (!pieces) { const rd = makeRandom(97531); pieces = Array.from({ length: 44 }, (_, i) => ({ kind: rd() < 0.62 ? 'petal' : rd() < 0.82 ? 'moth' : 'spark', x: 40 + rd() * 1200, y: rd() * 840, sp: 34 + rd() * 58, dr: 18 + rd() * 34, ph: rd() * TAU, rot: rd() * TAU, rs: (rd() - 0.5) * 2.4, sz: 0.75 + rd() * 0.8, hue: rd(), front: rd() < 0.2 && i % 2 === 0 })); }
  for (const p of pieces) {
    if (p.front !== front) continue;
    c.save(); c.translate(p.x + Math.sin(t * 0.9 + p.ph) * p.dr, ((p.y + t * p.sp) % 840) - 20); c.rotate(p.rot + t * p.rs); c.globalAlpha = front ? 0.95 : 0.85;
    if (p.kind === 'petal') petal(c, 0, 0, 0, 17 * p.sz, 7 * p.sz, p.hue < 0.5 ? [P.petal1, '#fbf8ff'] : p.hue < 0.82 ? ['#f9c6d0', '#fff0f3'] : [P.heart, '#fff8dc']);
    else if (p.kind === 'moth') moth(c, 0, 0, 0.32 * p.sz, { flap: 0.6, alpha: 0.95 });
    else star(c, 0, 0, 4.5 * p.sz, 1.4 * p.sz, p.hue < 0.5 ? P.heart : P.petal1, 4, 0);
    c.restore();
  }
}
function button(c, r, label, primary, hov, keyHint) {
  c.save(); if (hov) c.translate(0, -1.5);
  if (primary) {
    if (hov) glow(c, r.x + r.w / 2, r.y + r.h / 2, r.w * 0.75, 'rgba(255,220,140,.32)');
    rr(c, r.x, r.y, r.w, r.h, 13, hov ? gl(c, r.x, r.y, r.x, r.y + r.h, ['#fff6d4', '#f0cc7a', '#8a6226']) : gl(c, r.x, r.y, r.x, r.y + r.h, ['#fbe7aa', '#dcae55', '#8a6226']), 'rgba(44,28,10,.85)', 2);
    text(c, label, r.x + r.w / 2, r.y + r.h / 2 - 3, `800 20px ${F.ui}`, '#22150a', 'center');
  } else {
    rr(c, r.x, r.y, r.w, r.h, 13, hov ? 'rgba(36,58,68,.95)' : 'rgba(10,28,38,.9)', hov ? '#fff3c8' : 'rgba(246,217,138,.7)', 1.8);
    text(c, label, r.x + r.w / 2, r.y + r.h / 2 - 3, `700 19px ${F.ui}`, hov ? '#fff3c8' : P.cream, 'center');
  }
  if (keyHint) text(c, keyHint, r.x + r.w / 2, r.y + r.h - 8, `700 10px ${F.ui}`, primary ? 'rgba(40,24,8,.7)' : 'rgba(246,217,138,.75)', 'center');
  c.restore();
}
export function drawWinCard(c, game) {
  const rec = game.winRecord || { remainingMs: 0, stars: 3, hints: 0, falseTurns: 0, isNewBest: true }, t = game.state.animT, winT = game.winT, l = winLayout(), k = l.card, cx = l.cx;
  drawWinConfetti(c, t, false);
  rr(c, k.x + 8, k.y + 12, k.w, k.h, 24, 'rgba(0,0,0,.5)');
  rr(c, k.x, k.y, k.w, k.h, 24, gl(c, k.x, k.y, k.x + k.w * 0.4, k.y + k.h, ['rgba(13,40,52,.965)', 'rgba(8,28,40,.97)', 'rgba(4,16,26,.98)']));
  c.save(); c.beginPath(); c.rect(k.x, k.y, k.w, k.h); c.clip();
  c.fillStyle = grs(c, cx, 110, 10, cx, 160, 420, [[0, 'rgba(255,220,140,.2)'], [1, 'rgba(255,220,140,0)']]); c.fillRect(k.x, k.y, k.w, 300);
  c.restore();
  rr(c, k.x + 1.5, k.y + 1.5, k.w - 3, k.h - 3, 22.5, null, 'rgba(201,150,63,.85)', 2.8);
  rr(c, k.x + 8, k.y + 8, k.w - 16, k.h - 16, 17, null, 'rgba(246,217,138,.28)', 1.2);
  c.fillStyle = '#07161f'; c.beginPath(); c.arc(cx, 122, 21, 0, TAU); c.fill(); ring(c, cx, 122, 22, 18);
  c.fillStyle = P.heart; c.beginPath(); c.arc(cx - 2, 122, 11, 0, TAU); c.fill(); c.fillStyle = '#07161f'; c.beginPath(); c.arc(cx + 4, 120, 9.4, 0, TAU); c.fill();
  text(c, 'Bạn đã thoát khỏi', cx, 176, `700 44px ${F.title}`, P.cream, 'center');
  text(c, 'Bí Ẩn Nhà Kính', cx, 232, `700 62px ${F.title}`, gl(c, cx - 260, 210, cx + 260, 270, ['#fff6d8', '#f6d98a', '#dfae55']), 'center');
  text(c, WIN_COPY.subline, cx, 276, `500 19.5px ${F.ui}`, 'rgba(214,228,230,.94)', 'center');
  c.strokeStyle = 'rgba(201,150,63,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx - 170, 300); c.lineTo(cx - 18, 300); c.moveTo(cx + 18, 300); c.lineTo(cx + 170, 300); c.stroke(); star(c, cx, 300, 6, 2.6, P.bh, 4, 0);
  winStarCenters().forEach((p0, i) => {
    const on = i < rec.stars, pop = clamp((winT - (0.15 + i * 0.3)) / 0.45, 0, 1), sc = on ? Math.max(0.001, easeOutBack(pop)) : 1;
    c.save(); c.translate(p0.x, p0.y); c.scale(sc, sc);
    if (on) { glow(c, 0, 0, 66, `rgba(255,220,120,${(0.45 * pop).toFixed(3)})`); star(c, 0, 0, 38, 16, gl(c, 0, -38, 0, 38, ['#fff8d6', '#ffd96e', '#d99a2e']), 5, -Math.PI / 2, 'rgba(86,52,12,.85)', 2.4); }
    else star(c, 0, 0, 38, 16, 'rgba(70,90,96,.55)', 5, -Math.PI / 2, 'rgba(156,179,184,.5)', 2);
    c.restore();
  });
  [[WIN_COPY.statLabels[0], formatMoonset(rec.remainingMs), cx - 208], [WIN_COPY.statLabels[1], String(rec.hints), cx], [WIN_COPY.statLabels[2], String(rec.falseTurns), cx + 208]].forEach(([label, val, sx]) => {
    caps(c, label, sx, 404, { size: 12, spacing: 2.4, weight: 800, align: 'center', color: 'rgba(246,217,138,.9)' });
    text(c, val, sx, 442, `800 41px ${F.ui}`, '#f8f2e0', 'center');
  });
  c.strokeStyle = 'rgba(201,150,63,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx - 104, 388); c.lineTo(cx - 104, 456); c.moveTo(cx + 104, 388); c.lineTo(cx + 104, 456); c.stroke();
  [[true, WIN_COPY.checks[0]], [rec.hints === 0, WIN_COPY.checks[1]], [rec.falseTurns === 0, WIN_COPY.checks[2]]].forEach(([ok, label], i) => {
    const y = 488 + i * 28, rx = cx - 182;
    if (ok) { check(c, rx, y, 10.5); text(c, label, rx + 20, y + 1, `600 18.5px ${F.ui}`, '#e9f4ea'); }
    else { c.strokeStyle = 'rgba(156,179,184,.65)'; c.lineWidth = 2; c.beginPath(); c.arc(rx, y, 10, 0, TAU); c.stroke(); text(c, label, rx + 20, y + 1, `600 18.5px ${F.ui}`, 'rgba(156,179,184,.75)'); }
  });
  if (rec.isNewBest) {
    c.save(); c.translate(k.x + k.w - 92, 116); c.rotate(-0.14);
    rr(c, -107, -19, 214, 38, 5, gl(c, 0, -19, 0, 19, ['#d2475f', '#b3344a', '#7e2134']), 'rgba(255,214,150,.75)', 1.6);
    c.fillStyle = '#2b0c14';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 107, -13); c.lineTo(s * 125, -13); c.lineTo(s * 117, 0); c.lineTo(s * 125, 13); c.lineTo(s * 107, 13); c.closePath(); c.fill(); }
    text(c, `★  ${WIN_COPY.newBest}  ★`, 0, 1, `800 17px ${F.ui}`, '#fff3d0', 'center'); c.restore();
  }
  button(c, l.again, WIN_COPY.playAgain, true, game.hoverWin === 'again', 'Enter / R');
  button(c, l.title, WIN_COPY.title, false, game.hoverWin === 'title', 'T');
  text(c, WIN_COPY.keyHints, cx, 668, `500 13.5px ${F.ui}`, 'rgba(156,179,184,.8)', 'center');
  drawWinConfetti(c, t, true);
}
export const loseLayout = () => ({ card: { x: 320, y: 168, w: 640, h: 448 }, again: { x: 410, y: 470, w: 214, h: 52 }, title: { x: 644, y: 470, w: 152, h: 52 } });
export function loseButtonAt(x, y) { const l = loseLayout(); return pointInRect(x, y, l.again) ? 'again' : pointInRect(x, y, l.title) ? 'title' : null; }
export function drawLoseCard(c, game) {
  c.fillStyle = 'rgba(3,8,14,.7)'; c.fillRect(0, 0, 1280, 800);
  const l = loseLayout(), k = l.card;
  rr(c, k.x + 8, k.y + 12, k.w, k.h, 24, 'rgba(0,0,0,.5)');
  rr(c, k.x, k.y, k.w, k.h, 24, gl(c, k.x, k.y, k.x + k.w * 0.4, k.y + k.h, ['rgba(12,36,50,.97)', 'rgba(7,25,38,.975)', 'rgba(4,15,26,.98)']), 'rgba(201,150,63,.75)', 2.6);
  moon(c, 640, 232, 24, 'crescent', true, { lit: P.petal1, dark: 'rgba(8,20,32,.9)', rim: 'rgba(201,150,63,.7)' });
  text(c, LOSE_COPY.headline, 640, 310, `700 66px ${F.title}`, '#f8f2e0', 'center');
  text(c, LOSE_COPY.lines[0], 640, 370, `500 19px ${F.ui}`, 'rgba(214,228,230,.94)', 'center');
  text(c, LOSE_COPY.lines[1], 640, 398, `500 19px ${F.ui}`, 'rgba(214,228,230,.94)', 'center');
  button(c, l.again, LOSE_COPY.tryAgain, true, game.hoverLose === 'again', 'Enter / R');
  button(c, l.title, LOSE_COPY.title, false, game.hoverLose === 'title', 'T');
  text(c, LOSE_COPY.keyHints, 640, 556, `500 13.5px ${F.ui}`, 'rgba(156,179,184,.8)', 'center');
}
export const pauseLayout = () => ({ card: { x: 356, y: 208, w: 568, h: 392 }, resume: { x: 420, y: 388, w: 150, h: 48 }, restart: { x: 582, y: 388, w: 140, h: 48 }, title: { x: 734, y: 388, w: 126, h: 48 } });
export function pauseButtonAt(x, y) { const l = pauseLayout(); for (const id of ['resume', 'restart', 'title']) if (pointInRect(x, y, l[id])) return id; return null; }
export function drawPauseOverlay(c, game) {
  c.fillStyle = 'rgba(3,9,16,.66)'; c.fillRect(0, 0, 1280, 800);
  const l = pauseLayout(), k = l.card;
  rr(c, k.x, k.y, k.w, k.h, 22, gl(c, k.x, k.y, k.x + k.w, k.y + k.h, ['rgba(12,36,50,.97)', 'rgba(4,16,26,.98)']), 'rgba(201,150,63,.75)', 2.4);
  text(c, PAUSE_COPY.headline, 640, 290, `700 56px ${F.title}`, '#f8f2e0', 'center');
  text(c, PAUSE_COPY.subline, 640, 336, `italic 500 21px ${F.title}`, 'rgba(214,228,230,.92)', 'center');
  button(c, l.resume, PAUSE_COPY.resume, true, game.hoverPause === 'resume', null);
  button(c, l.restart, PAUSE_COPY.restart, false, game.hoverPause === 'restart', null);
  button(c, l.title, PAUSE_COPY.title, false, game.hoverPause === 'title', null);
  text(c, PAUSE_COPY.keys, 640, 478, `500 14px ${F.ui}`, 'rgba(156,179,184,.82)', 'center');
}
/** Compact notes card: what has been noticed, and where each lock stands. */
export function drawNotesOverlay(c, game) {
  c.fillStyle = 'rgba(3,9,16,.72)'; c.fillRect(0, 0, 1280, 800);
  const k = { x: 200, y: 90, w: 880, h: 604 }, s = game.state;
  rr(c, k.x + 8, k.y + 12, k.w, k.h, 22, 'rgba(0,0,0,.5)');
  rr(c, k.x, k.y, k.w, k.h, 22, gl(c, k.x, k.y, k.x + k.w * 0.4, k.y + k.h, ['rgba(14,38,50,.975)', 'rgba(8,26,38,.98)', 'rgba(4,16,26,.985)']), 'rgba(201,150,63,.78)', 2.4);
  text(c, NOTES_COPY.title, k.x + 48, k.y + 54, `700 40px ${F.title}`, '#f8f2e0');
  text(c, NOTES_COPY.sub, k.x + 50, k.y + 90, `500 17px ${F.ui}`, 'rgba(190,212,214,.9)');
  caps(c, 'MANH MỐI ĐÃ THẤY', k.x + 50, k.y + 140, { size: 11.5, spacing: 2.2, weight: 800, color: 'rgba(246,217,138,.9)' });
  c.fillStyle = 'rgba(201,150,63,.35)'; c.fillRect(k.x + 48, k.y + 156, 780, 1.2);
  let y = k.y + 190;
  for (const id of ['fanlight', 'frames', 'rose', 'tag', 'urnDry']) {
    const o = OBSERVATIONS[id], seen = s.observations[id];
    if (seen) check(c, k.x + 60, y, 9.5); else { c.strokeStyle = 'rgba(156,179,184,.45)'; c.lineWidth = 1.6; c.beginPath(); c.arc(k.x + 60, y, 8.5, 0, TAU); c.stroke(); }
    text(c, o.title, k.x + 82, y, `800 12px ${F.ui}`, seen ? P.bh : 'rgba(156,179,184,.65)');
    text(c, seen ? o.note : 'chưa phát hiện', k.x + 232, y, seen ? `600 15px ${F.ui}` : `italic 500 15px ${F.title}`, seen ? '#eef2ea' : 'rgba(156,179,184,.55)');
    y += 38;
  }
  caps(c, 'CÁC Ổ KHÓA', k.x + 50, k.y + 396, { size: 11.5, spacing: 2.2, weight: 800, color: 'rgba(246,217,138,.9)' });
  c.fillStyle = 'rgba(201,150,63,.35)'; c.fillRect(k.x + 48, k.y + 412, 780, 1.2);
  for (const [i, [name, st]] of [['Tủ dụng cụ', s.keypad.solved ? 'đã lấy kéo' : 'khóa ba số'], ['Dây leo gai', s.vineCut ? 'đã cắt' : 'quấn quanh tủ'], ['Tủ hạt giống', s.seedDial.solved ? 'đã lấy bình tưới' : 'khóa LÁ · NỤ · HOA'], ['Chậu hoa trăng', s.urn.keyTaken ? 'đã lấy chìa' : s.urn.bloomed ? 'chìa trong nhụy' : s.urn.watered ? 'đang nở…' : 'nụ khô'], ['Cổng trăng', s.moonGate.unlocked ? 'đã mở' : s.moonGate.socketed ? 'đã gắn chìa' : 'khe khóa trống']].entries()) {
    const x = k.x + 50 + (i % 2) * 400; y = k.y + 442 + Math.floor(i / 2) * 38;
    text(c, name, x, y, `700 16px ${F.ui}`, '#f4eedb');
    text(c, st, x + 162, y, `500 14px ${F.ui}`, /đã/.test(st) ? 'rgba(143,227,163,.95)' : 'rgba(156,179,184,.85)');
  }
  text(c, `${NOTES_COPY.close}   ·   chạm để đóng`, 640, k.y + k.h - 26, `500 14px ${F.ui}`, 'rgba(156,179,184,.8)', 'center');
}
export function drawHintCard(c, game) {
  const h = game.hintCard; if (!h) return;
  const ttl = game.hintCardTtl, a = clamp(ttl / 0.35, 0, 1) * clamp((9 - ttl) / 0.25 + 0.2, 0, 1);
  c.save(); c.globalAlpha = clamp(a, 0, 1);
  rr(c, 305, 539, 680, 112, 14, 'rgba(0,0,0,.5)');
  rr(c, 300, 532, 680, 112, 14, gl(c, 300, 532, 980, 644, ['#f6ecd2', '#ead9b4', '#cdb689']), 'rgba(90,62,34,.85)', 2);
  c.save(); c.translate(344, 578); paintLanternIcon(c, 0, 0, true, game.state.animT); c.restore();
  caps(c, h.title, 382, 556, { size: 11.5, spacing: 2, weight: 800, color: '#70461f' });
  c.fillStyle = P.ink; c.font = `italic 600 19.5px ${F.title}`; c.textAlign = 'left'; c.textBaseline = 'middle';
  wrapText(c, h.text, 382, 584, 564, 25, 2);
  text(c, 'H hoặc Esc để đóng', 958, 628, `600 12px ${F.ui}`, 'rgba(74,50,26,.8)', 'right');
  c.fillStyle = 'rgba(90,62,34,.22)'; c.fillRect(316, 637, 648, 3);
  c.fillStyle = 'rgba(160,108,40,.85)'; c.fillRect(316, 637, 648 * clamp(ttl / 9, 0, 1), 3);
  c.restore();
}
