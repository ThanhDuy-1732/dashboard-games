// Title screen (live hero backdrop, route cards with real render thumbnails), pause card,
// sortie-complete card with star pops and confetti, and the sortie-lost card with a flying tip.

import { VIEW, FONT, ROUTES, THEMES, TITLE, PHYS } from './config.js';
import { clamp, lerp, rgba, mixHex, roundRect, starPath, spacedText, measureSpaced, formatScore, hash01, easeOutBack, easeOutCubic, TAU, pad } from './util.js';
import { drawFlightScene, drawIcon } from './render.js';
import { drawWrenShape } from './paint-craft.js';

const CARD_X = 620;
const CARD_W = 608;
const CARD_H = 166;
const CARD_Y = [96, 274, 452];

function goldButton(ctx, x, y, w, h, label, hover, th, opts = {}) {
  const lift = hover ? -2 : 0;
  ctx.save();
  if (hover) {
    ctx.shadowColor = rgba('#ffb055', 0.55);
    ctx.shadowBlur = 26;
  }
  const g = ctx.createLinearGradient(0, y + lift, 0, y + h + lift);
  g.addColorStop(0, hover ? '#ffe6a8' : '#ffd98a');
  g.addColorStop(0.55, hover ? '#ffc470' : '#ffb45c');
  g.addColorStop(1, hover ? '#ff9f52' : '#f58f4d');
  roundRect(ctx, x, y + lift, w, h, opts.r ?? 22);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.strokeStyle = rgba('#fff3d0', 0.7);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Top gloss.
  const gl = ctx.createLinearGradient(0, y + lift, 0, y + h * 0.55 + lift);
  gl.addColorStop(0, 'rgba(255,255,255,0.42)');
  gl.addColorStop(1, 'rgba(255,255,255,0)');
  roundRect(ctx, x + 3, y + 3 + lift, w - 6, h * 0.48, (opts.r ?? 22) - 3);
  ctx.fillStyle = gl;
  ctx.fill();
  ctx.font = opts.font ?? `700 ${opts.size ?? 26}px ${FONT.sans}`;
  ctx.fillStyle = opts.color ?? '#2a1730';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1 + lift);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.restore();
}

function ghostButton(ctx, x, y, w, h, label, hover, th, accent) {
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = hover ? rgba(accent ?? th.hudGold, 0.18) : 'rgba(255,255,255,0.05)';
  ctx.fill();
  ctx.strokeStyle = hover ? rgba(accent ?? th.hudGold, 0.9) : rgba(th.hudCream, 0.28);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.font = `700 17px ${FONT.sans}`;
  ctx.fillStyle = hover ? th.hudCream : rgba(th.hudCream, 0.86);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}

function kicker(ctx, text, x, y, color, size = 12, spacing = 2.6, align = 'left') {
  ctx.font = `700 ${size}px ${FONT.sans}`;
  ctx.fillStyle = color;
  if (align === 'left') spacedText(ctx, text, x, y, spacing);
  else {
    const w = measureSpaced(ctx, text, spacing);
    spacedText(ctx, text, x - w / 2, y, spacing);
  }
}

