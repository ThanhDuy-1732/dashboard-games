// The midnight glasshouse: night sky and the low silver moon, the iron-and-glass wall, the panelled left wall, wet slate floor with reflections, rain, motes and foreground ferns.
import { ROOM, PALETTE as P } from '../config.js';
import { TAU, makeRandom, rgba } from '../util.js';
import { gl, grs, glow, line } from './paint-brush.js';
let layer = null, drops = null, motes = null, beads = null;
export function paintGlasshouseBackdrop(c, state) {
  if (!layer) layer = buildLayer();
  c.drawImage(layer, 0, 0);
  paintGlasshouseAir(c, state);
}
function buildLayer() {
  const cv = document.createElement('canvas');
  cv.width = 1280; cv.height = 800;
  const c = cv.getContext('2d');
  paintSky(c); paintStars(c); paintBigMoon(c); paintDistantGarden(c); paintGlassWall(c); paintLeftWall(c); paintFloor(c); paintVignette(c);
  return cv;
}
function paintSky(c) { c.fillStyle = gl(c, 0, 0, 0, 800, ['#040918', '#07142c', '#0c2a44', '#144459', '#1a5762', '#0a1a24']); c.fillRect(0, 0, 1280, 800); }
function paintStars(c) {
  const r = makeRandom(20261221);
  for (let i = 0; i < 150; i += 1) { c.fillStyle = `rgba(226,240,255,${(0.18 + r() * 0.62).toFixed(3)})`; c.beginPath(); c.arc(r() * 1280, 48 + r() * 520, 0.45 + r() * 1.25, 0, TAU); c.fill(); }
  for (let i = 0; i < 9; i += 1) {
    const x = 40 + r() * 1200, y = 60 + r() * 330, s = 4 + r() * 4;
    if (Math.hypot(x - ROOM.moon.x, y - ROOM.moon.y) < 150) continue;
    line(c, x - s, y, x + s, y, 'rgba(240,248,255,.55)'); line(c, x, y - s, x, y + s, 'rgba(240,248,255,.55)');
  }
}
function paintBigMoon(c) {
  const { x, y, r } = ROOM.moon;
  glow(c, x, y, r * 3.7, 'rgba(247,241,217,.26)'); glow(c, x, y, r * 1.9, 'rgba(255,251,236,.28)');
  c.fillStyle = grs(c, x - r * 0.32, y - r * 0.34, r * 0.08, x, y, r * 1.08, [[0, '#fffef7'], [0.35, '#fbf6e4'], [0.68, '#efe6c8'], [0.9, '#d9cda9'], [1, '#bfb28e']]);
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  const rd = makeRandom(7719);
  for (let i = 0; i < 8; i += 1) {
    const a = rd() * TAU, d = rd() * r * 0.68, cr = 5 + rd() * 15, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
    c.fillStyle = grs(c, cx, cy, 0, cx, cy, cr, [[0, 'rgba(166,150,118,.20)'], [1, 'rgba(166,150,118,0)']]); c.beginPath(); c.arc(cx, cy, cr, 0, TAU); c.fill();
  }
  c.strokeStyle = 'rgba(255,253,240,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r - 1.5, Math.PI * 0.85, Math.PI * 1.65); c.stroke();
  for (let i = 0; i < 3; i += 1) {
    const cw = 200 - i * 30, cx = x - 100 + i * 72, cy = y + 34 - i * 14;
    c.fillStyle = grs(c, cx, cy, 0, cx, cy, cw * 0.5, [[0, 'rgba(180,205,224,.16)'], [1, 'rgba(180,205,224,0)']]);
    c.save(); c.translate(cx, cy); c.scale(1, 0.22); c.beginPath(); c.arc(0, 0, cw * 0.5, 0, TAU); c.fill(); c.restore();
  }
}
function paintDistantGarden(c) {
  c.fillStyle = '#0a2630'; c.beginPath(); c.moveTo(0, 650); c.lineTo(0, 588); c.quadraticCurveTo(160, 548, 330, 584); c.quadraticCurveTo(520, 612, 700, 574); c.quadraticCurveTo(930, 532, 1280, 580); c.lineTo(1280, 650); c.closePath(); c.fill();
  const rd = makeRandom(4411);
  for (let i = 0; i < 22; i += 1) {
    const x = 300 + rd() * 980, h = 42 + rd() * 78, w = 9 + rd() * 12, b = 626 + rd() * 14;
    c.fillStyle = i % 3 === 0 ? '#0b2f38' : '#08222b'; c.beginPath(); c.moveTo(x - w / 2, b); c.quadraticCurveTo(x - w * 0.9, b - h * 0.55, x, b - h); c.quadraticCurveTo(x + w * 0.9, b - h * 0.55, x + w / 2, b); c.closePath(); c.fill();
  }
  c.fillStyle = '#091f29'; c.beginPath(); c.moveTo(300, 654); c.lineTo(300, 632);
  for (let x = 300; x <= 1280; x += 28) c.quadraticCurveTo(x + 14, 616 - rd() * 14, x + 28, 634);
  c.lineTo(1280, 654); c.closePath(); c.fill();
}
function paintGlassWall(c) {
  const top = 44, base = 650;
  for (const [bx, bw] of [[324, 490], [832, 392]]) { c.fillStyle = gl(c, bx, top, bx + bw, base, ['rgba(26,92,104,.20)', 'rgba(16,58,78,.12)', 'rgba(7,17,40,.30)']); c.fillRect(bx, top, bw, base - top); }
  c.save(); c.beginPath(); c.rect(324, top, 900, base - top); c.clip();
  c.fillStyle = 'rgba(200,238,250,.055)';
  for (const [sx, sw] of [[420, 34], [590, 18], [880, 28], [1100, 40]]) { c.beginPath(); c.moveTo(sx, top); c.lineTo(sx + sw, top); c.lineTo(sx - 120 + sw, base); c.lineTo(sx - 120, base); c.closePath(); c.fill(); }
  c.fillStyle = grs(c, 1036, 172, 0, 1036, 172, 250, [[0, 'rgba(255,216,140,.09)'], [1, 'rgba(255,216,140,0)']]); c.fillRect(760, 50, 520, 460);
  c.restore();
  for (const mx of [486, 654, 976, 1112]) { c.fillStyle = '#0c1721'; c.fillRect(mx - 3.5, top, 7, base - top); c.fillStyle = 'rgba(88,130,150,.32)'; c.fillRect(mx - 2.3, top, 1.6, base - top); }
  for (const [tx, tw] of [[324, 490], [832, 392]]) { c.fillStyle = '#0c1721'; c.fillRect(tx, 188, tw, 8); c.fillStyle = 'rgba(88,130,150,.28)'; c.fillRect(tx, 189.5, tw, 1.6); }
  for (const [px, pw] of [[0, 16], [308, 18], [814, 18], [1224, 20]]) { c.fillStyle = gl(c, px, 0, px + pw, 0, ['#0a131c', '#22323f', '#16222d', '#0a131c']); c.fillRect(px, top, pw, base - top); }
  c.fillStyle = gl(c, 0, 636, 0, 652, ['#243541', '#14202b', '#0a1218']); c.fillRect(0, 636, 1280, 16);
  c.fillStyle = rgba(P.br, 0.42); c.fillRect(0, 644, 1280, 1.4);
  c.fillStyle = gl(c, 0, 36, 0, 60, ['#0b141d', '#263845', '#0a1218']); c.fillRect(0, 36, 1280, 24);
  c.fillStyle = rgba(P.br, 0.5); c.fillRect(0, 55.5, 1280, 1.6);
  c.lineCap = 'round';
  for (const [cx, dir] of [[324, 1], [832, 1], [1224, -1]]) {
    c.strokeStyle = '#0e1a24'; c.lineWidth = 7; c.beginPath(); c.moveTo(cx, 148); c.quadraticCurveTo(cx + dir * 14, 82, cx + dir * 86, 60); c.stroke();
    c.strokeStyle = 'rgba(96,140,160,.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx + dir * 2, 142); c.quadraticCurveTo(cx + dir * 14, 80, cx + dir * 80, 61); c.stroke();
  }
  const rd = makeRandom(515);
  for (const [sx, len, n] of [[352, 118, 6], [402, 72, 4], [798, 132, 7], [842, 66, 4], [1200, 104, 5]]) {
    const bend = (rd() - 0.5) * 26;
    c.strokeStyle = '#164238'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(sx, 58); c.quadraticCurveTo(sx + bend, 58 + len * 0.7, sx + bend * 0.4, 58 + len); c.stroke();
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.6) / (n + 0.4);
      c.save(); c.translate(sx + bend * Math.sin(t * 1.5) + (i % 2 === 0 ? 7 : -7), 60 + len * t); c.rotate((i % 2 === 0 ? 0.5 : Math.PI - 0.5) + (rd() - 0.5) * 0.5);
      c.fillStyle = i % 3 === 0 ? '#1f6a4d' : '#14483c'; c.beginPath(); c.ellipse(8, 0, 9, 4.2, 0, 0, TAU); c.fill(); c.restore();
    }
  }
}
function paintLeftWall(c) {
  c.fillStyle = gl(c, 0, 44, 320, 650, ['#102432', '#0c1c28', '#07121b']); c.fillRect(0, 44, 322, 650);
  for (let x = 14; x < 310; x += 26) { c.fillStyle = 'rgba(3,9,15,.55)'; c.fillRect(x, 60, 2, 580); c.fillStyle = 'rgba(78,122,140,.12)'; c.fillRect(x + 2, 60, 1, 580); }
  c.fillStyle = 'rgba(201,150,63,.28)'; c.fillRect(20, 92, 282, 2);
  c.fillStyle = 'rgba(8,18,26,.7)'; c.fillRect(0, 244, 322, 6);
  c.fillStyle = grs(c, 180, 470, 10, 180, 470, 260, [[0, 'rgba(255,184,92,.11)'], [1, 'rgba(255,184,92,0)']]); c.fillRect(0, 240, 322, 420);
}
function paintFloor(c) {
  const top = 650, rows = [650, 663, 680, 703, 734, 772, 812], hy = 470;
  c.fillStyle = gl(c, 0, top, 0, 800, ['#0d2530', '#0a1c26', '#050e16']); c.fillRect(0, top, 1280, 150);
  c.save(); c.beginPath(); c.rect(0, top, 1280, 150); c.clip();
  for (let r = 0; r < 6; r += 1) {
    const y0 = rows[r], y1 = rows[r + 1], f0 = (y0 - hy) / 330, f1 = (y1 - hy) / 330;
    for (let i = -2; i < 15; i += 1) {
      const bx = i * 118 + 16;
      c.fillStyle = (r + i) % 2 === 0 ? 'rgba(60,128,140,.055)' : 'rgba(4,12,20,.14)';
      c.beginPath(); c.moveTo(640 + (bx - 640) * f0, y0); c.lineTo(640 + (bx + 118 - 640) * f0, y0); c.lineTo(640 + (bx + 118 - 640) * f1, y1); c.lineTo(640 + (bx - 640) * f1, y1); c.closePath(); c.fill();
    }
  }
  for (const y of rows) line(c, 0, y, 1280, y, 'rgba(72,140,150,.22)');
  for (let i = -2; i < 15; i += 1) { const bx = i * 118 + 16; line(c, 640 + (bx - 640) * ((top - hy) / 330), top, bx, 800, 'rgba(72,140,150,.22)'); }
  c.fillStyle = gl(c, 0, top, 0, 800, ['rgba(247,241,217,.13)', 'rgba(247,241,217,.05)', 'rgba(247,241,217,0)']);
  c.beginPath(); c.moveTo(596, top); c.lineTo(700, top); c.lineTo(742, 800); c.lineTo(548, 800); c.closePath(); c.fill();
  for (let i = 0; i < 7; i += 1) { c.fillStyle = `rgba(247,241,217,${0.10 - i * 0.011})`; c.fillRect(648 - i * 3, top + 8 + i * 22, 44 + i * 8, 2.2); }
  for (const [px, r, col] of [[384, 150, 'rgba(185,166,255,.16)'], [1036, 190, 'rgba(255,190,110,.14)']]) {
    c.save(); c.translate(px, 730); c.scale(1, 0.42); c.fillStyle = grs(c, 0, 0, 4, 0, 0, r, [[0, col], [1, col.replace(/[\d.]+\)$/, '0)')]]); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
  }
  c.restore();
  c.fillStyle = 'rgba(140,200,210,.16)'; c.fillRect(0, top, 1280, 1.5);
}
function paintVignette(c) {
  c.fillStyle = grs(c, 640, 390, 260, 640, 390, 820, [[0, 'rgba(2,7,14,0)'], [0.62, 'rgba(2,7,14,.16)'], [1, 'rgba(2,7,14,.62)']]); c.fillRect(0, 0, 1280, 800);
}
function ensureAir() {
  if (drops) return;
  const rd = makeRandom(8128);
  drops = Array.from({ length: 56 }, () => ({ x: 326 + rd() * 896, p: rd(), sp: 0.26 + rd() * 0.4, len: 12 + rd() * 18, a: 0.1 + rd() * 0.2 }));
  beads = Array.from({ length: 12 }, () => ({ x: 334 + rd() * 870, p: rd(), sp: 0.02 + rd() * 0.035, r: 1.4 + rd() * 1.8, t: 8 + rd() * 26 }));
  motes = Array.from({ length: 24 }, () => ({ x: 330 + rd() * 880, y: 210 + rd() * 420, ph: rd() * TAU, sp: 0.3 + rd() * 0.5, r: 1.2 + rd() * 1.8, warm: rd() > 0.38, d: 16 + rd() * 26 }));
}
export function paintGlasshouseAir(c, state) {
  ensureAir();
  const t = state.animT, mx = ROOM.moon.x, my = ROOM.moon.y;
  c.fillStyle = grs(c, mx, my, 70, mx, my, 320, [[0, `rgba(247,241,217,${(0.10 + 0.035 * Math.sin(t * 0.7)).toFixed(3)})`], [1, 'rgba(247,241,217,0)']]);
  c.beginPath(); c.arc(mx, my, 320, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.rect(322, 56, 904, 590); c.clip(); c.lineWidth = 1;
  for (const d of drops) { const p = (d.p + t * d.sp) % 1, y = 54 + p * 590, x = d.x - (y - 54) * 0.03; c.strokeStyle = `rgba(196,232,244,${(d.a * (0.5 + 0.5 * Math.sin(p * Math.PI))).toFixed(3)})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1.6, y + d.len); c.stroke(); }
  for (const b of beads) {
    const y = 96 + ((b.p + t * b.sp) % 1) * 470;
    line(c, b.x, y - b.t, b.x, y, 'rgba(206,238,250,.15)', b.r * 0.7);
    c.fillStyle = 'rgba(216,244,255,.42)'; c.beginPath(); c.arc(b.x, y, b.r, 0, TAU); c.fill();
  }
  for (const m of motes) {
    const px = m.x + Math.sin(t * m.sp + m.ph) * m.d, py = m.y + Math.cos(t * m.sp * 0.8 + m.ph * 1.3) * m.d * 0.6;
    const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.1 + m.sp) + m.ph * 2)), col = m.warm ? '255,196,110' : '190,172,255';
    c.fillStyle = `rgba(${col},${(0.10 * tw).toFixed(3)})`; c.beginPath(); c.arc(px, py, m.r * 4.2, 0, TAU); c.fill();
    c.fillStyle = `rgba(${col},${(0.75 * tw).toFixed(3)})`; c.beginPath(); c.arc(px, py, m.r, 0, TAU); c.fill();
  }
  c.restore();
}
/** Foreground fern fronds in the bottom corners; painted after the room's furniture. */
export function paintForegroundFerns(c, state) {
  const t = state.animT;
  fern(c, 0, 800, 1, -t * 0.12, 101);
  fern(c, 1280, 800, -1, t * 0.1, 202);
}
function fern(c, bx, by, dir, sway, seed) {
  const rd = makeRandom(seed);
  c.save(); c.translate(bx, by); c.scale(dir, 1);
  for (let i = 0; i < 7; i += 1) {
    const a = -Math.PI / 2 - 0.25 + i / 6 + sway * 0.14 + (rd() - 0.5) * 0.1, len = 126 + rd() * 92 - Math.abs(i - 3) * 12, bend = 0.35 + rd() * 0.3;
    const tx = Math.cos(a) * len + Math.cos(a - bend) * 26, ty = Math.sin(a) * len + Math.sin(a - bend) * 10, cx = Math.cos(a) * len * 0.55, cy = Math.sin(a) * len * 0.55 - 20;
    c.strokeStyle = '#0c322c'; c.lineWidth = 3; c.beginPath(); c.moveTo(10, 0); c.quadraticCurveTo(cx, cy, tx, ty); c.stroke();
    for (let k = 1; k <= 8; k += 1) {
      const u = k / 9, px = (1 - u) * (1 - u) * 10 + 2 * (1 - u) * u * cx + u * u * tx, py = 2 * (1 - u) * u * cy + u * u * ty, ll = 25 * Math.sin(u * Math.PI) + 5;
      for (const sd of [-1, 1]) {
        const la = a + sd * (1.05 - u * 0.4) + sway * 0.05;
        c.fillStyle = k % 2 === 0 && i % 2 === 0 ? '#14513f' : '#0c352d';
        c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(la) * ll * 0.6, py + Math.sin(la) * ll * 0.6 - 4, px + Math.cos(la) * ll, py + Math.sin(la) * ll + 3); c.quadraticCurveTo(px + Math.cos(la + 0.45) * ll * 0.5, py + Math.sin(la + 0.45) * ll * 0.5 + 3, px, py); c.fill();
      }
    }
  }
  c.restore();
}
