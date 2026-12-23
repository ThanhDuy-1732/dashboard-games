// What stands on each world: ribs, coral, mushrooms, spires, shards, chimneys and dead lamps.
// Every landmark is drawn upward from 0, 0 with a dark body and one lit edge.

function lit(ctx, body, edge, build, line = 3) {
  ctx.beginPath();
  build(ctx);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.translate(3.5, 3);
  ctx.beginPath();
  build(ctx);
  ctx.strokeStyle = edge;
  ctx.lineWidth = line * 2;
  ctx.stroke();
  ctx.restore();
}

const LANDMARKS = {
  bone(ctx, size, r, body, edge) {
    const ribs = 4 + Math.floor(r * 3);
    for (let i = 0; i < ribs; i++) {
      const x = (i - ribs / 2) * size * 0.3;
      const tall = size * (0.75 + 0.45 * Math.sin(((i + 1) / (ribs + 1)) * Math.PI));
      lit(ctx, body, edge, (c) => {
        c.moveTo(x - size * 0.05, 14);
        c.bezierCurveTo(x - size * 0.22, -tall * 0.6, x + size * 0.02, -tall, x + size * 0.42, -tall * 1.02);
        c.bezierCurveTo(x + size * 0.12, -tall * 0.88, x - size * 0.02, -tall * 0.5, x + size * 0.07, 14);
      });
    }
  },
  ocean(ctx, size, r, body, edge) {
    if (r > 0.6) {
      lit(ctx, body, edge, (c) => {
        c.moveTo(-size * 0.8, 14); c.bezierCurveTo(-size * 0.75, -size * 1.1, size * 0.7, -size * 1.2, size * 0.8, 14);
        c.lineTo(size * 0.45, 14); c.bezierCurveTo(size * 0.4, -size * 0.7, -size * 0.35, -size * 0.7, -size * 0.42, 14);
      });
      return;
    }
    for (let i = -2; i <= 2; i++) {
      const tall = size * (0.9 - Math.abs(i) * 0.18 + r * 0.3);
      lit(ctx, body, edge, (c) => {
        c.moveTo(i * size * 0.2 - 6, 14); c.quadraticCurveTo(i * size * 0.16, -tall * 0.5, i * size * 0.3 - 5, -tall);
        c.arc(i * size * 0.3, -tall, size * 0.09, Math.PI, 0); c.quadraticCurveTo(i * size * 0.2 + 8, -tall * 0.5, i * size * 0.2 + 7, 14);
      });
    }
  },
  moss(ctx, size, r, body, edge) {
    for (const [x, s] of [[0, 1], [size * 0.42, 0.5 + r * 0.2], [-size * 0.36, 0.4]]) {
      const tall = size * s * 1.15;
      const cap = size * s * 0.5;
      lit(ctx, body, edge, (c) => { c.moveTo(x - cap * 0.2, 14); c.quadraticCurveTo(x - cap * 0.02, -tall * 0.5, x - cap * 0.14, -tall); c.lineTo(x + cap * 0.14, -tall); c.quadraticCurveTo(x + cap * 0.1, -tall * 0.5, x + cap * 0.22, 14); });
      lit(ctx, body, edge, (c) => { c.moveTo(x - cap, -tall * 0.92); c.bezierCurveTo(x - cap * 0.8, -tall * 1.45, x + cap * 0.8, -tall * 1.45, x + cap, -tall * 0.92); c.quadraticCurveTo(x, -tall * 1.04, x - cap, -tall * 0.92); });
      ctx.fillStyle = edge;
      for (let i = -1; i <= 1; i++) ctx.fillRect(x + i * cap * 0.5 - 2, -tall * 0.94, 4, cap * 0.22);
    }
  },
  ice(ctx, size, r, body, edge) {
    for (const [x, s, lean] of [[-size * 0.3, 0.7, -0.14], [size * 0.28, 0.6 + r * 0.3, 0.2], [0, 1.25, 0.04]]) {
      lit(ctx, body, edge, (c) => { c.moveTo(x - size * 0.2, 14); c.lineTo(x + lean * size - size * 0.07, -size * s * 0.8); c.lineTo(x + lean * size, -size * s); c.lineTo(x + lean * size + size * 0.08, -size * s * 0.74); c.lineTo(x + size * 0.2, 14); });
    }
  },
  shard(ctx, size, r, body, edge) {
    for (const [x, y, s] of [[0, 0, 1], [size * 0.5, -size * 0.75, 0.42], [-size * 0.45, -size * (0.9 + r * 0.3), 0.3]]) {
      lit(ctx, body, edge, (c) => { c.moveTo(x - size * s * 0.26, y + (y ? 0 : 14)); c.lineTo(x - size * s * 0.34, y - size * s * 0.6); c.lineTo(x + size * s * 0.05, y - size * s * 1.15); c.lineTo(x + size * s * 0.32, y - size * s * 0.5); c.lineTo(x + size * s * 0.14, y + (y ? size * s * 0.25 : 14)); });
    }
  },
  lava(ctx, size, r, body, edge) {
    lit(ctx, body, edge, (c) => { c.moveTo(-size * 0.55, 14); c.quadraticCurveTo(-size * 0.2, -size * 0.3, -size * 0.17, -size * (0.9 + r * 0.4)); c.lineTo(size * 0.15, -size * (0.86 + r * 0.4)); c.quadraticCurveTo(size * 0.2, -size * 0.3, size * 0.6, 14); });
    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.ellipse(-size * 0.01, -size * (0.88 + r * 0.4), size * 0.15, size * 0.05, 0, 0, 7);
    ctx.fill();
  },
  hush(ctx, size, r, body, edge) {
    const tall = size * (1 + r * 0.6);
    lit(ctx, body, edge, (c) => { c.rect(-5, -tall, 10, tall + 14); });
    lit(ctx, body, edge, (c) => { c.moveTo(-size * 0.17, -tall); c.lineTo(size * 0.17, -tall); c.lineTo(size * 0.1, -tall - size * 0.32); c.lineTo(-size * 0.1, -tall - size * 0.32); });
    if (r > 0.45) {
      const glow = ctx.createRadialGradient(0, -tall - size * 0.14, 2, 0, -tall - size * 0.14, size * 0.7);
      glow.addColorStop(0, 'rgba(143,224,208,.75)');
      glow.addColorStop(1, 'rgba(143,224,208,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-size, -tall - size, size * 2, size * 1.8);
    }
  },
};

export function drawLandmark(ctx, kind, x, y, size, r, body, edge) {
  ctx.save();
  ctx.translate(x, y);
  if (r < 0.5) ctx.scale(-1, 1);
  LANDMARKS[kind](ctx, size, r, body, edge);
  ctx.restore();
}
