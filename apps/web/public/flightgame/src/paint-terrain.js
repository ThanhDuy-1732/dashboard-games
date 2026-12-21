// Painters for the world layer: sky, sun/moon and stars, sea with sun column and sparkles,
// painterly cloud sprites, low-poly islands and sea stacks with sun shading, lantern rings,
// pick-ups, squalls and the home airfield (runway, PAPI, windsock, hangar, lighthouse).

import { VIEW } from './config.js';
import { clamp, lerp, rgba, mixHex, hash01, makeRng, TAU, roundRect } from './util.js';
import { camSpace, projectCam, project, projectDir, dirFromAzEl, horizonPoints, projectClippedPoly, polyPath } from './camera.js';

// ---------------------------------------------------------------- cloud sprites

const cloudCache = new Map();

export function cloudSprite(theme, kind, variant) {
  const key = `${theme.id}:${kind}:${variant}`;
  let hit = cloudCache.get(key);
  if (hit) return hit;
  hit = makeCloudSprite(theme, kind, variant);
  cloudCache.set(key, hit);
  return hit;
}

function makeCloudSprite(theme, kind, variant) {
  const W = 520;
  const H = 280;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  const squall = kind === 'squall';
  const wisp = kind === 'wisp';
  const rng = makeRng(4300 + variant * 131 + (squall ? 700 : wisp ? 350 : kind * 53) + theme.id.charCodeAt(0) * 11);
  const lit = squall ? theme.squallLit : theme.cloudLit;
  const mid = squall ? theme.squallMid : theme.cloudMid;
  const shade = squall ? theme.squallShade : theme.cloudShade;

  // 1. Build a silhouette from many overlapping puffs.
  const puffs = [];
  if (wisp) {
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      puffs.push({
        x: 70 + u * (W - 140) + (rng() - 0.5) * 30,
        y: 158 + Math.sin(u * Math.PI) * -22 + (rng() - 0.5) * 18,
        ry: 14 + Math.sin(u * Math.PI) * 16 + rng() * 8,
        rx: 52 + Math.sin(u * Math.PI) * 40 + rng() * 26,
      });
    }
  } else if (squall) {
    for (let i = 0; i < 22; i++) {
      const x = 66 + rng() * (W - 132);
      const dome = Math.sin(clamp((x - 60) / (W - 120), 0, 1) * Math.PI);
      const r = 26 + rng() * (30 + dome * 34);
      puffs.push({ x, y: 190 - dome * 34 - r * (0.25 + rng() * 0.45), r });
    }
  } else {
    const tall = kind === 1;
    for (let i = 0; i < 40; i++) {
      const x = 74 + rng() * (W - 148);
      const dome = Math.sin(clamp((x - 66) / (W - 132), 0, 1) * Math.PI);
      const maxR = 22 + dome * (tall ? 68 : 52);
      const r = 14 + rng() * (maxR - 12);
      const baseY = 212 - dome * (tall ? 26 : 16);
      const lift = rng();
      const y = baseY - r * 0.35 - lift * (18 + dome * (tall ? 86 : 56)) * (0.55 + 0.45 * rng());
      puffs.push({ x, y: Math.min(y, 226 - r * 0.4), r });
    }
    // A few small crown puffs for scalloped tops.
    for (let i = 0; i < 7; i++) {
      const x = 130 + rng() * (W - 260);
      const dome = Math.sin(clamp((x - 80) / (W - 160), 0, 1) * Math.PI);
      if (dome < 0.35) continue;
      puffs.push({ x, y: 150 - dome * (tall ? 72 : 46) - rng() * 16, r: 16 + rng() * 16 });
    }
  }

  // Solid silhouette.
  g.fillStyle = mid;
  const drawPuff = (p) => {
    g.beginPath();
    if (wisp) g.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU);
    else g.arc(p.x, p.y, p.r, 0, TAU);
    g.fill();
  };
  for (const p of puffs) drawPuff(p);

  // 2. Everything inside the silhouette gets the scene lighting.
  g.globalCompositeOperation = 'source-atop';
  if (wisp) {
    const vg = g.createLinearGradient(0, 110, 0, 200);
    vg.addColorStop(0, rgba(lit, 0.95));
    vg.addColorStop(0.55, rgba(mid, 0.85));
    vg.addColorStop(1, rgba(shade, 0.7));
    g.fillStyle = vg;
    g.fillRect(0, 60, W, 200);
  } else {
    const topY = squall ? 70 : kind === 1 ? 24 : 58;
    const botY = 232;
    const vg = g.createLinearGradient(0, topY, 0, botY);
    vg.addColorStop(0, lit);
    vg.addColorStop(0.34, mixHex(lit, mid, 0.62));
    vg.addColorStop(0.68, mid);
    vg.addColorStop(1, shade);
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);

    // Inner volumes: sun-facing highlights on the upper puffs.
    for (const p of puffs) {
      if (p.y > 178) continue;
      const hx = p.x - p.r * 0.3;
      const hy = p.y - p.r * 0.36;
      const hg = g.createRadialGradient(hx, hy, p.r * 0.05, hx, hy, p.r * 1.15);
      hg.addColorStop(0, rgba(lit, squall ? 0.3 : 0.62));
      hg.addColorStop(0.5, rgba(lit, squall ? 0.12 : 0.26));
      hg.addColorStop(1, rgba(lit, 0));
      g.fillStyle = hg;
      g.beginPath();
      g.arc(p.x - p.r * 0.08, p.y - p.r * 0.1, p.r * 1.02, 0, TAU);
      g.fill();
    }
    // Soft billows: cooler pockets between puffs.
    for (const p of puffs) {
      if (p.y < 120 || p.y > 215) continue;
      const sg = g.createRadialGradient(p.x + p.r * 0.25, p.y + p.r * 0.35, p.r * 0.1, p.x + p.r * 0.25, p.y + p.r * 0.35, p.r * 1.05);
      sg.addColorStop(0, rgba(shade, 0.3));
      sg.addColorStop(1, rgba(shade, 0));
      g.fillStyle = sg;
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, TAU);
      g.fill();
    }
    // Flattened shadowed base.
    const bg = g.createLinearGradient(0, 150, 0, 236);
    bg.addColorStop(0, rgba(shade, 0));
    bg.addColorStop(1, rgba(shade, squall ? 0.78 : 0.58));
    g.fillStyle = bg;
    g.fillRect(0, 140, W, 120);

    // Crisp warm rim light on the crown puffs only, so arcs never float inside the cloud.
    const tops = puffs.map((p) => p.y - p.r).sort((a, b) => a - b);
    const cut = tops[Math.floor(tops.length * 0.34)] + 4;
    for (const p of puffs) {
      if (p.y - p.r > cut || p.r < 18) continue;
      g.strokeStyle = rgba(lit, squall ? 0.3 : 0.62);
      g.lineWidth = Math.max(3, p.r * 0.085);
      g.lineCap = 'round';
      g.beginPath();
      g.arc(p.x, p.y, p.r * 0.94, Math.PI * 1.06, Math.PI * 1.62);
      g.stroke();
    }
  }
  g.globalCompositeOperation = 'source-over';
  return { canvas: cv, w: W, h: H };
}

// ---------------------------------------------------------------- sky

