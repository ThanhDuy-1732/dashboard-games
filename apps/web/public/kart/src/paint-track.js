// Paints the road and its furniture from projected screen geometry: road ribbon with shoulders,
// alternating curbs, lane dashes and crisp edge lines, fog fade, checkered finish line, animated
// tide-jet chevron pads, driftwood ramps, the checkered start gantry, bubble crates and kelp snares.
import { PALETTE } from './config.js';
import { TAU, clamp, lerp, panel } from './util.js';

function quad(ctx, pts, fill, stroke = null, lw = 0) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }

/** One road slice from sample a (near) to sample b (far), both with projected L/R/curb/shoulder points. */
export function paintRoadSegment(ctx, a, b, pal, theme, opts) {
  const i = opts.idx;
  // shoulder / side terrain
  quad(ctx, [a.sl, a.sr, b.sr, b.sl], opts.branch ? pal.ground2 : (i % 5 === 3 ? pal.ground2 : pal.shoulder));
  // shoulder inner rim where it meets the curb
  quad(ctx, [a.cl, a.cr, b.cr, b.cl], pal.curbB);
  // road surface with subtle alternating tone
  const roadCol = (i % 4 < 2) ? pal.road : pal.road2;
  quad(ctx, [a.l, a.r, b.r, b.l], opts.branch ? (i % 2 ? pal.curbA : '#E8C27A') : roadCol);
  if (opts.branch) {
    // mossy/foam shortcut ribbon keeps its own colour but shows a centre guide
    quad(ctx, [mix(a.l, a.r, 0.46), mix(a.l, a.r, 0.54), mix(b.l, b.r, 0.54), mix(b.l, b.r, 0.46)], 'rgba(255,243,220,0.55)');
  } else {
    // lane dashes
    if (Math.floor(i / 2) % 2 === 0) {
      quad(ctx, [mix(a.l, a.r, 0.46), mix(a.l, a.r, 0.54), mix(b.l, b.r, 0.54), mix(b.l, b.r, 0.46)], pal.lane);
    }
    // soft racing-line sheen near the centre
    quad(ctx, [mix(a.l, a.r, 0.2), mix(a.l, a.r, 0.8), mix(b.l, b.r, 0.8), mix(b.l, b.r, 0.2)], 'rgba(255,255,255,0.05)');
  }
  // curbs: alternating colour blocks every ~3 m, with a thin ink outline on the outer rim
  const curbCol = Math.floor((i * 2) / 3) % 2 === 0 ? pal.curbA : pal.curbB;
  quad(ctx, [a.cl, a.l, b.l, b.cl], curbCol);
  quad(ctx, [a.r, a.cr, b.cr, b.r], curbCol);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(18, 38, 58, 0.55)';
  ctx.lineWidth = clamp(2.4 * (opts.scale || 1) / 40, 1.2, 4);
  ctx.beginPath(); ctx.moveTo(a.l[0], a.l[1]); ctx.lineTo(b.l[0], b.l[1]); ctx.moveTo(a.r[0], a.r[1]); ctx.lineTo(b.r[0], b.r[1]); ctx.stroke();
  // foam edge highlight
  if (theme !== 'ember') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(a.cl[0], a.cl[1]); ctx.lineTo(b.cl[0], b.cl[1]); ctx.moveTo(a.cr[0], a.cr[1]); ctx.lineTo(b.cr[0], b.cr[1]); ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(127,242,230,0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(a.cr[0], a.cr[1]); ctx.lineTo(b.cr[0], b.cr[1]); ctx.moveTo(a.cl[0], a.cl[1]); ctx.lineTo(b.cl[0], b.cl[1]); ctx.stroke();
  }
  // fog fade with distance
  if (opts.fog > 0.01) {
    ctx.fillStyle = hexA(pal.fog, opts.fog);
    quad(ctx, [a.sl, a.sr, b.sr, b.sl], hexA(pal.fog, opts.fog));
  }
}

