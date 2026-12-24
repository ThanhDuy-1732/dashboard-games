// The stage, Lantern Wharf at dusk: a glowing sky, tiled houses and boats of spectators, all kept
// softer than the inked fighters so they always read, a plank dock and lanterns that sway.
import { ARENA, VIEW } from '../config.js';

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export const SKY_TOP = '#1f1a45';
const DETAIL = 2; // the camera closes in, so the still picture is kept at twice the stage's size
const WATER = 470;
const POSTS = [24, 640, 1256];
const ROPE = 345;
const MOON = 700;

/** A street of tiled wharf houses standing on the far bank, lit from inside. */
function paintHouses(ctx, rnd, base, scale, walls, windowGlow) {
  for (let x = -20; x < VIEW.width + 40;) {
    const w = (74 + rnd() * 46) * scale;
    const h = (62 + rnd() * 74) * scale;
    const wall = walls[Math.floor(rnd() * walls.length)];
    ctx.fillStyle = wall;
    ctx.fillRect(x, base - h, w - 4, h);
    ctx.fillStyle = 'rgba(18,10,34,0.32)';
    ctx.fillRect(x, base - h, (w - 4) * 0.22, h);
    // A curved tile roof with a lighter ridge.
    ctx.beginPath();
    ctx.moveTo(x - 9 * scale, base - h + 5);
    ctx.quadraticCurveTo(x + w * 0.24, base - h - 7 * scale, x + w * 0.32, base - h - 25 * scale);
    ctx.lineTo(x + w * 0.66, base - h - 25 * scale);
    ctx.quadraticCurveTo(x + w * 0.74, base - h - 7 * scale, x + w + 5 * scale, base - h + 5);
    ctx.closePath();
    ctx.fillStyle = '#3c2147';
    ctx.fill();
    ctx.fillStyle = '#7c4260';
    ctx.fillRect(x + w * 0.31, base - h - 27 * scale, w * 0.36, 3 * scale);
    const size = 13 * scale;
    for (let wy = base - h + 13 * scale; wy < base - 24 * scale; wy += 27 * scale) {
      for (let wx = x + 13 * scale; wx < x + w - 22 * scale; wx += 25 * scale) {
        const on = rnd() < windowGlow;
        ctx.fillStyle = on ? '#ffc875' : '#2f2146';
        ctx.fillRect(wx, wy, size, size * 1.25);
        if (!on) continue;
        ctx.fillStyle = '#a3533c';
        ctx.fillRect(wx + size * 0.45, wy, size * 0.12, size * 1.25);
      }
    }
    x += w;
  }
}

/** One spectator: a soft body, a face with eyes, and sometimes a raised arm or a conical hat. */
function paintFan(ctx, rnd, x, y, size) {
  const clothes = ['#7d4168', '#4d4a86', '#8a5550', '#3f6680', '#6a4a8a'][Math.floor(rnd() * 5)];
  const skin = ['#c58a72', '#a86d5c', '#d09c80'][Math.floor(rnd() * 3)];
  ctx.fillStyle = clothes;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 1.5, size * 0.95, size * 1.35, 0, 0, Math.PI * 2);
  ctx.fill();
  if (rnd() < 0.4) {
    const side = rnd() < 0.5 ? -1 : 1;
    ctx.strokeStyle = clothes;
    ctx.lineWidth = size * 0.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + side * size * 0.6, y + size);
    ctx.lineTo(x + side * size * 1.25, y - size * 0.7);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(x + side * size * 1.3, y - size * 0.85, size * 0.27, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1730';
  if (rnd() < 0.4) {
    ctx.fillStyle = '#c79b62';
    ctx.beginPath();
    ctx.moveTo(x - size * 1.15, y - size * 0.22);
    ctx.lineTo(x, y - size * 1.2);
    ctx.lineTo(x + size * 1.15, y - size * 0.22);
    ctx.fill();
    ctx.fillStyle = '#2b1730';
  } else {
    ctx.beginPath();
    ctx.arc(x, y - size * 0.1, size * 0.76, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * size * 0.26, y + size * 0.14, size * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(x - size * 0.16, y + size * 0.38, size * 0.32, size * 0.1);
}

/** A moored sampan full of spectators under a woven awning. */
function paintBoat(ctx, rnd, x, w) {
  const y = 588;
  ctx.fillStyle = '#5b3445';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y - 72);
  ctx.quadraticCurveTo(x + w * 0.5, y - 104, x + w * 0.7, y - 72);
  ctx.lineTo(x + w * 0.7, y - 62);
  ctx.quadraticCurveTo(x + w * 0.5, y - 92, x + w * 0.3, y - 62);
  ctx.fill();
  ctx.fillRect(x + w * 0.31, y - 68, 4, 60);
  ctx.fillRect(x + w * 0.68, y - 68, 4, 60);
  for (let fx = x + 36; fx < x + w - 30; fx += 25 + rnd() * 9) paintFan(ctx, rnd, fx, y - 38 - rnd() * 12, 12);
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 38);
  ctx.quadraticCurveTo(x + w * 0.16, y - 6, x + w * 0.5, y - 8);
  ctx.quadraticCurveTo(x + w * 0.84, y - 6, x + w + 22, y - 38);
  ctx.quadraticCurveTo(x + w * 0.95, y + 24, x + w * 0.8, y + 26);
  ctx.lineTo(x + w * 0.2, y + 26);
  ctx.quadraticCurveTo(x + w * 0.05, y + 24, x - 22, y - 38);
  ctx.fillStyle = '#6b3a3a';
  ctx.fill();
  ctx.strokeStyle = '#c0784f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 20, y - 36);
  ctx.quadraticCurveTo(x + w * 0.16, y - 4, x + w * 0.5, y - 6);
  ctx.quadraticCurveTo(x + w * 0.84, y - 4, x + w + 20, y - 36);
  ctx.stroke();
}

