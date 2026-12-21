// The view after landing: painted sky, two far ridges, then the ground the rover drives on, cut open to show what is buried.
import { hash, noise } from '../random.js';
import { ventStrength } from '../terrain.js';
import { wickLife } from '../voyage.js';
import { worldById } from '../worlds.js';
import { drawLandmark } from './landmarks.js';
import { drawSketch } from './sketches.js';
import { drawLander, drawRover } from './vessels.js';

const BURIED = 92;

export function drawGround(view, voyage, expedition, scene) {
  const { sky, ctx, width, height, camera } = view;
  const { world, terrain, rover } = expedition;
  const { time, particles } = scene;
  const palette = world.ground;
  const life = wickLife(voyage);
  const open = camera.centreX * 2;
  const scale = height / 800;
  const eye = camera.groundX;
  const horizon = height * 0.72 + camera.groundY * scale;
  const toX = (x) => camera.centreX + (x - eye) * scale;
  const toY = (y) => horizon - y * scale;

  const { body, x, y, size } = world.sky;
  const glow = body === 'wick' ? { x: open * x, y: height * y } : { x: open * 0.8, y: height * 0.16 };
  sky.drawSky({ drift: { x: eye, y: 0 }, glow, time, life, ground: palette });
  sky.drawBody({ ...glow, radius: body === 'wick' ? height * size : height * 0.035, kind: 'star', time, life });
  if (body !== 'wick') {
    const other = worldById[body];
    sky.drawBody({ x: open * x - eye * 0.012, y: height * y, radius: height * size, kind: other.kind, colors: other.colors, seed: 5, time, light: { x: 0.85, y: -0.4 } });
  }

  ctx.clearRect(0, 0, width, height);
  drawRidge(ctx, view, { seed: terrain.seed + 300, depth: 0.16, base: height * 0.6, tall: 85, fill: palette.far, haze: palette.low, kind: world.kind, size: 105, step: 330, edge: palette.low });
  drawRidge(ctx, view, { seed: terrain.seed + 600, depth: 0.38, base: height * 0.7, tall: 80, fill: palette.mid, haze: palette.far, kind: world.kind, size: 150, step: 430, edge: palette.far });

  const left = eye - camera.centreX / scale - 40;
  const right = eye + (width - camera.centreX) / scale + 40;
  for (let cell = Math.floor(left / 300) - 1; cell <= right / 300 + 1; cell++) {
    const r = hash(cell + terrain.seed * 3);
    const spot = cell * 300 + r * 160;
    if (Math.abs(spot) < 210 || expedition.sites.some((site) => Math.abs(site.find.at - spot) < 130)) continue;
    drawLandmark(ctx, world.kind, toX(spot), toY(terrain.height(spot)), (95 + r * 120) * scale, hash(cell + 77), palette.near, palette.edge);
  }

  drawLander(ctx, toX(0), toY(terrain.height(0)) + 4);
  drawSoil(ctx, view, terrain, palette, { left, right, toX, toY });
  for (const vent of terrain.vents) drawVent(ctx, vent, expedition.time, toX(vent.x), toY(terrain.height(vent.x)), world.kind, palette.edge);
  for (const site of expedition.sites) drawSite(ctx, site, toX(site.find.at), toY(terrain.height(site.find.at)), time, scale);
  if (expedition.pulse) drawGroundPulse(ctx, toX(expedition.pulse.x), toY(terrain.height(expedition.pulse.x)), expedition.pulse.radius * scale);

  const lamp = { x: toX(rover.x) + rover.facing * -4, y: toY(rover.y) - 88 };
  const light = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, 210);
  light.addColorStop(0, 'rgba(255,226,140,.62)');
  light.addColorStop(0.4, 'rgba(255,190,100,.2)');
  light.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = light;
  ctx.fillRect(lamp.x - 210, lamp.y - 210, 420, 420);
  ctx.save();
  ctx.translate(toX(rover.x), toY(rover.y));
  ctx.scale(scale * 1.35, scale * 1.35);
  drawRover(ctx, { ...rover, x: 0, y: 0, jetting: scene.jetting, time });
  ctx.restore();

  ctx.save();
  ctx.translate(camera.centreX, horizon);
  ctx.scale(scale, scale);
  ctx.translate(-eye, 0);
  particles.draw(ctx);
  ctx.restore();
  drawWeather(ctx, view, world.weather, time, eye);
}

function drawRidge(ctx, view, layer) {
  const { width, height, camera } = view;
  const scroll = camera.groundX * layer.depth;
  const top = (x) => layer.base - noise((x + scroll) / 260, layer.seed) * layer.tall - noise((x + scroll) / 80, layer.seed + 5) * layer.tall * 0.22;
  for (let cell = Math.floor(scroll / layer.step) - 1; cell <= (scroll + width) / layer.step + 1; cell++) {
    const r = hash(cell + layer.seed);
    const x = cell * layer.step + r * layer.step * 0.5 - scroll;
    drawLandmark(ctx, layer.kind, x, top(x), layer.size * (0.6 + r * 0.8), hash(cell + layer.seed + 9), layer.fill, layer.edge);
  }
  const paint = ctx.createLinearGradient(0, layer.base - layer.tall, 0, height * 0.86);
  paint.addColorStop(0, layer.fill);
  paint.addColorStop(1, layer.haze);
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 12; x += 12) ctx.lineTo(x, top(x));
  ctx.lineTo(width, height);
  ctx.fill();
}