export function hexA(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a.toFixed(3)})`;
}

/** Bilinear point inside a pad quad: u 0 = near edge -> 1 = far edge, v 0 = left -> 1 = right. */
function bil(q, u, v) {
  const near = mix(q.nl, q.nr, v), far = mix(q.fl, q.fr, v);
  return mix(near, far, u);
}

export function paintPad(ctx, q, pal, animT) {
  quad(ctx, [q.nl, q.nr, q.fr, q.fl], 'rgba(18, 38, 58, 0.55)');
  const inset = 0.06;
  const inner = [bil(q, inset, inset), bil(q, inset, 1 - inset), bil(q, 1 - inset, 1 - inset), bil(q, 1 - inset, inset)];
  quad(ctx, inner, pal.pad1, PALETTE.ink, clamp(3 * q.scale / 50, 1.5, 4));
  const n = 3;
  for (let k = 0; k < n; k++) {
    const u = ((k / n) + (animT * 1.15) % 1) % 1;
    const u0 = clamp(u * 0.86 + 0.06, 0.08, 0.92), u1 = clamp(u0 + 0.16, 0.08, 0.94);
    const pts = [bil(q, u0, 0.16), bil(q, u1, 0.5), bil(q, u0, 0.84)];
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = clamp(10 * q.scale / 60, 3, 12);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[2][0], pts[2][1]); ctx.stroke();
    ctx.strokeStyle = pal.pad2; ctx.lineWidth = clamp(6 * q.scale / 60, 2, 7);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[2][0], pts[2][1]); ctx.stroke();
  }
}

export function paintRamp(ctx, g, pal, gap, animT) {
  // side faces
  quad(ctx, [g.nl, g.fl, g.ftl, g.ntl], '#9A6A3C', PALETTE.ink, 2.5);
  quad(ctx, [g.nr, g.fr, g.ftr, g.ntr], '#B98853', PALETTE.ink, 2.5);
  // top plank deck
  quad(ctx, [g.ntl, g.ntr, g.ftr, g.ftl], '#D9A467', PALETTE.ink, clamp(3 * g.scale / 45, 1.5, 4));
  // planks and grain across the slope
  for (let k = 1; k < 4; k++) {
    const u = k / 4;
    const l = mix(g.ntl, g.ftl, u), r = mix(g.ntr, g.ftr, u);
    ctx.strokeStyle = 'rgba(90, 52, 24, 0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(r[0], r[1]); ctx.stroke();
  }
  // forward chevrons in cream, pulsing
  for (let k = 0; k < 2; k++) {
    const u = 0.28 + k * 0.38, w = 0.16 + 0.03 * Math.sin(animT * 4 + k);
    const a = mix(mix(g.ntl, g.ntr, 0.2), mix(g.ftl, g.ftr, 0.2), u);
    const b = mix(mix(g.ntl, g.ntr, 0.5), mix(g.ftl, g.ftr, 0.5), Math.min(1, u + w));
    const c = mix(mix(g.ntl, g.ntr, 0.8), mix(g.ftl, g.ftr, 0.8), u);
    ctx.strokeStyle = gap ? '#59E6E0' : PALETTE.cream; ctx.lineWidth = clamp(7 * g.scale / 45, 2, 8); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
  }
  if (gap) {
    ctx.strokeStyle = '#59E6E0'; ctx.lineWidth = clamp(6 * g.scale / 45, 2, 7);
    ctx.beginPath(); ctx.moveTo(g.ntl[0], g.ntl[1]); ctx.lineTo(g.ftl[0], g.ftl[1]); ctx.moveTo(g.ntr[0], g.ntr[1]); ctx.lineTo(g.ftr[0], g.ftr[1]); ctx.stroke();
  }
}

export function paintGantry(ctx, g, pal, animT, theme) {
  const lw = clamp(0.42 * g.scale, 4, 26);
  // posts: driftwood pillars with ink contour, coral buoy caps
  for (const post of [[g.lb, g.lt, g.lTop], [g.rb, g.rt, g.rTop]]) {
    const [base, top, cap] = post;
    ctx.lineCap = 'round';
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = lw + 6;
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
    ctx.strokeStyle = '#B9834E'; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
    ctx.strokeStyle = '#E8C088'; ctx.lineWidth = Math.max(2, lw * 0.25);
    ctx.beginPath(); ctx.moveTo(base[0] - lw * 0.14, base[1]); ctx.lineTo(top[0] - lw * 0.14, top[1]); ctx.stroke();
    // buoy lamp on top
    const r = Math.max(4, lw * 0.52);
    ctx.fillStyle = theme === 'ember' ? '#59E6E0' : pal.curbA;
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cap[0], cap[1], r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.arc(cap[0] - r * 0.3, cap[1] - r * 0.3, r * 0.28, 0, TAU); ctx.fill();
  }
  // banner panel between the post tops
  const bl = [g.lt[0], g.lt[1] + 2], br = [g.rt[0], g.rt[1] + 2];
  const drop = Math.max(16, 1.35 * g.scale);
  const tl = [g.lTop[0], g.lTop[1]], tr = [g.rTop[0], g.rTop[1]];
  const bll = [bl[0], bl[1] + drop], brr = [br[0], br[1] + drop];
  // checkered top band
  const cols = 12, rows = 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u0 = c / cols, u1 = (c + 1) / cols, v0 = r / rows, v1 = (r + 1) / rows;
      const p0 = [lerp(lerp(tl[0], tr[0], u0), lerp(bl[0], br[0], u0), v0 * 0.32), lerp(lerp(tl[1], tr[1], u0), lerp(bl[1], br[1], u0), v0 * 0.32)];
      const p1 = [lerp(lerp(tl[0], tr[0], u1), lerp(bl[0], br[0], u1), v0 * 0.32), lerp(lerp(tl[1], tr[1], u1), lerp(bl[1], br[1], u1), v0 * 0.32)];
      const p2 = [lerp(lerp(tl[0], tr[0], u1), lerp(bl[0], br[0], u1), v1 * 0.32), lerp(lerp(tl[1], tr[1], u1), lerp(bl[1], br[1], u1), v1 * 0.32)];
      const p3 = [lerp(lerp(tl[0], tr[0], u0), lerp(bl[0], br[0], u0), v1 * 0.32), lerp(lerp(tl[1], tr[1], u0), lerp(bl[1], br[1], u0), v1 * 0.32)];
      quad(ctx, [p0, p1, p2, p3], (r + c) % 2 === 0 ? PALETTE.cream : PALETTE.ink);
    }
  }
  // cream name panel
  const panelTopL = [lerp(tl[0], bl[0], 0.32), lerp(tl[1], bl[1], 0.32)];
  const panelTopR = [lerp(tr[0], br[0], 0.32), lerp(tr[1], br[1], 0.32)];
  quad(ctx, [panelTopL, panelTopR, brr, bll], PALETTE.cream, PALETTE.ink, clamp(4 * g.scale / 50, 2, 5));
  // lettering
  const cx = (panelTopL[0] + panelTopR[0] + bll[0] + brr[0]) / 4;
  const cy = (panelTopL[1] + panelTopR[1] + bll[1] + brr[1]) / 4;
  const tw = Math.hypot(brr[0] - bll[0], brr[1] - bll[1]);
  const fs = clamp(tw * 0.105, 11, 46);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.font = `900 ${fs}px "Arial Black", "Arial Bold", Impact, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.coral;
  ctx.fillText('ĐUA XE THỦY TRIỀU', 0, fs * 0.02, tw * 0.9);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `800 ${fs * 0.42}px "Arial Black", Impact, sans-serif`;
  ctx.fillText('★  XUẤT PHÁT · ĐÍCH  ★', 0, fs * 0.72, tw * 0.8);
  ctx.restore();
  // pennant flags along the top
  ctx.fillStyle = pal.curbA; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
  for (let k = 0; k < 5; k++) {
    const u = 0.1 + k * 0.2;
    const fx = lerp(tl[0], tr[0], u), fy = lerp(tl[1], tr[1], u) - Math.max(4, g.scale * 0.16);
    const w = Math.max(5, g.scale * 0.14), h = Math.max(7, g.scale * 0.3);
    ctx.beginPath(); ctx.moveTo(fx - w, fy); ctx.lineTo(fx + w, fy); ctx.lineTo(fx, fy + h); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
}

