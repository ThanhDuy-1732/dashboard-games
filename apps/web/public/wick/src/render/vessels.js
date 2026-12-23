// The Moth (a survey ship with paper wings) and its rover. Both are drawn pointing right.

const INK = '#2a1a33';

function path(ctx, points, fill, line = 2) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 6) ctx.bezierCurveTo(...points.slice(i, i + 6));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (line) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

function wingPair(ctx, open, glow) {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(1, side);
    ctx.rotate((1 - open) * -0.5);
    const paper = ctx.createLinearGradient(0, 4, -18, 56);
    paper.addColorStop(0, glow ? '#fff6cf' : '#fff0cb');
    paper.addColorStop(0.6, glow ? '#ffd98a' : '#f4d096');
    paper.addColorStop(1, '#e2744a');
    // hind wing
    path(ctx, [-6, 5, -22, 10, -52, 14, -50, 30, -48, 46, -24, 40, -8, 9], '#e9a765');
    ctx.fillStyle = '#7d3550';
    ctx.beginPath();
    ctx.ellipse(-36, 27, 6, 5, 0.4, 0, 7);
    ctx.fill();
    // fore wing
    path(ctx, [10, 5, 20, 20, 24, 48, 2, 64, -14, 66, -26, 46, -12, 7], paper);
    ctx.strokeStyle = 'rgba(125,53,80,.55)';
    ctx.lineWidth = 1.4;
    for (const tip of [[14, 40], [2, 58], [-12, 52]]) {
      ctx.beginPath();
      ctx.moveTo(2, 7);
      ctx.quadraticCurveTo(tip[0] * 0.7, tip[1] * 0.4, tip[0], tip[1]);
      ctx.stroke();
    }
    for (const [r, color] of [[8.5, '#7d3550'], [5.6, '#ffcf6b'], [2.6, INK]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(3, 38, r, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** `open` 0..1 spreads the wings; `sailing` lights them; `thrust` feeds the tail lantern. */
export function drawMoth(ctx, { x, y, heading, size = 1, open = 1, sailing = false, thrust = 0, time = 0 }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(size, size);
  ctx.lineJoin = 'round';
  if (thrust > 0) {
    const flame = 34 + 20 * thrust + Math.sin(time * 60) * 5;
    const fire = ctx.createLinearGradient(-26, 0, -26 - flame, 0);
    fire.addColorStop(0, '#fffbe0');
    fire.addColorStop(0.35, '#ffc04f');
    fire.addColorStop(1, 'rgba(255,90,50,0)');
    path(ctx, [-26, -7, -44, -11, -30 - flame * 0.6, -3, -26 - flame, 0, -30 - flame * 0.6, 3, -44, 11, -26, 7], fire, 0);
  }
  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, sailing ? 120 : 84);
  halo.addColorStop(0, sailing ? 'rgba(255,225,140,.5)' : 'rgba(255,210,130,.28)');
  halo.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-120, -120, 240, 240);
  wingPair(ctx, open, sailing);
  // antennae
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(26, side * 3);
    ctx.quadraticCurveTo(38, side * 6, 43, side * 15);
    ctx.stroke();
  }
  // brass hull with a glass nose and the lantern that gives the ship its light
  path(ctx, [32, 0, 30, -10, 8, -11, -26, -7, -30, -3, -30, 3, -26, 7, 8, 11, 30, 10, 32, 0], '#b8743c', 2.4);
  path(ctx, [30, 0, 28, -6, 20, -7, 14, -6, 12, -2, 12, 2, 14, 6, 20, 7, 28, 6, 30, 0], '#bff0e4', 1.6);
  ctx.fillStyle = '#7d3550';
  for (const band of [2, -8, -17]) ctx.fillRect(band, -8, 3, 16);
  ctx.restore();
}

/** The Moth standing on the ground with its wings folded, seen from the side. Feet at y = 0, up is negative. */
export function drawLander(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  for (const leg of [-34, 34]) {
    ctx.beginPath();
    ctx.moveTo(leg * 0.4, -44);
    ctx.lineTo(leg, -18);
    ctx.lineTo(leg * 1.25, 0);
    ctx.stroke();
  }
  const paper = ctx.createLinearGradient(0, -190, 0, -40);
  paper.addColorStop(0, '#e2744a');
  paper.addColorStop(0.35, '#f6d59c');
  paper.addColorStop(1, '#fff0cb');
  path(ctx, [-8, -60, -70, -70, -110, -150, -66, -186, -34, -170, -6, -120, 4, -66], '#e9a765', 3);
  path(ctx, [4, -58, -40, -90, -48, -180, 2, -206, 36, -190, 40, -110, 18, -58], paper, 3);
  for (const [r, color] of [[15, '#7d3550'], [10, '#ffcf6b'], [4.5, INK]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(2, -150, r, 0, 7);
    ctx.fill();
  }
  path(ctx, [-48, -48, -40, -76, 30, -80, 58, -54, 52, -34, -30, -30, -48, -48], '#b8743c', 3);
  path(ctx, [34, -66, 48, -66, 58, -58, 58, -52, 50, -46, 36, -46, 30, -54], '#bff0e4', 2);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(-26, -62, 13, 13);
  ctx.fillRect(-4, -63, 13, 13);
  ctx.restore();
}

/** The rover: a lantern on big wheels. The wheels touch the ground at y = 0. */
export function drawRover(ctx, { x, y, tilt, facing, wheel, jetting, time }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-tilt);
  ctx.scale(facing, 1);
  ctx.lineJoin = 'round';
  if (jetting) {
    for (const nozzle of [-17, 17]) {
      const long = 30 + Math.sin(time * 70 + nozzle) * 8;
      const fire = ctx.createLinearGradient(0, -16, 0, long);
      fire.addColorStop(0, '#fffbe0');
      fire.addColorStop(0.4, '#ffc04f');
      fire.addColorStop(1, 'rgba(255,90,50,0)');
      path(ctx, [nozzle - 6, -16, nozzle - 8, 4, nozzle - 2, long * 0.7, nozzle, long, nozzle + 2, long * 0.7, nozzle + 8, 4, nozzle + 6, -16], fire, 0);
    }
  }
  path(ctx, [-34, -22, -36, -42, -22, -46, 0, -46, 26, -46, 38, -38, 38, -22], '#b8743c', 3);
  path(ctx, [8, -44, 10, -62, 30, -60, 35, -36, 35, -32, 12, -32, 8, -44], '#bff0e4', 2.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-18, -44);
  ctx.lineTo(-18, -78);
  ctx.lineTo(-4, -84);
  ctx.stroke();
  path(ctx, [-12, -82, -14, -70, -12, -60, -4, -60, 4, -60, 6, -70, 4, -82], '#ffe9a8', 2.5);
  path(ctx, [-34, -34, -54, -44, -60, -62, -46, -66, -38, -62, -32, -50, -28, -40], '#f4d096', 2.5);
  for (const hub of [-24, 0, 24]) {
    ctx.save();
    ctx.translate(hub, -12);
    ctx.rotate(wheel * facing);
    ctx.fillStyle = '#4b2c46';
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, 0, 7);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#f4d096';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Lanternhouse: a lighthouse adrift, always facing the Wick. */
export function drawHarbour(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const sweep = time * 0.5;
  for (const side of [0, Math.PI]) {
    const beam = ctx.createRadialGradient(0, -34, 4, 0, -34, 150);
    beam.addColorStop(0, 'rgba(255,230,150,.55)');
    beam.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.arc(0, -34, 150, sweep + side - 0.14, sweep + side + 0.14);
    ctx.fill();
  }
  path(ctx, [-34, 16, -26, 34, -8, 40, 0, 40, 8, 40, 26, 34, 34, 16], '#6d4a5e', 2.5);
  path(ctx, [-13, 16, -11, 0, -9, -14, -8, -24, -2, -24, 2, -24, 8, -24, 9, -14, 11, 0, 13, 16], '#f1e3c2', 2.5);
  ctx.fillStyle = '#e2744a';
  ctx.fillRect(-11, 2, 22, 7);
  ctx.fillRect(-9, -13, 18, 6);
  path(ctx, [-9, -24, -9, -40, -4, -44, 0, -48, 4, -44, 9, -40, 9, -24], '#ffe9a8', 2.5);
  ctx.restore();
}

/** The Ninth Keeper: a broken survey ship, one wing left. */
export function drawWreck(ctx, x, y, scale, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5 + Math.sin(time * 0.12) * 0.2);
  ctx.scale(scale, scale);
  path(ctx, [6, 5, 16, 18, 18, 42, 0, 54, -16, 52, -22, 36, -12, 7], '#93a3ad', 2.5);
  path(ctx, [-6, -5, -20, -12, -36, -10, -38, -22, -30, -26, -16, -20, -6, -8], '#6d7d8e', 2.5);
  path(ctx, [32, 0, 30, -10, 8, -11, -26, -7, -30, -3, -24, 2, -28, 7, 8, 11, 30, 10, 32, 0], '#4c5a6e', 2.5);
  ctx.fillStyle = Math.sin(time * 3) > 0.4 ? '#ff6b57' : '#5b2f3a';
  ctx.beginPath();
  ctx.arc(-14, 0, 3.5, 0, 7);
  ctx.fill();
  ctx.restore();
}
