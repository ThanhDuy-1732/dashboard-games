// Roadside billboard scenery and overhead arches for each route, painted procedurally with
// bold navy contours: branching coral, wet rocks, sea-grass, tide pools, buoys and shell signs
// at Marmalade Shallows; swaying kelp, glow-jellies, moss lamps and ferns in Kelp Cathedral;
// coral braziers, glowing tide pools, bioluminescent reeds and ember coral at Ember Tide.
// Also builds the deterministic decor list and paints the shortcut entry signposts.
import { PALETTE } from './config.js';
import { clamp, lerp, mod, mulberry32, TAU } from './util.js';

export function buildDecor(track) {
  const rng = mulberry32(0xB0A7 + track.route.cup * 733);
  const theme = track.theme, L = track.length, items = [];
  let s = 9;
  while (s < L - 8) {
    const side = items.length % 2 === 0 ? 1 : -1;
    const r = rng();
    let type;
    if (theme === 'day') type = r < 0.22 ? 'coral' : r < 0.42 ? 'rock' : r < 0.6 ? 'grass' : r < 0.78 ? 'pool' : r < 0.9 ? 'buoy' : 'shellpost';
    else if (theme === 'kelp') type = r < 0.36 ? 'kelp' : r < 0.54 ? 'jelly' : r < 0.70 ? 'lamp' : r < 0.86 ? 'fern' : 'rock';
    else type = r < 0.32 ? 'brazier' : r < 0.50 ? 'rock' : r < 0.68 ? 'pool' : r < 0.86 ? 'coral' : 'reedlamp';
    items.push({
      s, side, extra: (type === 'pool' ? 2.4 : 1.7) + rng() * 2.1, type, size: 0.78 + rng() * 0.55,
      variant: Math.floor(rng() * 4), seed: rng(),
    });
    s += 6.2 + rng() * 4.6;
  }
  const archFracs = theme === 'day' ? [0.335, 0.80] : theme === 'kelp' ? [0.70] : [0.74];
  archFracs.forEach((f, i) => items.push({ type: 'overhead', kind: theme + 'arch', s: f * L, side: 0, extra: 0, size: 1, variant: i, seed: 0.5 }));
  for (const br of track.branches) {
    if (track.theme === 'kelp') {
      // hanging kelp curtain over the outer lane with a bright glinting gap on the entry side
      items.push({ type: 'kelpcurtain', s: mod(br.sStart - 0.6, L), side: br.side, extra: 0, size: 1, variant: 0, seed: 0.5, branch: br });
    }
    items.push({ type: 'entrysign', s: mod(br.sStart - 5.5, L), side: br.side, extra: 0.7, size: 1, variant: 0, seed: 0.25, branch: br });
  }
  items.sort((a, b) => a.s - b.s);
  return items;
}

function contour(ctx, lw = 0.14) { ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }

