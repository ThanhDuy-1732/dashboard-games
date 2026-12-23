import { lerp, rgba, TAU, mulberry32, smoothstep } from './util.js';
import { horizonY, projectDir } from './camera.js';
export function stormFlash(t) {
  const per = 4.9, idx = Math.floor(t / per), local = t - idx * per, rand = mulberry32(idx * 977 + 31), at = 0.8 + rand() * 2.6;
  let f = 0;
  if (local > at && local < at + 0.55) { const u = (local - at) / 0.55; f = Math.pow(1 - u, 2.2) * (0.55 + 0.45 * Math.abs(Math.sin(u * 42 + idx))); }
  return { amount: f, seed: idx * 977 + 31, progress: f };
}
export function drawSky(ctx, cam, world, t) {
  const P = world.mission.palette, th = world.theme, hy = horizonY(cam), bottom = hy + 160, s = P.sky;
  let g = ctx.createLinearGradient(0, hy - 560, 0, bottom);
  g.addColorStop(0, s[0]); g.addColorStop(0.36, s[1]); g.addColorStop(0.64, s[2]); g.addColorStop(0.85, s[3]); g.addColorStop(1, s[4]);
  ctx.fillStyle = g; ctx.fillRect(-1200, -900, 3680, bottom + 900);
  if (th === 'aurora') drawStars(ctx, cam, world, t, hy);
  if (th === 'ember') drawStormCeiling(ctx, cam, world, t, hy);
  const hg = ctx.createLinearGradient(0, hy - 210, 0, hy + 260);
  if (th === 'dawn') { hg.addColorStop(0, rgba(P.sunGlow, 0)); hg.addColorStop(0.48, rgba(P.sunGlow, 0.34)); hg.addColorStop(0.74, rgba(P.haze, 0.62)); hg.addColorStop(1, rgba(P.haze, 0)); }
  else if (th === 'ember') { hg.addColorStop(0, rgba(P.sunGlow, 0)); hg.addColorStop(0.46, rgba(P.sunGlow, 0.3)); hg.addColorStop(0.74, rgba(P.haze, 0.56)); hg.addColorStop(1, rgba(P.haze, 0)); }
  else { hg.addColorStop(0, rgba(P.moonGlow, 0)); hg.addColorStop(0.5, rgba(P.haze, 0.3)); hg.addColorStop(0.78, rgba(P.haze, 0.5)); hg.addColorStop(1, rgba(P.haze, 0)); }
  ctx.fillStyle = hg; ctx.fillRect(-1200, hy - 210, 3680, 490);
  const sp = projectDir(cam, world.sun.az, world.sun.el);
  if (sp.ok && sp.x > -500 && sp.x < 1780 && sp.y > -420 && sp.y < hy + 120) {
    if (th === 'aurora') drawMoon(ctx, sp, t, P); else drawSun(ctx, sp, t, P, th);
  }
  if (th === 'dawn') drawCirrus(ctx, cam, t, P);
  if (th === 'ember') drawStormSky(ctx, cam, t, P, hy);
  if (th === 'aurora') drawAurora(ctx, cam, t, P, hy);
}
function rg(ctx, x, y, r, stops) { const g = ctx.createRadialGradient(x, y, r[0], x, y, r[1]); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
function lg(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
function disc(ctx, x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
function drawSun(ctx, sp, t, P, th) {
  const R = 50 * (1 + 0.025 * Math.sin(t * 0.9)), x = sp.x, y = sp.y;
  disc(ctx, x, y, 560, rg(ctx, x, y, [R * 0.4, 560], [[0, rgba(P.sunGlow, th === 'ember' ? 0.5 : 0.62)], [0.28, rgba(P.sunGlow, 0.26)], [0.62, rgba(P.sunGlow, 0.09)], [1, rgba(P.sunGlow, 0)]]));
  disc(ctx, x, y, 190, rg(ctx, x, y, [R * 0.7, 190], [[0, rgba('#fff2cf', 0.55)], [0.4, rgba('#ffe1a0', 0.34)], [1, rgba('#ffc477', 0)]]));
  const dg = ctx.createRadialGradient(x - R * 0.25, y - R * 0.25, R * 0.1, x, y, R * 1.05);
  dg.addColorStop(0, '#fffdf2'); dg.addColorStop(0.55, '#fff3c9'); dg.addColorStop(0.86, '#ffdc8e'); dg.addColorStop(1, '#ffc46c');
  disc(ctx, x, y, R, dg);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, R - 0.5, 0, TAU); ctx.clip();
  ctx.fillStyle = th === 'ember' ? 'rgba(176,84,84,0.5)' : 'rgba(206,120,116,0.44)';
  ctx.beginPath(); ctx.ellipse(x - R * 0.04, y + R * 0.3, R * 1.05, R * 0.1, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + R * 0.1, y + R * 0.56, R * 1.1, R * 0.13, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,220,0.5)';
  ctx.beginPath(); ctx.ellipse(x, y - R * 0.25, R * 0.7, R * 0.34, 0, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,238,200,0.35)';
  for (const [ox, oy, rr] of [[-R * 2.6, R * 1.4, 5], [R * 2.9, R * 1.9, 7], [-R * 4.2, R * 2.6, 3.5]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, rr, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawMoon(ctx, sp, t, P) {
  const R = 44, x = sp.x, y = sp.y;
  disc(ctx, x, y, 430, rg(ctx, x, y, [R * 0.5, 430], [[0, rgba(P.moonGlow, 0.42)], [0.3, rgba(P.moonGlow, 0.17)], [0.65, rgba(P.moonGlow, 0.05)], [1, rgba(P.moonGlow, 0)]]));
  for (const [rr, a] of [[R + 26, 0.14], [R + 12, 0.24], [R + 4, 0.4]]) { ctx.strokeStyle = rgba(P.moonGlow, a); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, rr + Math.sin(t * 0.7) * 1.2, 0, TAU); ctx.stroke(); }
  const dg = ctx.createRadialGradient(x - R * 0.32, y - R * 0.34, R * 0.15, x, y, R);
  dg.addColorStop(0, '#ffffff'); dg.addColorStop(0.55, '#edf4ff'); dg.addColorStop(0.85, '#c9dcf5'); dg.addColorStop(1, '#a9c3e8');
  disc(ctx, x, y, R, dg);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, R - 1, 0, TAU); ctx.clip();
  ctx.fillStyle = 'rgba(126,158,205,0.28)';
  for (const [ox, oy, rr] of [[-14, -10, 12], [12, 8, 15], [-4, 20, 8], [18, -18, 7], [-22, 12, 6], [4, -24, 5]]) { ctx.beginPath(); ctx.ellipse(x + ox, y + oy, rr, rr * 0.82, 0.3, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(x - R * 0.3, y - R * 0.36, R * 0.55, R * 0.36, -0.5, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawStars(ctx, cam, world, t, hy) {
  for (const st of world.stars) {
    const p = projectDir(cam, st.az, st.el);
    if (!p.ok || p.x < -40 || p.x > 1320 || p.y < -40 || p.y > hy + 4) continue;
    const fade = smoothstep(hy + 4, hy - 70, p.y), twinkle = 0.72 + 0.28 * Math.sin(t * (1.1 + st.mag * 2.2) + st.phase), a = (0.24 + 0.76 * st.mag) * fade * twinkle;
    if (a <= 0.04) continue;
    ctx.fillStyle = `rgba(226,240,255,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 0.65 + st.mag * 1.9, 0, TAU); ctx.fill();
    if (st.mag > 0.8) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(190,226,255,${(a * 0.55).toFixed(3)})`; ctx.lineWidth = 1;
      const L = 5 + st.mag * 5;
      ctx.beginPath(); ctx.moveTo(p.x - L, p.y); ctx.lineTo(p.x + L, p.y); ctx.moveTo(p.x, p.y - L); ctx.lineTo(p.x, p.y + L); ctx.stroke();
      ctx.restore();
    }
  }
}
const RIBBONS = [
  { az: -16, w: 150, el: 8, h: 22, phase: 0.0, speed: 0.21, c1: 0, c2: 1, alpha: 1.0 },
  { az: 32, w: 112, el: 12, h: 24, phase: 1.9, speed: 0.17, c1: 1, c2: 3, alpha: 0.82 },
  { az: -64, w: 92, el: 13, h: 20, phase: 3.4, speed: 0.24, c1: 0, c2: 2, alpha: 0.62 },
  { az: 78, w: 90, el: 9, h: 18, phase: 5.1, speed: 0.22, c1: 0, c2: 1, alpha: 0.68 },
  { az: -2, w: 104, el: 22, h: 20, phase: 4.6, speed: 0.19, c1: 2, c2: 3, alpha: 0.5 },
];
function drawAurora(ctx, cam, t, P, hy) {
  const colors = P.aurora, N = 54;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const rb of RIBBONS) {
    const bot = [], topP = [];
    let any = false;
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1, az = rb.az + (u * rb.w) / 2;
      const wave = 3.2 * Math.sin(u * 3.2 + rb.phase + t * rb.speed) + 1.7 * Math.sin(u * 6.6 - t * rb.speed * 0.7 + rb.phase * 2), elB = rb.el + wave;
      const sway = (0.55 + 0.45 * Math.sin(u * 2.4 + rb.phase * 1.3 + t * 0.1)) * Math.pow(Math.sin(Math.PI * (i / N)), 0.5), elT = elB + rb.h * sway;
      const pb = projectDir(cam, az, elB), pt = projectDir(cam, az, elT);
      if (!pb.ok || !pt.ok || pb.x < -260 || pb.x > 1540) { bot.push(null); topP.push(null); continue; }
      any = true; bot.push({ x: pb.x, y: Math.min(pb.y, hy + 30) }); topP.push({ x: pt.x, y: pt.y });
    }
    if (!any) continue;
    let run = -1;
    for (let i = 0; i <= N + 1; i++) {
      const good = i <= N && bot[i] && topP[i];
      if (good && run < 0) run = i;
      if (!good && run >= 0) {
        const end = i - 1;
        if (end > run + 1) {
          const midB = bot[(run + end) >> 1], midT = topP[(run + end) >> 1];
          ctx.fillStyle = lg(ctx, midT.x, midT.y, midB.x, midB.y, [[0, rgba(colors[rb.c1], 0)], [0.36, rgba(colors[rb.c1], 0.16 * rb.alpha)], [0.74, rgba(colors[rb.c2], 0.44 * rb.alpha)], [1, rgba(colors[rb.c1], 0.66 * rb.alpha)]]);
          ctx.beginPath(); ctx.moveTo(topP[run].x, topP[run].y);
          for (let j = run + 1; j <= end; j++) ctx.lineTo(topP[j].x, topP[j].y);
          for (let j = end; j >= run; j--) ctx.lineTo(bot[j].x, bot[j].y);
          ctx.closePath(); ctx.fill();
          ctx.lineWidth = 1.35;
          for (let j = run + 2; j <= end - 2; j += 2) {
            ctx.strokeStyle = rgba(colors[rb.c2], (0.1 + 0.16 * (0.5 + 0.5 * Math.sin(j * 1.9 + t * 0.5 + rb.phase))) * rb.alpha);
            ctx.beginPath(); ctx.moveTo(bot[j].x, bot[j].y - 2); ctx.lineTo(lerp(bot[j].x, topP[j].x, 0.7), lerp(bot[j].y, topP[j].y, 0.7)); ctx.stroke();
          }
          ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.strokeStyle = rgba(colors[rb.c1], 0.22 * rb.alpha); ctx.lineWidth = 7;
          ctx.beginPath(); ctx.moveTo(bot[run].x, bot[run].y);
          for (let j = run + 1; j <= end; j++) ctx.lineTo(bot[j].x, bot[j].y);
          ctx.stroke();
          ctx.strokeStyle = rgba('#d6ffe8', 0.58 * rb.alpha); ctx.lineWidth = 2.2; ctx.stroke();
        }
        run = -1;
      }
    }
  }
  ctx.restore();
}
function drawCirrus(ctx, cam, t, P) {
  const wisps = [
    { az: -52, el: 21, w: 360, h: 26, a: 0.4, col: '#ffd9b0' }, { az: 40, el: 26, w: 430, h: 30, a: 0.34, col: '#ffc9a2' },
    { az: 8, el: 15, w: 300, h: 18, a: 0.36, col: '#ffe2bd' }, { az: -24, el: 36, w: 470, h: 24, a: 0.22, col: '#e0b6c8' },
    { az: 74, el: 18, w: 300, h: 20, a: 0.3, col: '#ffd2a8' },
  ];
  ctx.save();
  for (const w of wisps) {
    const p = projectDir(cam, w.az, w.el);
    if (!p.ok || p.x < -520 || p.x > 1800) continue;
    ctx.fillStyle = rg(ctx, p.x, p.y, [2, w.w * 0.55], [[0, rgba(w.col, w.a * 0.8)], [0.55, rgba(w.col, w.a * 0.32)], [1, rgba(w.col, 0)]]);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, w.h / w.w); ctx.beginPath(); ctx.arc(0, 0, w.w * 0.62, 0, TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = rgba(w.col, w.a * 0.5); ctx.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(p.x - w.w * 0.4 + i * 12, p.y + i * 4 + Math.sin(t * 0.2 + i) * 2);
      ctx.quadraticCurveTo(p.x, p.y + i * 6 - 8, p.x + w.w * 0.42, p.y + i * 5 + 6); ctx.stroke();
    }
  }
  ctx.restore();
  void P;
}
function drawStormCeiling(ctx, cam, world, t, hy) {
  ctx.fillStyle = lg(ctx, 0, hy - 520, 0, hy - 60, [[0, 'rgba(28,20,46,0.86)'], [0.45, 'rgba(52,34,66,0.52)'], [1, 'rgba(70,44,74,0)']]);
  ctx.fillRect(-1200, hy - 900, 3680, 860);
  const rr = mulberry32(91);
  for (let i = 0; i < 6; i++) {
    const az = 160 + i * 16 + rr() * 8, p = projectDir(cam, az, 2.2);
    if (!p.ok || p.x < -200 || p.x > 1480) continue;
    const w = 70 + rr() * 90, hgt = 90 + rr() * 50;
    ctx.fillStyle = lg(ctx, p.x, p.y, p.x, p.y + hgt, [[0, 'rgba(86,60,92,0.45)'], [1, 'rgba(86,60,92,0)']]);
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.4, p.y); ctx.lineTo(p.x + w * 0.4, p.y); ctx.lineTo(p.x + w * 0.75, p.y + hgt); ctx.lineTo(p.x - w * 0.75, p.y + hgt); ctx.closePath(); ctx.fill();
  }
  void world; void t;
}
function drawStormSky(ctx, cam, t, P, hy) {
  const flash = stormFlash(t), p = projectDir(cam, 214, 4);
  if (p.ok) disc(ctx, p.x, p.y, 420, rg(ctx, p.x, p.y, [10, 420], [[0, 'rgba(255,170,96,0.42)'], [0.5, 'rgba(255,130,80,0.16)'], [1, 'rgba(255,130,80,0)']]));
  if (flash.amount > 0.01) {
    const rand = mulberry32(flash.seed), baseAz = 170 + rand() * 70, bp = projectDir(cam, baseAz, 27), ep = projectDir(cam, baseAz + (rand() - 0.5) * 12, 1.5);
    if (bp.ok && ep.ok) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const pts = [], steps = 9;
      for (let i = 0; i <= steps; i++) { const u = i / steps, j = i === 0 || i === steps ? 0 : (rand() - 0.5) * 46; pts.push([lerp(bp.x, ep.x, u) + j, lerp(bp.y, ep.y, u)]); }
      for (const [lw, col, a] of [[12, '#b9a6ff', 0.22], [5, '#e6dcff', 0.55], [2, '#ffffff', 0.95]]) {
        ctx.strokeStyle = col; ctx.globalAlpha = a * flash.amount; ctx.lineWidth = lw; ctx.lineJoin = 'round';
        ctx.beginPath(); pts.forEach((q, i) => (i === 0 ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1]))); ctx.stroke();
      }
      ctx.globalAlpha = 0.6 * flash.amount; ctx.strokeStyle = '#e6dcff'; ctx.lineWidth = 2;
      const b0 = pts[4];
      ctx.beginPath(); ctx.moveTo(b0[0], b0[1]); ctx.lineTo(b0[0] + 52, b0[1] + 46); ctx.lineTo(b0[0] + 30, b0[1] + 92); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = `rgba(214,196,255,${(flash.amount * 0.24).toFixed(3)})`;
      ctx.fillRect(-900, -900, 3080, hy + 900);
      ctx.restore();
    }
  }
  void P;
}
