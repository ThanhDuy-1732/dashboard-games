import { clamp, lerp, rgba, mixHex, TAU, DEG } from './util.js';
import { project } from './camera.js';
export function drawRing(ctx, ring, cam, world, f, t) {
  const idx = ring.i;
  const active = idx === f.activeRing;
  const ahead = idx - f.activeRing;
  if (ahead < 0 || ahead > 2) return;
  const R = ring.r;
  const rx = Math.cos(ring.hdg);
  const rz = -Math.sin(ring.hdg);
  const N = 36;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const ca = Math.cos(a) * R;
    const sa = Math.sin(a) * R;
    const p = project(cam, ring.x + rx * ca, ring.y + sa, ring.z + rz * ca);
    if (!p.ok) return;
    pts.push(p);
  }
  const mid = project(cam, ring.x, ring.y, ring.z);
  if (!mid.ok) return;
  if (mid.x < -400 || mid.x > 1680 || mid.y < -400) return;
  const s = mid.s;
  if (s * R * 2 < 5) return;
  const C = world.mission.ringColors;
  const alpha = active ? 1 : ahead === 1 ? 0.62 : 0.36;
  const tube = (active ? 2.5 : 1.9) * s;
  const pulse = 0.86 + 0.14 * Math.sin(t * 3.1 + idx);
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < N; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  };
  ctx.save();
  if (active) {
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(mid.x, mid.y, R * s * 0.2, mid.x, mid.y, R * s * 1.9);
    halo.addColorStop(0, rgba(C.glow, 0.14));
    halo.addColorStop(0.55, rgba(C.glow, 0.08));
    halo.addColorStop(1, rgba(C.glow, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mid.x, mid.y, R * s * 1.9, 0, TAU);
    ctx.fill();
  }
  trace();
  ctx.fillStyle = rgba(C.glow, (active ? 0.09 : 0.04) * pulse * alpha);
  ctx.fill();
  ctx.lineJoin = 'round';
  trace();
  ctx.strokeStyle = rgba(C.glow, 0.16 * alpha);
  ctx.lineWidth = tube * 3.6;
  ctx.stroke();
  trace();
  ctx.strokeStyle = rgba(C.glow, 0.34 * alpha);
  ctx.lineWidth = tube * 2.1;
  ctx.stroke();
  trace();
  ctx.strokeStyle = rgba(C.main, 0.95 * alpha);
  ctx.lineWidth = tube * 1.1;
  ctx.stroke();
  trace();
  ctx.strokeStyle = rgba(C.hi, 0.95 * alpha);
  ctx.lineWidth = Math.max(1, tube * 0.4);
  ctx.stroke();
  trace();
  ctx.setLineDash([tube * 1.3, tube * 3.8]);
  ctx.lineDashOffset = -t * 46 * s;
  ctx.strokeStyle = rgba('#ffffff', 0.85 * alpha);
  ctx.lineWidth = Math.max(1, tube * 0.52);
  ctx.stroke();
  ctx.setLineDash([]);
  if (active) {
    ctx.globalCompositeOperation = 'lighter';
    const tw = 0.6 + 0.4 * Math.sin(t * 4.2);
    const rr = Math.max(3, R * s * 0.16 * tw);
    ctx.fillStyle = rgba(C.hi, 0.85);
    ctx.beginPath();
    ctx.moveTo(mid.x, mid.y - rr);
    ctx.lineTo(mid.x + rr * 0.32, mid.y - rr * 0.32);
    ctx.lineTo(mid.x + rr, mid.y);
    ctx.lineTo(mid.x + rr * 0.32, mid.y + rr * 0.32);
    ctx.lineTo(mid.x, mid.y + rr);
    ctx.lineTo(mid.x - rr * 0.32, mid.y + rr * 0.32);
    ctx.lineTo(mid.x - rr, mid.y);
    ctx.lineTo(mid.x - rr * 0.32, mid.y - rr * 0.32);
    ctx.closePath();
    ctx.fill();
    for (let k = 0; k < 3; k++) {
      const a = t * 1.7 + k * (TAU / 3);
      const sr = R * 1.18;
      const sp = project(cam, ring.x + rx * Math.cos(a) * sr, ring.y + Math.sin(a) * sr, ring.z + rz * Math.cos(a) * sr);
      if (!sp.ok) continue;
      ctx.fillStyle = rgba(C.hi, 0.85);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, Math.max(1.6, 0.75 * sp.s), 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(C.glow, 0.28);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, Math.max(4, 2.1 * sp.s), 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
export function drawPassRipple(ctx, cam, flash, world) {
  if (!flash) return;
  const u = clamp(flash.t / 1.0, 0, 1);
  const p = project(cam, flash.x, flash.y, flash.z);
  if (!p.ok) return;
  const C = world.mission.ringColors;
  const rad = (flash.r || 27) * (1.05 + u * 2.3) * p.s;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [k, a] of [[1, 0.55], [1.32, 0.28]]) {
    ctx.strokeStyle = rgba(C.hi, a * (1 - u) * (1 - u));
    ctx.lineWidth = Math.max(1.5, p.s * 2.2 * (1 - u));
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad * k, 0, TAU);
    ctx.stroke();
  }
  if (flash.perfect) {
    const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, rad * 1.2);
    glow.addColorStop(0, rgba(C.hi, 0.45 * (1 - u)));
    glow.addColorStop(1, rgba(C.hi, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad * 1.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
export function drawRunway(ctx, rw, cam, world, f, t) {
  const P = world.mission.palette;
  const th = world.theme;
  const dirX = rw.dirX;
  const dirZ = rw.dirZ;
  const rX = rw.rightX;
  const rZ = rw.rightZ;
  const L = rw.length;
  const W = rw.width;
  const pT = project(cam, rw.x, 0, rw.z);
  const pM = project(cam, rw.x + dirX * L * 0.5, 0, rw.z + dirZ * L * 0.5);
  const pE = project(cam, rw.x + dirX * L, 0, rw.z + dirZ * L);
  if (!pT.ok && !pM.ok && !pE.ok) return;
  const far = Math.max(pT.ok ? pT.d : 0, pM.ok ? pM.d : 0, pE.ok ? pE.d : 0);
  if (far > 6500) return;
  const P3 = (along, across, y = 0) => project(cam, rw.x + dirX * along + rX * across, y, rw.z + dirZ * along + rZ * across);
  const quad = (a0, a1, c0, c1, fill, y = 0.03) => {
    const q = [P3(a0, c0, y), P3(a1, c0, y), P3(a1, c1, y), P3(a0, c1, y)];
    if (q.some((p) => !p.ok)) return false;
    ctx.beginPath();
    ctx.moveTo(q[0].x, q[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(q[i].x, q[i].y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    return true;
  };
  const fogF = clamp(1 - Math.exp(-far / 4200), 0, 0.6);
  const mixP = (hex) => mixHex(hex, P.haze, fogF * 0.7);
  const apronCol = th === 'aurora' ? '#cfe4f6' : th === 'ember' ? '#c06246' : '#8fb05e';
  const apronEdge = th === 'aurora' ? '#eef8ff' : th === 'ember' ? '#e08a62' : '#b8d27e';
  const margin = th === 'aurora' ? 40 : 56;
  quad(-70, L + 90, -(W / 2 + margin), W / 2 + margin, mixP(apronCol), 0.01);
  for (const sgn of [-1, 1]) {
    quad(-70, L + 90, sgn * (W / 2 + margin) - 5, sgn * (W / 2 + margin) + 5, rgba(mixP(apronEdge), 0.8), 0.015);
  }
  for (let i = 0; i < 9; i++) {
    const a0 = -40 + i * (L + 100) / 9;
    quad(a0, a0 + 26, -(W / 2 + margin - 4), -(W / 2 + 6), rgba(th === 'aurora' ? '#ffffff' : '#ffffff', 0.07), 0.018);
    quad(a0 + 10, a0 + 36, W / 2 + 6, W / 2 + margin - 4, rgba('#000000', 0.06), 0.018);
  }
  const surf = th === 'aurora' ? '#1f3d60' : th === 'ember' ? '#40394a' : '#3c4250';
  quad(0, L, -W / 2, W / 2, mixP(surf), 0.04);
  quad(0, L, -W * 0.12, W * 0.12, rgba('#ffffff', 0.05), 0.045);
  quad(0, L, -W / 2 - 1.6, -W / 2, rgba('#ffffff', 0.22), 0.045);
  quad(0, L, W / 2, W / 2 + 1.6, rgba('#ffffff', 0.22), 0.045);
  const keyCol = rgba(th === 'aurora' ? '#e6f6ff' : '#f6ecd8', 0.92);
  const nKeys = 8;
  const keySpan = W - 5;
  const kw = keySpan / (nKeys * 1.62);
  for (let i = 0; i < nKeys; i++) {
    const c = -keySpan / 2 + (i + 0.5) * (keySpan / nKeys);
    quad(7, 19, c - kw / 2, c + kw / 2, keyCol, 0.06);
  }
  for (let a = 32; a < L - 34; a += 46) {
    quad(a, a + 22, -0.55, 0.55, rgba(th === 'aurora' ? '#e6f6ff' : '#f6ecd8', 0.85), 0.06);
  }
  const aimA = L * 0.3;
  for (const sgn of [-1, 1]) {
    quad(aimA, aimA + 44, sgn * 3.4, sgn * 6.8, rgba('#f6ecd8', 0.85), 0.06);
    quad(aimA + 56, aimA + 100, sgn * 3.4, sgn * 6.8, rgba('#f6ecd8', 0.85), 0.06);
  }
  for (const a of [L * 0.14, L * 0.86]) {
    for (const sgn of [-1, 1]) quad(a, a + 16, sgn * 7.2, sgn * 9, rgba('#f6ecd8', 0.7), 0.06);
  }
  const edgeCol = th === 'aurora' ? '#aef2ff' : th === 'ember' ? '#ffd9a0' : '#fff2c8';
  if (pT.ok && pT.d < 3000) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let a = 0; a <= L; a += 34) {
      for (const sgn of [-1, 1]) {
        const p = P3(a, sgn * (W / 2 + 2.2), 0.25);
        if (!p.ok) continue;
        const r = Math.max(1.1, p.s * 0.55);
        ctx.fillStyle = rgba(edgeCol, 0.28);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 3.2, 0, TAU);
        ctx.fill();
        ctx.fillStyle = rgba('#ffffff', 0.9);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, TAU);
        ctx.fill();
      }
    }
    for (let i = 0; i <= 8; i++) {
      const p = P3(-2.5, -(W / 2 + 2) + (i * (W + 4)) / 8, 0.3);
      if (!p.ok) continue;
      const r = Math.max(1.2, p.s * 0.6);
      ctx.fillStyle = rgba('#7dffb0', 0.3);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 3.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba('#c8ffd9', 0.95);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
    }
    const pEndRow = P3(L + 2, 0, 0.3);
    if (pEndRow.ok) {
      for (let i = 0; i <= 6; i++) {
        const p = P3(L + 2, -(W / 2) + (i * W) / 6, 0.3);
        if (!p.ok) continue;
        const r = Math.max(1.1, p.s * 0.55);
        ctx.fillStyle = rgba('#ff5b4f', 0.8);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  if (pT.ok && pT.d < 2600) {
    const papiAlong = Math.min(175, L * 0.32);
    const acrossP = -(W / 2 + 9);
    let whites = 2;
    if (f) {
      const alongPlane = (f.x - rw.x) * dirX + (f.z - rw.z) * dirZ;
      const remain = Math.max(0, L - Math.max(0, alongPlane));
      const glideY = remain * 0.088 + 4;
      const diff = f.y - glideY;
      whites = diff > 14 ? 4 : diff > 4 ? 3 : diff > -4 ? 2 : diff > -14 ? 1 : 0;
      if (alongPlane > L + 100) whites = 2;
    }
    for (let i = 0; i < 4; i++) {
      const p = P3(papiAlong, acrossP - i * 1.1, 2.4);
      if (!p.ok) continue;
      const pb = P3(papiAlong, acrossP - i * 1.1, 0);
      if (pb.ok) {
        ctx.strokeStyle = rgba('#1c2230', 0.8);
        ctx.lineWidth = Math.max(1, p.s * 0.3);
        ctx.beginPath();
        ctx.moveTo(pb.x, pb.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      const isWhite = i >= 4 - whites;
      const col = isWhite ? '#fff7e0' : '#ff4f4a';
      const r = Math.max(1.6, p.s * 0.7);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgba(col, 0.34);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(col, 0.98);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  const num = project(cam, rw.x + dirX * 33 + rX * 0, 0.05, rw.z + dirZ * 33);
  const numL = P3(33, -9, 0.05);
  const numR = P3(33, 9, 0.05);
  if (num.ok && numL.ok && numR.ok && pT.d < 3200) {
    const ang = Math.atan2(numR.y - numL.y, numR.x - numL.x);
    ctx.save();
    ctx.translate(num.x, num.y);
    ctx.rotate(ang);
    ctx.scale(num.s, num.s * 0.72);
    ctx.font = 'bold 13px "Avenir Next", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(th === 'aurora' ? '#e6f6ff' : '#f6ecd8', 0.88);
    ctx.fillText(rw.number, 0, 0);
    ctx.restore();
  }
  const wsBase = P3(64, W / 2 + 15, 0);
  const wsTop = P3(64, W / 2 + 15, 11);
  if (wsBase.ok && wsTop.ok && pT.d < 2200) {
    ctx.strokeStyle = rgba(mixP('#e8e2d6'), 0.9);
    ctx.lineWidth = Math.max(1.2, wsBase.s * 0.32);
    ctx.beginPath();
    ctx.moveTo(wsBase.x, wsBase.y);
    ctx.lineTo(wsTop.x, wsTop.y);
    ctx.stroke();
    const dirW = (world.mission.windDir * DEG);
    const blow = Math.sin(dirW - rw.hdg) * 0.6 + Math.sin(t * 2.3) * 0.25;
    const len = 8.5 * wsTop.s;
    const ang = -0.25 + blow * 0.5;
    const ex = wsTop.x + Math.cos(ang) * Math.min(len, 46);
    const ey = wsTop.y + Math.sin(ang) * Math.min(len, 46) * 0.6 + Math.sin(t * 5) * 1.5;
    ctx.fillStyle = rgba(mixP('#ff8a3a'), 0.95);
    ctx.beginPath();
    ctx.moveTo(wsTop.x, wsTop.y - Math.max(2, wsTop.s * 1.1));
    ctx.lineTo(ex, ey - Math.max(1.2, wsTop.s * 0.7));
    ctx.lineTo(ex, ey + Math.max(1.2, wsTop.s * 0.7));
    ctx.lineTo(wsTop.x, wsTop.y + Math.max(2, wsTop.s * 1.1));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgba('#fff4dc', 0.9);
    const mx = lerp(wsTop.x, ex, 0.55);
    const my = lerp(wsTop.y, ey, 0.55);
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(1.1, wsTop.s * 0.75), 0, TAU);
    ctx.fill();
  }
  if (pT.ok && pT.d < 2600) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const a of [-160, -300]) {
      const b = P3(a, W / 2 + 16, 0);
      const top = P3(a, W / 2 + 16, 19);
      if (!b.ok || !top.ok) continue;
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = rgba(mixP('#39404e'), 0.9);
      ctx.lineWidth = Math.max(1.1, b.s * 0.38);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.7 + 0.3 * Math.sin(t * 2.6 + a);
      const r = Math.max(1.8, top.s * 0.8);
      ctx.fillStyle = rgba(edgeCol, 0.3 * pulse);
      ctx.beginPath();
      ctx.arc(top.x, top.y, r * 4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba('#ffffff', 0.95 * pulse);
      ctx.beginPath();
      ctx.arc(top.x, top.y, r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  {
    const a = L * 0.52;
    const c = W / 2 + 34;
    const g = P3(a, c, 0);
    if (g.ok && pT.d < 1800) {
      const s = g.s;
      const w = 38 * s;
      const h = 12 * s;
      const roofH = 7 * s;
      const wall = mixP(th === 'aurora' ? '#33507a' : th === 'ember' ? '#8a3c32' : '#e6d6b8');
      const roofC = mixP(th === 'aurora' ? '#d6e8fb' : th === 'ember' ? '#5e3030' : '#b8483a');
      ctx.fillStyle = rgba(mixP('#000000'), 0.22);
      ctx.beginPath();
      ctx.ellipse(g.x, g.y, w * 0.62, h * 0.16, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = wall;
      ctx.fillRect(g.x - w / 2, g.y - h, w, h);
      ctx.fillStyle = roofC;
      ctx.beginPath();
      ctx.moveTo(g.x - w * 0.56, g.y - h);
      ctx.quadraticCurveTo(g.x, g.y - h - roofH * 1.7, g.x + w * 0.56, g.y - h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba(mixP('#1f2734'), 0.8);
      ctx.fillRect(g.x - w * 0.24, g.y - h * 0.82, w * 0.48, h * 0.82);
      ctx.strokeStyle = rgba('#ffffff', 0.14);
      ctx.lineWidth = Math.max(1, s * 0.25);
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(g.x - w * 0.22, g.y - h * (0.82 - i * 0.2));
        ctx.lineTo(g.x + w * 0.22, g.y - h * (0.82 - i * 0.2));
        ctx.stroke();
      }
      const lit = th === 'aurora' ? '#9ff4ff' : '#ffd98a';
      ctx.fillStyle = rgba(lit, 0.9);
      ctx.fillRect(g.x + w * 0.3, g.y - h * 0.7, w * 0.12, h * 0.3);
      ctx.fillRect(g.x - w * 0.42, g.y - h * 0.7, w * 0.12, h * 0.3);
    }
  }
}
export function drawRolloutDust(ctx, cam, f, world) {
  if (!(f.phase === 'rollout' || f.phase === 'won')) return;
  const rt = f.rolloutT || 0;
  const rw = world.runway;
  const th = world.theme;
  const col = th === 'aurora' ? '#e8f4ff' : th === 'ember' ? '#f4b088' : '#f4e2c2';
  const speedK = clamp(f.speed / 40, 0.15, 1);
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const age = ((rt * 1.3 + i * 0.13) % 1 + 1) % 1;
    const dist = 4 + age * 46 + i * 1.6;
    const across = (i % 2 ? 1 : -1) * (2 + age * 5 + (i % 3) * 1.4);
    const p = project(cam, f.x - rw.dirX * dist + rw.rightX * across, 0.5 + age * 4.2 + (i % 4) * 0.4, f.z - rw.dirZ * dist + rw.rightZ * across);
    if (!p.ok) continue;
    const rad = p.s * (1.2 + age * 5.2);
    const a = (1 - age) * 0.34 * speedK * (f.phase === 'won' ? 0.5 : 1);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
