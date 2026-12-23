// Shared canvas helpers: gradients, round rects, brass plates and rings, moon glyphs, leaves, petals, the glasswing moth, ticks and text.
import { PALETTE as P, FONTS } from '../config.js';
import { TAU, clamp } from '../util.js';
const CACHE = new WeakMap();
function cached(c, key, make) { let m = CACHE.get(c); if (!m) { m = new Map(); CACHE.set(c, m); } let g = m.get(key); if (!g) { g = make(); m.set(key, g); } return g; }
export function gl(c, x0, y0, x1, y1, cols) {
  return cached(c, `l${x0}|${y0}|${x1}|${y1}|${cols.join('~')}`, () => { const g = c.createLinearGradient(x0, y0, x1, y1); cols.forEach((v, i) => g.addColorStop(cols.length > 1 ? i / (cols.length - 1) : 0, v)); return g; });
}
export function gr(c, cx, cy, r, cols) {
  return cached(c, `r${cx}|${cy}|${r}|${cols.join('~')}`, () => { const g = c.createRadialGradient(cx, cy, 0, cx, cy, r); cols.forEach((v, i) => g.addColorStop(cols.length > 1 ? i / (cols.length - 1) : 0, v)); return g; });
}
export function grs(c, x0, y0, r0, x1, y1, r1, stops) { const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1); for (const [a, v] of stops) g.addColorStop(a, v); return g; }
export function glow(c, cx, cy, r, c0, c1 = 'rgba(0,0,0,0)') { c.fillStyle = grs(c, cx, cy, 0, cx, cy, r, [[0, c0], [1, c1]]); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); }
export function rrPath(c, x, y, w, h, r = 0) {
  const a = Array.isArray(r) ? r : [r, r, r, r], [tl, tr, br, bl] = a.map((v) => Math.min(v, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + tl, y); c.lineTo(x + w - tr, y); c.quadraticCurveTo(x + w, y, x + w, y + tr); c.lineTo(x + w, y + h - br); c.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  c.lineTo(x + bl, y + h); c.quadraticCurveTo(x, y + h, x, y + h - bl); c.lineTo(x, y + tl); c.quadraticCurveTo(x, y, x + tl, y); c.closePath();
}
export function rr(c, x, y, w, h, r, fill, stroke, lw = 1.2) { rrPath(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
export function line(c, x0, y0, x1, y1, color, lw = 1) { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
export function star(c, cx, cy, ro, ri, fill, n = 5, rot = -Math.PI / 2, stroke, lw = 1.4) {
  c.beginPath();
  for (let i = 0; i < n * 2; i += 1) { const r = i % 2 ? ri : ro, a = rot + (i * Math.PI) / n; if (i) c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
export function crescent(c, cx, cy, r) { c.beginPath(); c.arc(cx, cy, r, -2.117, 2.117, false); c.arc(cx - r * 0.42, cy, r * 0.86, 1.687, -1.687, true); c.closePath(); }
/** One of the moon phases as a flat glyph: new, crescent, quarter, gibbous or full. */
export function moon(c, cx, cy, r, kind, waning = false, o = {}) {
  const lit = o.lit ?? P.moon, dark = o.dark ?? '#0c1a24', rim = o.rim ?? 'rgba(247,241,217,.55)';
  c.save(); c.translate(cx, cy); if (waning) c.scale(-1, 1);
  if (o.glowR) glow(c, 0, 0, o.glowR, o.glowC ?? 'rgba(247,241,217,.45)');
  if (kind === 'new') {
    c.fillStyle = dark; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = rim; c.lineWidth = Math.max(1.2, r * 0.13); c.stroke();
    c.strokeStyle = 'rgba(247,241,217,.22)'; c.lineWidth = Math.max(0.8, r * 0.07); c.beginPath(); c.arc(0, 0, r * 0.72, 0, TAU); c.stroke();
  } else if (kind === 'full') { c.fillStyle = grs(c, -r * 0.3, -r * 0.3, r * 0.08, 0, 0, r, [[0, '#fffdf2'], [0.55, lit], [1, '#d8cfae']]); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
  else if (kind === 'crescent') { c.fillStyle = dark; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); crescent(c, 0, 0, r); c.fillStyle = lit; c.fill(); }
  else if (kind === 'quarter') {
    c.fillStyle = dark; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false); c.closePath(); c.fillStyle = lit; c.fill();
    c.strokeStyle = rim; c.lineWidth = Math.max(1, r * 0.09); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  } else { c.fillStyle = lit; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.save(); c.scale(-1, 1); crescent(c, 0, 0, r); c.restore(); c.fillStyle = dark; c.fill(); }
  c.restore();
}
export function plate(c, x, y, w, h, r = 6) { rr(c, x, y, w, h, r, gl(c, x, y, x + w * 0.25, y + h, [P.bh, P.br, P.br, P.bl]), 'rgba(58,38,16,.75)', 1.5); rr(c, x + 2.2, y + 2.2, w - 4.4, h - 4.4, Math.max(1, r - 1.5), null, 'rgba(255,243,196,.35)', 1); }
export function ring(c, cx, cy, ro, ri) {
  c.beginPath(); c.arc(cx, cy, ro, 0, TAU); c.arc(cx, cy, ri, 0, TAU, true); c.fillStyle = gl(c, cx - ro, cy - ro, cx + ro, cy + ro, [P.bh, P.br, '#9c6f2b', P.bl]); c.fill('evenodd');
  c.strokeStyle = 'rgba(44,28,10,.7)'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, ro, 0, TAU); c.stroke();
  c.strokeStyle = 'rgba(255,240,189,.4)'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, ri + 1.2, 0, TAU); c.stroke();
}
export function leaf(c, x, y, len, wid, a, fill, rib) {
  c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.35, -wid, len, 0); c.quadraticCurveTo(len * 0.35, wid, 0, 0); c.closePath(); c.fillStyle = fill; c.fill();
  if (rib) line(c, len * 0.06, 0, len * 0.88, 0, rib, Math.max(0.8, wid * 0.1)); c.restore();
}
export function petal(c, x, y, a, len, wid, cols, alpha = 1) {
  c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha *= alpha;
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.22, -wid, len * 0.72, -wid * 0.92, len, -wid * 0.08); c.bezierCurveTo(len * 0.82, wid * 0.62, len * 0.3, wid * 0.78, 0, 0); c.closePath();
  c.fillStyle = gl(c, 0, 0, len, 0, cols); c.fill(); c.strokeStyle = 'rgba(155,123,224,.32)'; c.lineWidth = 1; c.stroke(); c.restore();
}
/** A glasswing moth: translucent pale wings, dark rims and amber eyespots. */
export function moth(c, cx, cy, s, o = {}) {
  const flap = o.flap ?? 0.75, rim = o.rim ?? P.rim, eye = o.eyespot ?? P.eye;
  c.save(); c.translate(cx, cy); c.rotate(o.rotate ?? 0); c.scale(s, s); c.globalAlpha *= o.alpha ?? 1;
  if (o.glow) glow(c, 0, 0, 46, `rgba(217,244,255,${0.26 * o.glow})`);
  const sp = 0.62 + flap * 0.38;
  for (const side of [-1, 1]) {
    c.save(); c.scale(side * sp, 1);
    c.beginPath(); c.moveTo(2, -2); c.bezierCurveTo(14, -28, 40, -34, 45, -18); c.bezierCurveTo(47, -7, 34, 2, 4, 5); c.closePath();
    c.fillStyle = gl(c, 2, -2, 45, -20, ['rgba(217,244,255,.42)', 'rgba(190,232,250,.78)', 'rgba(160,214,240,.55)']); c.fill(); c.strokeStyle = rim; c.lineWidth = 2.4; c.stroke();
    line(c, 5, 1, 38, -20, 'rgba(28,36,48,.45)'); c.fillStyle = eye; c.beginPath(); c.arc(25, -16, 6.2, 0, TAU); c.fill(); c.fillStyle = rim; c.beginPath(); c.arc(25, -16, 3.2, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(3, 3); c.bezierCurveTo(20, 6, 32, 16, 26, 28); c.bezierCurveTo(20, 36, 8, 24, 2, 8); c.closePath(); c.fillStyle = 'rgba(198,235,250,.62)'; c.fill(); c.strokeStyle = rim; c.lineWidth = 2.2; c.stroke();
    c.fillStyle = eye; c.beginPath(); c.arc(15, 16, 3.6, 0, TAU); c.fill(); c.restore();
  }
  c.fillStyle = gl(c, 0, -14, 0, 18, ['#2c3746', '#1c2430', '#0e141c']); c.beginPath(); c.ellipse(0, 5, 4.2, 15, 0, 0, TAU); c.fill();
  c.strokeStyle = rim; c.lineWidth = 1.6;
  for (const side of [-1, 1]) { c.beginPath(); c.moveTo(side * 1.5, -14); c.quadraticCurveTo(side * 9, -26, side * 14, -27); c.stroke(); }
  c.restore();
}
export function check(c, cx, cy, r, color = P.ok, bg = 'rgba(8,24,18,.94)') {
  c.save(); c.fillStyle = bg; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.strokeStyle = color; c.lineWidth = Math.max(1.4, r * 0.18); c.stroke();
  c.lineWidth = Math.max(1.8, r * 0.26); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(cx - r * 0.42, cy + r * 0.02); c.lineTo(cx - r * 0.08, cy + r * 0.36); c.lineTo(cx + r * 0.46, cy - r * 0.32); c.stroke(); c.restore();
}
export function text(c, s, x, y, font, color, align = 'left', base = 'middle') { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = base; c.fillText(s, x, y); }
export function caps(c, s, x, y, o = {}) {
  const sp = o.spacing ?? 1.8;
  c.save(); c.font = `${o.weight ?? 700} ${o.size ?? 11}px ${o.font ?? FONTS.ui}`; c.fillStyle = o.color ?? P.bh; c.textBaseline = 'middle';
  let w = 0; for (const ch of s) w += c.measureText(ch).width + sp; w = Math.max(0, w - sp);
  if (sp <= 0) { c.textAlign = o.align ?? 'left'; c.fillText(s, x, y); }
  else { let cur = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x; c.textAlign = 'left'; for (const ch of s) { c.fillText(ch, cur, y); cur += c.measureText(ch).width + sp; } }
  c.restore(); return w;
}
export function wrapText(c, s, x, y, maxW, lh, maxLines = 4) {
  const lines = []; let cur = '';
  for (const w of String(s).split(' ')) { const probe = cur ? `${cur} ${w}` : w; if (c.measureText(probe).width > maxW && cur) { lines.push(cur); cur = w; } else cur = probe; }
  if (cur) lines.push(cur);
  const shown = lines.slice(0, maxLines);
  shown.forEach((l, i) => c.fillText(l, x, y + i * lh));
  return shown.length;
}
export { clamp, TAU };
