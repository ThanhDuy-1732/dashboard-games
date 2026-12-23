// The stage, Lantern Wharf at dusk: a cool sky and harbour kept dark and low in contrast so the
// fighters always read against it, a plank dock to stand on and a string of lanterns that sway.
import { ARENA, VIEW } from '../config.js';

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function paintBackdrop(ctx) {
  const { width, height } = VIEW;
  const floor = ARENA.floor;
  const sky = ctx.createLinearGradient(0, 0, 0, floor - 120);
  sky.addColorStop(0, '#141228');
  sky.addColorStop(0.55, '#2b2246');
  sky.addColorStop(1, '#5a3a4e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, floor);

  const rnd = seeded(7);
  for (let i = 0; i < 90; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.15 + rnd() * 0.4})`;
    ctx.fillRect(rnd() * width, rnd() * 260, 2, 2);
  }
  // A big pale moon low over the harbour.
  const moon = ctx.createRadialGradient(930, 170, 10, 930, 170, 140);
  moon.addColorStop(0, 'rgba(255,236,210,0.9)');
  moon.addColorStop(0.35, 'rgba(255,220,190,0.35)');
  moon.addColorStop(1, 'rgba(255,200,170,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(780, 20, 300, 300);
  ctx.beginPath();
  ctx.arc(930, 170, 46, 0, Math.PI * 2);
  ctx.fillStyle = '#f4dcc4';
  ctx.fill();

  // Far headland and a lighthouse, then the near town roofs.
  ctx.fillStyle = '#231b33';
  ctx.beginPath();
  ctx.moveTo(0, 400);
  for (let x = 0; x <= width; x += 40) ctx.lineTo(x, 380 - Math.sin(x * 0.006) * 40 - Math.sin(x * 0.017) * 14);
  ctx.lineTo(width, 470);
  ctx.lineTo(0, 470);
  ctx.fill();
  ctx.fillStyle = '#2d2240';
  ctx.fillRect(150, 300, 22, 90);
  ctx.beginPath();
  ctx.moveTo(146, 300);
  ctx.lineTo(161, 280);
  ctx.lineTo(176, 300);
  ctx.fill();
  ctx.fillStyle = '#1a1526';
  for (let x = 0; x < width; x += 70) {
    const h = 40 + rnd() * 60;
    ctx.fillRect(x, 470 - h, 62, h);
    ctx.beginPath();
    ctx.moveTo(x - 4, 470 - h);
    ctx.lineTo(x + 31, 470 - h - 26);
    ctx.lineTo(x + 66, 470 - h);
    ctx.fill();
    if (rnd() < 0.6) {
      ctx.fillStyle = 'rgba(255,190,110,0.45)';
      ctx.fillRect(x + 14 + rnd() * 30, 470 - h + 14, 8, 10);
      ctx.fillStyle = '#1a1526';
    }
  }
  // Harbour water between the town and the dock.
  const water = ctx.createLinearGradient(0, 470, 0, floor - 20);
  water.addColorStop(0, '#1d2a40');
  water.addColorStop(1, '#101a2a');
  ctx.fillStyle = water;
  ctx.fillRect(0, 470, width, floor - 490);
  // A moored boat silhouette.
  ctx.fillStyle = '#121019';
  ctx.beginPath();
  ctx.moveTo(1000, 520);
  ctx.lineTo(1180, 520);
  ctx.lineTo(1150, 548);
  ctx.lineTo(1030, 548);
  ctx.fill();
  ctx.fillRect(1086, 430, 5, 92);

  // The dock: planks running toward the viewer.
  const deck = ctx.createLinearGradient(0, floor - 20, 0, height);
  deck.addColorStop(0, '#4a3326');
  deck.addColorStop(1, '#22160f');
  ctx.fillStyle = deck;
  ctx.fillRect(0, floor - 20, width, height - floor + 20);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = -16; i <= 16; i += 1) {
    ctx.beginPath();
    ctx.moveTo(width / 2 + i * 50, floor - 20);
    ctx.lineTo(width / 2 + i * 120, height);
    ctx.stroke();
  }
  for (const y of [floor - 20, floor + 18, floor + 64]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,210,150,0.07)';
  ctx.fillRect(0, floor - 20, width, 6);
  // Posts at the dock's edge.
  for (const x of [40, 640, 1240]) {
    ctx.fillStyle = '#2a1c14';
    ctx.fillRect(x - 9, floor - 170, 18, 160);
    ctx.fillStyle = '#3a281c';
    ctx.fillRect(x - 12, floor - 176, 24, 10);
  }
}

let backdrop = null;

function getBackdrop() {
  if (backdrop) return backdrop;
  backdrop = document.createElement('canvas');
  backdrop.width = VIEW.width;
  backdrop.height = VIEW.height;
  paintBackdrop(backdrop.getContext('2d'));
  return backdrop;
}

/** Paint the stage for frame `frame`: the cached backdrop, moving water glints and swaying lanterns. */
export function drawStage(ctx, frame) {
  ctx.drawImage(getBackdrop(), 0, 0);
  const floor = ARENA.floor;
  // Moonlight glints on the water.
  for (let i = 0; i < 14; i += 1) {
    const y = 480 + i * 7;
    const w = 60 - i * 3 + Math.sin(frame * 0.05 + i) * 10;
    ctx.fillStyle = `rgba(255,225,200,${0.18 - i * 0.01})`;
    ctx.fillRect(930 - w / 2 + Math.sin(frame * 0.03 + i * 1.7) * 8, y, w, 2);
  }
  // Rope between the posts, and lanterns that sway.
  ctx.strokeStyle = '#18100c';
  ctx.lineWidth = 2;
  for (const [x0, x1] of [[40, 640], [640, 1240]]) {
    ctx.beginPath();
    ctx.moveTo(x0, floor - 168);
    ctx.quadraticCurveTo((x0 + x1) / 2, floor - 120, x1, floor - 168);
    ctx.stroke();
    for (let k = 1; k <= 3; k += 1) {
      const t = k / 4;
      const x = x0 + (x1 - x0) * t;
      const y = floor - 168 + 4 * 48 * t * (1 - t) * 0.5 * 2;
      const sway = Math.sin(frame * 0.04 + x) * 4;
      const glow = ctx.createRadialGradient(x + sway, y + 22, 2, x + sway, y + 22, 46);
      glow.addColorStop(0, 'rgba(255,170,90,0.45)');
      glow.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x + sway - 46, y - 24, 92, 92);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + sway, y + 10);
      ctx.stroke();
      ctx.fillStyle = '#e8863e';
      ctx.beginPath();
      ctx.ellipse(x + sway, y + 22, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd28a';
      ctx.fillRect(x + sway - 3, y + 16, 6, 12);
    }
  }
}
