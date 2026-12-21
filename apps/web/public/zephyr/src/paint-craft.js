import { clamp, rgba, TAU } from './util.js';
export function drawCraft(ctx, f, anchor, view, world, t) {
  if (!anchor || !anchor.ok) return;
  const k = clamp(anchor.s, 12, 46) * 1.14;
  const th = world.theme;
  const boost = f.throttle === 'boost' ? 1 : 0;
  const brake = f.throttle === 'brake' ? 1 : 0;
  const landed = f.phase === 'rollout' || f.phase === 'won';
  const shakeT = f.shake > 0.02 ? Math.sin(t * 67) * 0.04 * f.shake : 0;
  ctx.save();
  ctx.translate(anchor.x + shakeT * k, anchor.y + (landed ? 0 : 0));
  ctx.rotate(f.roll * (landed ? 0.25 : 0.94));
  const yawVis = clamp((f.hdg - (view ? view.camYaw : f.hdg)) * 0.8, -0.5, 0.5);
  ctx.transform(1, 0, -yawVis * 0.45, 1, 0, 0);
  ctx.scale(k, k);
  const tailLift = clamp(f.pitch, -0.45, 0.45) * 1.15; // tail sinks when climbing
  const bob = landed ? 0 : Math.sin(t * 2.2) * 0.015;
  ctx.translate(0, bob);
  ctx.save();
  ctx.translate(0, -0.52);
  const propA = boost ? 0.26 : 0.16;
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = rgba('#f7ecd8', propA * (i === 1 ? 1 : 0.6));
    ctx.lineWidth = 0.16;
    ctx.beginPath();
    ctx.ellipse(0, 0, 1.18, 0.84, 0, t * (boost ? 26 : 17) + i * 2.05, t * (boost ? 26 : 17) + i * 2.05 + 1.45);
    ctx.stroke();
  }
  ctx.fillStyle = rgba('#fff4dc', 0.07);
  ctx.beginPath();
  ctx.ellipse(0, 0, 1.18, 0.84, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(0, 0.52);
  wingShape(ctx, 3.02, 0.13, {
    top: '#f7ecd4', mid: '#e8d5b2', low: '#b99a7c', tip: '#dd5038', tipLow: '#a83428', dihedral: 0.09,
  });
  roundel(ctx, -2.36, 0, 0.19);
  roundel(ctx, 2.36, 0, 0.19);
  ctx.restore();
  drawStruts(ctx, 1.45, 0.5, -1.15, tailLift * 0.2, true);
  ctx.save();
  ctx.translate(0, tailLift * 0.45);
  const bodyGrad = ctx.createLinearGradient(-0.42, 0, 0.42, 0);
  bodyGrad.addColorStop(0, '#113d4f');
  bodyGrad.addColorStop(0.22, '#1f6879');
  bodyGrad.addColorStop(0.5, '#2c8494');
  bodyGrad.addColorStop(0.74, '#1b5c6e');
  bodyGrad.addColorStop(1, '#0d3142');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-0.4, -0.72);
  ctx.bezierCurveTo(-0.5, -0.35, -0.48, 0.22, -0.38, 0.6);
  ctx.bezierCurveTo(-0.3, 0.98, -0.17, 1.32, -0.12, 1.62);
  ctx.lineTo(0.12, 1.62);
  ctx.bezierCurveTo(0.17, 1.32, 0.3, 0.98, 0.38, 0.6);
  ctx.bezierCurveTo(0.48, 0.22, 0.5, -0.35, 0.4, -0.72);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba('#f4e4c2', 0.92);
  ctx.lineWidth = 0.075;
  ctx.beginPath();
  ctx.moveTo(0, -0.55);
  ctx.lineTo(0, 1.52);
  ctx.stroke();
  ctx.strokeStyle = rgba('#e0533a', 0.95);
  ctx.lineWidth = 0.045;
  ctx.beginPath();
  ctx.moveTo(-0.1, -0.45);
  ctx.bezierCurveTo(-0.12, 0.2, -0.07, 0.9, -0.04, 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0.1, -0.45);
  ctx.bezierCurveTo(0.12, 0.2, 0.07, 0.9, 0.04, 1.5);
  ctx.stroke();
  ctx.strokeStyle = rgba('#082433', 0.5);
  ctx.lineWidth = 0.014;
  for (const yy of [0.1, 0.62, 1.14]) {
    ctx.beginPath();
    ctx.moveTo(-0.44, yy);
    ctx.quadraticCurveTo(0, yy + 0.06, 0.44, yy);
    ctx.stroke();
  }
  ctx.fillStyle = rgba('#bfe4e6', 0.4);
  for (let i = 0; i < 6; i++) {
    const yy = 0.02 + i * 0.26;
    ctx.beginPath();
    ctx.arc(-0.27 + i * 0.012, yy, 0.016, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0.27 - i * 0.012, yy, 0.016, 0, TAU);
    ctx.fill();
  }
  const bel = ctx.createLinearGradient(0, 0.4, 0, 1.6);
  bel.addColorStop(0, 'rgba(4,20,32,0)');
  bel.addColorStop(1, 'rgba(4,20,32,0.55)');
  ctx.fillStyle = bel;
  ctx.beginPath();
  ctx.moveTo(-0.38, 0.6);
  ctx.bezierCurveTo(-0.3, 0.98, -0.17, 1.32, -0.12, 1.62);
  ctx.lineTo(0.12, 1.62);
  ctx.bezierCurveTo(0.17, 1.32, 0.3, 0.98, 0.38, 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 0.4, -0.08 + tailLift * 0.3);
    ctx.rotate(s * 0.32);
    const eg = ctx.createLinearGradient(0, -0.06, 0, 0.06);
    eg.addColorStop(0, '#f2d08a');
    eg.addColorStop(1, '#8a6230');
    ctx.fillStyle = eg;
    ctx.fillRect(-0.05, -0.05, 0.2, 0.1);
    ctx.restore();
    if (boost) {
      const fl = 0.34 + 0.12 * Math.sin(t * 43 + s);
      const fg = ctx.createLinearGradient(0, 0.18, 0, 0.18 + fl * 2.2);
      fg.addColorStop(0, 'rgba(255,246,200,0.95)');
      fg.addColorStop(0.35, 'rgba(255,168,70,0.8)');
      fg.addColorStop(1, 'rgba(255,96,50,0)');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = fg;
      for (const ox of [s * 0.5]) {
        ctx.beginPath();
        ctx.moveTo(ox - 0.11, 0.16);
        ctx.quadraticCurveTo(ox - 0.05, 0.5 + fl, ox + s * 0.05, 0.5 + fl * 1.5);
        ctx.quadraticCurveTo(ox + 0.1, 0.45, ox + 0.11, 0.16);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.save();
  ctx.translate(0, tailLift * 0.3);
  ctx.fillStyle = '#3a2a26';
  ctx.beginPath();
  ctx.ellipse(0, -0.66, 0.3, 0.12, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#5d4136';
  ctx.beginPath();
  ctx.ellipse(0, -0.68, 0.27, 0.09, 0, 0, TAU);
  ctx.fill();
  const sw = (a) => Math.sin(t * 6 + a * 3) * 0.09;
  ctx.fillStyle = '#e8563c';
  ctx.beginPath();
  ctx.moveTo(-0.05, -0.78);
  ctx.bezierCurveTo(-0.35, -0.86 + sw(0), -0.75, -0.62 + sw(1), -1.15, -0.72 + sw(2));
  ctx.bezierCurveTo(-0.82, -0.56 + sw(1), -0.45, -0.62, -0.12, -0.66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,196,150,0.5)';
  ctx.beginPath();
  ctx.moveTo(-0.08, -0.78);
  ctx.bezierCurveTo(-0.4, -0.84 + sw(0), -0.72, -0.66 + sw(1), -1.05, -0.71 + sw(2));
  ctx.bezierCurveTo(-0.72, -0.68 + sw(1), -0.4, -0.74, -0.09, -0.74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a5a3a';
  ctx.beginPath();
  ctx.ellipse(0, -0.62, 0.25, 0.15, 0, Math.PI, TAU);
  ctx.fill();
  ctx.fillStyle = '#d9a47a';
  ctx.beginPath();
  ctx.arc(0, -0.76, 0.165, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#7a4d30';
  ctx.beginPath();
  ctx.arc(0, -0.79, 0.18, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(0, -0.71, -0.18, -0.78);
  ctx.fill();
  ctx.strokeStyle = '#2a1c16';
  ctx.lineWidth = 0.045;
  ctx.beginPath();
  ctx.arc(0, -0.8, 0.18, Math.PI * 0.1, Math.PI * 0.9);
  ctx.stroke();
  ctx.fillStyle = '#f0c264';
  ctx.beginPath();
  ctx.arc(-0.075, -0.93, 0.055, 0, TAU);
  ctx.arc(0.075, -0.93, 0.055, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(180,240,255,0.85)';
  ctx.beginPath();
  ctx.arc(-0.075, -0.93, 0.032, 0, TAU);
  ctx.arc(0.075, -0.93, 0.032, 0, TAU);
  ctx.fill();
  ctx.restore();
  drawStruts(ctx, 2.48, 0.42, -1.15, tailLift * 0.6, false);
  ctx.save();
  ctx.translate(0, -1.15 + tailLift * 0.55);
  ctx.fillStyle = 'rgba(8,16,28,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0.12, 3.75, 0.2, 0, 0, TAU);
  ctx.fill();
  wingShape(ctx, 3.82, 0.165, {
    top: '#fff8e8', mid: '#f6e6c4', low: '#cfae86', tip: '#e65a3e', tipLow: '#a6362a', dihedral: 0.15,
  });
  ctx.strokeStyle = 'rgba(128,96,68,0.22)';
  ctx.lineWidth = 0.02;
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.36;
    if (Math.abs(x) > 2.9) continue;
    ctx.beginPath();
    ctx.moveTo(x, -0.12 + Math.pow(Math.abs(x) / 3.82, 2) * 0.15);
    ctx.lineTo(x, 0.1 + Math.pow(Math.abs(x) / 3.82, 2) * 0.15);
    ctx.stroke();
  }
  const sheen = ctx.createLinearGradient(-3.4, 0, 3.4, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0.5)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0.15)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(-0.3, -0.12, 2.2, 0.045, -0.01, 0, TAU);
  ctx.fill();
  const tank = ctx.createLinearGradient(0, -0.2, 0, -0.02);
  tank.addColorStop(0, '#ffe6a6');
  tank.addColorStop(0.5, '#e2ad55');
  tank.addColorStop(1, '#8d5f28');
  ctx.fillStyle = tank;
  ctx.beginPath();
  ctx.roundRect(-0.62, -0.21, 1.24, 0.15, 0.055);
  ctx.fill();
  ctx.fillStyle = 'rgba(60,36,16,0.5)';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(i * 0.25, -0.135, 0.022, 0, TAU);
    ctx.fill();
  }
  roundel(ctx, -2.95, 0.02, 0.245);
  roundel(ctx, 2.95, 0.02, 0.245);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const blink = 0.72 + 0.28 * Math.sin(t * 3.4);
  ctx.fillStyle = `rgba(255,86,76,${0.55 * blink})`;
  ctx.beginPath();
  ctx.arc(-3.78, -0.07, 0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = `rgba(255,150,130,${0.95 * blink})`;
  ctx.beginPath();
  ctx.arc(-3.74, -0.07, 0.07, 0, TAU);
  ctx.fill();
  ctx.fillStyle = `rgba(110,255,160,${0.5 * blink})`;
  ctx.beginPath();
  ctx.arc(3.78, -0.07, 0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = `rgba(170,255,200,${0.95 * blink})`;
  ctx.beginPath();
  ctx.arc(3.74, -0.07, 0.07, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.save();
  ctx.translate(0, tailLift);
  ctx.save();
  ctx.translate(0, 1.38);
  wingShape(ctx, 1.42, 0.095, {
    top: '#fff5e2', mid: '#f0dfbc', low: '#c4a17c', tip: '#e0533a', tipLow: '#a2332a', dihedral: 0.05,
  });
  ctx.restore();
  const fin = ctx.createLinearGradient(-0.16, 0, 0.16, 0);
  fin.addColorStop(0, '#c44433');
  fin.addColorStop(0.35, '#f06a48');
  fin.addColorStop(0.7, '#dd5038');
  fin.addColorStop(1, '#9c3028');
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-0.1, 1.66);
  ctx.bezierCurveTo(-0.17, 1.3, -0.2, 0.92, -0.15, 0.56);
  ctx.quadraticCurveTo(0, 0.38, 0.15, 0.56);
  ctx.bezierCurveTo(0.2, 0.92, 0.17, 1.3, 0.1, 1.66);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba('#fff2d8', 0.95);
  ctx.lineWidth = 0.045;
  ctx.lineCap = 'round';
  for (const [tx, ty, a] of [[0, 0.78, 0], [-0.045, 0.86, -0.5], [0.045, 0.86, 0.5], [-0.06, 0.96, -0.85], [0.06, 0.96, 0.85]]) {
    ctx.beginPath();
    ctx.moveTo(0, 1.04);
    ctx.quadraticCurveTo(tx * 0.4, ty + 0.08, tx + Math.sin(a) * 0.13, ty);
    ctx.stroke();
  }
  ctx.strokeStyle = rgba('#ffd27a', 0.8);
  ctx.lineWidth = 0.03;
  ctx.beginPath();
  ctx.moveTo(-0.14, 1.28);
  ctx.quadraticCurveTo(0, 1.34, 0.14, 1.28);
  ctx.stroke();
  ctx.fillStyle = '#f0b85c';
  ctx.beginPath();
  ctx.roundRect(-0.15, 1.5, 0.3, 0.1, 0.04);
  ctx.fill();
  ctx.fillStyle = '#1c2330';
  ctx.beginPath();
  ctx.arc(0, 1.86, 0.13, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e2b25c';
  ctx.beginPath();
  ctx.arc(0, 1.86, 0.05, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const strobe = Math.pow(Math.max(0, Math.sin(t * 2.1)), 12);
  if (strobe > 0.05) {
    ctx.fillStyle = `rgba(255,240,210,${0.8 * strobe})`;
    ctx.beginPath();
    ctx.arc(0, 1.82, 0.28, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
  if (f.hull < 3 && !landed) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const ph = ((t * 0.9 + i * 0.27) % 1);
      const px = 0.25 + ph * 0.55 + Math.sin(t * 3 + i) * 0.08;
      const py = -0.4 - ph * 1.2;
      ctx.fillStyle = `rgba(46,40,52,${0.44 * (1 - ph) * (f.hull === 1 ? 1 : 0.55)})`;
      ctx.beginPath();
      ctx.arc(px, py, 0.12 + ph * 0.34, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  if (brake && !landed) {
    ctx.save();
    ctx.translate(0, -1.15 + tailLift * 0.55);
    ctx.fillStyle = rgba('#ffe3b0', 0.95);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 1.5, -0.05);
      ctx.lineTo(s * 2.7, -0.05);
      ctx.lineTo(s * 2.6, -0.3);
      ctx.lineTo(s * 1.55, -0.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
  void th;
  void world;
}
function wingShape(ctx, halfSpan, halfThick, c) {
  const dih = c.dihedral || 0.1;
  ctx.beginPath();
  ctx.moveTo(-halfSpan, -halfThick - dih);
  ctx.quadraticCurveTo(0, -halfThick - 0.05, halfSpan, -halfThick - dih);
  ctx.quadraticCurveTo(halfSpan + 0.07, -dih, halfSpan, halfThick - dih);
  ctx.quadraticCurveTo(0, halfThick + 0.04, -halfSpan, halfThick - dih);
  ctx.quadraticCurveTo(-halfSpan - 0.07, -dih, -halfSpan, -halfThick - dih);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -halfThick - dih - 0.05, 0, halfThick);
  g.addColorStop(0, c.top);
  g.addColorStop(0.5, c.mid);
  g.addColorStop(1, c.low);
  ctx.fillStyle = g;
  ctx.fill();
  for (const s of [-1, 1]) {
    const inner = halfSpan - 0.62;
    ctx.save();
    ctx.beginPath();
    ctx.rect(s * inner, -halfThick - dih - 0.1, s * (halfSpan - inner + 0.1), halfThick * 2 + 0.35);
    ctx.clip();
    const tg = ctx.createLinearGradient(0, -halfThick - dih, 0, halfThick);
    tg.addColorStop(0, c.tip);
    tg.addColorStop(1, c.tipLow);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-halfSpan, -halfThick - dih);
    ctx.quadraticCurveTo(0, -halfThick - 0.05, halfSpan, -halfThick - dih);
    ctx.quadraticCurveTo(halfSpan + 0.07, -dih, halfSpan, halfThick - dih);
    ctx.quadraticCurveTo(0, halfThick + 0.04, -halfSpan, halfThick - dih);
    ctx.quadraticCurveTo(-halfSpan - 0.07, -dih, -halfSpan, -halfThick - dih);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = rgba('#ffd27a', 0.85);
    ctx.lineWidth = 0.028;
    ctx.beginPath();
    ctx.moveTo(s * inner, -halfThick - dih * (inner / halfSpan) - 0.015);
    ctx.lineTo(s * inner, halfThick - dih * (inner / halfSpan));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 0.022;
  ctx.beginPath();
  ctx.moveTo(-halfSpan + 0.08, -halfThick - dih + 0.02);
  ctx.quadraticCurveTo(0, -halfThick - 0.03, halfSpan - 0.08, -halfThick - dih + 0.02);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(60,36,26,0.45)';
  ctx.lineWidth = 0.018;
  ctx.beginPath();
  ctx.moveTo(-halfSpan + 0.06, halfThick - dih - 0.005);
  ctx.quadraticCurveTo(0, halfThick + 0.035, halfSpan - 0.06, halfThick - dih - 0.005);
  ctx.stroke();
}
function roundel(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#fdf2da';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1c6474';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffcf78';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.4);
  ctx.lineTo(r * 0.3, 0);
  ctx.lineTo(0, r * 0.4);
  ctx.lineTo(-r * 0.3, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(86,52,32,0.35)';
  ctx.lineWidth = 0.015;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}
function drawStruts(ctx, x, lowerY, upperY, lift, back) {
  const topY = upperY + 0.05 + lift;
  for (const s of [-1, 1]) {
    const xb = s * x;
    const xt = s * (x * 1.04);
    const g = ctx.createLinearGradient(xb - 0.05, 0, xb + 0.05, 0);
    g.addColorStop(0, back ? '#5a3c28' : '#f0c878');
    g.addColorStop(0.5, back ? '#7a5638' : '#c48e44');
    g.addColorStop(1, back ? '#3e281c' : '#7a5228');
    ctx.strokeStyle = g;
    ctx.lineWidth = back ? 0.075 : 0.095;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(xb, lowerY);
    ctx.lineTo(xt, topY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(30,46,56,0.55)';
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(s * (x - 1.05), lowerY);
    ctx.lineTo(xt, topY + 0.18);
    ctx.stroke();
  }
}
export function drawCraftShadow(ctx, cam, f, world) {
  void world;
  void cam;
  void f;
}