/** Paint one roadside billboard at projected ground point (sx, sy); `scale` = pixels per metre. */
export function paintSceneryItem(ctx, item, sx, sy, scale, pal, theme, animT) {
  const size = item.size || 1;
  const px = scale * size;
  if (px < 3) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(px, px);
  const t = animT, v = item.variant || 0, sd = item.seed || 0;
  if (px < 7) {
    // very distant: simple silhouette blobs keep the horizon lively without cost
    ctx.fillStyle = item.type === 'kelp' ? '#1A6A5A' : item.type === 'brazier' ? '#FF9E4A' : item.type === 'jelly' ? '#BFF5D0' : theme === 'ember' ? '#5A4A8A' : theme === 'kelp' ? '#2E7A52' : item.type === 'pool' ? pal.pool : pal.coral;
    ctx.beginPath();
    if (item.type === 'kelp') { ctx.ellipse(-0.3, -5, 0.5, 5, 0.05, 0, TAU); }
    else if (item.type === 'pool') { ctx.ellipse(0, 0, 2.4, 0.5, 0, 0, TAU); }
    else { ctx.ellipse(0, -1.2 * size, 1.1, 1.3 * size, 0, 0, TAU); }
    ctx.fill();
    ctx.restore();
    return;
  }
  const sway = Math.sin(t * 1.4 + sd * 9 + (item.s || 0) * 0.05);
  switch (item.type) {
    case 'coral': {
      const h = 2.6 + v * 0.35;
      const branches = [[-0.2, -h * 0.55, -0.75, -h * 0.85], [0.15, -h * 0.6, 0.7, -h * 0.95], [0, -h * 0.7, 0.05, -h * 1.08], [-0.55, -h * 0.8, -0.95, -h * 0.72], [0.55, -h * 0.86, 0.95, -h * 0.78]];
      contour(ctx, 0.5);
      for (const b of branches) { ctx.beginPath(); ctx.moveTo(b[0] * 0.5, -h * 0.15); ctx.quadraticCurveTo(b[0], b[1], b[2], b[3]); ctx.stroke(); }
      contour(ctx, 0.14);
      ctx.fillStyle = pal.shoulder; ctx.beginPath(); ctx.ellipse(0, 0, 1.0, 0.3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.coral;
      for (const b of branches) {
        ctx.beginPath(); ctx.moveTo(b[0] * 0.5, -h * 0.15);
        ctx.quadraticCurveTo(b[0], b[1], b[2], b[3]);
        ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 0.5; ctx.lineCap = 'round'; ctx.stroke();
        ctx.strokeStyle = v % 2 ? '#FF8A6E' : '#F0553D'; ctx.lineWidth = 0.28; ctx.stroke();
        ctx.fillStyle = '#FFE7D2'; ctx.beginPath(); ctx.arc(b[2], b[3], 0.16, 0, TAU); ctx.fill();
        ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 0.07; ctx.stroke();
      }
      break;
    }
    case 'rock': {
      const c = theme === 'ember' ? '#3A3364' : theme === 'kelp' ? '#3C6558' : '#8A7F8F';
      const c2 = theme === 'ember' ? '#514A86' : theme === 'kelp' ? '#52806C' : '#A99CA8';
      ctx.fillStyle = c; contour(ctx, 0.16);
      ctx.beginPath(); ctx.ellipse(0, -0.7, 1.25, 0.85, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c2;
      ctx.beginPath(); ctx.ellipse(-0.45 + v * 0.2, -1.25, 0.7, 0.52, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = theme === 'ember' ? '#59E6E0' : 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-0.55, -1.45, 0.28, 0.1, -0.3, 0, TAU); ctx.fill();
      if (theme === 'ember') { ctx.fillStyle = 'rgba(89,230,224,0.8)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(-0.7 + k * 0.55, -0.45 - (k % 2) * 0.3, 0.07, 0, TAU); ctx.fill(); } }
      break;
    }
    case 'grass': {
      const cols = ['#2FB98A', '#3FCB96', '#1E9A74'];
      for (let k = 0; k < 6; k++) {
        const bx = -0.7 + k * 0.28, tip = bx + (k - 2.5) * 0.22 + sway * 0.18, hh = 1.0 + ((k * 7 + v) % 3) * 0.3;
        ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 0.24; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.quadraticCurveTo(bx, -hh * 0.6, tip, -hh); ctx.stroke();
        ctx.strokeStyle = cols[k % 3]; ctx.lineWidth = 0.13;
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.quadraticCurveTo(bx, -hh * 0.6, tip, -hh); ctx.stroke();
      }
      break;
    }
    case 'pool': {
      const w = 2.3 + v * 0.35;
      ctx.fillStyle = pal.foam; contour(ctx, 0.12);
      ctx.beginPath(); ctx.ellipse(0, 0, w + 0.35, 0.82, 0, 0, TAU); ctx.fill(); ctx.stroke();
      const g = ctx.createLinearGradient(-w, 0, w, 0);
      g.addColorStop(0, pal.pool); g.addColorStop(1, pal.poolDeep);
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0.04, w, 0.58, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.1;
      ctx.beginPath(); ctx.ellipse(-w * 0.3 + sway * 0.3, -0.05, w * 0.36, 0.12, 0, 0, Math.PI * 1.2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(w * 0.35 - sway * 0.2, 0.18, w * 0.22, 0.07, 0, 0, Math.PI * 1.2); ctx.stroke();
      ctx.fillStyle = theme === 'ember' ? '#FFE6FA' : 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(w * 0.1, -0.1, 0.1, 0, TAU); ctx.fill();
      break;
    }
    case 'buoy': {
      ctx.fillStyle = '#B9834E'; contour(ctx, 0.13);
      ctx.beginPath(); ctx.roundRect(-0.14, -2.4, 0.28, 2.4, 0.1); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.curbA; ctx.beginPath(); ctx.arc(0, -2.75, 0.46, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PALETTE.cream; ctx.beginPath(); ctx.ellipse(0, -2.75, 0.46, 0.16, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.accent; ctx.beginPath(); ctx.moveTo(0.14, -3.15); ctx.lineTo(0.95, -2.95 + sway * 0.08); ctx.lineTo(0.14, -2.75); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'shellpost': {
      ctx.fillStyle = '#B9834E'; contour(ctx, 0.13);
      ctx.beginPath(); ctx.moveTo(-0.15, 0); ctx.lineTo(-0.12, -2.6); ctx.lineTo(0.12, -2.6); ctx.lineTo(0.15, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PALETTE.cream; ctx.beginPath(); ctx.roundRect(-0.95, -3.25, 1.9, 0.95, 0.2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = pal.coral; ctx.lineWidth = 0.16;
      ctx.beginPath(); for (let a = 0; a < 4.2; a += 0.3) { const rr = 0.06 + a * 0.075; const qx = -0.3 + Math.cos(a) * rr, qy = -2.78 + Math.sin(a) * rr; if (a === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy); } ctx.stroke();
      ctx.fillStyle = PALETTE.ink; ctx.font = '900 0.42px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('◀ ▶', 0.1, -2.74);
      break;
    }
    case 'kelp': {
      const h = 7.5 + v * 0.9;
      const bend = sway * 0.45;
      ctx.lineCap = 'round';
      ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 0.62;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(bend, -h * 0.35, -bend * 1.3, -h * 0.7, bend * 0.7, -h); ctx.stroke();
      ctx.strokeStyle = v % 2 ? '#2FA862' : '#3FBF74'; ctx.lineWidth = 0.36;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(bend, -h * 0.35, -bend * 1.3, -h * 0.7, bend * 0.7, -h); ctx.stroke();
      for (let k = 1; k <= 5; k++) {
        const u = k / 6, y = -h * u;
        const ox = Math.sin(u * 3.1) * bend + (u * u) * bend * 0.5;
        const dir = k % 2 === 0 ? 1 : -1;
        ctx.fillStyle = '#2B9B5C'; contour(ctx, 0.1);
        ctx.beginPath(); ctx.ellipse(ox + dir * 0.85, y, 0.95, 0.3, dir * 0.45, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#5FD08E'; ctx.beginPath(); ctx.ellipse(ox + dir * 0.8, y - 0.05, 0.5, 0.11, dir * 0.45, 0, TAU); ctx.fill();
        ctx.fillStyle = '#C9F27A'; ctx.beginPath(); ctx.arc(ox + dir * 0.28, y + 0.3, 0.17, 0, TAU); ctx.fill(); ctx.stroke();
      }
      break;
    }
    case 'jelly': {
      for (let k = 0; k < 3; k++) {
        const jx = (k - 1) * 0.85 + Math.sin(t * 1.1 + k + sd * 5) * 0.16;
        const jy = -1.7 - (k % 2) * 1.25 - Math.cos(t * 1.6 + k) * 0.15;
        const r = 0.42 + ((k + v) % 2) * 0.1;
        const col = k % 2 === 0 ? '#B9F5E0' : '#FFE08A';
        const gl = ctx.createRadialGradient(jx, jy, r * 0.2, jx, jy, r * 2.6);
        gl.addColorStop(0, k % 2 === 0 ? 'rgba(160,245,220,0.5)' : 'rgba(255,224,138,0.5)'); gl.addColorStop(1, 'rgba(160,245,220,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(jx, jy, r * 2.6, 0, TAU); ctx.fill();
        ctx.fillStyle = col; contour(ctx, 0.11);
        ctx.beginPath(); ctx.arc(jx, jy, r, Math.PI, 0); ctx.quadraticCurveTo(jx, jy + r * 0.5, jx - r, jy); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.09;
        for (let j = -1; j <= 1; j++) {
          ctx.beginPath(); ctx.moveTo(jx + j * r * 0.45, jy + r * 0.25);
          ctx.quadraticCurveTo(jx + j * r * 0.5 + Math.sin(t * 2 + j) * 0.15, jy + r + 0.45, jx + j * r * 0.4, jy + r + 0.95); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(jx - r * 0.3, jy - r * 0.35, r * 0.22, 0, TAU); ctx.fill();
      }
      break;
    }
    case 'lamp': {
      ctx.fillStyle = '#6A5436'; contour(ctx, 0.13);
      ctx.beginPath(); ctx.moveTo(-0.16, 0); ctx.quadraticCurveTo(-0.1, -1.5, 0.05, -2.5); ctx.lineTo(0.28, -2.5); ctx.quadraticCurveTo(0.14, -1.5, 0.16, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      const lx = 0.28, ly = -2.85;
      const gl = ctx.createRadialGradient(lx, ly, 0.1, lx, ly, 1.9);
      gl.addColorStop(0, 'rgba(255,214,110,0.75)'); gl.addColorStop(1, 'rgba(255,214,110,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(lx, ly, 1.9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFD257'; contour(ctx, 0.12);
      ctx.beginPath(); ctx.arc(lx, ly, 0.42, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF6D0'; ctx.beginPath(); ctx.arc(lx - 0.12, ly - 0.12, 0.15, 0, TAU); ctx.fill();
      break;
    }
    case 'fern': {
      for (let k = 0; k < 5; k++) {
        const a = -1.05 + k * 0.52 + sway * 0.08;
        ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 0.36; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.sin(a) * 0.8, -0.9, Math.sin(a) * 1.5, -1.2 - Math.cos(a) * 0.5); ctx.stroke();
        ctx.strokeStyle = k % 2 ? '#6FD08E' : '#3FAE6A'; ctx.lineWidth = 0.2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.sin(a) * 0.8, -0.9, Math.sin(a) * 1.5, -1.2 - Math.cos(a) * 0.5); ctx.stroke();
      }
      break;
    }
    case 'brazier': {
      const h = 2.35 + v * 0.2;
      ctx.fillStyle = '#3A335A'; contour(ctx, 0.13);
      ctx.beginPath(); ctx.moveTo(-0.2, 0); ctx.lineTo(-0.14, -h); ctx.lineTo(0.14, -h); ctx.lineTo(0.2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF8A5C'; ctx.beginPath(); ctx.moveTo(-0.62, -h); ctx.lineTo(0.62, -h); ctx.lineTo(0.42, -h + 0.42); ctx.lineTo(-0.42, -h + 0.42); ctx.closePath(); ctx.fill(); ctx.stroke();
      const fl = 1 + Math.sin(t * 7 + sd * 11) * 0.12;
      const gl = ctx.createRadialGradient(0, -h - 0.5, 0.15, 0, -h - 0.5, 2.3 * fl);
      gl.addColorStop(0, 'rgba(255,170,90,0.62)'); gl.addColorStop(0.5, 'rgba(255,120,110,0.22)'); gl.addColorStop(1, 'rgba(255,120,110,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, -h - 0.5, 2.3 * fl, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FF8B3D'; contour(ctx, 0.11);
      ctx.beginPath(); ctx.moveTo(-0.42, -h); ctx.quadraticCurveTo(-0.5, -h - 0.8 * fl, 0.02, -h - 1.25 * fl); ctx.quadraticCurveTo(0.48, -h - 0.7 * fl, 0.4, -h); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD257'; ctx.beginPath(); ctx.moveTo(-0.22, -h); ctx.quadraticCurveTo(-0.26, -h - 0.42 * fl, 0, -h - 0.72 * fl); ctx.quadraticCurveTo(0.26, -h - 0.4 * fl, 0.2, -h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFF6D0'; ctx.beginPath(); ctx.ellipse(0, -h - 0.18, 0.13, 0.24, 0, 0, TAU); ctx.fill();
      break;
    }
    case 'reedlamp': {
      for (let k = 0; k < 3; k++) {
        const bx = (k - 1) * 0.45, hh = 1.8 + k * 0.45;
        ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 0.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.quadraticCurveTo(bx + sway * 0.14, -hh * 0.6, bx + sway * 0.3, -hh); ctx.stroke();
        ctx.strokeStyle = '#6FD8C2'; ctx.lineWidth = 0.09;
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.quadraticCurveTo(bx + sway * 0.14, -hh * 0.6, bx + sway * 0.3, -hh); ctx.stroke();
        const bx2 = bx + sway * 0.3, by2 = -hh;
        const col = k === 1 ? '#FF9ED0' : '#7FF2E6';
        const gl = ctx.createRadialGradient(bx2, by2, 0.05, bx2, by2, 1.0);
        gl.addColorStop(0, k === 1 ? 'rgba(255,158,208,0.7)' : 'rgba(127,242,230,0.7)'); gl.addColorStop(1, 'rgba(127,242,230,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(bx2, by2, 1.0, 0, TAU); ctx.fill();
        ctx.fillStyle = col; contour(ctx, 0.1);
        ctx.beginPath(); ctx.ellipse(bx2, by2, 0.2, 0.28, 0, 0, TAU); ctx.fill(); ctx.stroke();
      }
      break;
    }
    default: {
      // ember glowing coral fan
      for (let k = 0; k < 5; k++) {
        const a = -0.9 + k * 0.45;
        const col = k % 2 ? '#FF7FA8' : '#7FF2E6';
        const gl = ctx.createRadialGradient(0, -1.4, 0.1, 0, -1.4, 1.9);
        gl.addColorStop(0, k % 2 ? 'rgba(255,127,168,0.32)' : 'rgba(127,242,230,0.32)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, -1.4, 1.9, 0, TAU); ctx.fill();
        ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 0.42; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.sin(a) * 0.9, -0.9, Math.sin(a) * 1.55, -1.3 - Math.cos(a) * 0.65); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = 0.22;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.sin(a) * 0.9, -0.9, Math.sin(a) * 1.55, -1.3 - Math.cos(a) * 0.65); ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

/** Overhead arch spanning the road; geom gives projected post bases/tops in stage pixels. */
export function paintOverhead(ctx, kind, g, pal, animT) {
  const lw = clamp(0.62 * g.scale, 5, 34);
  const { lb, rb, lTop, rTop, scale } = g;
  if (kind === 'coralarch') {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const midX = (lTop[0] + rTop[0]) / 2, archY = Math.min(lTop[1], rTop[1]) - scale * 1.9;
    for (const [w, col] of [[lw + 8, PALETTE.ink], [lw, '#F0553D'], [lw * 0.35, '#FF9A82']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(lb[0], lb[1]); ctx.lineTo(lTop[0], lTop[1]); ctx.quadraticCurveTo(midX, archY, rTop[0], rTop[1]); ctx.lineTo(rb[0], rb[1]); ctx.stroke();
    }
    // cream coral spots and hanging sea-grass
    ctx.fillStyle = '#FFF3DC'; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
    for (let k = 0; k < 8; k++) {
      const u = (k + 0.5) / 8;
      const px = lerp(lTop[0], rTop[0], u), py = lerp(lTop[1], rTop[1], u) + Math.sin(u * Math.PI) * (archY - (lTop[1] + rTop[1]) / 2) * 0.55 - scale * 0.2;
      ctx.beginPath(); ctx.arc(px, py, Math.max(3, scale * 0.14), 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = '#2FB98A'; ctx.lineWidth = Math.max(2, scale * 0.1);
    for (let k = 1; k < 5; k++) {
      const u = k / 5, px = lerp(lTop[0], rTop[0], u), py = lerp(lTop[1], rTop[1], u) + Math.sin(u * Math.PI) * (archY - (lTop[1] + rTop[1]) / 2) * 0.7 + scale * 0.35;
      const sw = Math.sin(animT * 2 + k) * scale * 0.12;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + sw, py + scale * 0.5, px + sw * 1.4, py + scale * 0.95); ctx.stroke();
    }
  } else if (kind === 'kelparch') {
    ctx.lineCap = 'round';
    const midX = (lTop[0] + rTop[0]) / 2, archY = Math.min(lTop[1], rTop[1]) - scale * 1.6;
    for (const [w, col] of [[lw + 6, PALETTE.ink], [lw * 0.8, '#2FA862'], [lw * 0.3, '#5FD08E']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(lb[0], lb[1]); ctx.quadraticCurveTo(lTop[0] + (midX - lTop[0]) * 0.2, lTop[1] - scale * 0.6, midX, archY);
      ctx.quadraticCurveTo(rTop[0] + (midX - rTop[0]) * 0.2, rTop[1] - scale * 0.6, rb[0], rb[1]); ctx.stroke();
    }
    for (let k = 1; k < 6; k++) {
      const u = k / 6, px = lerp(lb[0], rb[0], u), py = archY + Math.sin(u * Math.PI) * scale * 0.2 + scale * 0.25;
      const gl = ctx.createRadialGradient(px, py, 1, px, py, scale * 0.55);
      gl.addColorStop(0, 'rgba(255,224,120,0.8)'); gl.addColorStop(1, 'rgba(255,224,120,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(px, py, scale * 0.55, 0, TAU); ctx.fill();
      ctx.fillStyle = '#FFE27A'; ctx.beginPath(); ctx.arc(px, py, Math.max(3, scale * 0.15), 0, TAU); ctx.fill();
    }
  } else {
    ctx.lineCap = 'round';
    const midX = (lTop[0] + rTop[0]) / 2, archY = Math.min(lTop[1], rTop[1]) - scale * 1.8;
    for (const [w, col] of [[lw + 8, PALETTE.ink], [lw, '#4A3E84'], [lw * 0.3, '#7A6ABF']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(lb[0], lb[1]); ctx.lineTo(lTop[0], lTop[1]); ctx.quadraticCurveTo(midX, archY, rTop[0], rTop[1]); ctx.lineTo(rb[0], rb[1]); ctx.stroke();
    }
    for (let k = 0; k < 9; k++) {
      const u = (k + 0.5) / 9, px = lerp(lTop[0], rTop[0], u);
      const py = lerp(lTop[1], rTop[1], u) + Math.sin(u * Math.PI) * (archY - (lTop[1] + rTop[1]) / 2) * 0.55;
      const r = Math.max(3, scale * 0.16) * (0.8 + 0.3 * Math.sin(animT * 3 + k));
      const col = k % 2 ? '#FF7FA8' : '#7FF2E6';
      const gl = ctx.createRadialGradient(px, py, 1, px, py, r * 3.2);
      gl.addColorStop(0, k % 2 ? 'rgba(255,127,168,0.55)' : 'rgba(127,242,230,0.55)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(px, py, r * 3.2, 0, TAU); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
    }
  }
}

/** Signpost announcing a hidden shortcut at its entry, with a pointed arrow and glow. */
export function paintEntrySign(ctx, sx, sy, scale, branch, pal, animT) {
  const px = Math.max(scale, 6);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(px, px);
  const dir = branch.side; // -1 left, +1 right
  const pulse = 0.75 + 0.25 * Math.sin(animT * 4);
  // glow puddle on the shoulder pointing into the gap
  const gl = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 2.2);
  gl.addColorStop(0, `rgba(255, 224, 122, ${0.5 * pulse})`); gl.addColorStop(1, 'rgba(255, 224, 122, 0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(0, 0, 2.2, 0.8, 0, 0, TAU); ctx.fill();
  // driftwood post
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 0.36; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -2.3); ctx.stroke();
  ctx.strokeStyle = '#B9834E'; ctx.lineWidth = 0.2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -2.3); ctx.stroke();
  // arrow board
  ctx.fillStyle = PALETTE.lemon; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 0.16; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.95, -3.15); ctx.lineTo(0.6, -3.15); ctx.lineTo(1.15, -2.62); ctx.lineTo(0.6, -2.1); ctx.lineTo(-0.95, -2.1); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // arrow direction cheat: flip text hint side by side using chess glyph-free ">>>"
  ctx.fillStyle = PALETTE.ink; ctx.font = '900 0.62px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(dir < 0 ? '◀◀' : '▶▶', 0.05, -2.6);
  ctx.restore();
}

/** Hanging kelp curtain across the outer lane at Kelp Curtain, with a glinting gap on the left. */
export function paintKelpCurtain(ctx, g, pal, animT) {
  // g maps lateral fraction v (-1..1) and height h (0..5m) -> screen
  const strands = 7;
  for (let k = 0; k < strands; k++) {
    const v = 0.45 + (k / (strands - 1)) * 0.5; // outer/right side of road, gap on the left
    const sw = Math.sin(animT * 1.8 + k * 0.9) * 0.14;
    const top = g(v, 5.2), bot = g(v + sw * 0.25, 0.4 + (k % 3) * 0.5);
    if (!top || !bot) continue;
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = clamp(g.scale * 0.3, 3, 12); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.quadraticCurveTo((top.x + bot.x) / 2 + sw * 20, (top.y + bot.y) / 2, bot.x, bot.y); ctx.stroke();
    ctx.strokeStyle = k % 2 ? '#2FA862' : '#49C27C'; ctx.lineWidth = clamp(g.scale * 0.18, 2, 7);
    ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.quadraticCurveTo((top.x + bot.x) / 2 + sw * 20, (top.y + bot.y) / 2, bot.x, bot.y); ctx.stroke();
    ctx.fillStyle = '#C9F27A'; ctx.beginPath(); ctx.arc(bot.x, bot.y, clamp(g.scale * 0.13, 2, 6), 0, TAU); ctx.fill();
  }
  // glinting gap markers on the left lane
  const gapA = g(-0.62, 0.05), gapB = g(-0.62, 1.9);
  if (gapA && gapB) {
    const gl = ctx.createLinearGradient(gapA.x, gapA.y, gapB.x, gapB.y);
    gl.addColorStop(0, 'rgba(255, 244, 170, 0.75)'); gl.addColorStop(1, 'rgba(255, 244, 170, 0)');
    ctx.strokeStyle = gl; ctx.lineWidth = clamp(g.scale * 0.34, 3, 14); ctx.lineCap = 'round';
    ctx.setLineDash([clamp(g.scale * 0.5, 4, 18), clamp(g.scale * 0.36, 3, 12)]);
    ctx.beginPath(); ctx.moveTo(gapA.x, gapA.y); ctx.lineTo(gapB.x, gapB.y); ctx.stroke();
    ctx.setLineDash([]);
  }
}
