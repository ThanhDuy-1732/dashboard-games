// The screens around the fight: the title with its menu, the move list (every move's frame data
// and its reach drawn to scale), the pause menu and the match result. Buttons are plain
// rectangles, clickable with the mouse and walked with the keyboard.
import { VIEW } from '../config.js';
import { ROSTER, moveReach } from '../roster.js';
import { createFighter } from '../fighter.js';
import { drawFighter, drawShadow } from './fighters.js';
import { drawStage } from './stage.js';
import { drawText } from './hud.js';

export const MENUS = {
  title: [
    { id: 'versus', label: 'HAI NGƯỜI', hint: 'Cùng một thiết bị' },
    { id: 'cpu', label: 'ĐẤU MÁY', hint: 'Volta so tài với máy' },
    { id: 'moves', label: 'BẢNG CHIÊU', hint: 'Khung chiêu và tầm đánh' },
  ],
  moves: [{ id: 'back', label: 'QUAY LẠI' }],
  pause: [
    { id: 'resume', label: 'TIẾP TỤC' },
    { id: 'menu', label: 'VỀ MENU' },
  ],
  over: [
    { id: 'rematch', label: 'ĐẤU LẠI' },
    { id: 'menu', label: 'MENU' },
  ],
};

/** The rectangle of each button of a menu, centred in a column at `top`. */
export function buttonRects(menuId) {
  const items = MENUS[menuId];
  const w = menuId === 'title' ? 340 : menuId === 'over' ? 220 : 300;
  const h = 58;
  const top = { title: 400, moves: 640, pause: 330, over: 646 }[menuId];
  if (menuId === 'moves' || menuId === 'over') {
    const gap = 24;
    const total = items.length * w + (items.length - 1) * gap;
    return items.map((item, i) => ({ ...item, x: VIEW.width / 2 - total / 2 + i * (w + gap), y: top, w, h: 48 }));
  }
  return items.map((item, i) => ({ ...item, x: VIEW.width / 2 - w / 2, y: top + i * (h + 16), w, h }));
}

function drawButtons(ctx, menuId, selected) {
  for (const [i, b] of buttonRects(menuId).entries()) {
    const on = i === selected;
    ctx.beginPath();
    ctx.moveTo(b.x + 14, b.y);
    ctx.lineTo(b.x + b.w, b.y);
    ctx.lineTo(b.x + b.w - 14, b.y + b.h);
    ctx.lineTo(b.x, b.y + b.h);
    ctx.closePath();
    ctx.fillStyle = on ? '#ffd23f' : 'rgba(20,16,30,0.86)';
    ctx.fill();
    ctx.strokeStyle = on ? '#ffffff' : '#5c4c74';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawText(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + (b.hint ? -7 : 1), 26, on ? '#1a1220' : '#ffffff');
    if (b.hint) drawText(ctx, b.hint, b.x + b.w / 2, b.y + b.h / 2 + 16, 12, on ? '#3a2a1a' : '#b9aecb', 'center', 700);
  }
}

const showcase = ROSTER.map((def, side) => createFighter(def, side));

function drawShowcase(ctx, frame) {
  const [volta, morrah] = showcase;
  volta.x = 215;
  morrah.x = 1105;
  for (const f of showcase) {
    f.age = frame;
    f.facing = f.side === 0 ? 1 : -1;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(1.25, 1.25);
    ctx.translate(-f.x, -f.y);
    drawShadow(ctx, f, f.y);
    drawFighter(ctx, f);
    ctx.restore();
  }
}

export function drawTitle(ctx, frame, selected) {
  drawStage(ctx, frame);
  ctx.fillStyle = 'rgba(20,10,34,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawShowcase(ctx, frame);
  drawText(ctx, 'VÕ ĐÀI BẾN ĐÈN', VIEW.width / 2, 150, 78, '#ffd23f');
  drawText(ctx, 'ĐỐI KHÁNG TRÊN BẾN ĐÈN', VIEW.width / 2, 232, 20, '#e6dcf2', 'center', 800);
  drawText(ctx, 'VOLTA  •  Sứ giả Sét', 215, 330, 20, '#ffd23f');
  drawText(ctx, 'MORRAH  •  Hộ vệ Triều', 1080, 330, 20, '#2fd8c8');
  drawButtons(ctx, 'title', selected);
  drawText(ctx, 'P1 A D đi · W nhảy · F/G/H đánh   P2 ← → · ↑ · , . / đánh   Lùi để thủ', VIEW.width / 2, 690, 15, '#c9bfd8', 'center', 700);
}

