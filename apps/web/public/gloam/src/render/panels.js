// The full panels: the title, the catch card, the end-of-day ledger with the harbour shop, and the logbook.
import { W, H, COLORS, TITLE_FONT } from '../config.js';
import { formatClock } from '../clock.js';
import { SPECIES, fieldNote } from '../species.js';
import { dayTotals, SHOP_ITEMS } from '../ledger.js';
import { panel, text, coin, button } from './ui.js';
import { drawFish } from './fishArt.js';

const PAPER = { fill: 'rgba(241,228,196,0.97)', edge: 'rgba(90,60,30,0.5)', r: 16 };

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,12,26,0.25)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'VỊNH CÂU CÁ', W / 2, 168, { size: 92, weight: 'bold', font: TITLE_FONT, align: 'center', color: '#fff4d6', shadow: true });
  text(ctx, 'Một chiếc thuyền nhỏ, một vịnh yên bình. Câu cá từ sáng đến tối.', W / 2, 212, { size: 19, align: 'center', shadow: true });
  panel(ctx, W / 2 - 300, 470, 600, 220);
  const lines = [
    ['Ném mồi', 'Giữ chuột/Space, thả khi lực cao nhất'],
    ['Giật cần', 'Giật khi phao chìm và có dấu !'],
    ['Kéo cá', 'Kéo khi cá nghỉ, nhả khi cá vùng'],
    ['Bán cá', 'Bán cá cuối ngày rồi nâng cấp đồ câu'],
    ['Phím', 'A/D chèo · 1-3 mồi · L sổ · E bán · M âm'],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, W / 2 - 270, 510 + i * 30, { size: 17, weight: 'bold', color: COLORS.gold });
    text(ctx, v, W / 2 - 190, 510 + i * 30, { size: 17 });
  });
  const blink = 0.6 + 0.4 * Math.sin(state.t * 3);
  ctx.save();
  ctx.globalAlpha = blink;
  text(ctx, state.restored ? 'Nhấn Space để tiếp tục ngày ' + state.day : 'Nhấn Space hoặc chạm để bắt đầu', W / 2, 735, { size: 22, weight: 'bold', align: 'center', color: COLORS.gold, shadow: true });
  ctx.restore();
}

// The catch, held up in the sky: species, weight, what it sells for, and whether it is new to the logbook.
export function drawCatchCard(ctx, state) {
  const rec = state.card;
  if (!rec) return;
  const x = W - 520;
  const y = 18;
  panel(ctx, x, y, 500, 300, PAPER);
  text(ctx, 'CÂU ĐƯỢC!', x + 26, y + 46, { size: 30, weight: 'bold', font: TITLE_FONT, color: '#8a3b1c' });
  text(ctx, `${formatClock(rec.hour)} · cá thứ ${state.today.length} hôm nay`, x + 474, y + 42, { size: 15, align: 'right', color: '#6b5236' });
  ctx.save();
  ctx.fillStyle = 'rgba(120,170,190,0.28)';
  ctx.beginPath();
  ctx.roundRect(x + 24, y + 62, 452, 120, 12);
  ctx.fill();
  ctx.restore();
  const art = Math.min(260, rec.sp.look.len * 2.4);
  drawFish(ctx, rec.sp, x + 250, y + 122, art, { t: state.t, thrash: 0.25 });
  text(ctx, rec.sp.name, x + 26, y + 224, { size: 30, weight: 'bold', font: TITLE_FONT, color: COLORS.paperInk });
  text(ctx, `${rec.kg.toFixed(2)} kg`, x + 26, y + 262, { size: 24, weight: 'bold', color: '#4a3622' });
  coin(ctx, x + 380, y + 255, 12);
  text(ctx, `+${rec.value}`, x + 474, y + 264, { size: 30, weight: 'bold', align: 'right', color: '#8a6212' });
  if (rec.isNew || rec.isRecord) {
    panel(ctx, x + 326, y + 196, 150, 30, { fill: rec.isNew ? '#2f7d6d' : '#8a3b1c', edge: 'rgba(0,0,0,0.2)', r: 15 });
    text(ctx, rec.isNew ? 'LOÀI MỚI' : 'KỶ LỤC', x + 401, y + 217, { size: 15, weight: 'bold', align: 'center', color: '#fff4d6' });
  }
  text(ctx, 'Chạm hoặc Space để câu tiếp', x + 250, y + 290, { size: 13, align: 'center', color: '#7a6040' });
}

