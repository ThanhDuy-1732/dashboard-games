// Painted screen-space backdrops for the three routes: Marmalade Shallows (turquoise day with
// sun, clouds, green headland and tide pools), Kelp Cathedral (jade canopy with god-rays and
// giant kelp silhouettes) and Ember Tide (violet dusk with a huge peach sun and glowing sea).
import { STAGE, PALETTE } from './config.js';
import { TAU } from './util.js';

const W = STAGE.W, H = STAGE.H, HZ = STAGE.HORIZON;

function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, W, y1 - y0);
}

function cloud(ctx, x, y, s, color, shade) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(10, 16, 78, 26, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = color;
  for (const [cx, cy, r] of [[-42, 6, 26], [-12, -8, 34], [24, -2, 30], [52, 8, 22], [4, 12, 30]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  }
  ctx.beginPath(); ctx.ellipse(0, 16, 74, 20, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

export function paintShallowsSky(ctx, pal, t) {
  vgrad(ctx, 0, HZ + 20, [[0, pal.skyTop], [0.58, pal.skyMid], [1, pal.skyLow]]);
  // sun with soft rings, upper-left
  const sx = 190, sy = 108;
  ctx.fillStyle = 'rgba(255, 246, 200, 0.22)'; ctx.beginPath(); ctx.arc(sx, sy, 132, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255, 246, 200, 0.32)'; ctx.beginPath(); ctx.arc(sx, sy, 92, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sx, sy, 56, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(sx, sy, 64, 0, TAU); ctx.stroke();
  // clouds drifting slowly
  const drift = (t * 7) % 1500;
  cloud(ctx, 420 - drift * 0.25, 92, 0.95, '#FFFFFF', '#D6F1F2');
  cloud(ctx, 840 - drift * 0.18, 62, 1.15, '#FFFFFF', '#D6F1F2');
  cloud(ctx, 1160 - drift * 0.3, 122, 0.8, '#FFF9EA', '#E3EEF0');
  cloud(ctx, 640 + (1200 - drift) * 0.0, 150, 0.62, '#FFFDF4', '#DDEFF0');
  // distant headland layers
  ctx.fillStyle = '#5FC7A6';
  ctx.beginPath(); ctx.moveTo(0, HZ + 6);
  ctx.quadraticCurveTo(120, HZ - 46, 260, HZ - 12); ctx.quadraticCurveTo(360, HZ - 38, 470, HZ + 4);
  ctx.lineTo(470, HZ + 20); ctx.lineTo(0, HZ + 20); ctx.fill();
  ctx.fillStyle = '#3CA98F';
  ctx.beginPath(); ctx.moveTo(880, HZ + 8);
  ctx.quadraticCurveTo(990, HZ - 54, 1110, HZ - 20); ctx.quadraticCurveTo(1210, HZ - 44, 1280, HZ - 6);
  ctx.lineTo(1280, HZ + 22); ctx.lineTo(880, HZ + 22); ctx.fill();
  // sea band
  vgrad(ctx, HZ - 2, HZ + 86, [[0, pal.seaBand], [0.35, pal.seaFar], [1, pal.seaNear]]);
  ctx.strokeStyle = 'rgba(255, 246, 220, 0.65)'; ctx.lineWidth = 4;
  for (let i = 0; i < 5; i++) {
    const yy = HZ + 12 + i * 13;
    ctx.beginPath();
    for (let x = -20 + (i % 2) * 40; x < W + 40; x += 160) {
      ctx.moveTo(x + ((t * 14 + i * 23) % 40), yy);
      ctx.quadraticCurveTo(x + 28, yy - 5, x + 62, yy);
    }
    ctx.globalAlpha = 0.75 - i * 0.11; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // sand ground base below the sea
  vgrad(ctx, HZ + 62, H, [[0, pal.ground1], [1, pal.ground2]]);
}

export function paintKelpSky(ctx, pal, t) {
  vgrad(ctx, 0, HZ + 24, [[0, pal.skyTop], [0.55, pal.skyMid], [1, pal.skyLow]]);
  // glow sun through canopy
  const sx = 840, sy = 132;
  ctx.fillStyle = 'rgba(200, 250, 190, 0.2)'; ctx.beginPath(); ctx.arc(sx, sy, 170, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(241, 255, 214, 0.42)'; ctx.beginPath(); ctx.arc(sx, sy, 108, 0, TAU); ctx.fill();
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sx, sy, 58, 0, TAU); ctx.fill();
  // giant distant kelp columns framing the view
  const cols = [[70, 1.15, 0.3], [200, 0.85, 1.4], [1110, 1.0, 2.2], [1225, 1.3, 0.8], [980, 0.6, 2.9]];
  for (const [cx, sc, ph] of cols) {
    const sway = Math.sin(t * 0.8 + ph) * 14 * sc;
    ctx.strokeStyle = '#0D4A42'; ctx.lineWidth = 30 * sc; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, H - 20);
    ctx.bezierCurveTo(cx + sway, 520, cx - sway * 1.4, 320, cx + sway * 0.6, 150 - 60 * sc);
    ctx.stroke();
    ctx.strokeStyle = '#1C6E5C'; ctx.lineWidth = 14 * sc;
    ctx.beginPath(); ctx.moveTo(cx, H - 20);
    ctx.bezierCurveTo(cx + sway, 520, cx - sway * 1.4, 320, cx + sway * 0.6, 150 - 60 * sc);
    ctx.stroke();
    ctx.fillStyle = '#1A6A5A';
    for (let k = 0; k < 4; k++) {
      const yy = 190 + k * 78 * sc + (ph * 30) % 40;
      ctx.beginPath();
      ctx.ellipse(cx + (k % 2 ? 38 : -38) * sc + sway * 0.5, yy, 44 * sc, 14 * sc, k % 2 ? 0.5 : -0.5, 0, TAU);
      ctx.fill();
    }
  }
  // god-rays slanting down from upper-left canopy
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const x0 = 120 + i * 170 + Math.sin(t * 0.5 + i) * 16;
    const w0 = 46 + (i % 3) * 22;
    const a = 0.1 + 0.05 * Math.sin(t * 0.9 + i * 1.7);
    const g = ctx.createLinearGradient(x0, 0, x0 + 240, HZ + 160);
    g.addColorStop(0, `rgba(225, 255, 190, ${a + 0.12})`);
    g.addColorStop(1, 'rgba(225, 255, 190, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, -10); ctx.lineTo(x0 + w0, -10); ctx.lineTo(x0 + w0 + 300, HZ + 170); ctx.lineTo(x0 + 240, HZ + 170);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // canopy leaves along the top edge
  ctx.fillStyle = '#0B3E3A';
  for (let i = 0; i < 14; i++) {
    const x = i * 100 + 20, yy = 18 + (i % 3) * 14;
    ctx.beginPath(); ctx.ellipse(x, yy, 74, 26, (i % 2 ? 0.25 : -0.2), 0, TAU); ctx.fill();
  }
  // mossy water band + ground base
  vgrad(ctx, HZ - 4, HZ + 70, [[0, '#7FD08E'], [0.45, pal.seaFar], [1, pal.seaNear]]);
  ctx.fillStyle = 'rgba(230,255,205,0.45)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.ellipse(160 + i * 300 + Math.sin(t + i) * 20, HZ + 22 + (i % 2) * 18, 90, 8, 0, 0, TAU); ctx.fill();
  }
  vgrad(ctx, HZ + 48, H, [[0, pal.ground1], [1, pal.ground2]]);
}

export function paintEmberSky(ctx, pal, t) {
  vgrad(ctx, 0, HZ + 26, [[0, pal.skyTop], [0.42, pal.skyMid], [0.78, '#D96A8E'], [1, pal.skyLow]]);
  // stars / plankton specks high in the violet
  ctx.fillStyle = '#FFE9F2';
  for (let i = 0; i < 46; i++) {
    const x = (i * 197 + 53) % W, y = (i * 83 + 17) % 150;
    const tw = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.6 + i * 1.3));
    ctx.globalAlpha = tw * (1 - y / 190);
    ctx.beginPath(); ctx.arc(x, y, i % 5 === 0 ? 3 : 2, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // huge peach sun sitting on the horizon
  const sx = 880, sy = HZ - 34;
  ctx.fillStyle = 'rgba(255, 150, 110, 0.25)'; ctx.beginPath(); ctx.arc(sx, sy, 190, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255, 190, 130, 0.38)'; ctx.beginPath(); ctx.arc(sx, sy, 140, 0, TAU); ctx.fill();
  const sunG = ctx.createLinearGradient(0, sy - 104, 0, sy + 104);
  sunG.addColorStop(0, '#FFE7B8'); sunG.addColorStop(0.55, '#FFB677'); sunG.addColorStop(1, '#FF7E86');
  ctx.fillStyle = sunG; ctx.beginPath(); ctx.arc(sx, sy, 102, 0, TAU); ctx.fill();
  // retro cloud bars across the sun
  ctx.fillStyle = 'rgba(122, 61, 134, 0.55)';
  ctx.fillRect(sx - 112, sy + 18, 224, 9); ctx.fillRect(sx - 112, sy + 44, 224, 13); ctx.fillRect(sx - 112, sy + 74, 224, 18);
  // drifting dusk clouds
  const drift = (t * 9) % 1600;
  ctx.globalAlpha = 0.85;
  cloud(ctx, 260 + drift * 0.12 - 80, 110, 1.05, '#B36AA8', '#8E4E96');
  cloud(ctx, 610 - drift * 0.1, 76, 0.8, '#D88AB0', '#A25C9C');
  cloud(ctx, 1180 - drift * 0.16, 132, 0.92, '#C97AA8', '#96529A');
  ctx.globalAlpha = 1;
  // dark rock stacks on the horizon
  ctx.fillStyle = '#2A2158';
  for (const [bx, bw, bh] of [[70, 150, 58], [520, 110, 40], [1090, 190, 70], [1240, 90, 46]]) {
    ctx.beginPath(); ctx.moveTo(bx - bw / 2, HZ + 8);
    ctx.quadraticCurveTo(bx - bw * 0.22, HZ - bh, bx, HZ - bh * 0.9);
    ctx.quadraticCurveTo(bx + bw * 0.26, HZ - bh * 0.5, bx + bw / 2, HZ + 8);
    ctx.closePath(); ctx.fill();
  }
  // glowing sea band
  vgrad(ctx, HZ - 2, HZ + 92, [[0, '#FF9A8C'], [0.3, pal.seaFar], [0.7, pal.seaNear], [1, '#232058']]);
  // sun reflection column
  ctx.fillStyle = 'rgba(255, 214, 150, 0.5)';
  for (let i = 0; i < 7; i++) {
    const ww = 118 - i * 12 + Math.sin(t * 2 + i) * 12;
    ctx.beginPath(); ctx.ellipse(sx, HZ + 8 + i * 12, ww, 5, 0, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 127, 168, 0.5)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.ellipse(120 + i * 190 + Math.sin(t + i) * 16, HZ + 30 + (i % 3) * 16, 60, 5, 0, 0, TAU); ctx.fill();
  }
  vgrad(ctx, HZ + 64, H, [[0, pal.ground1], [1, pal.ground2]]);
}

export function paintBackdrop(ctx, theme, pal, t) {
  if (theme === 'kelp') paintKelpSky(ctx, pal, t);
  else if (theme === 'ember') paintEmberSky(ctx, pal, t);
  else paintShallowsSky(ctx, pal, t);
}

/** Small painted route thumbnail used on the title cards (sky + a stylised winding track ribbon). */
export function paintRouteThumb(ctx, route, x, y, w, h, t = 0) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.translate(x, y);
  const pal = route.palette;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (route.theme === 'day') { g.addColorStop(0, pal.skyTop); g.addColorStop(0.55, pal.skyMid); g.addColorStop(1, pal.ground1); }
  else if (route.theme === 'kelp') { g.addColorStop(0, pal.skyTop); g.addColorStop(0.5, pal.skyMid); g.addColorStop(1, pal.ground1); }
  else { g.addColorStop(0, pal.skyTop); g.addColorStop(0.55, pal.skyMid); g.addColorStop(0.7, pal.skyLow); g.addColorStop(1, pal.ground1); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (route.theme === 'day') {
    ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(w * 0.2, h * 0.24, h * 0.14, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.pool; ctx.beginPath(); ctx.ellipse(w * 0.8, h * 0.82, w * 0.28, h * 0.16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.coral; ctx.beginPath(); ctx.moveTo(w * 0.05, h * 0.62); ctx.quadraticCurveTo(w * 0.12, h * 0.35, w * 0.2, h * 0.64); ctx.lineTo(w * 0.05, h * 0.66); ctx.fill();
  } else if (route.theme === 'kelp') {
    ctx.strokeStyle = '#0D4A42'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (const k of [0.12, 0.3, 0.86]) { ctx.beginPath(); ctx.moveTo(w * k, h + 2); ctx.quadraticCurveTo(w * (k + 0.05), h * 0.5, w * (k - 0.03), h * 0.08); ctx.stroke(); }
    ctx.fillStyle = 'rgba(220,255,190,0.35)';
    ctx.beginPath(); ctx.moveTo(w * 0.45, 0); ctx.lineTo(w * 0.6, 0); ctx.lineTo(w * 0.78, h); ctx.lineTo(w * 0.55, h); ctx.fill();
  } else {
    ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(w * 0.72, h * 0.5, h * 0.25, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2A2158'; ctx.beginPath(); ctx.moveTo(0, h * 0.6); ctx.quadraticCurveTo(w * 0.14, h * 0.22, w * 0.26, h * 0.6); ctx.fill();
    ctx.fillStyle = pal.pool; ctx.beginPath(); ctx.ellipse(w * 0.24, h * 0.84, w * 0.24, h * 0.1, 0, 0, TAU); ctx.fill();
  }
  // winding track ribbon with curbs
  const pts = [[-0.05, 0.9], [0.2, 0.72], [0.48, 0.78], [0.64, 0.56], [0.46, 0.38], [0.2, 0.46], [0.1, 0.28], [0.34, 0.14]];
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = h * 0.2; ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px * w, py * h) : ctx.moveTo(px * w, py * h))); ctx.stroke();
  ctx.strokeStyle = pal.curbA; ctx.lineWidth = h * 0.145; ctx.stroke();
  ctx.strokeStyle = pal.road; ctx.lineWidth = h * 0.1; ctx.stroke();
  ctx.setLineDash([h * 0.05, h * 0.06]); ctx.strokeStyle = pal.lane; ctx.lineWidth = Math.max(2, h * 0.022); ctx.stroke();
  ctx.setLineDash([]);
  const tt = (t * 0.35) % 1;
  const ix = Math.min(pts.length - 1, Math.floor(tt * (pts.length - 1)));
  const fx2 = pts[ix][0] + (pts[Math.min(pts.length - 1, ix + 1)][0] - pts[ix][0]) * (tt * (pts.length - 1) - ix);
  const fy2 = pts[ix][1] + (pts[Math.min(pts.length - 1, ix + 1)][1] - pts[ix][1]) * (tt * (pts.length - 1) - ix);
  ctx.fillStyle = PALETTE.coral; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(fx2 * w, fy2 * h, h * 0.085, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.restore();
}
