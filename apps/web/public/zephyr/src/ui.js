import { FONT, INK } from './config.js';
import { roundRect, starPath, rgba, TAU, clamp } from './util.js';
export function panel(ctx, x, y, w, h, r = 16, opts = {}) {
  const fill = opts.fill || INK.glass;
  const edge = opts.edge || INK.edge;
  ctx.save();
  if (opts.glow) {
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = opts.glowBlur || 24;
  }
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  if (!opts.flat) {
    const g = ctx.createLinearGradient(0, y, 0, y + Math.min(h, 70));
    g.addColorStop(0, 'rgba(255,244,220,0.10)');
    g.addColorStop(1, 'rgba(255,244,220,0)');
    roundRect(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(0, r - 1));
    ctx.fillStyle = g;
    ctx.fill();
  }
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
  ctx.strokeStyle = edge;
  ctx.lineWidth = opts.lineWidth || 1.2;
  ctx.stroke();
  ctx.restore();
}
export function text(ctx, str, x, y, o = {}) {
  const size = o.size || 16;
  const weight = o.weight || 600;
  const family = o.family || FONT.ui;
  ctx.save();
  ctx.globalAlpha = clamp((ctx.globalAlpha ?? 1) * (o.alpha ?? 1), 0, 1);
  ctx.font = `${o.italic ? 'italic ' : ''}${weight} ${size}px ${family}`;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.baseline || 'alphabetic';
  if (o.ls) ctx.letterSpacing = `${o.ls}px`;
  if (o.shadow) {
    ctx.fillStyle = o.shadow;
    ctx.fillText(str, x + (o.shadowX ?? 1.5), y + (o.shadowY ?? 2));
  }
  ctx.fillStyle = o.color || INK.cream;
  ctx.fillText(str, x, y);
  ctx.restore();
}
export function pill(ctx, x, y, w, h, o = {}) {
  ctx.save();
  roundRect(ctx, x, y, w, h, o.r ?? h / 2);
  if (o.fill) {
    ctx.fillStyle = o.fill;
    ctx.fill();
  }
  if (o.stroke) {
    ctx.strokeStyle = o.stroke;
    ctx.lineWidth = o.lineWidth || 1.1;
    ctx.stroke();
  }
  ctx.restore();
}
export function badge(ctx, label, x, y, o = {}) {
  const size = o.size || 10.5;
  ctx.save();
  ctx.font = `700 ${size}px ${FONT.ui}`;
  ctx.letterSpacing = `${o.ls ?? 1.6}px`;
  const tw = ctx.measureText(label).width + (o.ls ?? 1.6);
  const padX = o.padX ?? 12;
  const h = o.h ?? 24;
  const w = tw + padX * 2;
  pill(ctx, x, y, w, h, { fill: o.fill || 'rgba(255,207,120,0.13)', stroke: o.stroke || 'rgba(255,207,120,0.45)' });
  ctx.fillStyle = o.color || INK.amber;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + padX, y + h / 2 + 0.5);
  ctx.restore();
  return w;
}
export function measureBadge(ctx, label, o = {}) {
  const size = o.size || 10.5;
  ctx.save();
  ctx.font = `700 ${size}px ${FONT.ui}`;
  ctx.letterSpacing = `${o.ls ?? 1.6}px`;
  const tw = ctx.measureText(label).width + (o.ls ?? 1.6);
  ctx.restore();
  return tw + (o.padX ?? 12) * 2;
}
export function star(ctx, cx, cy, outer, inner, o = {}) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(o.rot ?? 0);
  ctx.scale(o.scale ?? 1, o.scale ?? 1);
  if (o.glow) {
    ctx.shadowColor = o.glow;
    ctx.shadowBlur = o.glowBlur ?? 18;
  }
  starPath(ctx, 0, 0, outer, inner, 5, -Math.PI / 2);
  if (o.fill) {
    ctx.fillStyle = o.fill;
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  if (o.stroke) {
    ctx.strokeStyle = o.stroke;
    ctx.lineWidth = o.lineWidth || 1.6;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  if (o.sheen) {
    ctx.save();
    starPath(ctx, 0, 0, outer * 0.62, inner * 0.62, 5, -Math.PI / 2);
    ctx.fillStyle = o.sheen;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
export function checkMark(ctx, x, y, r, on, o = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = on ? (o.onFill || 'rgba(143,232,189,0.18)') : 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = on ? (o.onStroke || INK.mint) : INK.faint;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.strokeStyle = on ? (o.onStroke || INK.mint) : INK.faint;
  ctx.lineWidth = Math.max(1.8, r * 0.32);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y + r * 0.02);
  ctx.lineTo(x - r * 0.08, y + r * 0.36);
  ctx.lineTo(x + r * 0.46, y - r * 0.34);
  ctx.stroke();
  ctx.restore();
}
export function roundButton(ctx, x, y, r, hover) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = hover ? 'rgba(22,34,62,0.88)' : 'rgba(10,17,36,0.66)';
  ctx.fill();
  ctx.strokeStyle = hover ? 'rgba(255,223,170,0.7)' : 'rgba(255,223,170,0.32)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}
export function soundGlyph(ctx, x, y, s, muted, color = INK.cream) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-0.5 * s, -0.22 * s);
  ctx.lineTo(-0.2 * s, -0.22 * s);
  ctx.lineTo(0.16 * s, -0.52 * s);
  ctx.lineTo(0.16 * s, 0.52 * s);
  ctx.lineTo(-0.2 * s, 0.22 * s);
  ctx.lineTo(-0.5 * s, 0.22 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, 0.1 * s);
  ctx.lineCap = 'round';
  if (muted) {
    ctx.beginPath();
    ctx.moveTo(0.32 * s, -0.28 * s);
    ctx.lineTo(0.68 * s, 0.28 * s);
    ctx.moveTo(0.68 * s, -0.28 * s);
    ctx.lineTo(0.32 * s, 0.28 * s);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0.16 * s, 0, 0.42 * s, -0.82, 0.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.16 * s, 0, 0.72 * s, -0.72, 0.72);
    ctx.stroke();
  }
  ctx.restore();
}
export function pauseGlyph(ctx, x, y, s, color = INK.cream) {
  ctx.save();
  ctx.fillStyle = color;
  roundRect(ctx, x - 0.44 * s, y - 0.52 * s, 0.34 * s, 1.04 * s, 0.1 * s);
  ctx.fill();
  roundRect(ctx, x + 0.1 * s, y - 0.52 * s, 0.34 * s, 1.04 * s, 0.1 * s);
  ctx.fill();
  ctx.restore();
}
export function playGlyph(ctx, x, y, s, color = INK.cream) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 0.34 * s, y - 0.52 * s);
  ctx.lineTo(x + 0.56 * s, y);
  ctx.lineTo(x - 0.34 * s, y + 0.52 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
export function arrowGlyph(ctx, x, y, s, color = INK.cream, ang = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-0.42 * s, -0.48 * s);
  ctx.lineTo(0.5 * s, 0);
  ctx.lineTo(-0.42 * s, 0.48 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
export function diamond(ctx, x, y, s, fill, glow) {
  ctx.save();
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 10;
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.78, y);
  ctx.lineTo(x, y + s);
  ctx.lineTo(x - s * 0.78, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
export function planeGlyph(ctx, x, y, s, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.72, s * 0.62);
  ctx.lineTo(0, s * 0.34);
  ctx.lineTo(-s * 0.72, s * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
export function divider(ctx, x, y, w, color = 'rgba(255,223,170,0.16)') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  ctx.restore();
}
export function hatch(ctx, x, y, w, h, color = rgba('#ffcf78', 0.2)) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + i * 7, y + (i % 2) * 1.5, 3.5, h - (i % 2) * 3);
  }
  ctx.restore();
}