function moveRow(ctx, def, key, move, x, y) {
  const reach = moveReach(move);
  const scale = 1.1;
  drawText(ctx, move.name, x, y, 19, '#ffffff', 'left', 800);
  drawText(ctx, key, x + 216, y, 15, '#c9bfd8', 'left', 700);
  drawText(ctx, `${move.startup}f / ${move.active}f / ${move.recovery}f`, x + 216, y + 20, 13, '#b9aecb', 'left', 700);
  drawText(ctx, `${move.damage} sát thương${move.knockdown ? ' · quật ngã' : ''}${move.armor ? ' · giáp' : ''}`, x, y + 20, 13, '#ffb0a0', 'left', 700);
  // Reach drawn to scale from the fighter's centre (the tick), with the hitbox shaded.
  const barX = x + 340;
  ctx.fillStyle = '#2a2236';
  ctx.fillRect(barX, y - 6, 240, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(barX, y - 10, 3, 30);
  if (reach === Infinity) {
    const grad = ctx.createLinearGradient(barX, 0, barX + 240, 0);
    grad.addColorStop(0, def.colors.main);
    grad.addColorStop(1, 'rgba(255,255,255,0.1)');
    ctx.fillStyle = grad;
    ctx.fillRect(barX + 30, y - 2, 210, 14);
    drawText(ctx, 'TOÀN MÀN', barX + 130, y + 5, 12, '#ffffff', 'center', 900);
  } else {
    ctx.fillStyle = def.colors.main;
    ctx.fillRect(barX + move.hit.x / scale, y - 2, Math.min(240 - move.hit.x / scale, (reach - move.hit.x) / scale), 14);
    const end = barX + Math.min(240, reach / scale);
    drawText(ctx, `${Math.round(reach)} px`, end > barX + 190 ? end - 6 : end + 6, y + 5, 12, '#ffffff', end > barX + 190 ? 'right' : 'left', 800);
  }
}

export function drawMoveList(ctx, frame, selected) {
  drawStage(ctx, frame);
  ctx.fillStyle = 'rgba(10,8,18,0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawText(ctx, 'BẢNG CHIÊU', VIEW.width / 2, 50, 48, '#ffd23f');
  drawText(ctx, 'Ra chiêu / hiệu lực / hồi phục (60 fps) · thanh biểu thị tầm đánh', VIEW.width / 2, 92, 15, '#c9bfd8', 'center', 700);
  const keys = { light: 'NHẸ', heavy: 'MẠNH', special: 'CHIÊU', air: 'TRÊN KHÔNG', surge: 'TUYỆT CHIÊU' };
  ROSTER.forEach((def, column) => {
    const x = 40 + column * 625;
    drawText(ctx, def.name, x, 140, 34, def.colors.main, 'left');
    drawText(ctx, def.title.toUpperCase(), x + 170, 142, 16, '#ffffff', 'left', 800);
    drawText(ctx, `Đi ${def.walkSpeed} px/f · cao ${def.height}`, x + 360, 142, 13, '#b9aecb', 'left', 700);
    Object.entries(def.moves).forEach(([key, move], i) => moveRow(ctx, def, keys[key], move, x, 196 + i * 82));
  });
  drawText(ctx, 'Lùi để thủ. Nối đòn nhẹ thành đòn mạnh hoặc đặc biệt. Đầy năng lượng sẽ tung tuyệt chiêu.', VIEW.width / 2, 610, 14, '#ffffff', 'center', 700);
  drawButtons(ctx, 'moves', selected);
}

export function drawPause(ctx, selected) {
  ctx.fillStyle = 'rgba(10,8,18,0.7)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawText(ctx, 'TẠM DỪNG', VIEW.width / 2, 260, 72, '#ffd23f');
  drawButtons(ctx, 'pause', selected);
}

export function drawMatchOver(ctx, match, selected) {
  const winner = match.fighters[match.matchWinner];
  const loser = match.fighters[1 - match.matchWinner];
  ctx.fillStyle = 'rgba(10,8,18,0.6)';
  ctx.fillRect(0, 128, VIEW.width, 190);
  drawText(ctx, `NGƯỜI CHƠI ${match.matchWinner + 1}`, VIEW.width / 2, 150, 22, '#ffffff');
  drawText(ctx, `${winner.def.name} THẮNG`, VIEW.width / 2, 218, 92, winner.def.colors.main);
  const perfect = winner.health === 1000 ? ' · HOÀN HẢO' : '';
  drawText(ctx, `${match.wins[match.matchWinner]} hiệp – ${match.wins[1 - match.matchWinner]}${perfect} · ${loser.def.name} thua`, VIEW.width / 2, 290, 22, '#ffffff', 'center', 800);
  drawButtons(ctx, 'over', selected);
}
