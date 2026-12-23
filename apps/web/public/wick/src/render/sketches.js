// Ink-and-wash drawings of every kind of find, for the log, the discovery card and the ground scan.
// Each draws inside a 100 x 100 square centred on 0, 0.

const INK = '#3a2438';

function shape(ctx, fill, build, line = 3.2) {
  ctx.beginPath();
  build(ctx);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (line) {
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

const polygon = (...points) => (c) => {
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
const circle = (x, y, r) => (c) => c.arc(x, y, r, 0, Math.PI * 2);

const SKETCHES = {
  ember(ctx) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const far = i % 2 ? 44 : 37;
      shape(ctx, null, (c) => { c.moveTo(Math.cos(a) * 31, Math.sin(a) * 31); c.lineTo(Math.cos(a) * far, Math.sin(a) * far); });
    }
    shape(ctx, '#f0653f', polygon([0, -27], [21, -13], [24, 11], [5, 27], [-19, 20], [-25, -4], [-14, -20]));
    shape(ctx, '#ffb347', polygon([0, -27], [21, -13], [4, -2], [-14, -20]), 2.2);
    shape(ctx, '#fff0b5', polygon([4, -2], [12, 9], [1, 17], [-9, 6]), 2);
  },
  seep(ctx) {
    shape(ctx, '#d9a441', (c) => { c.moveTo(0, -38); c.bezierCurveTo(8, -16, 27, -4, 25, 12); c.arc(0, 12, 25, 0, Math.PI); c.bezierCurveTo(-27, -4, -8, -16, 0, -38); });
    shape(ctx, '#ffe29a', (c) => c.ellipse(-9, 12, 5, 11, 0.4, 0, 7), 0);
    shape(ctx, null, (c) => { c.moveTo(-42, 38); c.quadraticCurveTo(-20, 30, 0, 39); c.quadraticCurveTo(20, 47, 42, 37); });
  },
  sextant(ctx) {
    shape(ctx, '#d9a441', (c) => { c.moveTo(0, -38); c.lineTo(34, 24); c.quadraticCurveTo(0, 44, -34, 24); c.closePath(); });
    shape(ctx, '#f4e3bd', (c) => { c.moveTo(0, -20); c.lineTo(20, 18); c.quadraticCurveTo(0, 28, -20, 18); c.closePath(); });
    shape(ctx, null, (c) => { c.moveTo(0, -38); c.lineTo(12, 36); });
    shape(ctx, '#57b7a8', circle(0, -38, 7));
    for (let i = -3; i <= 3; i++) shape(ctx, null, (c) => { c.moveTo(i * 9, 31 - Math.abs(i)); c.lineTo(i * 8, 25 - Math.abs(i)); }, 2);
  },
  veil(ctx) {
    ['#2f9c9b', '#57b7a8', '#a7dcc6'].forEach((color, i) => shape(ctx, color, (c) => {
      const s = i * 9;
      c.moveTo(-38 + s, -30); c.quadraticCurveTo(0, -42 + s, 38 - s, -30);
      c.bezierCurveTo(26 - s, -4, 44 - s, 10, 30 - s, 38); c.quadraticCurveTo(8, 24 + s / 2, 0, 38); c.quadraticCurveTo(-8, 24 + s / 2, -30 + s, 38);
      c.bezierCurveTo(-44 + s, 10, -26 + s, -4, -38 + s, -30);
    }));
  },
  chimes(ctx) {
    shape(ctx, '#b8743c', (c) => c.rect(-36, -38, 72, 9));
    [[-27, 40], [-9, 56], [9, 48], [27, 34]].forEach(([x, long], i) => {
      shape(ctx, null, (c) => { c.moveTo(x, -29); c.lineTo(x, -20); }, 2);
      shape(ctx, i % 2 ? '#a7dcc6' : '#57b7a8', (c) => c.rect(x - 6, -20, 12, long));
    });
  },
  lung(ctx) {
    for (const s of [-1, 1]) shape(ctx, s < 0 ? '#58a06a' : '#8cc474', (c) => { c.moveTo(s * 5, -18); c.bezierCurveTo(s * 44, -26, s * 46, 26, s * 24, 38); c.bezierCurveTo(s * 8, 42, s * 3, 18, s * 5, -18); });
    shape(ctx, '#e7ef9d', (c) => c.rect(-5, -42, 10, 32));
    [[-24, 6], [-18, 22], [22, 2], [20, 20], [30, 12]].forEach(([x, y]) => shape(ctx, '#e7ef9d', circle(x, y, 4), 1.8));
  },
  chart(ctx) {
    shape(ctx, '#bfe3ee', polygon([-38, -32], [30, -38], [40, 30], [-30, 38]));
    const stars = [[-22, -14], [-4, -22], [14, -8], [4, 12], [24, 20]];
    shape(ctx, null, (c) => stars.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))), 2);
    stars.forEach(([x, y]) => shape(ctx, '#fff', circle(x, y, 4), 2));
    shape(ctx, '#2a1a33', circle(-16, 18, 9));
  },
  tank(ctx) {
    shape(ctx, '#d9a441', (c) => { c.moveTo(-10, -26); c.bezierCurveTo(-40, -14, -38, 38, -20, 40); c.lineTo(20, 40); c.bezierCurveTo(38, 38, 40, -14, 10, -26); c.closePath(); });
    shape(ctx, '#f0653f', (c) => { c.moveTo(-31, 12); c.quadraticCurveTo(0, 22, 31, 12); c.quadraticCurveTo(33, 36, 20, 40); c.lineTo(-20, 40); c.quadraticCurveTo(-33, 36, -31, 12); });
    shape(ctx, '#b8743c', (c) => c.rect(-11, -42, 22, 16));
  },
  crystal(ctx) {
    shape(ctx, '#9a5fc4', polygon([-30, 38], [-38, 2], [-24, -14], [-10, 38]));
    shape(ctx, '#ffc2e8', polygon([-12, 38], [-16, -26], [0, -44], [14, -24], [12, 38]));
    shape(ctx, '#c48be0', polygon([12, 38], [20, -4], [34, -14], [40, 10], [32, 38]));
    shape(ctx, null, (c) => { c.moveTo(0, -44); c.lineTo(0, 38); }, 2);
  },
  lamp(ctx) {
    shape(ctx, null, (c) => c.arc(0, -26, 15, Math.PI, 0));
    shape(ctx, '#4c5a6e', polygon([-18, -26], [18, -26], [24, -15], [-24, -15]));
    shape(ctx, '#8fe0d0', (c) => c.rect(-19, -15, 38, 40));
    shape(ctx, '#ffffff', (c) => { c.moveTo(0, -8); c.bezierCurveTo(12, 6, 9, 18, 0, 18); c.bezierCurveTo(-9, 18, -12, 6, 0, -8); }, 2);
    shape(ctx, '#4c5a6e', (c) => c.rect(-25, 25, 50, 12));
  },
  bellows(ctx) {
    shape(ctx, '#e2744a', (c) => { c.moveTo(0, 38); c.bezierCurveTo(-62, 0, -30, -46, 0, -18); c.bezierCurveTo(30, -46, 62, 0, 0, 38); });
    [-12, 0, 12].forEach((y) => shape(ctx, null, (c) => { c.moveTo(-30 + Math.abs(y - 0) * 0.5, y); c.quadraticCurveTo(0, y + 9, 30 - Math.abs(y) * 0.5, y); }, 2.4));
    shape(ctx, '#b8743c', (c) => c.rect(-5, -42, 10, 22));
  },
  door(ctx) {
    shape(ctx, '#26304a', (c) => { c.moveTo(-28, 40); c.lineTo(-28, -12); c.arc(0, -12, 28, Math.PI, 0); c.lineTo(28, 40); c.closePath(); });
    shape(ctx, '#8fe0d0', (c) => { c.moveTo(-14, 40); c.lineTo(-14, -10); c.arc(0, -10, 14, Math.PI, 0); c.lineTo(14, 40); c.closePath(); });
    shape(ctx, '#fff', circle(7, 16, 3), 2);
  },
  wreck(ctx) {
    shape(ctx, '#93a3ad', (c) => { c.moveTo(-6, 4); c.bezierCurveTo(-18, 24, -10, 44, 8, 42); c.bezierCurveTo(24, 38, 16, 14, 10, 4); });
    shape(ctx, '#6d7d8e', polygon([-40, -2], [-26, -13], [24, -13], [42, 0], [22, 11], [-24, 10], [-32, 4]));
    shape(ctx, null, (c) => { c.arc(4, -22, 10, Math.PI * 1.1, Math.PI * 1.9); c.moveTo(-13, -25); c.arc(4, -22, 19, Math.PI * 1.1, Math.PI * 1.9); });
    shape(ctx, '#f0653f', circle(-16, -1, 4), 2);
  },
};

export function drawSketch(ctx, art, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  SKETCHES[art](ctx);
  ctx.restore();
}

/** A sketch on its own small canvas, for the log and the cards. */
export function sketchCanvas(art, size) {
  const canvas = document.createElement('canvas');
  canvas.width = size * 2;
  canvas.height = size * 2;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  drawSketch(canvas.getContext('2d'), art, size, size, size * 1.9);
  return canvas;
}
