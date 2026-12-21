// Small drawing helpers the HUD and panels share: panels, text, coins, buttons that register their hit box.
import { COLORS, FONT } from '../config.js';

export function panel(ctx, x, y, w, h, { fill = COLORS.panel, edge = COLORS.panelEdge, r = 14 } = {}) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, { size = 16, color = COLORS.ink, weight = '', align = 'left', font = FONT, base = 'alphabetic', shadow = false } = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  if (shadow) {
    ctx.lineWidth = Math.max(3, size / 5);
    ctx.strokeStyle = 'rgba(8,12,24,0.75)';
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

export function coin(ctx, x, y, r = 8) {
  ctx.save();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a77a1c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = '#fff2b8';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, Math.PI * 1.1, Math.PI * 1.8);
  ctx.stroke();
  ctx.restore();
}

// Draws a button and records where it is, so a click can find it next frame.
export function button(ctx, state, x, y, w, h, label, action, { primary = false, disabled = false, size = 17 } = {}) {
  const hover = !disabled && state.mouse && state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.save();
  ctx.fillStyle = disabled ? 'rgba(80,70,60,0.35)' : primary ? (hover ? '#ffd166' : '#f2c14e') : hover ? '#5b8f7d' : '#3f6f62';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size, weight: 'bold', align: 'center', base: 'middle', color: disabled ? 'rgba(60,45,30,0.6)' : primary ? '#2b1d0e' : '#f6f0de' });
  if (!disabled) state.buttons.push({ x, y, w, h, action });
}
