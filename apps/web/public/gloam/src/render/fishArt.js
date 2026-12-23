// Draws every species from its look: body shading, fins, a swinging tail, its pattern, eye and whiskers.
export function drawFish(ctx, sp, x, y, len, opts = {}) {
  const { facing = 1, t = 0, alpha = 1, angle = 0, thrash = 0, dark = 0, glow = 0 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(facing, 1);
  if (sp.look.tail === 'eel') drawEel(ctx, sp.look, len, t, thrash, dark, glow);
  else drawBodyFish(ctx, sp.look, len, t, thrash, dark);
  ctx.restore();
}

function drawBodyFish(ctx, look, L, t, thrash, dark) {
  const h = L * look.height;
  const nose = look.snout ? L * 0.56 : L * 0.5;
  const swing = Math.sin(t * (6 + thrash * 12)) * (0.16 + thrash * 0.35);

  // tail, hinged at the tail root so it swings
  ctx.save();
  ctx.translate(-L * 0.34, 0);
  ctx.rotate(swing);
  ctx.fillStyle = look.fin;
  ctx.beginPath();
  if (look.tail === 'fork') {
    ctx.moveTo(4, 0);
    ctx.quadraticCurveTo(-L * 0.08, -h * 0.2, -L * 0.2, -h * 0.66);
    ctx.quadraticCurveTo(-L * 0.12, 0, -L * 0.2, h * 0.66);
    ctx.quadraticCurveTo(-L * 0.08, h * 0.2, 4, 0);
  } else if (look.tail === 'shark') {
    ctx.moveTo(4, -h * 0.12);
    ctx.quadraticCurveTo(-L * 0.1, -h * 0.4, -L * 0.22, -h * 0.9);
    ctx.quadraticCurveTo(-L * 0.15, -h * 0.1, -L * 0.13, h * 0.08);
    ctx.quadraticCurveTo(-L * 0.1, h * 0.35, -L * 0.12, h * 0.42);
    ctx.quadraticCurveTo(-L * 0.04, h * 0.2, 4, h * 0.12);
  } else {
    ctx.moveTo(4, -h * 0.14);
    ctx.bezierCurveTo(-L * 0.12, -h * 0.6, -L * 0.21, -h * 0.32, -L * 0.2, 0);
    ctx.bezierCurveTo(-L * 0.21, h * 0.32, -L * 0.12, h * 0.6, 4, h * 0.14);
  }
  ctx.fill();
  ctx.restore();

  // dorsal and anal fins
  ctx.fillStyle = look.fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.14, -h * 0.42);
  ctx.quadraticCurveTo(-L * 0.02, -h * 1.0, -L * 0.16, -h * 0.64);
  ctx.lineTo(-L * 0.22, -h * 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-L * 0.05, h * 0.42);
  ctx.quadraticCurveTo(-L * 0.14, h * 0.8, -L * 0.24, h * 0.3);
  ctx.fill();

  // body
  const body = new Path2D();
  body.moveTo(nose, 0);
  body.bezierCurveTo(L * 0.4, -h * 0.64, L * 0.02, -h * 0.62, -L * 0.36, -h * 0.16);
  body.quadraticCurveTo(-L * 0.43, 0, -L * 0.36, h * 0.16);
  body.bezierCurveTo(L * 0.02, h * 0.6, L * 0.4, h * 0.56, nose, 0);
  const g = ctx.createLinearGradient(0, -h * 0.55, 0, h * 0.55);
  g.addColorStop(0, look.back);
  g.addColorStop(0.48, look.side);
  g.addColorStop(1, look.belly);
  ctx.fillStyle = g;
  ctx.fill(body);

  ctx.save();
  ctx.clip(body);
  drawPattern(ctx, look, L, h);
  // a sheen along the back, a lateral line, then the water's darkness
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1, h * 0.06);
  ctx.beginPath();
  ctx.moveTo(L * 0.38, -h * 0.3);
  ctx.quadraticCurveTo(0, -h * 0.5, -L * 0.3, -h * 0.18);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(30,30,30,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(L * 0.3, -h * 0.05);
  ctx.quadraticCurveTo(0, -h * 0.1, -L * 0.36, 0);
  ctx.stroke();
  if (dark > 0) {
    ctx.fillStyle = `rgba(2,8,20,${dark})`;
    ctx.fillRect(-L, -h * 2, L * 2, h * 4);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(10,10,10,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke(body);

  // gill, pectoral fin, eye, mouth, whiskers
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(L * 0.42, 0, h * 0.42, Math.PI * 0.72, Math.PI * 1.28);
  ctx.stroke();
  ctx.fillStyle = look.fin;
  ctx.globalAlpha *= 0.85;
  ctx.beginPath();
  ctx.moveTo(L * 0.24, h * 0.12);
  ctx.quadraticCurveTo(L * 0.1, h * 0.42, L * 0.08, h * 0.18);
  ctx.fill();
  ctx.globalAlpha /= 0.85;
  const er = Math.max(2.2, h * 0.11);
  const ex = nose - L * 0.13;
  ctx.fillStyle = '#f8f4e6';
  ctx.beginPath();
  ctx.arc(ex, -h * 0.1, er, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(ex + er * 0.2, -h * 0.1, er * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.moveTo(nose - 1, h * 0.04);
  ctx.lineTo(nose - L * 0.06, h * 0.1);
  ctx.stroke();
  if (look.whiskers) {
    ctx.strokeStyle = look.belly;
    ctx.lineWidth = 1.2;
    for (const k of [0, 1]) {
      ctx.beginPath();
      ctx.moveTo(nose - L * 0.03, h * 0.12);
      ctx.quadraticCurveTo(nose + L * 0.04, h * (0.4 + k * 0.2), nose - L * 0.02 + k * 4, h * (0.6 + k * 0.25));
      ctx.stroke();
    }
  }
}

function drawPattern(ctx, look, L, h) {
  switch (look.pattern) {
    case 'bars':
      ctx.fillStyle = 'rgba(30,48,12,0.45)';
      for (let i = 0; i < 5; i++) ctx.fillRect(L * 0.22 - i * L * 0.12, -h, L * 0.045, h * 1.5);
      break;
    case 'spots':
      ctx.fillStyle = 'rgba(236,232,170,0.75)';
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.ellipse(-L * 0.32 + ((i * 37) % 100) / 100 * L * 0.64, (((i * 53) % 100) / 100 - 0.5) * h * 0.7, h * 0.09, h * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'waves':
      ctx.strokeStyle = 'rgba(20,50,100,0.65)';
      ctx.lineWidth = Math.max(1.2, h * 0.07);
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        for (let x = -L * 0.4; x <= L * 0.3; x += 3) {
          const y = -h * 0.42 + k * h * 0.1 + Math.sin(x * 0.25) * h * 0.06;
          if (x === -L * 0.4) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    case 'scales':
      ctx.strokeStyle = 'rgba(80,40,10,0.28)';
      ctx.lineWidth = 1;
      for (let x = -L * 0.32; x < L * 0.3; x += h * 0.2) {
        for (let y = -h * 0.5; y < h * 0.5; y += h * 0.18) {
          ctx.beginPath();
          ctx.arc(x + ((y / (h * 0.18)) % 2 ? h * 0.1 : 0), y, h * 0.1, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
        }
      }
      break;
    case 'mottle':
      ctx.fillStyle = 'rgba(25,22,18,0.4)';
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.ellipse(-L * 0.3 + ((i * 41) % 100) / 100 * L * 0.6, (((i * 29) % 100) / 100 - 0.6) * h * 0.6, h * 0.14, h * 0.09, i, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'scutes':
      ctx.fillStyle = 'rgba(225,222,205,0.8)';
      for (let x = -L * 0.3; x < L * 0.36; x += L * 0.06) {
        for (const yy of [-h * 0.3, h * 0.12]) {
          ctx.beginPath();
          ctx.moveTo(x, yy - h * 0.07);
          ctx.lineTo(x + L * 0.02, yy);
          ctx.lineTo(x, yy + h * 0.07);
          ctx.lineTo(x - L * 0.02, yy);
          ctx.fill();
        }
      }
      break;
    default:
      break;
  }
}

function drawEel(ctx, look, L, t, thrash, dark, glow) {
  const h = L * look.height;
  const pts = [];
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    pts.push({ x: L * 0.5 - u * L, y: Math.sin(u * 5.5 - t * (5 + thrash * 8)) * h * 1.1 * u * (1 + thrash) });
  }
  const stroke = (color, widthAt) => {
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (let i = 0; i < segs; i++) {
      ctx.lineWidth = widthAt(i / segs);
      ctx.beginPath();
      ctx.moveTo(pts[i].x, pts[i].y);
      ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
      ctx.stroke();
    }
  };
  stroke(look.fin, (u) => h * 1.5 * (1 - u * 0.7) + 3);
  stroke(look.back, (u) => h * 1.15 * (1 - u * 0.75) + 1);
  ctx.save();
  ctx.translate(0, h * 0.18);
  stroke(look.belly, (u) => h * 0.35 * (1 - u * 0.8));
  ctx.restore();
  if (dark > 0) stroke(`rgba(2,8,20,${dark * 0.8})`, (u) => h * 1.15 * (1 - u * 0.75) + 1);
  // glowing spots along the flank
  ctx.save();
  ctx.fillStyle = '#8ff7e2';
  ctx.shadowColor = '#5ff0d0';
  ctx.shadowBlur = 8 + glow * 10;
  for (let i = 1; i < segs; i += 2) {
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y - h * 0.15, Math.max(1.3, h * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#d8f6ff';
  ctx.beginPath();
  ctx.arc(L * 0.44, pts[0].y - h * 0.2, Math.max(2, h * 0.22), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(L * 0.45, pts[0].y - h * 0.2, Math.max(1.2, h * 0.12), 0, Math.PI * 2);
  ctx.fill();
}