export function paintFinishLine(ctx, q) {
  const cols = 12, rows = 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u0 = c / cols, u1 = (c + 1) / cols, v0 = r / rows, v1 = (r + 1) / rows;
      quad(ctx, [bil(q, u0, v0), bil(q, u1, v0), bil(q, u1, v1), bil(q, u0, v1)], (r + c) % 2 === 0 ? PALETTE.cream : PALETTE.ink);
    }
  }
}

export function paintCrate(ctx, sx, sy, scale, animT, active, timer, seed) {
  if (!active) {
    const r = 0.55 * scale;
    ctx.strokeStyle = 'rgba(255,243,220,0.55)'; ctx.lineWidth = clamp(r * 0.14, 1.5, 4);
    ctx.beginPath(); ctx.ellipse(sx, sy, r, r * 0.32, 0, 0, TAU); ctx.stroke();
    return;
  }
  const bob = Math.sin(animT * 2.6 + seed * 1.7) * 0.12;
  const r = 0.74 * scale;
  const cy = sy - (0.82 + bob) * scale;
  // shadow
  ctx.fillStyle = 'rgba(18, 38, 58, 0.22)';
  ctx.beginPath(); ctx.ellipse(sx, sy, r * 0.85, r * 0.28, 0, 0, TAU); ctx.fill();
  // iridescent bubble
  const g = ctx.createRadialGradient(sx - r * 0.35, cy - r * 0.4, r * 0.1, sx, cy, r);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.28, '#B9F6FF');
  g.addColorStop(0.62, '#8FE0F2');
  g.addColorStop(0.85, '#D9A7F2');
  g.addColorStop(1, '#6FD8F2');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, cy, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = clamp(r * 0.11, 1.6, 5.5);
  ctx.beginPath(); ctx.arc(sx, cy, r, 0, TAU); ctx.stroke();
  // spiral shell emblem
  ctx.save();
  ctx.translate(sx, cy); ctx.rotate(-0.4 + Math.sin(animT * 2 + seed) * 0.12);
  ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = clamp(r * 0.13, 1.6, 5); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let a = 0; a <= 4.6; a += 0.25) {
    const rr = r * 0.1 + a * r * 0.085;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  // glints
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = clamp(r * 0.12, 1.5, 4); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(sx, cy, r * 0.72, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(sx + r * 0.42, cy - r * 0.42, r * 0.1, 0, TAU); ctx.fill();
}

export function paintTrap(ctx, sx, sy, scale, animT) {
  const r = 0.62 * scale;
  ctx.fillStyle = 'rgba(18, 38, 58, 0.25)';
  ctx.beginPath(); ctx.ellipse(sx, sy, r * 0.95, r * 0.3, 0, 0, TAU); ctx.fill();
  const cy = sy - r * 0.45;
  // coiled kelp knot: three loops with a gold glint
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const a = animT * 1.2 + k * 2.1;
    const lx = sx + Math.cos(a) * r * 0.45, ly = cy + Math.sin(a) * r * 0.24;
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = r * 0.4;
    ctx.beginPath(); ctx.ellipse(lx, ly, r * 0.5, r * 0.34, a * 0.6, 0, TAU); ctx.stroke();
    ctx.strokeStyle = k === 0 ? '#3E9E52' : k === 1 ? '#7FCF5A' : '#C8D94A'; ctx.lineWidth = r * 0.24;
    ctx.beginPath(); ctx.ellipse(lx, ly, r * 0.5, r * 0.34, a * 0.6, 0, TAU); ctx.stroke();
  }
  // little leaves
  ctx.fillStyle = '#3E9E52'; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(sx + s * r * 0.72, cy - r * 0.2, r * 0.34, r * 0.16, s * 0.7, 0, TAU); ctx.fill(); ctx.stroke();
  }
  // sparkle
  const tw = 0.6 + 0.4 * Math.sin(animT * 6);
  ctx.fillStyle = `rgba(255, 226, 120, ${tw})`;
  ctx.beginPath();
  const gx = sx + r * 0.3, gy = cy - r * 0.62, gr = r * 0.24;
  ctx.moveTo(gx, gy - gr); ctx.lineTo(gx + gr * 0.3, gy - gr * 0.3); ctx.lineTo(gx + gr, gy); ctx.lineTo(gx + gr * 0.3, gy + gr * 0.3);
  ctx.lineTo(gx, gy + gr); ctx.lineTo(gx - gr * 0.3, gy + gr * 0.3); ctx.lineTo(gx - gr, gy); ctx.lineTo(gx - gr * 0.3, gy - gr * 0.3);
  ctx.closePath(); ctx.fill();
}

export function paintSpeedPadSign(ctx, sx, sy, scale, text, color) {
  const w = Math.max(60, scale * 4.2), h = Math.max(18, scale * 0.95);
  panel(ctx, sx - w / 2, sy - h * 2.1, w, h, h * 0.35, PALETTE.cream, PALETTE.ink, clamp(scale * 0.16, 2, 4));
  ctx.fillStyle = color; ctx.font = `900 ${Math.max(10, h * 0.58)}px "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, sx, sy - h * 1.6);
}
