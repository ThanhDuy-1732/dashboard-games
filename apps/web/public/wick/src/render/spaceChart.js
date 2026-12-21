// The view in flight: worlds and the Wick from the shaders, then orbits, routes, scan rings and the Moth on top.
import { HEAT_LINE, RELIGHT_RANGE, SCAN } from '../config.js';
import { predictDrift } from '../flight.js';
import { chartedWorlds, estimateRoute, worldPosition } from '../orbits.js';
import { canRelight, findsLeft, wickLife } from '../voyage.js';
import { STAR, worldById } from '../worlds.js';
import { drawHarbour, drawMoth, drawWreck } from './vessels.js';

const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';

export function createCamera() {
  return { x: 0, y: 0, zoom: 0.42, wantZoom: 0.42, shake: 0, centreX: 0, centreY: 0 };
}

export function toScreen(camera, x, y) {
  return { x: camera.centreX + (x - camera.x) * camera.zoom, y: camera.centreY + (y - camera.y) * camera.zoom };
}

export function toWorld(camera, x, y) {
  return { x: camera.x + (x - camera.centreX) / camera.zoom, y: camera.y + (y - camera.centreY) / camera.zoom };
}

/** Planets never shrink to nothing on the zoomed-out chart. */
const shownRadius = (world, zoom) => Math.max(world.radius * zoom, 9 + world.radius * 0.15);

export function drawSpace(view, voyage, scene) {
  const { sky, ctx, width, height, camera } = view;
  const { time, particles, scanner, flight } = scene;
  const life = wickLife(voyage);
  const wick = toScreen(camera, 0, 0);
  const worlds = chartedWorlds(voyage).map((world) => {
    const spot = worldPosition(world, voyage.day);
    return { world, spot, at: toScreen(camera, spot.x, spot.y), radius: shownRadius(world, camera.zoom) };
  });

  sky.drawSky({ drift: camera, glow: wick, time, life, zoom: 0.55 + camera.zoom * 0.8 });
  sky.drawBody({ ...wick, radius: Math.max(16, STAR.radius * camera.zoom), kind: 'star', time, life });
  worlds.forEach(({ world, spot, at, radius }, i) => {
    if (world.harbour || world.wreck) return;
    const far = Math.hypot(spot.x, spot.y);
    sky.drawBody({ ...at, radius, kind: world.kind, colors: world.colors, seed: i * 3.7 + 1, time, light: { x: -spot.x / far, y: -spot.y / far } });
  });

  ctx.clearRect(0, 0, width, height);
  drawOrbits(ctx, camera, worlds, wick);
  hideLinesBehindWorlds(ctx, worlds, wick, camera);
  if (!scene.quiet) {
    drawHeatLine(ctx, camera, voyage, wick, time);
    drawCourse(ctx, camera, voyage, time);
    drawDrift(ctx, camera, voyage);
  }
  for (const pulse of scanner.pulses) drawPulse(ctx, camera, pulse);

  for (const { world, at } of worlds) {
    if (world.harbour) drawHarbour(ctx, at.x, at.y, Math.max(0.5, camera.zoom * 1.5), time);
    if (world.wreck) drawWreck(ctx, at.x, at.y, Math.max(0.35, camera.zoom), time);
  }

  ctx.save();
  ctx.translate(camera.centreX, camera.centreY);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  particles.draw(ctx);
  ctx.restore();

  scene.named = [];
  if (!scene.quiet) for (const item of worlds) drawLabel(ctx, voyage, item, scene);
  const ship = toScreen(camera, voyage.ship.x, voyage.ship.y);
  drawMoth(ctx, {
    ...ship, heading: voyage.ship.heading, size: Math.max(0.5, Math.min(1.25, camera.zoom * 2.3)), time,
    open: flight.sailing ? 1 : 0.82 + Math.sin(time * 2.2) * 0.06, sailing: flight.sailing, thrust: flight.thrusting ? 1 : 0,
  });
}