// End of day: the catch book on the left, the harbour shop on the right.
export function drawLedger(ctx, state) {
  ctx.fillStyle = 'rgba(6,10,22,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 40;
  const y = 36;
  panel(ctx, x, y, W - 80, H - 72, PAPER);
  text(ctx, `Sổ bến cá · Ngày ${state.day}`, x + 36, y + 54, { size: 36, weight: 'bold', font: TITLE_FONT, color: COLORS.paperInk });
  coin(ctx, W - 210, y + 42, 13);
  const pw = text(ctx, `${state.coins}`, W - 190, y + 52, { size: 30, weight: 'bold', color: '#8a6212' });
  text(ctx, 'xu trong ví', W - 182 + pw, y + 52, { size: 15, color: '#6b5236' });

  // the day's catches
  const tx = x + 36;
  let ty = y + 100;
  ctx.fillStyle = 'rgba(90,60,30,0.25)';
  ctx.fillRect(tx, ty + 8, 560, 1.5);
  for (const [label, cx, align] of [['Giờ', tx, 'left'], ['Loài cá', tx + 70, 'left'], ['Khối lượng', tx + 430, 'right'], ['Giá bán', tx + 556, 'right']]) {
    text(ctx, label, cx, ty, { size: 14, weight: 'bold', align, color: '#6b5236' });
  }
  const shown = state.today.slice(0, 11);
  shown.forEach((r, i) => {
    const ry = ty + 38 + i * 32;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(120,90,50,0.08)'; ctx.fillRect(tx - 6, ry - 22, 572, 32); }
    text(ctx, formatClock(r.hour), tx, ry, { size: 16, color: '#4a3622' });
    drawFish(ctx, r.sp, tx + 92, ry - 6, 36, { t: 0 });
    text(ctx, r.sp.name, tx + 122, ry, { size: 17, weight: 'bold', color: COLORS.paperInk });
    text(ctx, `${r.kg.toFixed(2)} kg`, tx + 430, ry, { size: 16, align: 'right', color: '#4a3622' });
    text(ctx, `${r.value}`, tx + 538, ry, { size: 17, weight: 'bold', align: 'right', color: '#8a6212' });
    coin(ctx, tx + 550, ry - 6, 6);
  });
  if (state.today.length > shown.length) text(ctx, `+ ${state.today.length - shown.length} cá nữa`, tx, ty + 38 + shown.length * 32, { size: 15, color: '#6b5236' });
  if (state.today.length === 0) text(ctx, 'Giỏ còn trống. Hãy thử lại ngày mai.', tx, ty + 44, { size: 17, color: '#6b5236' });

  const t = dayTotals(state.today);
  const by = H - 196;
  panel(ctx, tx - 8, by, 584, 100, { fill: 'rgba(120,90,50,0.12)', edge: 'rgba(90,60,30,0.3)', r: 12 });
  text(ctx, `${t.count} cá · ${t.kg.toFixed(1)} kg`, tx + 10, by + 34, { size: 19, weight: 'bold', color: COLORS.paperInk });
  text(ctx, t.best ? `Lớn nhất: ${t.best.sp.name}, ${t.best.kg.toFixed(2)} kg` : 'Lớn nhất: —', tx + 10, by + 62, { size: 16, color: '#4a3622' });
  text(ctx, `Nhật ký ${Object.keys(state.log).length} / ${SPECIES.length} loài`, tx + 10, by + 86, { size: 15, color: '#6b5236' });
  text(ctx, 'Tiền bán hôm nay', tx + 560, by + 34, { size: 15, align: 'right', color: '#6b5236' });
  text(ctx, `+${t.value}`, tx + 530, by + 76, { size: 40, weight: 'bold', align: 'right', color: '#8a6212' });
  coin(ctx, tx + 552, by + 62, 13);

  // the shop
  const sx = x + 660;
  text(ctx, 'Cửa hàng đồ câu', sx, y + 100, { size: 22, weight: 'bold', font: TITLE_FONT, color: COLORS.paperInk });
  SHOP_ITEMS.forEach((item, i) => {
    const iy = y + 118 + i * 74;
    const owned = state.gear.owned.has(item.id);
    panel(ctx, sx, iy, 500, 64, { fill: owned ? 'rgba(47,125,109,0.14)' : 'rgba(255,255,255,0.4)', edge: 'rgba(90,60,30,0.25)', r: 10 });
    text(ctx, item.name, sx + 16, iy + 26, { size: 18, weight: 'bold', color: COLORS.paperInk });
    text(ctx, item.blurb, sx + 16, iy + 49, { size: 14, color: '#5a4430' });
    if (owned) text(ctx, 'ĐÃ CÓ', sx + 470, iy + 38, { size: 15, weight: 'bold', align: 'right', color: '#2f7d6d' });
    else {
      coin(ctx, sx + 318, iy + 32, 8);
      text(ctx, `${item.price}`, sx + 332, iy + 38, { size: 17, weight: 'bold', color: '#8a6212' });
      button(ctx, state, sx + 390, iy + 14, 92, 36, 'MUA', { type: 'buy', id: item.id }, { disabled: state.coins < item.price, size: 16 });
    }
  });
  button(ctx, state, sx, H - 110, 500, 54, `Sang ngày ${state.day + 1}  ▸`, { type: 'nextDay' }, { primary: true, size: 19 });
}

