// The Wren: a scarlet-and-cream biplane drawn in vector layers for the chase view, plus her
// contrails, sea shadow, engine flames and damage smoke.

import { VIEW, PHYS } from './config.js';
import { clamp, TAU } from './util.js';
import { project } from './camera.js';

function buildWingPath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 6) ctx.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
    else if (p.length === 4) ctx.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
}

function roundel(ctx, x, y, r, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = lit ? '#fff1d4' : '#ecd2ae';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#7c1d3c';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = lit ? '#f2734f' : '#d15a47';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.64, 0, TAU);
  ctx.fill();
  // Little four-point lantern star in the middle.
  ctx.fillStyle = '#ffe6a8';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU - Math.PI / 2;
    const rr = i % 2 === 0 ? r * 0.5 : r * 0.2;
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Draws the Wren at the current transform origin (craft centre), y negative = nose/forward.
export function drawWrenShape(ctx, o) {
  const t = o.t || 0;
  const boost = o.boost || 0;
  const lift = o.lift || 0;
  const hull = o.hull ?? 3;
  const maxHull = o.maxHull ?? 3;
  const grounded = !!o.grounded;

  // 1. Propeller blur disc at the nose.
  const propY = -80 - lift * 7;
  ctx.save();
  ctx.translate(0, propY);
  const pg = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  pg.addColorStop(0, 'rgba(255,246,222,0.04)');
  pg.addColorStop(0.55, 'rgba(255,238,200,0.16)');
  pg.addColorStop(0.84, 'rgba(255,232,190,0.30)');
  pg.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, TAU);
  ctx.fill();
  const spin = t * 46;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * TAU) / 3;
    ctx.strokeStyle = 'rgba(255,240,214,0.30)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
    ctx.lineTo(Math.cos(a) * 41, Math.sin(a) * 41);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd88f';
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#bd7c3e';
  ctx.beginPath();
  ctx.arc(1.6, 1.6, 5.6, 0, TAU);
  ctx.fill();
  ctx.restore();

  // 2. Lower wing.
  let grad = ctx.createLinearGradient(0, -12, 0, 18);
  grad.addColorStop(0, '#e2444f');
  grad.addColorStop(0.5, '#b92b47');
  grad.addColorStop(1, '#821b3c');
  ctx.fillStyle = grad;
  buildWingPath(ctx, [
    [-110, 6],
    [-100, -6, -66, -9, -40, -7],
    [40, -7],
    [66, -9, 100, -6, 110, 6],
    [104, 17, 82, 14, 56, 11],
    [-56, 11],
    [-82, 14, -104, 17, -110, 6],
  ]);
  ctx.fill();
  ctx.strokeStyle = '#4c1229';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Lit leading edge of the lower wing.
  ctx.strokeStyle = 'rgba(255,196,150,0.75)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-100, -1);
  ctx.quadraticCurveTo(-74, -9, -42, -6.5);
  ctx.stroke();

  // Landing gear wheels under the lower wing.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#241522';
    ctx.beginPath();
    ctx.ellipse(side * 36, 13, 9, 10, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f3cf96';
    ctx.beginPath();
    ctx.arc(side * 36, 13, 3.4, 0, TAU);
    ctx.fill();
  }

  // 3. Fuselage.
  grad = ctx.createLinearGradient(-26, 0, 26, 0);
  grad.addColorStop(0, '#f86456');
  grad.addColorStop(0.4, '#dc3c4e');
  grad.addColorStop(0.78, '#a62643');
  grad.addColorStop(1, '#7c1c3b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-15, -68);
  ctx.quadraticCurveTo(-27, -44, -22, -8);
  ctx.lineTo(-16, 24);
  ctx.quadraticCurveTo(-12, 50, -6, 70);
  ctx.lineTo(6, 70);
  ctx.quadraticCurveTo(12, 50, 16, 24);
  ctx.lineTo(22, -8);
  ctx.quadraticCurveTo(27, -44, 15, -68);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#481126';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  // Cream cheat stripe down the spine.
  ctx.fillStyle = 'rgba(255,234,204,0.92)';
  ctx.beginPath();
  ctx.moveTo(-5.2, -22);
  ctx.lineTo(5.2, -22);
  ctx.lineTo(3.6, 62);
  ctx.quadraticCurveTo(0, 68, -3.6, 62);
  ctx.closePath();
  ctx.fill();
  // Brass cowling at the nose.
  ctx.fillStyle = '#f0c47e';
  ctx.beginPath();
  ctx.moveTo(-15, -68);
  ctx.quadraticCurveTo(0, -76, 15, -68);
  ctx.quadraticCurveTo(20, -58, 18, -54);
  ctx.quadraticCurveTo(0, -60, -18, -54);
  ctx.quadraticCurveTo(-20, -58, -15, -68);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(110,60,24,0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Panel seams.
  ctx.strokeStyle = 'rgba(74,17,38,0.5)';
  ctx.lineWidth = 1.5;
  for (const yy of [-30, 10, 36]) {
    const w = yy < 0 ? 21 : yy < 20 ? 18 : 12;
    ctx.beginPath();
    ctx.moveTo(-w, yy);
    ctx.quadraticCurveTo(0, yy + 3, w, yy);
    ctx.stroke();
  }

  // 4. Tailplane.
  grad = ctx.createLinearGradient(0, 38, 0, 62);
  grad.addColorStop(0, '#e2444f');
  grad.addColorStop(1, '#8f203f');
  ctx.fillStyle = grad;
  buildWingPath(ctx, [
    [-52, 46],
    [-44, 36, -18, 36, 0, 37],
    [18, 36, 44, 36, 52, 46],
    [48, 58, 26, 60, 0, 60],
    [-26, 60, -48, 58, -52, 46],
  ]);
  ctx.fill();
  ctx.strokeStyle = '#4c1229';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,170,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-46, 42);
  ctx.quadraticCurveTo(-30, 37, -6, 37);
  ctx.stroke();

  // 5. Struts and bracing wires between the wings.
  for (const sx of [-78, -48, 48, 78]) {
    ctx.strokeStyle = '#8a4a2e';
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, -2);
    ctx.lineTo(sx * 0.92, -34);
    ctx.stroke();
    ctx.strokeStyle = '#f6d9a8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(sx, -2);
    ctx.lineTo(sx * 0.92, -34);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,228,190,0.38)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-78, -4);
  ctx.lineTo(-48, -31);
  ctx.moveTo(-48, -3);
  ctx.lineTo(-74, -31);
  ctx.moveTo(78, -4);
  ctx.lineTo(48, -31);
  ctx.moveTo(48, -3);
  ctx.lineTo(74, -31);
  ctx.stroke();

  // 6. Pilot's scarf, then cap, peeking behind the upper wing.
  const wave = Math.sin(t * 7.5);
  const wave2 = Math.sin(t * 7.5 + 1.1);
  ctx.strokeStyle = '#ffe9c6';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(4, -14);
  ctx.bezierCurveTo(-12, -22 + wave * 3, -30, -8 + wave2 * 5, -46 - wave * 2, -18 + wave2 * 6);
  ctx.stroke();
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(2, -11);
  ctx.bezierCurveTo(-14, -4 + wave2 * 3, -26, -22 + wave * 4, -40 + wave * 2, -12 + wave * 5);
  ctx.stroke();
  ctx.fillStyle = '#8a5636';
  ctx.beginPath();
  ctx.arc(0, -12, 9.6, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#4c2416';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#a86a42';
  ctx.beginPath();
  ctx.arc(-2, -14.5, 6.2, Math.PI * 1.05, Math.PI * 1.85);
  ctx.fill();
  // Goggles strap across the cap.
  ctx.strokeStyle = '#3a1a12';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-8.4, -11.5);
  ctx.quadraticCurveTo(0, -8.5, 8.4, -11.5);
  ctx.stroke();

  // 7. Upper wing: the big scarlet hero shape with roundels.
  grad = ctx.createLinearGradient(0, -60, 0, -20);
  grad.addColorStop(0, '#ff9266');
  grad.addColorStop(0.22, '#f45a54');
  grad.addColorStop(0.64, '#d2364b');
  grad.addColorStop(1, '#9c2042');
  ctx.fillStyle = grad;
  buildWingPath(ctx, [
    [-128, -36],
    [-124, -58, -98, -60, -78, -57],
    [-30, -51, 30, -51, 78, -57],
    [98, -60, 124, -58, 128, -36],
    [130, -26, 116, -22, 100, -25],
    [62, -30, 26, -24, 0, -26],
    [-26, -24, -62, -30, -100, -25],
    [-116, -22, -130, -26, -128, -36],
  ]);
  ctx.fill();
  ctx.strokeStyle = '#4c1229';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  // Sun-side sheen and shadow side.
  let sheen = ctx.createLinearGradient(-128, 0, 128, 0);
  sheen.addColorStop(0, 'rgba(255,214,150,0.30)');
  sheen.addColorStop(0.45, 'rgba(255,214,150,0)');
  sheen.addColorStop(1, 'rgba(52,10,44,0.30)');
  ctx.save();
  ctx.clip();
  ctx.fillStyle = sheen;
  ctx.fillRect(-140, -70, 280, 60);
  // Leading-edge highlight.
  ctx.strokeStyle = 'rgba(255,224,170,0.92)';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(-120, -52);
  ctx.quadraticCurveTo(-100, -59, -76, -56);
  ctx.quadraticCurveTo(-30, -50, 0, -50);
  ctx.quadraticCurveTo(30, -50, 76, -56);
  ctx.quadraticCurveTo(100, -59, 120, -52);
  ctx.stroke();
  ctx.restore();
  // Wingtip caps.
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? '#ffe2ac' : '#ecc78e';
    ctx.beginPath();
    ctx.ellipse(side * 121, -40, 6.5, 12.5, side * -0.25, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#6b3220';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // Aileron hinge lines.
  ctx.strokeStyle = 'rgba(84,18,40,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-64, -30);
  ctx.lineTo(-64, -45);
  ctx.moveTo(64, -30);
  ctx.lineTo(64, -45);
  ctx.stroke();
  roundel(ctx, -86, -41, 10.5, true);
  roundel(ctx, 86, -41, 10.5, false);

  // Twin exhaust flames trail behind the cowling when boosting.
  if (boost > 0.02) {
    for (const side of [-1, 1]) {
      const bx = side * 33;
      const wave = 1 + 0.14 * Math.sin(t * 40 + side * 1.7);
      const len = (30 + 24 * boost) * wave;
      const fg = ctx.createLinearGradient(0, -16, 0, -16 + len);
      fg.addColorStop(0, 'rgba(255,246,214,0.96)');
      fg.addColorStop(0.3, 'rgba(255,206,110,0.9)');
      fg.addColorStop(0.7, 'rgba(255,136,80,0.55)');
      fg.addColorStop(1, 'rgba(255,110,70,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(bx - 6.5, -18);
      ctx.quadraticCurveTo(bx - 10, -18 + len * 0.55, bx + side * 3, -18 + len);
      ctx.quadraticCurveTo(bx + 10, -18 + len * 0.5, bx + 6.5, -18);
      ctx.closePath();
      ctx.fill();
      // Bright core.
      ctx.fillStyle = 'rgba(255,250,230,0.8)';
      ctx.beginPath();
      ctx.ellipse(bx, -13 + len * 0.16, 3.2, len * 0.16, 0, 0, TAU);
      ctx.fill();
    }
  }

  // 8. Vertical fin and rudder over the tail.
  grad = ctx.createLinearGradient(0, -4, 0, 72);
  grad.addColorStop(0, '#ff6b5b');
  grad.addColorStop(0.5, '#d63a4c');
  grad.addColorStop(1, '#93203f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(7, 10, 9, 34);
  ctx.quadraticCurveTo(11, 54, 13, 68);
  ctx.quadraticCurveTo(0, 75, -13, 68);
  ctx.quadraticCurveTo(-11, 54, -9, 34);
  ctx.quadraticCurveTo(-7, 10, 0, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#481126';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Cream fin flash.
  ctx.fillStyle = 'rgba(255,234,204,0.92)';
  ctx.beginPath();
  ctx.moveTo(-8.5, 28);
  ctx.lineTo(8.5, 24);
  ctx.lineTo(8.8, 34);
  ctx.lineTo(-8.8, 38);
  ctx.closePath();
  ctx.fill();
  // Rudder hinge and tiny gold lantern dot.
  ctx.strokeStyle = 'rgba(72,17,38,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8.6, 44);
  ctx.quadraticCurveTo(0, 47, 8.6, 44);
  ctx.stroke();
  ctx.fillStyle = '#ffd88f';
  ctx.beginPath();
  ctx.arc(0, 10, 3.2, 0, TAU);
  ctx.fill();

  // Damage smoke when the hull has taken hits.
  if (hull < maxHull && !grounded) {
    const puffs = maxHull - hull;
    for (let i = 0; i < puffs * 2; i++) {
      const ph = (t * 1.6 + i * 0.37) % 1;
      ctx.fillStyle = `rgba(40,26,58,${0.34 * (1 - ph)})`;
      ctx.beginPath();
      ctx.arc(-16 + (i % 2) * 30 + Math.sin(t * 3 + i) * 6, 8 + ph * 34, 5 + ph * 9, 0, TAU);
      ctx.fill();
    }
  }
}

// Place the Wren in the chase view and draw her with bank, lift and boost attitude.
export function drawPlayerCraft(ctx, flight, t, opts = {}) {
  const state = flight.state;
  const grounded = state === 'rollout' || state === 'finished';
  const crashed = state === 'crashed';
  const scale = opts.scale ?? 0.95;
  let px = (opts.x ?? VIEW.cx) - flight.bank * 15;
  let py = (opts.y ?? 598) + 8 - flight.lift * 11 + Math.sin(t * 2.3) * 2.2;
  if (grounded) {
    py += 6;
    px = opts.x ?? VIEW.cx;
  }
  let rot = flight.bank * 0.8 + Math.sin(t * 1.7) * 0.012;
  if (crashed) {
    rot += flight.crashT * (flight.crashKind === 'sea' ? 0.5 : 1.9);
    py += flight.crashT * 26;
  }
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  // Soft contact shadow behind the craft so it separates from the scene.
  const sh = ctx.createRadialGradient(0, 18, 10, 0, 18, 150);
  sh.addColorStop(0, 'rgba(10,8,30,0.22)');
  sh.addColorStop(1, 'rgba(10,8,30,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(0, 16, 140, 70, 0, 0, TAU);
  ctx.fill();
  drawWrenShape(ctx, {
    t,
    bank: flight.bank,
    lift: grounded ? 0 : flight.lift,
    boost: flight.boostOn ? 1 : 0,
    hull: flight.hull,
    maxHull: PHYS.maxHull,
    grounded,
  });
  ctx.restore();
}

export function drawCraftShadow(ctx, cam, flight) {
  if (flight.y > 125 || flight.state === 'crashed') return;
  const p = project(cam, flight.x, 0.12, flight.z - 2);
  if (!p) return;
  const rx = clamp(11 * p.k, 6, 190);
  const ry = rx * 0.27;
  const a = clamp(1 - flight.y / 125, 0.12, 0.9);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-flight.bank * 0.4);
  ctx.fillStyle = `rgba(8,10,32,${0.36 * a})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawCraftTrails(ctx, cam, flight) {
  if (flight.trailL.length < 3) return;
  for (const trail of [flight.trailL, flight.trailR]) {
    const pts = [];
    for (const w of trail) {
      const p = project(cam, w.x, w.y, w.z);
      if (p) pts.push(p);
      else pts.push(null);
    }
    const n = pts.length;
    ctx.lineCap = 'round';
    for (let i = 1; i < n; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      if (!a || !b) continue;
      const f = i / (n - 1);
      ctx.strokeStyle = `rgba(255,244,228,${0.34 * f * f})`;
      ctx.lineWidth = clamp(0.4 + f * 3.4 * (a.k || 1) * 0.5, 0.5, 4.2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}