function drawOrbits(ctx, camera, worlds, wick) {
  ctx.lineWidth = 1.6;
  for (const { world, at } of worlds) {
    const centre = world.parent ? worlds.find((w) => w.world.id === world.parent).at : wick;
    ctx.strokeStyle = world.parent ? 'rgba(248,217,160,.22)' : 'rgba(241,227,194,.26)';
    ctx.setLineDash(world.parent ? [3, 7] : [11, 7]);
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, world.orbit * camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
    if (world.parent) continue;
    // A short bright arc shows which way the world is moving.
    const angle = Math.atan2(at.y - centre.y, at.x - centre.x);
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,222,160,.6)';
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, world.orbit * camera.zoom, angle, angle + 90 / world.orbit);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function hideLinesBehindWorlds(ctx, worlds, wick, camera) {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  for (const { at, radius } of worlds) {
    ctx.moveTo(at.x + radius, at.y);
    ctx.arc(at.x, at.y, radius + 1, 0, Math.PI * 2);
  }
  ctx.moveTo(wick.x, wick.y);
  ctx.arc(wick.x, wick.y, STAR.radius * camera.zoom * 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeatLine(ctx, camera, voyage, wick, time) {
  if (voyage.upgrades.veil && !canRelight(voyage)) return;
  const ready = canRelight(voyage);
  ctx.save();
  ctx.strokeStyle = ready ? 'rgba(255,240,181,.9)' : 'rgba(255,122,72,.45)';
  ctx.lineWidth = ready ? 4 : 2;
  ctx.setLineDash([3, 10]);
  ctx.lineDashOffset = -time * 14;
  ctx.beginPath();
  ctx.arc(wick.x, wick.y, (ready ? RELIGHT_RANGE : HEAT_LINE) * camera.zoom, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawCourse(ctx, camera, voyage, time) {
  const target = worldById[voyage.course];
  if (!target) return;
  const spot = worldPosition(target, voyage.day);
  const from = toScreen(camera, voyage.ship.x, voyage.ship.y);
  const to = toScreen(camera, spot.x, spot.y);
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const edge = shownRadius(target, camera.zoom) + 13;
  if (far > edge + 50) {
    const ux = (to.x - from.x) / far;
    const uy = (to.y - from.y) / far;
    ctx.save();
    ctx.strokeStyle = '#ffcf6b';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -time * 30;
    ctx.beginPath();
    ctx.moveTo(from.x + ux * 58, from.y + uy * 58);
    ctx.lineTo(to.x - ux * edge, to.y - uy * edge);
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = '#ffcf6b';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const start = time * 0.4 + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(to.x, to.y, edge, start, start + 0.9);
    ctx.stroke();
  }
}

function drawDrift(ctx, camera, voyage) {
  ctx.fillStyle = '#a7dcc6';
  predictDrift(voyage).forEach((point, i, all) => {
    if (i % 4 !== 3) return;
    const at = toScreen(camera, point.x, point.y);
    ctx.globalAlpha = 0.95 * (1 - i / all.length);
    ctx.beginPath();
    ctx.arc(at.x, at.y, 3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawPulse(ctx, camera, pulse) {
  const at = toScreen(camera, pulse.x, pulse.y);
  const radius = pulse.radius * camera.zoom;
  const fade = Math.max(0, 1 - pulse.radius / Math.max(pulse.range, SCAN.range));
  const ring = ctx.createRadialGradient(at.x, at.y, radius * 0.72, at.x, at.y, radius);
  ring.addColorStop(0, 'rgba(143,224,208,0)');
  ring.addColorStop(1, `rgba(143,224,208,${0.34 * fade + 0.05})`);
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(at.x, at.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(214,255,240,${0.4 + 0.6 * fade})`;
  ctx.lineWidth = 3.5;
  ctx.stroke();
}

/** A world's name, its route cost, and one lantern dot for each find the scan heard. */
function drawLabel(ctx, voyage, { world, at, radius }, scene) {
  const { camera, width, height } = scene.view;
  if (at.x < -80 || at.y < -80 || at.x > width + 80 || at.y > height + 80) return;
  if (world.parent && camera.zoom < 0.2) return;
  const chosen = voyage.course === world.id;
  const below = world.gas ? at.y - radius - 34 : at.y + radius + (world.harbour ? 40 : 26);
  // On the crowded whole chart, a name that would cover another is left out.
  if (scene.named.some((spot) => Math.abs(spot.x - at.x) < 130 && Math.abs(spot.y - below) < 24)) return;
  scene.named.push({ x: at.x, y: below });
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(16,12,34,.85)';
  ctx.lineWidth = 5;
  const write = (text, y, font, color) => {
    ctx.font = `${font} ${SERIF}`;
    ctx.strokeText(text, at.x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, at.x, y);
  };
  write(world.name, below, '600 23px', chosen ? '#ffcf6b' : '#fff0cb');
  if (camera.zoom > 0.2 || chosen) {
    const route = estimateRoute(voyage.ship, world, voyage.day);
    const text = world.gas ? world.epithet : `${route.oil} dầu, ${route.days.toFixed(1)} ngày`;
    write(text, below + 22, 'italic 18px', chosen ? '#ffe3a6' : '#cfc3d6');
  }
  if (!voyage.echoes[world.id]) return;
  const left = findsLeft(voyage, world.id);
  const ember = left.some((find) => find.effect === 'ember');
  const top = at.y - radius - 20;
  for (let i = 0; i < left.length; i++) {
    const x = at.x + (i - (left.length - 1) / 2) * 20;
    ctx.fillStyle = i === 0 && ember ? '#ff8a3c' : '#8fe0d0';
    ctx.beginPath();
    ctx.arc(x, top, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1230';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}