function paintBackdrop(ctx) {
  const { width, height } = VIEW;
  const floor = ARENA.floor;
  const sky = ctx.createLinearGradient(0, 0, 0, WATER);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(0.42, '#463072');
  sky.addColorStop(0.72, '#a24a7c');
  sky.addColorStop(1, '#f49a6c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, floor);

  const rnd = seeded(7);
  for (let i = 0; i < 90; i += 1) {
    ctx.fillStyle = `rgba(255,240,225,${0.2 + rnd() * 0.5})`;
    ctx.fillRect(rnd() * width, rnd() * 250, 2, 2);
  }
  // Long evening clouds.
  for (let i = 0; i < 11; i += 1) {
    const x = rnd() * width;
    const y = 215 + rnd() * 130;
    ctx.fillStyle = `rgba(255,${160 + Math.round(rnd() * 40)},150,0.16)`;
    ctx.beginPath();
    ctx.ellipse(x, y, 90 + rnd() * 120, 7 + rnd() * 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // A big moon rising behind the town, well below the health bars.
  const moon = ctx.createRadialGradient(MOON, 366, 26, MOON, 366, 170);
  moon.addColorStop(0, 'rgba(255,238,200,0.75)');
  moon.addColorStop(1, 'rgba(255,190,150,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(MOON - 170, 196, 340, 274);
  ctx.beginPath();
  ctx.arc(MOON, 366, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#fff0cd';
  ctx.fill();
  ctx.fillStyle = 'rgba(232,190,150,0.45)';
  for (const [x, y, r] of [[-20, -14, 13], [18, 12, 17], [-8, 26, 8], [26, -24, 7]]) {
    ctx.beginPath();
    ctx.arc(MOON + x, 366 + y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#6b3d74';
  ctx.beginPath();
  ctx.moveTo(0, WATER);
  for (let x = 0; x <= width; x += 20) ctx.lineTo(x, 402 - Math.sin(x * 0.006) * 34 - Math.sin(x * 0.017) * 14);
  ctx.lineTo(width, WATER);
  ctx.fill();
  ctx.globalAlpha = 0.75;
  paintHouses(ctx, rnd, WATER - 4, 0.72, ['#7a4877', '#874f72', '#6a4480'], 0.35);
  ctx.globalAlpha = 1;
  paintHouses(ctx, rnd, WATER, 1, ['#8d4f5e', '#5a4b83', '#9a6152', '#4d5c86'], 0.6);

  // Harbour water carrying the sky and the town's lights.
  const water = ctx.createLinearGradient(0, WATER, 0, floor);
  water.addColorStop(0, '#a45a78');
  water.addColorStop(0.35, '#57427f');
  water.addColorStop(1, '#27305f');
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER, width, floor - WATER);
  for (let i = 0; i < 70; i += 1) {
    ctx.fillStyle = `rgba(255,${180 + Math.round(rnd() * 50)},130,${0.12 + rnd() * 0.2})`;
    ctx.fillRect(rnd() * width, WATER + 4 + rnd() * 90, 14 + rnd() * 46, 2);
  }
  for (const [x, w] of [[52, 330], [470, 340], [896, 330]]) paintBoat(ctx, rnd, x, w);

  // The dock: warm planks running toward the viewer.
  const deck = ctx.createLinearGradient(0, floor - 20, 0, height);
  deck.addColorStop(0, '#b9734a');
  deck.addColorStop(0.3, '#935539');
  deck.addColorStop(1, '#54301f');
  ctx.fillStyle = deck;
  ctx.fillRect(0, floor - 20, width, height - floor + 20);
  for (let i = -17; i <= 17; i += 1) {
    if (i % 3 === 0) {
      ctx.fillStyle = 'rgba(255,205,150,0.09)';
      path(ctx, [[width / 2 + i * 50, floor - 20], [width / 2 + (i + 1) * 50, floor - 20], [width / 2 + (i + 1) * 120, height], [width / 2 + i * 120, height]]);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(50,22,20,0.6)';
    ctx.lineWidth = 2;
    path(ctx, [[width / 2 + i * 50, floor - 20], [width / 2 + i * 120, height]]);
    ctx.stroke();
  }
  ctx.fillStyle = '#e0a06a';
  ctx.fillRect(0, floor - 22, width, 5);
  ctx.fillStyle = 'rgba(40,16,20,0.45)';
  ctx.fillRect(0, floor - 17, width, 4);
  // Posts at the dock's edge carry the lantern rope.
  for (const x of POSTS) {
    ctx.fillStyle = '#4a2832';
    ctx.fillRect(x - 9, ROPE - 8, 18, floor - ROPE);
    ctx.fillStyle = '#7b4540';
    ctx.fillRect(x - 9, ROPE - 8, 5, floor - ROPE);
    ctx.fillStyle = '#c98a55';
    ctx.fillRect(x - 13, ROPE - 16, 26, 10);
  }
}

function path(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}

let backdrop = null;

function getBackdrop() {
  if (backdrop) return backdrop;
  backdrop = document.createElement('canvas');
  backdrop.width = VIEW.width * DETAIL;
  backdrop.height = VIEW.height * DETAIL;
  const ctx = backdrop.getContext('2d');
  ctx.scale(DETAIL, DETAIL);
  paintBackdrop(ctx);
  return backdrop;
}

/** A ribbed silk lantern hanging from (x, y), swung by `sway`. */
function drawLantern(ctx, x, y, sway, hot) {
  const cx = x + sway;
  const cy = y + 34;
  const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, 78);
  glow.addColorStop(0, hot ? 'rgba(255,200,110,0.55)' : 'rgba(255,130,80,0.45)');
  glow.addColorStop(1, 'rgba(255,130,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 78, cy - 78, 156, 156);
  ctx.strokeStyle = '#3a1c28';
  ctx.lineWidth = 2;
  path(ctx, [[x, y], [cx, cy - 20]]);
  ctx.stroke();
  const silk = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24);
  silk.addColorStop(0, hot ? '#fff3c4' : '#ffc08a');
  silk.addColorStop(0.55, hot ? '#ffbe4d' : '#f2603c');
  silk.addColorStop(1, hot ? '#e8862c' : '#b32c30');
  ctx.fillStyle = silk;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 22, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(110,24,30,0.5)';
  ctx.lineWidth = 1.5;
  for (const rx of [7, 15, 22]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8b04c';
  ctx.fillRect(cx - 8, cy - 21, 16, 5);
  ctx.fillRect(cx - 8, cy + 16, 16, 5);
  ctx.strokeStyle = '#e8b04c';
  ctx.lineWidth = 3;
  path(ctx, [[cx, cy + 20], [cx - sway * 0.5, cy + 36]]);
  ctx.stroke();
}

/** Paint the stage for frame `frame`: the cached backdrop, moving water glints and swaying lanterns. */
export function drawStage(ctx, frame) {
  ctx.drawImage(getBackdrop(), 0, 0, VIEW.width, VIEW.height);
  // Moonlight glints on the water.
  for (let i = 0; i < 9; i += 1) {
    const w = 74 - i * 5 + Math.sin(frame * 0.05 + i) * 12;
    ctx.fillStyle = `rgba(255,236,200,${0.42 - i * 0.03})`;
    ctx.fillRect(MOON - w / 2 + Math.sin(frame * 0.03 + i * 1.7) * 8, WATER + 5 + i * 7, w, 2.5);
  }
  // Rope between the posts, hung above the fighters' heads, and lanterns that sway.
  for (let i = 1; i < POSTS.length; i += 1) {
    const [x0, x1] = [POSTS[i - 1], POSTS[i]];
    ctx.strokeStyle = '#3a1c28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, ROPE);
    ctx.quadraticCurveTo((x0 + x1) / 2, ROPE + 44, x1, ROPE);
    ctx.stroke();
    for (let k = 1; k <= 4; k += 1) {
      const t = k / 5;
      const x = x0 + (x1 - x0) * t;
      drawLantern(ctx, x, ROPE + 88 * t * (1 - t), Math.sin(frame * 0.04 + x) * 4, k % 2 === 0);
    }
  }
}