export function drawLogbook(ctx, state) {
  ctx.fillStyle = 'rgba(6,10,22,0.6)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 40, 30, W - 80, H - 60, PAPER);
  text(ctx, 'Nhật ký cá', 76, 84, { size: 34, weight: 'bold', font: TITLE_FONT, color: COLORS.paperInk });
  text(ctx, `${Object.keys(state.log).length}/${SPECIES.length} loài · L hoặc Esc để đóng`, W - 76, 82, { size: 16, align: 'right', color: '#6b5236' });
  SPECIES.forEach((sp, i) => {
    const cx = 76 + (i % 3) * 384;
    const cy = 108 + Math.floor(i / 3) * 210;
    const entry = state.log[sp.id];
    panel(ctx, cx, cy, 364, 196, { fill: entry ? 'rgba(255,255,255,0.45)' : 'rgba(90,70,50,0.12)', edge: 'rgba(90,60,30,0.25)', r: 12 });
    const art = Math.min(220, sp.look.len * 1.6);
    if (entry) drawFish(ctx, sp, cx + 182, cy + 72, art, { t: state.t });
    else drawFish(ctx, { look: { ...sp.look, back: '#4a3d30', side: '#4a3d30', belly: '#4a3d30', fin: '#4a3d30', pattern: 'none' } }, cx + 182, cy + 72, art, { t: 0, alpha: 0.4 });
    text(ctx, entry ? sp.name : '???', cx + 18, cy + 140, { size: 20, weight: 'bold', font: TITLE_FONT, color: COLORS.paperInk });
    text(ctx, fieldNote(sp), cx + 18, cy + 164, { size: 14, color: '#5a4430' });
    text(ctx, entry ? `Đã câu ${entry.count} · lớn nhất ${entry.best.toFixed(2)} kg` : 'Chưa câu được', cx + 18, cy + 184, { size: 14, color: entry ? '#2f7d6d' : '#8a7458' });
  });
}