function serif(ctx, text, x, y, size, color, opts = {}) {
  ctx.font = `${opts.weight ?? 700} ${opts.italic ? 'italic ' : ''}${size}px ${FONT.serif}`;
  ctx.fillStyle = color;
  ctx.textAlign = opts.align ?? 'left';
  if (opts.spacing) spacedText(ctx, text, opts.align === 'center' ? x - measureSpaced(ctx, text, opts.spacing) / 2 : x, y, opts.spacing);
  else ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

function drawRatingStars(ctx, x, y, r, stars, th, gap = 0, withGlow = false) {
  for (let i = 0; i < 3; i++) {
    const cx = x + i * (r * 2 + gap) + r;
    starPath(ctx, cx, y, r, r * 0.46);
    if (i < stars) {
      if (withGlow) {
        ctx.save();
        ctx.shadowColor = rgba(th.hudGold, 0.8);
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = th.hudGold;
      ctx.fill();
      if (withGlow) ctx.restore();
      ctx.strokeStyle = rgba('#fff6da', 0.85);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      ctx.strokeStyle = rgba(th.hudCream, 0.3);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
}

// ------------------------------------------------------------------ Title

export function drawTitle(ctx, t, ui) {
  const th = THEMES[0];
  const { showcaseWorld, showcaseFlight } = ui;
  // Live hero scene: the Wren's home sky, rendered by the real game.
  drawFlightScene(ctx, showcaseFlight, showcaseWorld, t, { noCraft: true, cam: { pitchBias: 0.012 }, noShake: true });

  // Scrims for legibility.
  let g = ctx.createLinearGradient(0, 0, 760, 0);
  g.addColorStop(0, 'rgba(8,9,32,0.95)');
  g.addColorStop(0.52, 'rgba(8,9,32,0.86)');
  g.addColorStop(0.78, 'rgba(8,9,32,0.4)');
  g.addColorStop(1, 'rgba(8,9,32,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 820, VIEW.h);
  g = ctx.createLinearGradient(0, 600, 0, VIEW.h);
  g.addColorStop(0, 'rgba(8,9,32,0)');
  g.addColorStop(1, 'rgba(8,9,32,0.86)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 600, VIEW.w, 200);
  g = ctx.createLinearGradient(0, 0, 0, 110);
  g.addColorStop(0, 'rgba(8,9,32,0.72)');
  g.addColorStop(1, 'rgba(8,9,32,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, 110);

  // Hero Wren banking through the upper right, clear of the cards.
  ctx.save();
  ctx.translate(1010, 704);
  ctx.rotate(0.16);
  ctx.scale(0.62, 0.62);
  drawWrenShape(ctx, { t, bank: 0.2, lift: 0, boost: 0, hull: 3, maxHull: 3 });
  ctx.restore();

  // ---- Left column ----
  kicker(ctx, `✦  ${TITLE.kicker}`, 64, 92, th.hudGold, 12, 2.8);

  // Title wordmark with warm gradient.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 4;
  ctx.font = `700 74px ${FONT.serif}`;
  const tg = ctx.createLinearGradient(0, 130, 0, 220);
  tg.addColorStop(0, '#fff8e8');
  tg.addColorStop(0.55, '#ffe3a8');
  tg.addColorStop(1, '#ffb85e');
  ctx.fillStyle = tg;
  let cx = 60;
  for (const ch of TITLE.name) {
    ctx.fillText(ch, cx, 204);
    cx += ctx.measureText(ch).width + 0.5;
  }
  ctx.restore();

  serif(ctx, TITLE.subtitle, 64, 254, 26, 'rgba(255,241,216,0.92)', { weight: 400, italic: true });

  // Play button.
  const playHover = ui.hoverId === 'play';
  goldButton(ctx, 64, 296, 306, 76, '▶   Chơi', playHover, th, { size: 30, r: 24 });
  ui.hots.push({ id: 'play', x: 64, y: 296, w: 306, h: 76 });
  // Enter hint.
  roundRect(ctx, 390, 308, 58, 24, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,241,216,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.font = `700 11px ${FONT.mono}`;
  ctx.fillStyle = 'rgba(255,241,216,0.85)';
  ctx.textAlign = 'center';
  ctx.fillText('ENTER', 419, 324);
  ctx.textAlign = 'left';
  ctx.font = `600 13px ${FONT.sans}`;
  ctx.fillStyle = 'rgba(255,241,216,0.62)';
  ctx.fillText('để bay', 458, 324);
  ctx.fillStyle = 'rgba(255,214,138,0.9)';
  ctx.font = `600 13px ${FONT.sans}`;
  const nextRoute = ui.nextRoute ?? 0;
  ctx.fillText(`Tiếp theo · ${ROUTES[nextRoute].name}`, 390, 356);

  // How-to cards.
  const how = [
    { icon: 'stick', title: 'Điều khiển', l1: '← →  rẽ trái/phải', l2: '↑ ↓  lên/xuống', l3: 'SPACE tăng · Z giảm' },
    { icon: 'ring', title: 'Xuyên vòng sáng', l1: 'Mỗi vòng +200 điểm', l2: 'và +6 xăng', l3: 'Mỗi đèn +50' },
    { icon: 'strip', title: 'Hạ cánh', l1: 'Giữ Z để giảm tốc', l2: 'Căn thẳng, hạ nhẹ', l3: '1★ đáp · 2★ vòng · 3★ đủ' },
  ];
  how.forEach((c, i) => {
    const x = 64 + i * 162;
    const y = 402;
    const w = 154;
    const h = 152;
    roundRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = 'rgba(12,15,40,0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,138,0.2)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawHowIcon(ctx, c.icon, x + 28, y + 32, th);
    ctx.font = `700 15px ${FONT.sans}`;
    ctx.fillStyle = th.hudCream;
    ctx.fillText(c.title, x + 16, y + 76);
    ctx.font = `500 11px ${FONT.sans}`;
    ctx.fillStyle = 'rgba(255,241,216,0.68)';
    ctx.fillText(c.l1, x + 16, y + 98);
    ctx.fillText(c.l2, x + 16, y + 114);
    ctx.fillStyle = 'rgba(255,214,138,0.85)';
    ctx.font = `600 10.5px ${FONT.sans}`;
    ctx.fillText(c.l3, x + 16, y + 134);
  });

  // Progress: stars and sorties logged.
  const bests = ui.bests || {};
  let starsSum = 0;
  let cleared = 0;
  for (const r of ROUTES) {
    const b = bests[r.id];
    if (b) {
      starsSum += b.stars || 0;
      if (b.stars > 0) cleared++;
    }
  }
  drawRatingStars(ctx, 64, 600, 9, 0, th);
  ctx.font = `700 13px ${FONT.sans}`;
  ctx.fillStyle = th.hudCream;
  ctx.fillText(`${starsSum} / 9 sao`, 64, 610);
  ctx.fillStyle = 'rgba(255,241,216,0.58)';
  ctx.font = `600 12px ${FONT.sans}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${cleared} / 3 màn hoàn thành`, 536, 610);
  ctx.textAlign = 'left';
  roundRect(ctx, 64, 624, 472, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  if (starsSum > 0) {
    roundRect(ctx, 64, 624, Math.max(10, (472 * starsSum) / 9), 8, 4);
    ctx.fillStyle = th.hudGold;
    ctx.fill();
  }
  ctx.font = `600 11px ${FONT.sans}`;
  ctx.fillStyle = 'rgba(255,241,216,0.45)';
  ctx.fillText('Điểm và sao được lưu trên thiết bị.', 64, 654);

  // Footer.
  kicker(ctx, `${TITLE.footer.toUpperCase()}`, 64, 772, 'rgba(255,241,216,0.5)', 10, 1.8);
  ctx.font = `600 11px ${FONT.sans}`;
  ctx.fillStyle = 'rgba(255,241,216,0.45)';
  ctx.textAlign = 'right';
  ctx.fillText('1 2 3 chọn màn · ENTER bay · M âm thanh', VIEW.w - 24, 792);
  ctx.textAlign = 'left';

  // ---- Right column: route cards ----
  kicker(ctx, 'CHỌN CHUYẾN BAY', CARD_X + 2, 78, 'rgba(255,214,138,0.9)', 11, 2.4);

  ROUTES.forEach((route, i) => {
    const thm = THEMES[route.theme];
    const id = `route:${i}`;
    const hover = ui.hoverId === id;
    const x = CARD_X + (hover ? 6 : 0);
    const y = CARD_Y[i];
    const w = CARD_W;
    const h = CARD_H;
    const best = bests[route.id];
    ctx.save();
    if (hover) {
      ctx.shadowColor = rgba(thm.ringGlow, 0.45);
      ctx.shadowBlur = 26;
    }
    roundRect(ctx, x, y, w, h, 24);
    ctx.fillStyle = hover ? 'rgba(16,20,52,0.94)' : 'rgba(11,14,40,0.88)';
    ctx.fill();
    ctx.restore();
    roundRect(ctx, x, y, w, h, 24);
    ctx.strokeStyle = hover ? thm.ringGlow : 'rgba(255,214,138,0.22)';
    ctx.lineWidth = hover ? 2 : 1.3;
    ctx.stroke();

    // Live thumbnail from the real renderer.
    const tx = x + 14;
    const ty = y + 13;
    const tw = 226;
    const thh = 140;
    ctx.save();
    roundRect(ctx, tx, ty, tw, thh, 16);
    ctx.clip();
    const thumb = ui.thumbs && ui.thumbs[i];
    if (thumb) {
      ctx.drawImage(thumb, tx, ty, tw, thh);
    } else {
      ctx.fillStyle = thm.skyMid;
      ctx.fillRect(tx, ty, tw, thh);
    }
    // Soft vignette at the bottom of the thumb for depth.
    const tg = ctx.createLinearGradient(0, ty + thh * 0.55, 0, ty + thh);
    tg.addColorStop(0, 'rgba(6,8,26,0)');
    tg.addColorStop(1, 'rgba(6,8,26,0.5)');
    ctx.fillStyle = tg;
    ctx.fillRect(tx, ty, tw, thh);
    ctx.restore();
    roundRect(ctx, tx, ty, tw, thh, 16);
    ctx.strokeStyle = hover ? rgba(thm.ringGlow, 0.7) : 'rgba(255,241,216,0.2)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    // Sortie numeral chip on the thumbnail.
    roundRect(ctx, tx + 8, ty + 8, 62, 20, 10);
    ctx.fillStyle = 'rgba(8,10,30,0.72)';
    ctx.fill();
    ctx.font = `700 9.5px ${FONT.sans}`;
    ctx.fillStyle = thm.ringGlow;
    spacedText(ctx, `MÀN ${route.numeral}`, tx + 15, ty + 21.5, 1.2);

    // Text block.
    const lx = x + 256;
    kicker(ctx, `${route.numeral === 'I' ? 'MÀN I' : route.numeral === 'II' ? 'MÀN II' : 'MÀN III'}  ·  ${route.kicker}`, lx, y + 30, thm.ringGlow, 10, 2.0);
    serif(ctx, route.name, lx, y + 66, 31, th.hudCream, { weight: 700 });
    serif(ctx, route.tagline, lx, y + 90, 14.5, 'rgba(255,241,216,0.72)', { weight: 400, italic: true });
    kicker(ctx, route.meta.toUpperCase(), lx, y + 112, 'rgba(255,241,216,0.5)', 9, 1.5);
    drawRatingStars(ctx, lx, y + 134, 8, best ? best.stars : 0, thm);
    ctx.font = `700 11px ${FONT.mono}`;
    if (best && best.score > 0) {
      ctx.fillStyle = thm.ringGlow;
      ctx.fillText(`KỶ LỤC ${formatScore(best.score)}`, lx + 66, y + 138);
    } else {
      ctx.font = `600 11px ${FONT.sans}`;
      ctx.fillStyle = 'rgba(255,241,216,0.42)';
      ctx.fillText('CHƯA BAY', lx + 66, y + 138);
    }

    // Play disc.
    const bx = x + w - 42;
    const by = y + h / 2;
    const br = hover ? 25 : 23;
    const bg = ctx.createLinearGradient(bx - br, by - br, bx + br, by + br);
    bg.addColorStop(0, '#ffe3a0');
    bg.addColorStop(1, '#ffa653');
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,228,0.8)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#2a1730';
    ctx.beginPath();
    ctx.moveTo(bx - 6, by - 10);
    ctx.lineTo(bx + 11, by);
    ctx.lineTo(bx - 6, by + 10);
    ctx.closePath();
    ctx.fill();

    ui.hots.push({ id, x: CARD_X, y, w: CARD_W, h });
  });

  // Sound toggle, top right of the page.
  drawRoundToggle(ctx, 'mute', 1214, 22, ui, th, ui.muted);
}

function drawRoundToggle(ctx, id, x, y, ui, th, muted) {
  const hover = ui.hoverId === id;
  roundRect(ctx, x, y, 42, 42, 13);
  ctx.fillStyle = hover ? rgba(th.hudGold, 0.24) : 'rgba(12,15,40,0.78)';
  ctx.fill();
  ctx.strokeStyle = hover ? th.hudGold : th.hudStroke;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  drawIcon(ctx, id === 'mute' ? 'mute' : 'sound', x + 21, y + 21, th.hudCream, muted);
  ui.hots.push({ id, x, y, w: 42, h: 42 });
}

function drawHowIcon(ctx, kind, x, y, th) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = th.hudGold;
  ctx.fillStyle = th.hudGold;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'stick') {
    // Little yoke: wings + up/down arrows.
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(10, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(-5, -5);
    ctx.lineTo(5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.lineTo(-9, 11);
    ctx.lineTo(-14, 16);
    ctx.moveTo(14, 6);
    ctx.lineTo(9, 11);
    ctx.lineTo(14, 16);
    ctx.stroke();
  } else if (kind === 'ring') {
    ctx.beginPath();
    ctx.arc(0, 2, 12, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = th.hudTeal;
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 12, 2 + Math.sin(a) * 12, 2.4, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = th.hudGold;
    ctx.beginPath();
    ctx.arc(0, 2, 3.5, 0, TAU);
    ctx.fill();
  } else {
    // Runway: converging lines + threshold bars + lights.
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.lineTo(-14, 14);
    ctx.moveTo(6, -12);
    ctx.lineTo(14, 14);
    ctx.stroke();
    ctx.fillStyle = th.hudTeal;
    for (const dx of [-2.5, 0, 2.5]) {
      ctx.fillRect(dx - 0.8, -11, 1.6, 6);
    }
    ctx.fillStyle = th.hudGold;
    ctx.fillRect(-1.2, 0, 2.4, 6);
    ctx.fillRect(-1.2, 8, 2.4, 5);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ Pause

export function drawPause(ctx, t, ui) {
  const th = ui.world.theme;
  ctx.fillStyle = 'rgba(6,8,26,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 560;
  const h = 486;
  const x = (VIEW.w - w) / 2;
  const y = 158;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 40;
  roundRect(ctx, x, y, w, h, 28);
  ctx.fillStyle = 'rgba(11,14,38,0.94)';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 28);
  ctx.strokeStyle = 'rgba(255,214,138,0.36)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  kicker(ctx, `TẠM DỪNG  ·  MÀN ${ui.route.numeral}`, VIEW.cx, y + 48, th.hudGold, 12, 2.6, 'center');
  serif(ctx, 'Tạm dừng chuyến bay', VIEW.cx, y + 102, 40, th.hudCream, { align: 'center' });
  ctx.font = `600 14px ${FONT.sans}`;
  ctx.fillStyle = 'rgba(255,241,216,0.68)';
  ctx.textAlign = 'center';
  ctx.fillText(`${ui.route.name} — ${ui.objectiveText}`, VIEW.cx, y + 134);
  ctx.textAlign = 'left';

  const btnX = x + 70;
  const btnW = w - 140;
  const items = [
    { id: 'resume', label: '▶  Tiếp tục bay', style: 'gold' },
    { id: 'restart', label: '↻  Bay lại (R)', style: 'ghost' },
    { id: 'title', label: 'Chọn màn (Q)', style: 'ghost' },
    { id: 'mute', label: ui.muted ? 'Âm thanh: tắt (M)' : 'Âm thanh: bật (M)', style: 'ghost' },
  ];
  items.forEach((it, i) => {
    const by = y + 168 + i * 70;
    const hover = ui.hoverId === it.id;
    if (it.style === 'gold') {
      goldButton(ctx, btnX, by, btnW, 56, it.label, hover, th, { size: 21, r: 18 });
    } else {
      ghostButton(ctx, btnX, by, btnW, 56, it.label, hover, th);
    }
    ui.hots.push({ id: it.id, x: btnX, y: by, w: btnW, h: 56 });
  });
  kicker(ctx, 'P / ESC TIẾP TỤC · R BAY LẠI · M ÂM THANH', VIEW.cx, y + h - 22, 'rgba(255,241,216,0.45)', 10, 1.8, 'center');
}

// ------------------------------------------------------------------ Win card

function drawConfetti(ctx, t, seed = 1) {
  const cols = ['#ffd27a', '#ff8a6b', '#fff1d8', '#7de8c8', '#ff9fc0', '#ffb347'];
  for (let i = 0; i < 84; i++) {
    const sp = 150 + hash01(seed + i, 1) * 170;
    const start = hash01(seed + i, 2) * 980;
    let yy = ((t * sp + start) % 980) - 60;
    const sway = Math.sin(t * 2.2 + i * 1.3) * 26;
    const xx = hash01(seed + i, 3) * (VIEW.w + 120) - 60 + sway;
    const rot = t * (1.8 + hash01(seed + i, 4) * 3.2) + i;
    const w = 7 + hash01(seed + i, 5) * 6;
    const h = 3.4 + hash01(seed + i, 6) * 3.4;
    ctx.save();
    ctx.translate(xx, yy);
    ctx.rotate(rot);
    ctx.scale(1, 0.55 + 0.45 * Math.sin(rot * 1.4));
    ctx.fillStyle = rgba(cols[i % cols.length], 0.9);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
}

const WIN_NOTES = {
  3: 'Hạ cánh êm trên đường băng 36, máy bay nguyên vẹn.',
  2: 'Đã hạ cánh an toàn trên đường băng 36.',
  1: "Đã hạ cánh. Hãy thử thu thập thêm vòng sáng.",
};

export function drawWinCard(ctx, t, ui) {
  const th = ui.world.theme;
  const route = ui.route;
  const r = ui.result;
  ctx.fillStyle = 'rgba(6,8,26,0.64)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawConfetti(ctx, ui.overlayT, 7);

  const w = 784;
  const h = 646;
  const x = (VIEW.w - w) / 2;
  const y = 76;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, x, y, w, h, 30);
  ctx.fillStyle = 'rgba(12,14,40,0.93)';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 30);
  ctx.strokeStyle = 'rgba(255,214,138,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Warm top glow inside the card.
  const gl = ctx.createLinearGradient(0, y, 0, y + 240);
  gl.addColorStop(0, 'rgba(255,190,110,0.14)');
  gl.addColorStop(1, 'rgba(255,190,110,0)');
  roundRect(ctx, x + 2, y + 2, w - 4, 240, 28);
  ctx.fillStyle = gl;
  ctx.fill();

  kicker(ctx, `✦  HOÀN THÀNH  ·  MÀN ${route.numeral}  ·  ${route.kicker}`, VIEW.cx, y + 44, th.hudGold, 12, 2.6, 'center');
  serif(ctx, route.name, VIEW.cx, y + 98, 48, th.hudCream, { align: 'center' });
  serif(ctx, route.tagline, VIEW.cx, y + 126, 16, 'rgba(255,241,216,0.68)', { weight: 400, italic: true, align: 'center' });

  // NEW BEST ribbon.
  if (ui.isNewBest) {
    const pop = easeOutBack(clamp((ui.overlayT - 0.9) / 0.35, 0, 1));
    ctx.save();
    ctx.translate(x + w - 86, y + 58);
    ctx.rotate(-0.14);
    ctx.scale(0.7 + 0.3 * pop, 0.7 + 0.3 * pop);
    const rg = ctx.createLinearGradient(-70, 0, 70, 0);
    rg.addColorStop(0, '#ff9a6b');
    rg.addColorStop(1, '#ffd27a');
    roundRect(ctx, -72, -19, 144, 38, 12);
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,248,228,0.85)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = `800 15px ${FONT.sans}`;
    ctx.fillStyle = '#2a1730';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ KỶ LỤC', 0, 1);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // Three big stars popping in.
  const starY = y + 186;
  for (let i = 0; i < 3; i++) {
    const delay = 0.3 + i * 0.22;
    const pop = easeOutBack(clamp((ui.overlayT - delay) / 0.32, 0, 1));
    const earned = i < r.stars;
    const sx0 = VIEW.cx + (i - 1) * 92;
    const sc = earned ? 0.4 + 0.6 * pop : 1;
    ctx.save();
    ctx.translate(sx0, starY - (i === 1 ? 6 : 0));
    ctx.scale(sc, sc);
    const R = i === 1 ? 36 : 29;
    if (earned) {
      ctx.shadowColor = rgba(th.hudGold, 0.85);
      ctx.shadowBlur = 26 * pop;
    }
    starPath(ctx, 0, 0, R, R * 0.46);
    if (earned) {
      const sg = ctx.createLinearGradient(0, -R, 0, R);
      sg.addColorStop(0, '#fff2c2');
      sg.addColorStop(0.55, '#ffce6e');
      sg.addColorStop(1, '#ff9d4d');
      ctx.fillStyle = sg;
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,241,216,0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (earned) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,248,228,0.9)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }
  const tierText = r.stars === 3 ? '3 SAO · ĐỦ VÒNG · ĐỦ ĐÈN · NGUYÊN VẸN' : r.stars === 2 ? '2 SAO · ĐỦ VÒNG SÁNG' : '1 SAO · HẠ CÁNH AN TOÀN';
  kicker(ctx, tierText, VIEW.cx, y + 252, rgba(th.hudGold, 0.92), 10.5, 1.9, 'center');

  // Big score.
  const scoreShown = Math.round(r.total * easeOutCubic(clamp(ui.overlayT / 0.9, 0, 1)));
  ctx.save();
  ctx.font = `700 74px ${FONT.mono}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,170,90,0.35)';
  ctx.fillText(formatScore(scoreShown), VIEW.cx + 2, y + 330 + 3);
  const scg = ctx.createLinearGradient(0, y + 268, 0, y + 332);
  scg.addColorStop(0, '#fff8e8');
  scg.addColorStop(1, '#ffd68a');
  ctx.fillStyle = scg;
  ctx.fillText(formatScore(scoreShown), VIEW.cx, y + 330);
  ctx.restore();
  kicker(ctx, 'ĐIỂM', VIEW.cx, y + 352, 'rgba(255,241,216,0.5)', 10, 2.4, 'center');

  // Breakdown box.
  const bx = x + 46;
  const by = y + 370;
  const bw = w - 92;
  const bh = 122;
  roundRect(ctx, bx, by, bw, bh, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,241,216,0.12)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  const rows = [
    ['Vòng sáng', `${r.rings} / ${r.ringsTotal}`, `+${formatScore(r.ringScore)}`],
    ['Đèn', `${r.lanterns} / ${r.lanternsTotal}`, `+${formatScore(r.lanternScore)}`],
    ['Hạ cánh', `Đường băng ${ui.world.runway.name}`, `+${formatScore(r.landing)}`],
    ['Thân máy bay', `${r.hull} / ${r.maxHull}`, `+${formatScore(r.hullBonus)}`],
    ['Xăng còn', `${Math.round((r.fuelLeft / ui.world.route.fuel) * 100)}%`, `+${formatScore(r.fuelBonus)}`],
    ['Thời gian', `${r.time.toFixed(1)}s`, '—'],
  ];
  const colX = [bx + 22, bx + bw / 2 + 22];
  const colW = bw / 2 - 36;
  rows.forEach((row, i) => {
    const col = i % 2;
    const line = Math.floor(i / 2);
    const rx = colX[col];
    const ry = by + 32 + line * 30;
    ctx.font = `600 13.5px ${FONT.sans}`;
    ctx.fillStyle = 'rgba(255,241,216,0.68)';
    ctx.textAlign = 'left';
    ctx.fillText(row[0], rx, ry);
    ctx.font = `700 12.5px ${FONT.mono}`;
    ctx.fillStyle = 'rgba(255,241,216,0.58)';
    ctx.fillText(row[1], rx + 108, ry);
    ctx.font = `700 13px ${FONT.mono}`;
    ctx.fillStyle = th.hudGold;
    ctx.textAlign = 'right';
    ctx.fillText(row[2], rx + colW, ry);
  });
  ctx.textAlign = 'left';

  // Note + buttons.
  serif(ctx, WIN_NOTES[r.stars], VIEW.cx, y + 524, 17.5, 'rgba(255,241,216,0.86)', { weight: 400, italic: true, align: 'center' });

  const btnY = y + 548;
  const hasNext = ui.hasNext;
  const primaryLabel = hasNext ? 'Màn tiếp theo ▸' : 'Chọn màn';
  goldButton(ctx, x + 48, btnY, 252, 56, primaryLabel, ui.hoverId === 'win-next', th, { size: 20, r: 18 });
  ui.hots.push({ id: 'win-next', x: x + 48, y: btnY, w: 252, h: 56 });
  ghostButton(ctx, x + 316, btnY, 214, 56, '↻  Bay lại (R)', ui.hoverId === 'win-again', th);
  ui.hots.push({ id: 'win-again', x: x + 316, y: btnY, w: 214, h: 56 });
  ghostButton(ctx, x + 546, btnY, 190, 56, 'Chọn màn (Esc)', ui.hoverId === 'win-title', th);
  ui.hots.push({ id: 'win-title', x: x + 546, y: btnY, w: 190, h: 56 });

  kicker(ctx, 'ENTER TIẾP · R BAY LẠI · ESC CHỌN MÀN', VIEW.cx, y + h - 20, 'rgba(255,241,216,0.42)', 9.5, 1.8, 'center');
}

// ------------------------------------------------------------------ Lose card

const LOSE_TITLES = {
  sea: 'Rơi xuống biển.',
  fuel: 'Hết nhiên liệu.',
  cliff: 'Va vào vách đá.',
  ridge: 'Va vào sườn đảo.',
  spire: 'Va vào cột đá.',
  squall: 'Gặp giông lớn.',
  runway: 'Hạ cánh quá mạnh.',
};

const LOSE_TIPS = {
  sea: 'Giữ độ cao ít nhất 15 m trước khi tới đường băng.',
  fuel: 'Mỗi vòng vàng nạp 6 xăng. Hãy bay qua tất cả.',
  cliff: 'Giữ độ cao 30 ft cho tới khi qua đầu đường băng.',
  ridge: 'Tăng độ cao trước khi tới đảo.',
  spire: 'Bay cách xa các cột đá biển.',
  squall: 'Tránh các đám mây giông tối có mưa.',
  runway: 'Hạ nhẹ, tốc độ rơi không quá 15 m/s lúc chạm đất.',
};

export function drawLoseCard(ctx, t, ui) {
  const th = ui.world.theme;
  const f = ui.flight;
  ctx.fillStyle = 'rgba(10,8,28,0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 668;
  const h = 540;
  const x = (VIEW.w - w) / 2;
  const y = 130;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, x, y, w, h, 28);
  ctx.fillStyle = 'rgba(14,13,38,0.94)';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 28);
  ctx.strokeStyle = rgba(th.hudCoral, 0.5);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const gl = ctx.createLinearGradient(0, y, 0, y + 180);
  gl.addColorStop(0, rgba(th.hudCoral, 0.14));
  gl.addColorStop(1, rgba(th.hudCoral, 0));
  roundRect(ctx, x + 2, y + 2, w - 4, 180, 26);
  ctx.fillStyle = gl;
  ctx.fill();

  kicker(ctx, `✦  THẤT BẠI  ·  MÀN ${ui.route.numeral}  ·  ${ui.route.kicker}`, VIEW.cx, y + 44, th.hudCoral, 12, 2.6, 'center');
  // Coral roundel with an exclamation.
  ctx.beginPath();
  ctx.arc(VIEW.cx, y + 100, 29, 0, TAU);
  ctx.fillStyle = rgba(th.hudCoral, 0.16);
  ctx.fill();
  ctx.strokeStyle = rgba(th.hudCoral, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  serif(ctx, '!', VIEW.cx, y + 116, 40, th.hudCoral, { align: 'center' });
  const kindKey = f.crashKind === 'sea' && f.engineOut ? 'fuel' : f.crashKind;
  const title = LOSE_TITLES[kindKey] || LOSE_TITLES[f.crashKind] || 'Chuyến bay kết thúc.';
  serif(ctx, title, VIEW.cx, y + 174, 42, th.hudCream, { align: 'center' });
  ctx.font = `500 16px ${FONT.sans}`;
  ctx.fillStyle = 'rgba(255,241,216,0.72)';
  ctx.textAlign = 'center';
  ctx.fillText(f.crashReason + '.', VIEW.cx, y + 206);
  ctx.textAlign = 'left';

  // Stat tiles.
  const tiles = [
    ['QUÃNG ĐƯỜNG', `${formatScore(Math.max(0, f.z - ui.world.route.start.z))} m`],
    ['VÒNG', `${f.ringsPassed} / ${ui.world.rings.length}`],
    ['ĐÈN', `${f.lanternsGot} / ${ui.world.lanterns.length}`],
  ];
  tiles.forEach((tile, i) => {
    const tw = 188;
    const tx = x + 38 + i * (tw + 12);
    const ty = y + 232;
    roundRect(ctx, tx, ty, tw, 74, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,241,216,0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    kicker(ctx, tile[0], tx + tw / 2, ty + 26, 'rgba(255,241,216,0.5)', 9, 1.8, 'center');
    ctx.font = `700 24px ${FONT.mono}`;
    ctx.fillStyle = th.hudCream;
    ctx.textAlign = 'center';
    ctx.fillText(tile[1], tx + tw / 2, ty + 58);
    ctx.textAlign = 'left';
  });

  // Tip.
  const tip = LOSE_TIPS[kindKey] || LOSE_TIPS[f.crashKind] || 'Căn thẳng đường băng sớm và giữ độ cao.';
  roundRect(ctx, x + 38, y + 328, w - 76, 56, 16);
  ctx.fillStyle = rgba(th.hudGold, 0.08);
  ctx.fill();
  ctx.strokeStyle = rgba(th.hudGold, 0.26);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = th.hudGold;
  ctx.font = `700 12px ${FONT.sans}`;
  ctx.fillText('MẸO BAY', x + 58, y + 352);
  ctx.font = `500 14.5px ${FONT.sans}`;
  ctx.fillStyle = 'rgba(255,241,216,0.86)';
  ctx.fillText(tip, x + 58, y + 372);

  goldButton(ctx, x + 64, y + 424, 268, 58, '↻  Thử lại (R)', ui.hoverId === 'lose-retry', th, { size: 21, r: 18 });
  ui.hots.push({ id: 'lose-retry', x: x + 64, y: y + 424, w: 268, h: 58 });
  ghostButton(ctx, x + 348, y + 424, 256, 58, 'Chọn màn (Esc)', ui.hoverId === 'lose-title', th);
  ui.hots.push({ id: 'lose-title', x: x + 348, y: y + 424, w: 256, h: 58 });
  kicker(ctx, 'THỬ LẠI VÀ CHINH PHỤC CHUYẾN BAY', VIEW.cx, y + h - 24, 'rgba(255,241,216,0.4)', 9.5, 1.8, 'center');
  void t;
  void PHYS;
  void pad;
  void mixHex;
  void lerp;
}