function drawSoil(ctx, view, terrain, palette, { left, right, toX, toY }) {
  const outline = (drop) => {
    ctx.beginPath();
    for (let x = left; x <= right; x += 10) ctx.lineTo(toX(x), toY(terrain.height(x)) + drop + (drop ? noise(x / 90, terrain.seed + drop) * 9 : 0));
  };
  const fill = (drop, color) => {
    outline(drop);
    ctx.lineTo(toX(right), view.height + 40);
    ctx.lineTo(toX(left), view.height + 40);
    ctx.fillStyle = color;
    ctx.fill();
  };
  fill(0, palette.near);
  fill(46, palette.soil);
  ctx.globalAlpha = 0.35;
  for (const drop of [96, 150]) {
    outline(drop);
    ctx.strokeStyle = palette.mid;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  outline(0);
  ctx.strokeStyle = palette.edge;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Unheard finds are only a cairn. A scan shows them in the soil; digging leaves a flag. */
function drawSite(ctx, site, x, y, time, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (site.dug) {
    ctx.strokeStyle = '#2a1a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -62);
    ctx.stroke();
    ctx.fillStyle = '#ffcf6b';
    ctx.beginPath();
    ctx.moveTo(2, -62);
    ctx.lineTo(40 + Math.sin(time * 4) * 3, -50);
    ctx.lineTo(2, -38);
    ctx.fill();
  } else {
    ctx.fillStyle = '#e9d9b8';
    ctx.strokeStyle = '#2a1a33';
    ctx.lineWidth = 2.5;
    for (const [w, h] of [[21, -7], [15, -18], [9, -27]]) {
      ctx.beginPath();
      ctx.ellipse(0, h, w, 7.5, 0, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
  }
  if (site.heard && !site.dug) {
    const beat = 1 + Math.sin(time * 3.4) * 0.05;
    const glow = ctx.createRadialGradient(0, BURIED, 10, 0, BURIED, 105 * beat);
    glow.addColorStop(0, 'rgba(255,226,140,.95)');
    glow.addColorStop(0.5, 'rgba(255,170,80,.42)');
    glow.addColorStop(1, 'rgba(255,150,70,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-110, BURIED - 110, 220, 220);
    drawSketch(ctx, site.find.art, 0, BURIED, 92 * beat);
  }
  ctx.restore();
}

function drawGroundPulse(ctx, x, y, radius) {
  const fade = Math.max(0, 1 - radius / 1100);
  ctx.lineWidth = 4;
  for (const back of [0, 34, 68]) {
    if (radius < back) continue;
    ctx.strokeStyle = `rgba(200,255,236,${(0.85 - back / 100) * fade})`;
    ctx.beginPath();
    ctx.arc(x, y, radius - back, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawVent(ctx, vent, time, x, y, kind, edge) {
  ctx.fillStyle = '#1a1026';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 25, 8, 0, 0, 7);
  ctx.fill();
  const strength = ventStrength(vent, time);
  if (strength === 0) return;
  const tall = strength < 0 ? 26 : 60 + strength * 130;
  const hot = kind === 'lava' || kind === 'bone' ? '255,138,60' : '205,245,240';
  const plume = ctx.createLinearGradient(0, y, 0, y - tall);
  plume.addColorStop(0, `rgba(${hot},${strength < 0 ? 0.5 : 0.95})`);
  plume.addColorStop(1, `rgba(${hot},0)`);
  ctx.fillStyle = plume;
  ctx.beginPath();
  ctx.moveTo(x - 15, y);
  ctx.quadraticCurveTo(x - 12, y - tall * 0.5, x - 30, y - tall);
  ctx.lineTo(x + 30, y - tall);
  ctx.quadraticCurveTo(x + 12, y - tall * 0.5, x + 15, y);
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 25, 8, 0, 0, 7);
  ctx.stroke();
}

const WEATHER = {
  ash: { count: 60, vx: 30, vy: -35, size: 2.6, color: '#ffb066' },
  dust: { count: 55, vx: -150, vy: 12, size: 2.2, color: '#ffdc9a' },
  rain: { count: 90, vx: -90, vy: 620, size: 1.4, color: '#d8f5dd', streak: 0.03 },
  spore: { count: 60, vx: 14, vy: -22, size: 3.4, color: '#e7ef9d' },
  snow: { count: 90, vx: -34, vy: 62, size: 2.8, color: '#ffffff' },
  glass: { count: 50, vx: 22, vy: 30, size: 2.8, color: '#ffc2e8' },
  mote: { count: 40, vx: 8, vy: -12, size: 2.8, color: '#8fe0d0' },
};

function drawWeather(ctx, { width, height }, name, time, eye) {
  const { count, vx, vy, size, color, streak } = WEATHER[name];
  const wrap = (v, limit) => ((v % limit) + limit) % limit;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  for (let i = 0; i < count; i++) {
    const near = 0.4 + hash(i) * 0.6;
    const x = wrap(hash(i + 50) * width + time * vx * near - eye * near * 0.5 + Math.sin(time + i) * 12, width);
    const y = wrap(hash(i + 90) * height + time * vy * near, height);
    ctx.globalAlpha = near * 0.75;
    ctx.beginPath();
    if (streak) {
      ctx.moveTo(x, y);
      ctx.lineTo(x - vx * streak, y - vy * streak);
      ctx.stroke();
    } else {
      ctx.arc(x, y, size * near, 0, 7);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