export function drawSky(ctx, cam, world, t) {
  const th = world.theme;
  const horizonY = clamp(cam.cy + Math.tan(cam.pitch) * cam.f, 120, 560);
  const g = ctx.createLinearGradient(0, 0, 0, Math.max(horizonY + 120, 480));
  g.addColorStop(0, th.skyTop);
  g.addColorStop(0.34, th.skyUpper);
  g.addColorStop(0.58, th.skyMid);
  g.addColorStop(0.79, th.skyLow);
  g.addColorStop(0.93, th.skyHorizon);
  g.addColorStop(1, th.skyHot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  if (th.starAlpha > 0) drawStars(ctx, cam, world.stars, th, t);
  drawCelestial(ctx, cam, world, t);

  // Warm haze banked on the horizon.
  const hz = ctx.createLinearGradient(0, horizonY - 96, 0, horizonY + 14);
  hz.addColorStop(0, rgba(th.skyHot, 0));
  hz.addColorStop(1, rgba(th.skyHot, 0.24));
  ctx.fillStyle = hz;
  ctx.fillRect(0, horizonY - 96, VIEW.w, 110);
}

function drawStars(ctx, cam, stars, th, t) {
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    const d = dirFromAzEl(s.az, s.el);
    const p = projectDir(cam, d.x, d.y, d.z);
    if (!p || p.x < -20 || p.x > VIEW.w + 20 || p.y < -20 || p.y > VIEW.h + 20) continue;
    const tw = 0.62 + 0.38 * Math.sin(t * 1.9 + s.twinkle);
    const a = th.starAlpha * tw * (0.5 + 0.5 * hash01(i, 5));
    ctx.fillStyle = rgba(s.tint, clamp(a, 0, 1));
    ctx.beginPath();
    ctx.arc(p.x, p.y, s.size, 0, TAU);
    ctx.fill();
    if (s.size > 1.5) {
      ctx.strokeStyle = rgba(s.tint, a * 0.5);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(p.x - s.size * 2.8, p.y);
      ctx.lineTo(p.x + s.size * 2.8, p.y);
      ctx.moveTo(p.x, p.y - s.size * 2.8);
      ctx.lineTo(p.x, p.y + s.size * 2.8);
      ctx.stroke();
    }
  }
}

