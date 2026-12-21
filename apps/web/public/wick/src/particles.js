// Dust, sparks, exhaust and weather: short-lived dots that drift and fade.

export function createParticles(limit = 600) {
  const dots = [];

  function spawn(x, y, vx, vy, life, size, color, drag = 0.6) {
    if (dots.length >= limit) dots.shift();
    dots.push({ x, y, vx, vy, life, full: life, size, color, drag });
  }

  function burst(x, y, count, speed, life, size, colors) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const push = speed * (0.3 + Math.random() * 0.7);
      spawn(x, y, Math.cos(angle) * push, Math.sin(angle) * push, life * (0.5 + Math.random() * 0.5), size * (0.5 + Math.random()), colors[i % colors.length], 1.6);
    }
  }

  function update(dt) {
    for (let i = dots.length - 1; i >= 0; i--) {
      const dot = dots[i];
      dot.life -= dt;
      if (dot.life <= 0) {
        dots.splice(i, 1);
        continue;
      }
      const slow = Math.exp(-dot.drag * dt);
      dot.vx *= slow;
      dot.vy *= slow;
      dot.x += dot.vx * dt;
      dot.y += dot.vy * dt;
    }
  }

  function draw(ctx) {
    for (const dot of dots) {
      const left = dot.life / dot.full;
      ctx.globalAlpha = Math.min(1, left * 1.5);
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, dot.size * (0.35 + left * 0.65), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return { spawn, burst, update, draw, clear: () => { dots.length = 0; } };
}