function drawCelestial(ctx, cam, world) {
  const th = world.theme;
  const d = dirFromAzEl(th.sunAz, th.sunEl);
  const p = projectDir(cam, d.x, d.y, d.z);
  if (!p) return;
  const rad = th.sunSize * cam.f * 1.12;
  if (th.celestial === 'sun') {
    // Wide sunset bloom lying along the horizon.
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.44);
    const gl = ctx.createRadialGradient(0, 0, rad * 0.3, 0, 0, rad * 9.5);
    gl.addColorStop(0, rgba(th.sunGlow, 0.9));
    gl.addColorStop(0.2, rgba(th.sunGlow, 0.48));
    gl.addColorStop(0.5, rgba(th.skyHorizon, 0.24));
    gl.addColorStop(1, rgba(th.skyHorizon, 0));
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(0, 0, rad * 9.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  const hg = ctx.createRadialGradient(p.x, p.y, rad * 0.5, p.x, p.y, rad * 4.0);
  hg.addColorStop(0, rgba(th.sunGlow, 0.62));
  hg.addColorStop(0.45, rgba(th.sunGlow, 0.18));
  hg.addColorStop(1, rgba(th.sunGlow, 0));
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(p.x, p.y, rad * 4.0, 0, TAU);
  ctx.fill();

  const dg = ctx.createRadialGradient(p.x - rad * 0.22, p.y - rad * 0.26, rad * 0.1, p.x, p.y, rad);
  dg.addColorStop(0, th.sunCore);
  dg.addColorStop(0.72, th.sunCore);
  dg.addColorStop(1, th.sunGlow);
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.arc(p.x, p.y, rad, 0, TAU);
  ctx.fill();

  if (th.celestial === 'sun') {
    // Dusk bands slice the lower limb of the sun.
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, TAU);
    ctx.clip();
    ctx.fillStyle = rgba(th.skyLow, 0.55);
    ctx.fillRect(p.x - rad, p.y + rad * 0.34, rad * 2, rad * 0.085);
    ctx.fillRect(p.x - rad, p.y + rad * 0.56, rad * 2, rad * 0.14);
    ctx.fillStyle = rgba(th.skyMid, 0.45);
    ctx.fillRect(p.x - rad, p.y + rad * 0.76, rad * 2, rad * 0.1);
    ctx.restore();
  } else {
    // Soft lunar seas.
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, TAU);
    ctx.clip();
    ctx.fillStyle = rgba(th.skyUpper, 0.18);
    for (const [ox, oy, rx, ry, rot] of [[-0.28, -0.18, 0.3, 0.24, 0.3], [0.3, 0.28, 0.22, 0.18, -0.2], [0.12, -0.44, 0.14, 0.1, 0], [-0.3, 0.36, 0.12, 0.1, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * rad, p.y + oy * rad, rx * rad, ry * rad, rot, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- sea

export function drawSea(ctx, cam, world, t) {
  const th = world.theme;
  const { l, r } = horizonPoints(cam);
  let dx = r.x - l.x;
  let dy = r.y - l.y;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  const A = { x: l.x - dx * 2600, y: l.y - dy * 2600 };
  const B = { x: r.x + dx * 2600, y: r.y + dy * 2600 };
  const nx = -dy;
  const ny = dx;
  const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  const depth = 780;
  const g = ctx.createLinearGradient(M.x, M.y, M.x + nx * depth, M.y + ny * depth);
  g.addColorStop(0, th.seaHorizon);
  g.addColorStop(0.03, th.seaShallow);
  g.addColorStop(0.105, th.seaMid);
  g.addColorStop(0.4, th.seaDeep);
  g.addColorStop(1, th.seaFloor);
  ctx.beginPath();
  ctx.moveTo(A.x, A.y);
  ctx.lineTo(B.x, B.y);
  ctx.lineTo(B.x + nx * 4200, B.y + ny * 4200);
  ctx.lineTo(A.x + nx * 4200, A.y + ny * 4200);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();

  // Everything wet is clipped to the sea so a rolled horizon stays crisp.
  ctx.save();
  ctx.clip();

  // Horizon sheen.
  const hz = ctx.createLinearGradient(M.x, M.y, M.x + nx * 22, M.y + ny * 22);
  hz.addColorStop(0, rgba(th.seaHorizon, 0.7));
  hz.addColorStop(0.5, rgba(th.seaHorizon, 0.2));
  hz.addColorStop(1, rgba(th.seaHorizon, 0));
  ctx.fillStyle = hz;
  ctx.fillRect(-200, M.y - 40, VIEW.w + 400, 200);

  // Soft pool of light on the water under the sun / moon.
  const colDir = projectDir(cam, Math.sin(th.sunAz), 0, Math.cos(th.sunAz));
  if (colDir && colDir.y > -80 && colDir.y < VIEW.h + 400) {
    ctx.save();
    ctx.translate(colDir.x, colDir.y + 30);
    ctx.scale(1, 0.72);
    const pool = ctx.createRadialGradient(0, 0, 6, 0, 0, 430);
    pool.addColorStop(0, rgba(th.sunGlow, 0.5));
    pool.addColorStop(0.22, rgba(th.sunGlow, 0.3));
    pool.addColorStop(0.58, rgba(th.sunGlow, 0.1));
    pool.addColorStop(1, rgba(th.sunGlow, 0));
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, 430, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawGlitter(ctx, cam, world, t);
  drawWaveDashes(ctx, cam, world, t);
  ctx.restore();
}

function drawGlitter(ctx, cam, world, t) {
  const th = world.theme;
  const dirX = Math.sin(th.sunAz);
  const dirZ = Math.cos(th.sunAz);
  const perpX = dirZ;
  const perpZ = -dirX;
  for (let i = 0; i < 46; i++) {
    const d = 42 + i * i * 0.82 + i * 13;
    if (d > 1480) break;
    const sway = Math.sin(t * 1.5 + i * 1.7) * (0.8 + d * 0.024);
    const spread = 2.2 + d * 0.055;
    const off = (hash01(i, 11) - 0.5) * 2 * spread + sway;
    const wx = cam.x + dirX * d + perpX * off;
    const wz = cam.z + dirZ * d + perpZ * off;
    const p = project(cam, wx, 0.05, wz);
    if (!p) continue;
    const len = (1.3 + d * 0.04) * (0.45 + 0.55 * Math.abs(Math.sin(t * 2.2 + i * 2.1)));
    const rx = len * p.k;
    const ry = Math.max(0.65, (0.16 + d * 0.0034) * p.k);
    const a = clamp((0.64 - (d / 1480) * 0.46) * (0.55 + 0.45 * Math.sin(t * 3 + i * 1.3)), 0.05, 0.8);
    ctx.fillStyle = rgba(th.glitter, a);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
}

function drawWaveDashes(ctx, cam, world, t) {
  const th = world.theme;
  const cx = Math.round(cam.x / 150);
  const cz = Math.floor(cam.z / 120);
  ctx.lineCap = 'round';
  for (let ix = -4; ix <= 4; ix++) {
    for (let iz = 0; iz < 13; iz++) {
      const gx = cx + ix;
      const gz = cz + iz;
      if (hash01(gx * 7 + 3, gz * 13 + 5) < 0.5) continue;
      const wx = gx * 150 + (hash01(gx, gz) - 0.5) * 130;
      const wz = gz * 120 + (hash01(gz, gx + 9) - 0.5) * 100;
      if (wz < cam.z + 150) continue;
      const dist = wz - cam.z;
      if (dist > 1150) continue;
      const drift = Math.sin(t * 0.8 + gx * 1.3 + gz * 0.7) * 4;
      const L = 7 + hash01(gx + 2, gz + 4) * 12;
      const a = project(cam, wx + drift, 0.05, wz);
      const b = project(cam, wx + drift + L, 0.05, wz + L * 0.22);
      if (!a || !b) continue;
      const fade = clamp(1 - dist / 1150, 0, 1) * clamp((dist - 150) / 120, 0, 1);
      ctx.strokeStyle = rgba(th.wave, 0.24 * fade);
      ctx.lineWidth = clamp(0.22 * a.k, 0.6, 2.2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- sky clouds

export function drawCloud(ctx, cam, cloud, th, index) {
  const c = camSpace(cam, cloud.x, cloud.y, cloud.z);
  if (c.z < 8) return;
  const k = cam.f / c.z;
  const x2 = c.x * cam.cr + c.y * cam.sr;
  const y2 = c.y * cam.cr - c.x * cam.sr;
  const sx = cam.cx + x2 * k;
  const sy = cam.cy - y2 * k;
  const wpx = cloud.w * k;
  if (wpx < 14) return;
  const kind = cloud.kind === 2 ? 'wisp' : cloud.kind === 1 ? 1 : 0;
  const sp = cloudSprite(th, kind, (index * 7 + 3) % 4);
  const hpx = (wpx * sp.h) / sp.w;
  if (sx + wpx < -260 || sx - wpx > VIEW.w + 260) return;
  ctx.save();
  ctx.globalAlpha = cloud.depth === 'far' ? 0.86 : 0.97;
  ctx.translate(sx, sy);
  if (cloud.flip) ctx.scale(-1, 1);
  ctx.drawImage(sp.canvas, -wpx / 2, -hpx / 2, wpx, hpx);
  ctx.restore();
}

// ---------------------------------------------------------------- low-poly land

const ISLAND_SIDES = 16;
const FAR_SIDES = 12;

function sunVector(th) {
  const ce = Math.cos(th.sunEl);
  const lx = Math.sin(th.sunAz) * ce * 0.95;
  const ly = 0.62;
  const lz = Math.cos(th.sunAz) * ce * 0.95;
  const len = Math.hypot(lx, ly, lz) || 1;
  return { x: lx / len, y: ly / len, z: lz / len };
}

function faceShade(n, L) {
  const d = n.x * L.x + n.y * L.y + n.z * L.z;
  const s = clamp(0.5 + 0.5 * d, 0, 1);
  return 0.12 + 0.88 * Math.pow(s, 1.12);
}

function triNormal(a, b, c) {
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const uz = b.z - a.z;
  const vx = c.x - a.x;
  const vy = c.y - a.y;
  const vz = c.z - a.z;
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
    nz = -nz;
  }
  return { x: nx, y: ny, z: nz };
}

function buildIslandMesh(isl, th) {
  const mesa = isl.kind === 'home' || isl.kind === 'mesa' || isl.kind === 'flat';
  const far = !!isl.far;
  const NA = far ? FAR_SIDES : ISLAND_SIDES;
  const radii = far
    ? [0, 0.3, 0.55, 0.78, 0.93, 1.0]
    : mesa
      ? [0, 0.2, 0.4, 0.58, 0.72, 0.8, 0.88, 0.94, 1.0]
      : [0, 0.15, 0.3, 0.45, 0.6, 0.74, 0.85, 0.93, 1.0];
  const prof = far
    ? [1, 0.92, 0.74, 0.5, 0.24, 0]
    : mesa
      ? [1, 1, 1, 1, 1, 1, 0.93, 0.56, 0]
      : [1, 0.94, 0.84, 0.7, 0.55, 0.4, 0.26, 0.12, 0];
  const nR = radii.length;
  const rng = makeRng((isl.seed || 1) * 7919 + 17);
  const peakDX = mesa || far ? 0 : (rng() - 0.5) * 0.5;
  const peakDZ = mesa || far ? 0 : (rng() - 0.5) * 0.5;
  const jr = [];
  const ja = [];
  const ridge = [];
  for (let k = 0; k < nR; k++) {
    jr.push([]);
    ja.push([]);
    ridge.push([]);
    for (let j = 0; j < NA; j++) {
      const inner = k >= 1 && k <= nR - 2;
      jr[k].push(k === 0 ? 0 : (rng() - 0.5) * (k === nR - 1 ? 0.07 : 0.085));
      ja[k].push(k === 0 ? 0 : (rng() - 0.5) * 0.34);
      ridge[k].push(inner && !mesa ? 1 + (rng() - 0.5) * 0.24 : 1);
    }
  }
  const verts = [];
  const idx = (k, j) => k * NA + ((j % NA) + NA) % NA;
  let peak = { x: isl.x, y: isl.h, z: isl.z };
  let peakY = -Infinity;
  for (let k = 0; k < nR; k++) {
    const frac = radii[k];
    const cx = isl.x + peakDX * isl.rx * (1 - frac) * (mesa || far ? 0 : 1);
    const cz = isl.z + peakDZ * isl.rz * (1 - frac) * (mesa || far ? 0 : 1);
    for (let j = 0; j < NA; j++) {
      const a = (j / NA) * TAU + ja[k][j];
      const rr = radii[k] * (1 + jr[k][j]);
      let y = isl.h * prof[k];
      if (!mesa && k > 0 && k < nR - 1) y *= ridge[k][j];
      if (mesa && k <= 5) y = isl.h;
      const v = { x: cx + Math.cos(a) * rr * isl.rx, y, z: cz + Math.sin(a) * rr * isl.rz };
      verts.push(v);
      if (k <= 1 && v.y > peakY) {
        peakY = v.y;
        peak = v;
      }
    }
  }

  const L = sunVector(th);
  const th2 = th;
  const tris = [];
  const colorFor = (a, b, c, k, yAvg) => {
    const n = triNormal(a, b, c);
    const s = faceShade(n, L);
    if (far) {
      const light = mixHex(mixHex(th2.landMid, th2.skyHorizon, 0.55), th2.skyHot, 0.2);
      const dark = mixHex(mixHex(th2.landDark, th2.skyMid, 0.42), th2.skyHorizon, 0.1);
      return mixHex(dark, light, s);
    }
    let light;
    let dark;
    if (mesa) {
      if (k <= 4) {
        // Grassy plateau.
        light = th2.grassLight;
        dark = mixHex(th2.grassDark, th2.landDark, 0.22);
      } else if (k === 5) {
        light = mixHex(th2.grassLight, th2.landRim, 0.45);
        dark = th2.grassDark;
      } else if (k === 6) {
        // Sunlit lip of the cliff.
        light = mixHex(th2.landRim, th2.landLight, 0.35);
        dark = mixHex(th2.landMid, th2.landDark, 0.35);
      } else if (k === 7) {
        light = th2.landLight;
        dark = th2.landDark;
      } else {
        light = mixHex(th2.landMid, th2.landRim, 0.3);
        dark = mixHex(th2.landDark, '#120a2a', 0.2);
      }
    } else {
      const steep = n.y < 0.6;
      const shore = k >= nR - 3 && yAvg < isl.h * 0.34;
      if (shore && !steep) {
        light = mixHex(th2.landRim, th2.landLight, 0.3);
        dark = th2.landMid;
      } else if (k <= 3 && !steep) {
        // Grassy crown.
        light = th2.grassLight;
        dark = mixHex(th2.grassDark, th2.landDark, 0.25);
      } else if (k <= 2) {
        light = mixHex(th2.grassLight, th2.landRim, 0.4);
        dark = th2.landMid;
      } else {
        // Coral cliffs.
        light = k >= 5 ? th2.landLight : mixHex(th2.landLight, th2.landRim, 0.45);
        dark = mixHex(th2.landDark, th2.landMid, 0.28);
      }
    }
    return mixHex(dark, light, s);
  };

  for (let k = 0; k < nR - 1; k++) {
    for (let j = 0; j < NA; j++) {
      const j2 = (j + 1) % NA;
      if (k === 0) {
        const a = verts[idx(0, j)];
        const b = verts[idx(1, j2)];
        const c = verts[idx(1, j)];
        const color = colorFor(a, b, c, 0, (a.y + b.y + c.y) / 3);
        tris.push({ a: idx(0, j), b: idx(1, j2), c: idx(1, j), color });
      } else {
        const i0 = idx(k, j);
        const i1 = idx(k, j2);
        const i2 = idx(k + 1, j2);
        const i3 = idx(k + 1, j);
        const a = verts[i0];
        const b = verts[i1];
        const c = verts[i2];
        const d = verts[i3];
        const yAvg = (a.y + b.y + c.y + d.y) / 4;
        const c1 = colorFor(a, b, c, k, yAvg);
        const c2 = colorFor(a, c, d, k, yAvg);
        tris.push({ a: i0, b: i1, c: i2, color: c1 });
        tris.push({ a: i0, b: i2, c: i3, color: c2 });
      }
    }
  }
  // Outer coast ring vertices (for foam) = last ring.
  let maxY = 0;
  for (const v of verts) if (v.y > maxY) maxY = v.y;
  const mesh = { verts, tris, peak, coast: { start: (nR - 1) * NA, count: NA }, baseIndex: 0, nearest: 0 };
  isl._mesh = mesh;
  return mesh;
}

function heightAtIsland(isl, x, z) {
  const mesh = isl._mesh;
  if (!mesh) return isl.h;
  let best = Infinity;
  let y = 0;
  for (const v of mesh.verts) {
    const d = (v.x - x) * (v.x - x) + (v.z - z) * (v.z - z);
    if (d < best) {
      best = d;
      y = v.y;
    }
  }
  return y;
}

export function drawIslandBody(ctx, cam, isl, th, t, opts = {}) {
  const mesh = isl._mesh || buildIslandMesh(isl, th);
  const verts = mesh.verts;
  const cs = new Array(verts.length);
  let anyFront = false;
  let nearest = Infinity;
  for (let i = 0; i < verts.length; i++) {
    const v = verts[i];
    const c = camSpace(cam, v.x, v.y, v.z);
    cs[i] = c;
    if (c.z > VIEW.near) {
      anyFront = true;
      if (c.z < nearest) nearest = c.z;
    }
  }
  if (!anyFront || nearest > 6200) return false;

  const drawList = [];
  for (let i = 0; i < mesh.tris.length; i++) {
    const tr = mesh.tris[i];
    const a = cs[tr.a];
    const b = cs[tr.b];
    const c = cs[tr.c];
    if (a.z <= VIEW.near || b.z <= VIEW.near || c.z <= VIEW.near) continue;
    drawList.push({ z: (a.z + b.z + c.z) / 3, a, b, c, color: tr.color });
  }
  drawList.sort((p, q) => q.z - p.z);
  for (const f of drawList) {
    const pa = projectCam(cam, f.a);
    const pb = projectCam(cam, f.b);
    const pc = projectCam(cam, f.c);
    if (!pa || !pb || !pc) continue;
    const minX = Math.min(pa.x, pb.x, pc.x);
    const maxX = Math.max(pa.x, pb.x, pc.x);
    if (maxX < -60 || minX > VIEW.w + 60) continue;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.lineTo(pc.x, pc.y);
    ctx.closePath();
    ctx.fillStyle = f.color;
    ctx.fill();
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // Shore foam: a soft ring around the waterline.
  if (!isl.far && nearest < 2600 && !opts.noFoam) {
    const poly = [];
    for (let j = 0; j < mesh.coast.count; j++) {
      const v = verts[mesh.coast.start + j];
      const dx = v.x - isl.x;
      const dz = v.z - isl.z;
      const p = project(cam, isl.x + dx * 1.06, 0.1, isl.z + dz * 1.06);
      if (p) poly.push(p);
    }
    if (poly.length === mesh.coast.count) {
      polyPath(ctx, poly);
      ctx.strokeStyle = rgba(th.foam, clamp(0.62 - nearest / 4200, 0.12, 0.55));
      ctx.lineWidth = clamp(3.2 - nearest / 900, 1.1, 4.2);
      ctx.stroke();
    }
  }

  // Trees scattered across the slope / plateau.
  if (!isl.far && isl.trees && isl.trees.length && nearest < 2600 && !opts.skipTrees) {
    for (const tr of isl.trees) {
      if (tr.y === undefined) tr.y = heightAtIsland(isl, isl.x + tr.x, isl.z + tr.z);
    }
    drawTrees(ctx, cam, isl, th);
  }
  return true;
}

function drawTrees(ctx, cam, isl, th) {
  const items = [];
  for (const tr of isl.trees) {
    const c = camSpace(cam, isl.x + tr.x, tr.y, isl.z + tr.z);
    if (c.z < VIEW.near + 1) continue;
    items.push({ tr, c });
  }
  items.sort((a, b) => b.c.z - a.c.z);
  const sunLeft = Math.sin(th.sunAz) < 0;
  for (const { tr, c } of items) {
    const base = projectCam(cam, c);
    if (!base) continue;
    if (base.x < -60 || base.x > VIEW.w + 60) continue;
    const k = base.k;
    const hpx = tr.h * k;
    if (hpx < 2.4) continue;
    const wpx = tr.w * k;
    const topY = base.y - hpx;
    ctx.fillStyle = rgba(mixHex(th.grassDark, '#06162e', 0.55), 0.96);
    ctx.beginPath();
    ctx.moveTo(base.x, topY);
    ctx.lineTo(base.x - wpx, base.y);
    ctx.lineTo(base.x + wpx, base.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mixHex(th.grassLight, th.landRim, 0.28);
    ctx.beginPath();
    ctx.moveTo(base.x, topY);
    if (sunLeft) {
      ctx.lineTo(base.x - wpx, base.y);
      ctx.lineTo(base.x - wpx * 0.1, base.y);
    } else {
      ctx.lineTo(base.x + wpx, base.y);
      ctx.lineTo(base.x + wpx * 0.1, base.y);
    }
    ctx.closePath();
    ctx.fill();
    if (hpx > 7) {
      ctx.strokeStyle = rgba('#1c1226', 0.7);
      ctx.lineWidth = Math.max(1, wpx * 0.16);
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(base.x, base.y + hpx * 0.14);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------- lighthouse

export function drawLighthouse(ctx, cam, wx, wz, baseY, height, th, t) {
  const base = project(cam, wx, baseY, wz);
  const top = project(cam, wx, baseY + height, wz);
  if (!base || !top) return;
  const kb = base.k;
  const kt = top.k;
  const wb = 4.4 * kb;
  const wt = 2.9 * kt;
  const lampH = height - 5.0;
  const lampBase = project(cam, wx, baseY + lampH, wz);
  if (!lampBase) return;
  const sunLeft = Math.sin(th.sunAz) < 0;
  const g = ctx.createLinearGradient(base.x - wb, 0, base.x + wb, 0);
  if (sunLeft) {
    g.addColorStop(0, th.landRim);
    g.addColorStop(0.42, th.hudCream);
    g.addColorStop(1, th.landMid);
  } else {
    g.addColorStop(0, th.landMid);
    g.addColorStop(0.58, th.hudCream);
    g.addColorStop(1, th.landRim);
  }
  ctx.beginPath();
  ctx.moveTo(base.x - wb, base.y);
  ctx.lineTo(base.x + wb, base.y);
  ctx.lineTo(lampBase.x + wt, lampBase.y);
  ctx.lineTo(lampBase.x - wt, lampBase.y);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();

  for (const [f0, f1] of [[0.2, 0.36], [0.54, 0.7]]) {
    const y0 = lerp(base.y, lampBase.y, f0);
    const y1 = lerp(base.y, lampBase.y, f1);
    const x0 = lerp(base.x, lampBase.x, f0);
    const x1 = lerp(base.x, lampBase.x, f1);
    const w0 = lerp(wb, wt, f0);
    const w1 = lerp(wb, wt, f1);
    ctx.beginPath();
    ctx.moveTo(x0 - w0, y0);
    ctx.lineTo(x0 + w0, y0);
    ctx.lineTo(x1 + w1, y1);
    ctx.lineTo(x1 - w1, y1);
    ctx.closePath();
    ctx.fillStyle = rgba(th.ringEdge, 0.9);
    ctx.fill();
  }

  const gw = wt + Math.max(1.8, wt * 0.42);
  ctx.fillStyle = mixHex(th.landDark, '#140c28', 0.45);
  roundRect(ctx, lampBase.x - gw, lampBase.y - Math.max(1.5, 1.4 * kt), gw * 2, Math.max(3, 3.4 * kt), 1.5);
  ctx.fill();
  const roofTop = project(cam, wx, baseY + height + 2.2, wz);
  if (roofTop) {
    ctx.beginPath();
    ctx.moveTo(lampBase.x - wt * 0.92, lampBase.y);
    ctx.lineTo(lampBase.x + wt * 0.92, lampBase.y);
    ctx.lineTo(roofTop.x + wt * 0.3, roofTop.y);
    ctx.lineTo(roofTop.x - wt * 0.3, roofTop.y);
    ctx.closePath();
    ctx.fillStyle = th.lamp;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(roofTop.x - wt * 1.05, roofTop.y + 0.6);
    ctx.lineTo(roofTop.x + wt * 1.05, roofTop.y + 0.6);
    ctx.lineTo(roofTop.x, roofTop.y - Math.max(4, 4.2 * kt));
    ctx.closePath();
    ctx.fillStyle = mixHex(th.landDark, '#140c28', 0.5);
    ctx.fill();
    const pulse = 0.82 + 0.18 * Math.sin(t * 2.3 + wx * 0.01);
    const glowR = Math.max(26, 46 * kt);
    const gg = ctx.createRadialGradient(roofTop.x, roofTop.y + 6, 2, roofTop.x, roofTop.y + 6, glowR);
    gg.addColorStop(0, rgba(th.lamp, 0.88 * pulse));
    gg.addColorStop(0.32, rgba(th.lightGlow, 0.45 * pulse));
    gg.addColorStop(1, rgba(th.lightGlow, 0));
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(roofTop.x, roofTop.y + 6, glowR, 0, TAU);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- home airfield

export function drawHomeAirfield(ctx, cam, world, t) {
  const th = world.theme;
  const home = world.home;
  const rw = world.runway;
  const y = rw.y + 0.08;

  // Approach light masts leading in to the threshold over the water.
  for (let i = 0; i < 6; i++) {
    const z = rw.z0 - 36 - i * 36;
    const a = project(cam, rw.x, 0.2, z);
    const b = project(cam, rw.x, 7.2, z);
    if (!a || !b) continue;
    ctx.strokeStyle = rgba(th.landDark, 0.7);
    ctx.lineWidth = clamp(0.25 * b.k, 0.8, 2.6);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    const col = i % 2 === 0 ? '#fff2d6' : '#ff8a6a';
    glowDot(ctx, b.x, b.y, Math.max(1.6, 0.9 * b.k), col, col, 0.95, 2.8);
  }

  // Island body: low-poly cliffs, grass plateau and trees.
  drawIslandBody(ctx, cam, home, th, t, { skipTrees: true, noFoam: true });

  // Runway shoulder, strip, markings.
  const q = (x0, x1, z0, z1, yy) => [
    { x: rw.x + x0, y: yy, z: z0 },
    { x: rw.x + x1, y: yy, z: z0 },
    { x: rw.x + x1, y: yy, z: z1 },
    { x: rw.x + x0, y: yy, z: z1 },
  ];
  const strip = (x0, x1, z0, z1, yy, fill) => {
    const poly = projectClippedPoly(cam, q(x0, x1, z0, z1, yy).map((p) => camSpace(cam, p.x, p.y, p.z)));
    if (!poly) return;
    polyPath(ctx, poly);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  // Shoulder.
  strip(-rw.w / 2 - 2.4, rw.w / 2 + 2.4, rw.z0 - 3, rw.z1 + 3, y - 0.05, mixHex(th.runway, th.landDark, 0.55));
  // Main strip with a travel sheen.
  {
    const poly = projectClippedPoly(cam, q(-rw.w / 2, rw.w / 2, rw.z0, rw.z1, y).map((p) => camSpace(cam, p.x, p.y, p.z)));
    if (poly) {
      polyPath(ctx, poly);
      const a = project(cam, rw.x, y, rw.z0);
      const b = project(cam, rw.x, y, rw.z1);
      if (a && b && Math.hypot(b.x - a.x, b.y - a.y) > 10) {
        const gr = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        gr.addColorStop(0, mixHex(th.runway, th.skyLow, 0.3));
        gr.addColorStop(0.45, th.runway);
        gr.addColorStop(1, mixHex(th.runway, th.landDark, 0.4));
        ctx.fillStyle = gr;
      } else {
        ctx.fillStyle = th.runway;
      }
      ctx.fill();
    }
  }
  strip(-rw.w / 2 + 0.35, -rw.w / 2 + 0.85, rw.z0 + 1, rw.z1 - 1, y + 0.03, rgba(th.runwayLine, 0.6));
  strip(rw.w / 2 - 0.85, rw.w / 2 - 0.35, rw.z0 + 1, rw.z1 - 1, y + 0.03, rgba(th.runwayLine, 0.6));
  // Threshold piano keys.
  for (let i = 0; i < 6; i++) {
    const xa = -7.05 + i * 2.15;
    strip(xa, xa + 1.05, rw.z0 + 4, rw.z0 + 17, y + 0.04, th.runwayLine);
  }
  // Centreline dashes.
  for (let z = rw.z0 + 38; z < rw.z1 - 26; z += 26) {
    strip(-0.65, 0.65, z, z + 13, y + 0.04, rgba(th.runwayLine, 0.9));
  }
  // Aim bars and touchdown zone.
  for (const sx of [-4.9, 4.9]) {
    strip(sx - 1.0, sx + 1.0, rw.z0 + 58, rw.z0 + 73, y + 0.04, rgba(th.runwayLine, 0.94));
    strip(sx * 0.86 - 0.7, sx * 0.86 + 0.7, rw.z0 + 80, rw.z0 + 88, y + 0.04, rgba(th.runwayLine, 0.85));
  }
  for (const zz of [rw.z0 + 96, rw.z0 + 150]) {
    for (const sx of [-5.2, 5.2]) strip(sx - 0.75, sx + 0.75, zz, zz + 9, y + 0.04, rgba(th.runwayLine, 0.6));
  }

  // Runway edge lights.
  for (let z = rw.z0; z <= rw.z1 + 0.1; z += 22) {
    for (const sx of [-rw.w / 2 - 1.3, rw.w / 2 + 1.3]) {
      const p = project(cam, rw.x + sx, y + 0.5, z);
      if (!p) continue;
      glowDot(ctx, p.x, p.y, Math.max(1.5, 0.55 * p.k), th.lamp, th.lightGlow, 0.95, 2.4);
    }
  }
  // Threshold lights (green) and far-end lights (red).
  for (let i = 0; i < 5; i++) {
    const sx = -8 + i * 4;
    const p0 = project(cam, rw.x + sx, y + 0.4, rw.z0 - 0.8);
    if (p0) glowDot(ctx, p0.x, p0.y, Math.max(1.5, 0.6 * p0.k), '#c6ffd8', '#52e88f', 0.95, 2.4);
    const p1 = project(cam, rw.x + sx, y + 0.4, rw.z1 + 0.8);
    if (p1) glowDot(ctx, p1.x, p1.y, Math.max(1.4, 0.55 * p1.k), '#ffd0c8', '#ff6d6d', 0.9, 2.2);
  }
  // PAPI glide lights left of the threshold: two white, two red.
  for (let i = 0; i < 4; i++) {
    const p = project(cam, rw.x - rw.w / 2 - 7.5, y + 1.6, rw.z0 + 34 + i * 2.6);
    if (!p) continue;
    const white = i < 2;
    glowDot(ctx, p.x, p.y, Math.max(1.5, 0.52 * p.k), white ? '#fff2e0' : '#ff8f7a', white ? '#ffe2b0' : '#ff5a5a', 0.92, 2.4);
  }

  // Windsock on the left of the strip.
  {
    const px = rw.x - rw.w / 2 - 12;
    const pz = rw.z0 + 24;
    const a = project(cam, px, 0.1, pz);
    const b = project(cam, px, 6.6, pz);
    if (a && b) {
      ctx.strokeStyle = rgba(th.hudCream, 0.8);
      ctx.lineWidth = clamp(0.22 * b.k, 1, 2.6);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      const k = b.k;
      const wave = Math.sin(t * 3.6) * 0.6;
      const dir = Math.sin(th.sunAz) < 0 ? 1 : -1;
      const len = 6.4 * k * dir;
      ctx.fillStyle = '#ff9458';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y - 1.1 * k);
      ctx.quadraticCurveTo(b.x + len * 0.5, b.y - 2.2 * k + wave * k, b.x + len, b.y - 1.0 * k + wave * k * 1.6);
      ctx.lineTo(b.x + len, b.y + 0.1 * k + wave * k * 1.6);
      ctx.quadraticCurveTo(b.x + len * 0.5, b.y - 0.6 * k + wave * k, b.x, b.y + 0.9 * k);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff0d4';
      ctx.beginPath();
      ctx.moveTo(b.x + len * 0.5, b.y - 1.55 * k + wave * k * 0.55);
      ctx.lineTo(b.x + len * 0.72, b.y - 1.5 * k + wave * k * 0.95);
      ctx.lineTo(b.x + len * 0.72, b.y - 0.25 * k + wave * k * 0.95);
      ctx.lineTo(b.x + len * 0.5, b.y - 0.4 * k + wave * k * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Hangar hut on the right shoulder with a lit window.
  {
    const hx = rw.x + rw.w / 2 + 13;
    const hz = rw.z0 + 46;
    const hw = 4.6;
    const hd = 3.8;
    const hh = 3.6;
    const wall = (pts, fill) => {
      const poly = projectClippedPoly(cam, pts.map((p) => camSpace(cam, p.x, p.y, p.z)));
      if (!poly) return;
      polyPath(ctx, poly);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    wall([
      { x: hx - hw, y: y, z: hz - hd },
      { x: hx + hw, y: y, z: hz - hd },
      { x: hx + hw, y: y + hh, z: hz - hd },
      { x: hx - hw, y: y + hh, z: hz - hd },
    ], mixHex(th.landDark, th.runway, 0.45));
    wall([
      { x: hx + hw, y: y, z: hz - hd },
      { x: hx + hw, y: y, z: hz + hd },
      { x: hx + hw, y: y + hh, z: hz + hd },
      { x: hx + hw, y: y + hh, z: hz - hd },
    ], mixHex(th.landDark, '#0c0a20', 0.35));
    wall([
      { x: hx - hw - 0.5, y: y + hh, z: hz - hd - 0.4 },
      { x: hx + hw + 0.5, y: y + hh, z: hz - hd - 0.4 },
      { x: hx + hw + 0.5, y: y + hh + 1.7, z: hz + 0.4 },
      { x: hx - hw - 0.5, y: y + hh + 1.7, z: hz + 0.4 },
    ], mixHex(th.landLight, th.landMid, 0.45));
    wall([
      { x: hx - 2.6, y: y + 1.2, z: hz - hd - 0.03 },
      { x: hx - 0.3, y: y + 1.2, z: hz - hd - 0.03 },
      { x: hx - 0.3, y: y + 2.5, z: hz - hd - 0.03 },
      { x: hx - 2.6, y: y + 2.5, z: hz - hd - 0.03 },
    ], th.lamp);
    const wp = project(cam, hx - 1.45, y + 1.85, hz - hd - 0.05);
    if (wp) glowDot(ctx, wp.x, wp.y, Math.max(2, 1.2 * wp.k), th.lamp, th.lightGlow, 0.55, 5.5);
  }

  // The Kestrel Point lighthouse on the plateau's far-left corner.
  drawLighthouse(ctx, cam, home.x - 62, home.z + 60, home.h, 30, th, t);

  // Trees on the home plateau.
  drawTrees(ctx, cam, home, th);
}

// ---------------------------------------------------------------- sea stacks

function buildSpireMesh(sp, th) {
  const L = sunVector(th);
  const levels = sp.levels;
  const n = levels[0].pts.length;
  const quads = [];
  for (let li = 0; li < levels.length - 1; li++) {
    const lo = levels[li];
    const hi = levels[li + 1];
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n;
      const p0 = { x: lo.pts[j].x, y: lo.y, z: lo.pts[j].z };
      const p1 = { x: lo.pts[j2].x, y: lo.y, z: lo.pts[j2].z };
      const p2 = { x: hi.pts[j2].x, y: hi.y, z: hi.pts[j2].z };
      const p3 = { x: hi.pts[j].x, y: hi.y, z: hi.pts[j].z };
      // Outward normal (approximate from midpoint vs stack axis).
      const mx = (p0.x + p1.x) / 2 - sp.x;
      const mz = (p0.z + p1.z) / 2 - sp.z;
      const ml = Math.hypot(mx, mz) || 1;
      const s = faceShade({ x: mx / ml, y: 0.18, z: mz / ml }, L);
      const top = li >= levels.length - 2;
      let dark = mixHex(th.rockDark, '#160c33', 0.25);
      let light = top ? mixHex(th.rockLit, th.landRim, 0.35) : mixHex(th.rockMid, th.rockLit, 0.55);
      if (li % 2 === 1 && !top) {
        dark = mixHex(dark, th.rockMid, 0.25);
        light = mixHex(light, th.rockLit, 0.25);
      }
      const color = mixHex(dark, light, s);
      quads.push({ pts: [p0, p1, p2, p3], color, isTop: li === levels.length - 2 });
    }
  }
  // Top cap.
  const topLv = levels[levels.length - 1];
  const capPts = topLv.pts.map((p) => ({ x: p.x, y: topLv.y, z: p.z }));
  const capN = { x: 0, y: 1, z: 0 };
  const capColor = mixHex(mixHex(th.rockDark, th.rockMid, 0.4), mixHex(th.rockLit, th.landRim, 0.4), faceShade(capN, L));
  const mesh = { quads, capPts, capColor };
  sp._mesh = mesh;
  return mesh;
}

export function drawSpire(ctx, cam, sp, th, t) {
  const mesh = sp._mesh || buildSpireMesh(sp, th);
  const drawList = [];
  let nearest = Infinity;
  for (const q of mesh.quads) {
    const cs = q.pts.map((p) => camSpace(cam, p.x, p.y, p.z));
    let zsum = 0;
    let ok = true;
    for (const c of cs) {
      if (c.z <= VIEW.near) {
        ok = false;
        break;
      }
      zsum += c.z;
      if (c.z < nearest) nearest = c.z;
    }
    if (!ok) continue;
    const z = zsum / 4;
    drawList.push({ z, cs, color: q.color });
  }
  let cap = null;
  {
    const cs = mesh.capPts.map((p) => camSpace(cam, p.x, p.y, p.z));
    if (cs.every((c) => c.z > VIEW.near)) {
      let zsum = 0;
      for (const c of cs) {
        zsum += c.z;
        if (c.z < nearest) nearest = c.z;
      }
      cap = { z: zsum / cs.length, cs };
    }
  }
  if (!drawList.length && !cap) return;
  drawList.sort((a, b) => b.z - a.z);
  const paint = (cs, color) => {
    let minX = Infinity;
    let maxX = -Infinity;
    const pts = [];
    for (const c of cs) {
      const p = projectCam(cam, c);
      if (!p) return;
      pts.push(p);
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
    }
    if (maxX < -80 || minX > VIEW.w + 80) return;
    polyPath(ctx, pts);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.stroke();
  };
  for (const f of drawList) paint(f.cs, f.color);
  if (cap) paint(cap.cs, mesh.capColor);

  // Foam ring where the stack meets the sea.
  if (nearest < 1900) {
    const basePts = sp.levels[0].pts.map((p) => {
      const dx = p.x - sp.x;
      const dz = p.z - sp.z;
      return { x: sp.x + dx * 1.12, y: 0.12, z: sp.z + dz * 1.12 };
    });
    const poly = [];
    for (const p of basePts) {
      const q = project(cam, p.x, p.y, p.z);
      if (!q) return;
      poly.push(q);
    }
    polyPath(ctx, poly);
    ctx.strokeStyle = rgba(th.foam, clamp(0.6 - nearest / 3800, 0.12, 0.5));
    ctx.lineWidth = clamp(3 - nearest / 700, 1, 4);
    ctx.stroke();
  }
  // Beacon lamp on low warning islets.
  if (sp.beacon) {
    const lamp = project(cam, sp.x, sp.h + 1.5, sp.z);
    const pole = project(cam, sp.x, sp.h, sp.z);
    if (lamp && pole) {
      ctx.strokeStyle = rgba(th.landDark, 0.85);
      ctx.lineWidth = clamp(0.35 * lamp.k, 1, 3);
      ctx.beginPath();
      ctx.moveTo(pole.x, pole.y);
      ctx.lineTo(lamp.x, lamp.y);
      ctx.stroke();
      const blink = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.1 + sp.seed), 2);
      glowDot(ctx, lamp.x, lamp.y, Math.max(1.8, 0.9 * lamp.k), '#ffd9c2', '#ff5f5f', blink, 3.6);
    }
  }
}

// ---------------------------------------------------------------- rings, lanterns, squalls

export function drawRing(ctx, cam, ring, state, th, t) {
  const c = camSpace(cam, ring.x, ring.y, ring.z);
  if (c.z < 4) return;
  if (c.z > 2800) return;
  const seg = 26;
  const pts = [];
  let pulse = 1;
  if (state === 'active') pulse = 1 + 0.018 * Math.sin(t * 3.4);
  const R = ring.r * pulse;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * TAU;
    const cc = camSpace(cam, ring.x + Math.cos(a) * R, ring.y + Math.sin(a) * R, ring.z);
    const p = projectCam(cam, cc);
    if (!p) return;
    pts.push(p);
  }
  const k = cam.f / c.z;
  const tube = Math.max(2.2, 0.82 * k * 2);
  const active = state === 'active';
  const dim = state === 'upcoming';
  const alpha = dim ? 0.42 : 1;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const path = new Path2D();
  for (let i = 0; i <= seg; i++) {
    const p = pts[i % seg];
    if (i === 0) path.moveTo(p.x, p.y);
    else path.lineTo(p.x, p.y);
  }
  if (active) {
    ctx.strokeStyle = rgba(th.ringGlow, 0.2);
    ctx.lineWidth = tube * 2.6;
    ctx.stroke(path);
    const pulseA = 0.16 + 0.08 * Math.sin(t * 3.4);
    ctx.strokeStyle = rgba(th.ringCore, pulseA);
    ctx.lineWidth = tube * 4.2;
    ctx.stroke(path);
  }
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = th.ringEdge;
  ctx.lineWidth = tube + Math.max(2, tube * 0.22);
  ctx.stroke(path);
  ctx.strokeStyle = th.ringGlow;
  ctx.lineWidth = tube;
  ctx.stroke(path);
  ctx.strokeStyle = th.ringCore;
  ctx.lineWidth = Math.max(1.2, tube * 0.34);
  ctx.stroke(path);
  ctx.globalAlpha = 1;

  // Little lantern bulbs stuck around the hoop.
  const bulbs = 8;
  for (let i = 0; i < bulbs; i++) {
    const a = (i / bulbs) * TAU + Math.PI / 8 + (active ? t * 0.35 : 0);
    const cc = camSpace(cam, ring.x + Math.cos(a) * R, ring.y + Math.sin(a) * R, ring.z);
    const p = projectCam(cam, cc);
    if (!p) continue;
    glowDot(ctx, p.x, p.y, Math.max(1.6, 0.72 * p.k), th.ringCore, th.ringGlow, active ? 0.9 : 0.4, 2.4);
  }

  if (active) {
    const top = project(cam, ring.x, ring.y + R + 2, ring.z);
    const sky = project(cam, ring.x, ring.y + R + 54, ring.z);
    if (top && sky) {
      const g = ctx.createLinearGradient(top.x, top.y, sky.x, sky.y);
      g.addColorStop(0, rgba(th.ringGlow, 0.42));
      g.addColorStop(1, rgba(th.ringGlow, 0));
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(2.5, 0.75 * top.k);
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(sky.x, sky.y);
      ctx.stroke();
    }
    const bob = Math.sin(t * 3.1) * 1.4;
    const ch = project(cam, ring.x, ring.y + R + 6.5 + bob, ring.z);
    if (ch) {
      const s = Math.max(7, 2.2 * ch.k);
      ctx.fillStyle = th.ringCore;
      ctx.strokeStyle = rgba('#2a1730', 0.55);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ch.x, ch.y + s);
      ctx.lineTo(ch.x - s * 0.85, ch.y - s * 0.6);
      ctx.lineTo(ch.x + s * 0.85, ch.y - s * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
  void k;
}

export function drawLantern(ctx, cam, l, th, t) {
  const bob = Math.sin(t * 2.1 + l.phase) * 1.1;
  const c = camSpace(cam, l.x, l.y + bob, l.z);
  if (c.z < 3) return;
  const p = projectCam(cam, c);
  if (!p) return;
  const k = p.k;
  const tw = 0.8 + 0.2 * Math.sin(t * 4 + l.phase);
  const R = clamp(11 * k * tw, 7, 92);
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
  g.addColorStop(0, rgba(th.lanternGlow, 0.78));
  g.addColorStop(0.3, rgba(th.lanternGlow, 0.32));
  g.addColorStop(1, rgba(th.lanternGlow, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, R, 0, TAU);
  ctx.fill();
  const core = Math.max(2.2, 0.95 * k);
  ctx.fillStyle = th.lanternCore;
  ctx.beginPath();
  ctx.arc(p.x, p.y, core, 0, TAU);
  ctx.fill();
  const sp = Math.max(5, 2.6 * k) * tw;
  ctx.strokeStyle = rgba(th.lanternCore, 0.85);
  ctx.lineWidth = Math.max(1, core * 0.32);
  ctx.beginPath();
  ctx.moveTo(p.x - sp, p.y);
  ctx.lineTo(p.x + sp, p.y);
  ctx.moveTo(p.x, p.y - sp);
  ctx.lineTo(p.x, p.y + sp);
  ctx.stroke();
  ctx.strokeStyle = rgba(th.lanternGlow, 0.7);
  ctx.lineWidth = Math.max(1, core * 0.22);
  ctx.beginPath();
  ctx.arc(p.x, p.y, core * 1.65, 0, TAU);
  ctx.stroke();
}

export function drawSquall(ctx, cam, q, th, t) {
  const c = camSpace(cam, q.x, q.y, q.z);
  if (c.z < 10) return;
  const p = projectCam(cam, c);
  if (!p) return;
  const sp = cloudSprite(th, 'squall', 0);
  const wpx = (q.r * 4.6) * p.k;
  if (wpx < 20) return;
  const hpx = (wpx * sp.h) / sp.w;
  const flicker = 0.88 + 0.12 * Math.sin(t * 1.7 + q.phase);
  ctx.save();
  ctx.strokeStyle = rgba(th.wave, 0.26);
  ctx.lineWidth = clamp(0.16 * p.k, 0.8, 2.2);
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const ox = (hash01(i + Math.round(q.phase * 10), 3) - 0.5) * q.r * 2.4;
    const oz = (hash01(i + 4, Math.round(q.phase * 10) + 1) - 0.5) * q.r * 1.4;
    const fall = (t * 46 + i * 13) % 34;
    const a = project(cam, q.x + ox, q.y - 6 - fall, q.z + oz);
    const b = project(cam, q.x + ox, q.y - 6 - fall - 9, q.z + oz);
    if (a && b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = flicker;
  ctx.drawImage(sp.canvas, p.x - wpx / 2, p.y - hpx * 0.46, wpx, hpx);
  ctx.restore();
  const flash = Math.pow(Math.max(0, Math.sin(t * 5.3 + q.phase * 2.1)), 18);
  if (flash > 0.05) {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, wpx * 0.42);
    g.addColorStop(0, rgba('#fff2ff', 0.75 * flash));
    g.addColorStop(0.5, rgba(th.squallLit, 0.3 * flash));
    g.addColorStop(1, rgba(th.squallLit, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, wpx * 0.42, 0, TAU);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- small glow helper

export function glowDot(ctx, x, y, r, core, glow, alpha = 1, halo = 3) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * halo);
  g.addColorStop(0, rgba(glow, 0.7 * alpha));
  g.addColorStop(0.35, rgba(glow, 0.28 * alpha));
  g.addColorStop(1, rgba(glow, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * halo, 0, TAU);
  ctx.fill();
  ctx.fillStyle = rgba(core, clamp(alpha, 0, 1));
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export { drawLighthouse as drawTower };
