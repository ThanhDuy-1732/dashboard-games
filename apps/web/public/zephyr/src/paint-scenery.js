import { clamp, lerp, rgba, mixHex, mulberry32, TAU } from './util.js';
import { project, fogAmount } from './camera.js';
const fm = (hex, P, fog, k = 1) => mixHex(hex, P.haze, clamp(fog * k, 0, 0.95));
const E = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
export function drawScenery(c, it, cam, w, t) {
  switch (it.kind) {
    case 'mountain': return peak(c, it, cam, w);
    case 'hill': return hill(c, it, cam, w);
    case 'castle': return castle(c, it, cam, w, t);
    case 'village': return village(c, it, cam, w, t);
    case 'waterfall': return waterfall(c, it, cam, w, t);
    case 'pines': return pines(c, it, cam, w);
    case 'spire': return spire(c, it, cam, w);
    case 'arch': return arch(c, it, cam, w);
    case 'iceberg': return berg(c, it, cam, w);
    case 'beacon': return beacon(c, it, cam, w, t);
  }
}
function anchor(cam, it) {
  const p = project(cam, it.x, it.y || 0, it.z);
  if (!p.ok || p.d > 11500) return null;
  const wp = (it.w || 50) * p.s;
  return p.x + wp * 1.4 < -900 || p.x - wp * 1.4 > 2200 ? null : p;
}
const traceP = (c, pr, bx, by, w, h) => { c.beginPath(); pr.forEach(([u, v], i) => { const x = bx + u * w, y = by - v * h; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); };
function peak(c, it, cam, world) {
  const P = world.mission.palette, R = P.rock, b = anchor(cam, it);
  if (!b) return;
  const w = it.w * b.s, h = it.h * b.s;
  if (w < 8 || h < 4) return;
  const fog = fogAmount(b.d, 6000), { x: bx, y: by } = b, pr = it.profile, mesa = it.style === 'mesa', side = it.sunSide >= 0;
  const lit = fm(R.lit, P, fog, 0.92), mid = fm(R.mid, P, fog, 0.92), dark = fm(R.dark, P, fog, 0.92), rim = fm(R.rim, P, fog, 0.85);
  c.fillStyle = rgba(mixHex(R.dark, P.haze, fog), 0.4); E(c, bx, by + h * 0.01, w * 0.56, Math.max(2, b.s * 14 + h * 0.03)); c.fill();
  traceP(c, pr, bx, by, w, h);
  const body = c.createLinearGradient(0, by - h, 0, by);
  if (mesa) { body.addColorStop(0, lit); body.addColorStop(0.42, mid); body.addColorStop(1, mixHex(mid, dark, 0.72)); }
  else { body.addColorStop(0, mixHex(lit, '#fff1dc', 0.22)); body.addColorStop(0.42, mid); body.addColorStop(1, mixHex(mid, dark, 0.78)); }
  c.fillStyle = body; c.fill();
  c.save(); c.clip();
  const sh = c.createLinearGradient(bx - w * 0.5, 0, bx + w * 0.5, 0);
  if (side) { sh.addColorStop(0, rgba(R.dark, 0.6)); sh.addColorStop(0.42, rgba(R.dark, 0.1)); sh.addColorStop(0.72, rgba('#fff0d0', 0.1)); sh.addColorStop(1, rgba(R.rim, 0.26)); }
  else { sh.addColorStop(0, rgba(R.rim, 0.26)); sh.addColorStop(0.28, rgba('#fff0d0', 0.1)); sh.addColorStop(0.58, rgba(R.dark, 0.1)); sh.addColorStop(1, rgba(R.dark, 0.6)); }
  c.fillStyle = sh; c.fillRect(bx - w * 0.55, by - h * 1.02, w * 1.1, h * 1.05);
  const rand = mulberry32(it.seed);
  if (mesa) {
    const cap = c.createLinearGradient(0, by - h, 0, by - h * 0.78); cap.addColorStop(0, rgba(R.rim, 0.46)); cap.addColorStop(1, rgba(R.rim, 0));
    c.fillStyle = cap; c.fillRect(bx - w * 0.6, by - h * 1.02, w * 1.2, h * 0.26);
    for (let i = 1; i <= 5; i++) {
      c.strokeStyle = rgba(i % 2 ? R.rim : R.dark, i % 2 ? 0.24 : 0.3); c.lineWidth = Math.max(0.8, h * 0.013); c.beginPath();
      const y0 = by - h * (i / 6);
      for (let k = 0; k <= 8; k++) { const x = bx - w * 0.52 + (k / 8) * w * 1.04, yy = y0 + Math.sin(k * 1.7 + it.seed + i) * h * 0.014 + (rand() - 0.5) * h * 0.008; if (k) c.lineTo(x, yy); else c.moveTo(x, yy); }
      c.stroke();
    }
    c.lineWidth = Math.max(1, h * 0.012);
    for (let i = 0; i < 5; i++) {
      const x0 = bx + (-0.34 + i * 0.17 + rand() * 0.05) * w;
      c.strokeStyle = rgba(i % 2 ? R.dark : R.rim, i % 2 ? 0.26 : 0.16); c.beginPath(); c.moveTo(x0, by - h * 0.96); c.lineTo(x0 + (rand() - 0.5) * w * 0.04, by - h * (0.3 + rand() * 0.4)); c.stroke();
    }
    c.fillStyle = rgba(R.dark, 0.42);
    for (const u of [-0.32, -0.08, 0.18, 0.36]) { c.beginPath(); c.moveTo(bx + u * w, by); c.lineTo(bx + (u + 0.05) * w, by - h * 0.2); c.lineTo(bx + (u + 0.13) * w, by); c.closePath(); c.fill(); }
  } else {
    let top = pr[0];
    for (const p of pr) if (p[1] > top[1]) top = p;
    const px = bx + top[0] * w, py = by - top[1] * h;
    c.strokeStyle = rgba(R.dark, 0.32); c.lineWidth = Math.max(1, h * 0.006);
    for (const [du, dv] of [[-0.2, 0.9], [0.14, 1.0], [0.3, 0.72], [-0.34, 0.7]]) { c.beginPath(); c.moveTo(px, py + h * 0.04); c.quadraticCurveTo(px + du * w * 0.4, py + dv * h * 0.4, px + du * w, py + dv * h); c.stroke(); }
    c.strokeStyle = rgba('#fff3de', 0.2); c.lineWidth = Math.max(1, h * 0.005); c.beginPath(); c.moveTo(px, py + h * 0.03);
    c.quadraticCurveTo(px + (side ? 0.1 : -0.1) * w, py + h * 0.3, px + (side ? 0.24 : -0.24) * w, py + h * 0.62); c.stroke();
  }
  if (it.snow > 0.04 && !mesa) {
    const sl = 1 - it.snow * 0.66, snow = c.createLinearGradient(0, by - h, 0, by - h * (sl - 0.1));
    snow.addColorStop(0, fm('#fffaf0', P, fog * 0.5)); snow.addColorStop(0.55, fm(R.snow, P, fog, 0.85)); snow.addColorStop(1, fm(R.snowShade, P, fog, 0.85));
    const build = () => {
      c.beginPath(); c.moveTo(bx - w * 0.6, by - h * 1.04);
      for (let i = 0; i <= 26; i++) c.lineTo(bx + (-0.5 + i / 26) * w, by - h * sl - (i % 2 ? -1 : 1) * (0.02 + 0.03 * Math.abs(Math.sin(i * 2.3 + it.seed))) * h);
      c.lineTo(bx + w * 0.6, by - h * 1.04); c.closePath();
    };
    build(); c.fillStyle = snow; c.fill();
    const ss = c.createLinearGradient(bx - w * 0.5, 0, bx + w * 0.5, 0);
    if (side) { ss.addColorStop(0, rgba(R.snowShade, 0.6)); ss.addColorStop(0.55, rgba(R.snowShade, 0.12)); ss.addColorStop(1, rgba('#ffffff', 0.15)); }
    else { ss.addColorStop(0, rgba('#ffffff', 0.15)); ss.addColorStop(0.45, rgba(R.snowShade, 0.12)); ss.addColorStop(1, rgba(R.snowShade, 0.6)); }
    build(); c.fillStyle = ss; c.fill();
  }
  c.restore();
  traceP(c, pr, bx, by, w, h);
  c.strokeStyle = rgba(rim, mesa ? 0.45 : 0.62); c.lineWidth = Math.max(1, b.s * (mesa ? 1.6 : 2.4)); c.lineJoin = 'round'; c.stroke();
}
const hillC = (u) => Math.max(0, 1 - (u / 0.5) ** 2) ** 0.82;
function hill(c, it, cam, world) {
  const P = world.mission.palette, H = P.hill, b = anchor(cam, it);
  if (!b) return;
  const w = it.w * b.s, h = it.h * b.s;
  if (w < 10) return;
  const fog = fogAmount(b.d, 5200), { x: bx, y: by } = b, off = Math.sin(it.seed) * 0.12;
  const lit = fm(H.lit, P, fog, 0.92), mid = fm(H.mid, P, fog, 0.92), dark = fm(H.dark, P, fog, 0.92), rim = fm(H.rim, P, fog, 0.85);
  const f = (u) => hillC(u + off * 0.4) * (1 + 0.07 * Math.sin(u * 9 + it.seed));
  const hump = () => { c.beginPath(); c.moveTo(bx - w * 0.54, by); for (let i = 0; i <= 16; i++) { const u = -0.5 + i / 16 + off; c.lineTo(bx + u * w, by - Math.max(0, f(u)) * h); } c.lineTo(bx + w * 0.54, by); c.closePath(); };
  hump();
  const g = c.createLinearGradient(0, by - h, 0, by); g.addColorStop(0, lit); g.addColorStop(0.5, mid); g.addColorStop(1, dark); c.fillStyle = g; c.fill();
  c.save(); c.clip();
  const sh = c.createLinearGradient(bx - w * 0.5, 0, bx + w * 0.5, 0); sh.addColorStop(0, rgba(dark, 0.55)); sh.addColorStop(0.5, rgba(dark, 0.05)); sh.addColorStop(1, rgba(rim, 0.3));
  c.fillStyle = sh; c.fillRect(bx - w * 0.6, by - h * 1.1, w * 1.2, h * 1.2);
  if (it.snow) {
    c.strokeStyle = rgba('#ffffff', 0.36); c.lineWidth = Math.max(1, h * 0.03);
    for (const [v0, amp] of [[0.72, 0.06], [0.5, 0.08], [0.28, 0.05]]) {
      c.beginPath();
      for (let i = 0; i <= 10; i++) { const u = -0.36 + (i / 10) * 0.72, x = bx + u * w, y = by - h * v0 + Math.sin(u * 10 + it.seed + v0 * 20) * h * amp; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
      c.stroke();
    }
  } else {
    const rand = mulberry32(it.seed), n = Math.floor(w / 24);
    for (let i = 0; i < n; i++) {
      const u = lerp(-0.42, 0.42, rand()), x = bx + u * w, y = by - hillC(u) * lerp(0.14, 0.8, rand()) * h, s = Math.max(2, b.s * (4 + rand() * 4));
      c.fillStyle = rgba(mixHex(i % 3 ? '#2e5d3f' : '#3f7350', P.haze, fog * 0.8), 0.85);
      c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.55, y + s * 0.3); c.lineTo(x - s * 0.55, y + s * 0.3); c.closePath(); c.fill();
    }
  }
  c.restore();
  c.strokeStyle = rgba(rim, 0.55); c.lineWidth = Math.max(1, b.s * 1.8); c.beginPath();
  for (let i = 0; i <= 16; i++) { const u = -0.5 + i / 16 + off, x = bx + u * w, y = by - Math.max(0, f(u)) * h; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.stroke();
}
export function drawCloud(c, it, cam, world, t) {
  const P = world.mission.palette, C = P.cloud, drift = it.drift || 2;
  const p = project(cam, it.x + Math.sin(t * 0.05 + it.seed) * 16 * drift, it.y, it.z);
  if (!p.ok || p.d > 12000) return;
  const size = it.size * p.s;
  if (size < 10 || p.x + size * 2.2 < -220 || p.x - size * 2.2 > 1500) return;
  const fog = fogAmount(p.d, 8200), hi = fm(C.hi, P, fog, 0.72), mid = fm(C.mid, P, fog, 0.72), lo = fm(C.lo, P, fog, 0.72), deep = fm(C.deep, P, fog, 0.72);
  const puffs = it.puffs, cy = p.y + Math.sin(t * 0.1 + it.seed) * size * 0.012, S = size * 0.86;
  if (it.storm) {
    const rand = mulberry32(it.seed + 5);
    c.save();
    for (let i = 0; i < 3; i++) {
      const x0 = p.x + (i - 1) * size * 0.55 + Math.sin(t * 0.4 + i) * 5, top = cy + size * 0.08, bot = top + size * (1.15 + i * 0.14), wT = size * 0.4, wB = size * 0.82;
      const gg = c.createLinearGradient(0, top, 0, bot);
      gg.addColorStop(0, rgba(mixHex('#6f6a90', P.haze, 0.3), 0.22)); gg.addColorStop(0.45, rgba(mixHex('#6f6a90', P.haze, 0.42), 0.1)); gg.addColorStop(1, rgba(mixHex('#6f6a90', P.haze, 0.5), 0));
      c.fillStyle = gg; c.beginPath(); c.moveTo(x0 - wT, top); c.lineTo(x0 + wT, top); c.lineTo(x0 + wB, bot); c.lineTo(x0 - wB + size * 0.16, bot); c.closePath(); c.fill();
    }
    c.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const dx = (rand() - 0.5) * size * 1.8, len = size * (0.5 + rand() * 0.8), sway = Math.sin(t * 0.5 + i) * 4;
      c.strokeStyle = rgba(mixHex('#8f86b0', P.haze, 0.25), 0.08 + rand() * 0.09); c.lineWidth = Math.max(0.8, size * 0.009);
      c.beginPath(); c.moveTo(p.x + dx, cy + size * 0.1); c.lineTo(p.x + dx - size * 0.13 + sway, cy + size * 0.14 + len); c.stroke();
    }
    c.restore();
  }
  const sorted = puffs.slice().sort((a, b) => b.dy - a.dy), k = 0.74 * S, lx = -0.3, ly = -0.46;
  const union = () => { c.beginPath(); for (const q of sorted) { const x = p.x + q.dx * S, y = cy + q.dy * S * 0.7, r = q.r * k; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } };
  union(); c.fillStyle = mid; c.fill();
  for (const q of sorted) {
    const x = p.x + q.dx * S, y = cy + q.dy * S * 0.7, r = q.r * k, g = c.createRadialGradient(x + lx * r, y + ly * r, r * 0.05, x, y + r * 0.08, r * 1.04);
    g.addColorStop(0, hi); g.addColorStop(0.4, mid); g.addColorStop(0.8, lo); g.addColorStop(1, rgba(deep, 0.95));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  c.save(); union(); c.clip();
  const belly = c.createLinearGradient(0, cy + S * 0.02, 0, cy + S * 0.46); belly.addColorStop(0, rgba(deep, 0)); belly.addColorStop(0.55, rgba(deep, 0.2)); belly.addColorStop(1, rgba(deep, 0.6));
  c.fillStyle = belly; c.fillRect(p.x - S * 2.4, cy - S, S * 4.8, S * 2);
  c.restore();
  c.save(); c.globalCompositeOperation = 'screen';
  for (const q of sorted) {
    if (q.dy > 0.02) continue;
    const r = q.r * k * 0.85, x = p.x + q.dx * S + lx * q.r * k, y = cy + q.dy * S * 0.7 + ly * q.r * k, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(hi, 0.42)); g.addColorStop(1, rgba(hi, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  c.restore();
}
function castle(c, it, cam, world, t) {
  const P = world.mission.palette, b = anchor(cam, it);
  if (!b) return;
  const w = it.w * b.s, h = it.h * b.s;
  if (w < 6) return;
  const fog = fogAmount(b.d, 5000), { x: bx, y: by } = b, H = P.hill, hh = h * 0.44;
  c.beginPath(); c.moveTo(bx - w * 0.62, by); c.bezierCurveTo(bx - w * 0.34, by - hh * 1.35, bx + w * 0.3, by - hh * 1.38, bx + w * 0.62, by); c.closePath();
  const hg = c.createLinearGradient(0, by - hh, 0, by); hg.addColorStop(0, fm(H.lit, P, fog, 0.9)); hg.addColorStop(0.6, fm(H.mid, P, fog, 0.9)); hg.addColorStop(1, fm(H.dark, P, fog, 0.9));
  c.fillStyle = hg; c.fill();
  const stone = fm('#f4e2c2', P, fog, 0.8), sh = fm('#c9a98f', P, fog, 0.8), roof = fm('#cf4f3a', P, fog, 0.75), roofHi = fm('#f47a55', P, fog, 0.75), roofSh = fm('#8f2f36', P, fog, 0.75);
  c.save(); c.translate(bx, by - hh * 0.86); c.scale((h * 0.6) / 40, (h * 0.6) / 40);
  const rc = (x, y, ww, hh2, col) => { c.fillStyle = col; c.fillRect(x, y - hh2, ww, hh2); };
  rc(-24, 0, 48, 12, sh); rc(-24, 0, 46, 11, stone);
  for (let i = 0; i < 9; i++) rc(-23 + i * 5.4, 0, 2.8, 3, i % 2 ? sh : stone);
  c.fillStyle = fm('#4a2f36', P, fog, 0.5); c.beginPath(); c.moveTo(-3.6, 0); c.lineTo(-3.6, -7); c.quadraticCurveTo(0, -11, 3.6, -7); c.lineTo(3.6, 0); c.closePath(); c.fill();
  rc(-11, 0, 22, 23, sh); rc(-11, 0, 20, 22, stone); c.fillStyle = sh; c.fillRect(5.5, -23, 3.5, 23);
  for (let i = 0; i < 4; i++) rc(-11 + i * 5.2, -22, 2.8, 2.6, stone);
  c.fillStyle = fm('#ffd27a', P, fog, 0.4);
  for (const [wx, wy] of [[-5.5, -17], [-1.4, -17], [-5.5, -11], [2.2, -11]]) c.fillRect(wx, wy, 1.9, 3.2);
  const tower = (x, tw, th, lit) => {
    rc(x, 0, tw, th, lit ? stone : sh); if (lit) rc(x, 0, tw * 0.55, th, stone);
    c.fillStyle = lit ? roof : roofSh; c.beginPath(); c.moveTo(x - 2.2, -th); c.lineTo(x + tw / 2, -th - 12); c.lineTo(x + tw + 2.2, -th); c.closePath(); c.fill();
    if (lit) { c.fillStyle = roofHi; c.beginPath(); c.moveTo(x + tw * 0.45, -th); c.lineTo(x + tw / 2, -th - 11); c.lineTo(x + tw + 1.4, -th); c.closePath(); c.fill(); }
    c.fillStyle = fm('#ffe19a', P, fog, 0.3); c.fillRect(x + tw / 2 - 1, -th * 0.62, 2, 3.4);
    c.strokeStyle = fm('#6b4b44', P, fog, 0.5); c.lineWidth = 0.7; c.beginPath(); c.moveTo(x + tw / 2, -th - 12); c.lineTo(x + tw / 2, -th - 20); c.stroke();
    const wv = Math.sin(t * 3 + x) * 1.4;
    c.fillStyle = fm('#e8563c', P, fog, 0.6); c.beginPath(); c.moveTo(x + tw / 2, -th - 20); c.quadraticCurveTo(x + tw / 2 + 5, -th - 20 + wv, x + tw / 2 + 9, -th - 17.5 + wv * 0.4); c.lineTo(x + tw / 2, -th - 15.5); c.closePath(); c.fill();
  };
  tower(-22, 9, 27, false); tower(13, 9, 24, true); tower(-5.5, 7.5, 30, true); tower(5.5, 7, 28, false);
  c.restore();
}
function village(c, it, cam, world, t) {
  const P = world.mission.palette, b = anchor(cam, it);
  if (!b) return;
  const w = it.w * b.s, h = it.h * b.s;
  if (w < 8) return;
  const fog = fogAmount(b.d, 4600), { x: bx, y: by } = b, rand = mulberry32(it.seed), theme = it.theme, cabin = theme === 'cabin', adobe = theme === 'adobe';
  const walls = adobe ? ['#e0a06c', '#c98358', '#f0b888'] : cabin ? ['#6d5a6e', '#8a7188', '#54486a'] : ['#f4e6c8', '#e8d4b0', '#fff0d4'];
  const roofs = adobe ? ['#a24030', '#8a362c', '#c2563a'] : cabin ? ['#dce9f8', '#b9d2ec', '#8fb0d8'] : ['#d1523c', '#b84331', '#e56a48'];
  c.fillStyle = rgba(fm(cabin ? '#cfe3f6' : adobe ? '#8a3c2c' : '#3d6e42', P, fog, 0.85), cabin ? 0.85 : 0.55); E(c, bx, by, w * 0.62, Math.max(2, h * 0.16)); c.fill();
  const n = 5 + Math.floor(rand() * 3), hs = [];
  for (let i = 0; i < n; i++) hs.push({ x: lerp(-0.46, 0.46, (i + 0.5) / n) * w + (rand() - 0.5) * w * 0.05, w: w * (0.14 + rand() * 0.07), h: h * (0.5 + rand() * 0.5), roof: roofs[Math.floor(rand() * 3)], wall: walls[Math.floor(rand() * 3)], tall: i === Math.floor(n / 2) });
  hs.sort((a, d) => a.h - d.h);
  for (const q of hs) {
    const hw = q.w, hh = q.tall ? h * 1.05 : q.h, x = bx + q.x, top = by - hh * 0.74, rh = hh * 0.34, peak = x + (q.tall ? hw * 0.1 : 0);
    c.fillStyle = fm(q.wall, P, fog, 0.8); c.fillRect(x - hw / 2, top, hw, hh * 0.74);
    c.fillStyle = rgba(fm('#5c4a56', P, fog, 0.8), 0.35); c.fillRect(x, top, hw / 2, hh * 0.74);
    c.fillStyle = fm(q.roof, P, fog, 0.75); c.beginPath(); c.moveTo(x - hw * 0.62, top + 1); c.lineTo(peak, top - rh); c.lineTo(x + hw * 0.62, top + 1); c.closePath(); c.fill();
    if (cabin) {
      c.strokeStyle = rgba(fm('#f2f8ff', P, fog, 0.4), 0.85); c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - hw * 0.55, top - 1); c.lineTo(peak, top - rh); c.stroke();
      c.fillStyle = fm('#ffcf7a', P, fog, 0.25); c.fillRect(x - hw * 0.16, top + hh * 0.2, hw * 0.3, hh * 0.22);
      c.fillStyle = rgba('#ffd98a', 0.22 * (0.82 + 0.18 * Math.sin(t * 1.7 + q.x))); c.beginPath(); c.arc(x, top + hh * 0.3, hw * 0.55, 0, TAU); c.fill();
    } else {
      c.fillStyle = fm('#5a3c3a', P, fog, 0.5); c.fillRect(x - hw * 0.09, top + hh * 0.34, hw * 0.18, hh * 0.3);
      c.fillStyle = fm('#ffdf9a', P, fog, 0.4); c.fillRect(x + hw * 0.2, top + hh * 0.24, hw * 0.12, hh * 0.16);
    }
  }
  if (cabin) {
    const x = bx + w * 0.2;
    c.strokeStyle = rgba(fm('#cfdff0', P, fog, 0.7), 0.5); c.lineWidth = Math.max(1, w * 0.012); c.beginPath();
    for (let i = 0; i <= 6; i++) { const yy = by - h * 1.05 - i * h * 0.11, xx = x + Math.sin(t * 1.1 + i * 0.9) * (2 + i * 0.9); if (i) c.lineTo(xx, yy); else c.moveTo(x, yy); }
    c.stroke();
  }
}
function waterfall(c, it, cam, world, t) {
  const P = world.mission.palette, b = anchor(cam, it);
  if (!b) return;
  const w = it.w * b.s, h = it.h * b.s;
  if (w < 10) return;
  const fog = fogAmount(b.d, 5200), { x: bx, y: by } = b, R = P.rock, ct = by - h;
  c.beginPath(); c.moveTo(bx - w * 0.5, by);
  for (const [u, dv] of [[-0.42, 0.08], [-0.24, 0], [-0.07, 0.04], [-0.03, 0.15], [0.04, 0.15], [0.08, 0.03], [0.26, 0], [0.43, 0.09], [0.5, 1]]) c.lineTo(bx + u * w, ct + dv * h);
  c.closePath();
  const g = c.createLinearGradient(bx - w * 0.5, 0, bx + w * 0.5, 0); g.addColorStop(0, fm(R.lit, P, fog, 0.9)); g.addColorStop(0.45, fm(R.mid, P, fog, 0.9)); g.addColorStop(1, fm(R.dark, P, fog, 0.9));
  c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.strokeStyle = rgba(R.dark, 0.3);
  for (let i = 1; i < 5; i++) { c.lineWidth = Math.max(1, h * 0.014); c.beginPath(); c.moveTo(bx - w * 0.5, ct + h * 0.18 * i); c.lineTo(bx + w * 0.5, ct + h * 0.18 * i + h * 0.03); c.stroke(); }
  c.fillStyle = rgba(fm(P.hill.lit, P, fog, 0.8), 0.95);
  c.beginPath(); c.moveTo(bx - w * 0.45, ct + h * 0.07); c.quadraticCurveTo(bx - w * 0.2, ct - h * 0.06, bx, ct + h * 0.02); c.quadraticCurveTo(bx + w * 0.25, ct - h * 0.05, bx + w * 0.45, ct + h * 0.1); c.lineTo(bx + w * 0.45, ct - h * 0.05); c.lineTo(bx - w * 0.45, ct - h * 0.05); c.closePath(); c.fill();
  c.restore();
  const wx = bx - w * 0.025, wd = w * 0.06;
  const wg = c.createLinearGradient(0, ct + h * 0.06, 0, by); wg.addColorStop(0, rgba('#eefaff', 0.95)); wg.addColorStop(0.4, rgba('#b9e6f4', 0.9)); wg.addColorStop(1, rgba('#ffffff', 0.7));
  c.fillStyle = wg; c.beginPath(); c.moveTo(wx, ct + h * 0.08); c.lineTo(wx + wd, ct + h * 0.08); c.lineTo(wx + wd * 1.6, by); c.lineTo(wx - wd * 0.6, by); c.closePath(); c.fill();
  c.strokeStyle = rgba('#ffffff', 0.7); c.lineWidth = Math.max(1, wd * 0.18); c.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const yy = ct + h * 0.12 + ((t * 0.85 + i * 0.21) % 1) * h * 0.82, xx = wx + wd * (0.1 + i * 0.18); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + h * 0.07); c.stroke(); }
  for (let i = 0; i < 4; i++) { const ph = (t * 0.35 + i * 0.27) % 1; c.fillStyle = rgba('#ffffff', 0.22 * (1 - ph)); c.beginPath(); c.arc(wx + wd * 0.4 + Math.sin(i * 2.4 + t * 0.4) * w * 0.08, by - h * 0.02 - ph * h * 0.1, wd * (0.5 + ph * 1.2), 0, TAU); c.fill(); }
}
function pines(c, it, cam, world) {
  const P = world.mission.palette, b = anchor(cam, it);
  if (!b) return;
  const w = it.w * b.s, h = it.h * b.s;
  if (w < 10) return;
  const fog = fogAmount(b.d, 5200), rand = mulberry32(it.seed), ts = [];
  for (let i = 0; i < it.count; i++) ts.push({ x: lerp(-0.5, 0.5, rand()) * w, z: rand(), h: h * (0.55 + rand() * 0.5), w: h * (0.36 + rand() * 0.14) });
  ts.sort((a, d) => a.z - d.z);
  for (const tr of ts) {
    const x = b.x + tr.x, base = b.y + (1 - tr.z) * h * 0.22, th = tr.h;
    if (it.scrub) {
      c.fillStyle = rgba(fm('#8a5a3a', P, fog, 0.8), 0.85); E(c, x, base - th * 0.4, tr.w * 0.6, th * 0.55); c.fill();
      c.fillStyle = rgba(fm('#c98452', P, fog, 0.8), 0.7); E(c, x - tr.w * 0.15, base - th * 0.55, tr.w * 0.3, th * 0.36); c.fill(); continue;
    }
    const dark = fm(it.snow ? '#2f4d76' : '#2c5d40', P, fog, 0.85), lit = fm(it.snow ? '#e8f3ff' : '#4b8556', P, fog, 0.8);
    c.fillStyle = fm('#4a3a34', P, fog, 0.8); c.fillRect(x - tr.w * 0.07, base - th * 0.16, tr.w * 0.14, th * 0.2);
    for (let k = 0; k < 3; k++) {
      const f = k / 3, yb = base - th * (0.14 + f * 0.34), yt = base - th * (0.5 + f * 0.32), hw = tr.w * (0.5 - f * 0.12);
      c.fillStyle = dark; c.beginPath(); c.moveTo(x, yt); c.lineTo(x + hw, yb); c.lineTo(x - hw, yb); c.closePath(); c.fill();
      c.fillStyle = it.snow ? rgba(lit, 0.8) : rgba(fm('#5a9a62', P, fog, 0.8), 0.55);
      c.beginPath(); c.moveTo(x, yt); c.lineTo(x + hw * 0.62, yb - (yb - yt) * 0.12); c.lineTo(x + hw * 0.06, yb); c.closePath(); c.fill();
    }
    if (it.snow) { c.fillStyle = rgba('#f4faff', 0.85); c.beginPath(); c.moveTo(x, base - th); c.lineTo(x + tr.w * 0.16, base - th * 0.82); c.lineTo(x - tr.w * 0.16, base - th * 0.82); c.closePath(); c.fill(); }
  }
}
function spire(c, it, cam, world) {
  const P = world.mission.palette, R = P.rock, b = anchor(cam, it);
  if (!b) return;
  const w = it.w * b.s, h = it.h * b.s;
  if (w < 4) return;
  const fog = fogAmount(b.d, 5400), rand = mulberry32(it.seed), { x: bx, y: by } = b, k = it.style === 'needle' ? 0.16 : 0.1;
  const ol = [[-0.5, 0], [-0.42, -0.18], [-0.34 + k * 0.4, -0.4], [-0.28 - k * 0.5, -0.62], [-0.17, -0.82], [-0.05, -0.96], [0.02, -1], [0.1, -0.92], [0.2, -0.78], [0.3, -0.56], [0.36, -0.32], [0.44, -0.14], [0.5, 0]];
  const jit = ol.map(([u, v], i) => [u + (i > 0 && i < 12 ? (rand() - 0.5) * 0.08 : 0), v + (i > 1 && i < 11 ? (rand() - 0.5) * 0.06 : 0)]);
  c.fillStyle = rgba(fm(R.dark, P, fog, 0.85), 0.5); E(c, bx, by, w * 0.68, Math.max(2, w * 0.15)); c.fill();
  c.beginPath(); jit.forEach(([u, v], i) => { const x = bx + u * w, y = by + v * h; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath();
  const g = c.createLinearGradient(bx - w * 0.5, 0, bx + w * 0.5, 0); g.addColorStop(0, fm(R.lit, P, fog, 0.9)); g.addColorStop(0.42, fm(R.mid, P, fog, 0.9)); g.addColorStop(1, fm(R.dark, P, fog, 0.9));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  const sh = c.createLinearGradient(bx, 0, bx + w * 0.5, 0); sh.addColorStop(0, rgba(R.dark, 0)); sh.addColorStop(1, rgba(R.dark, 0.62));
  c.fillStyle = sh; c.fillRect(bx, by - h, w * 0.6, h);
  c.strokeStyle = rgba(R.dark, 0.34); c.lineWidth = Math.max(0.8, w * 0.035);
  for (let i = 1; i <= 4; i++) { const yy = by - h * (0.16 + i * 0.17); c.beginPath(); c.moveTo(bx - w * 0.5, yy + Math.sin(i * 2.1) * h * 0.02); c.lineTo(bx + w * 0.5, yy + Math.cos(i * 1.7) * h * 0.025); c.stroke(); }
  if (it.snow > 0.05) {
    c.fillStyle = rgba(fm(R.snow, P, fog, 0.5), clamp(it.snow + 0.15, 0, 0.95));
    c.beginPath(); c.moveTo(bx - w * 0.3, by - h * 0.8); c.quadraticCurveTo(bx, by - h * 1.04, bx + w * 0.26, by - h * 0.8); c.quadraticCurveTo(bx + w * 0.05, by - h * 0.86, bx - w * 0.06, by - h * 0.76); c.quadraticCurveTo(bx - w * 0.18, by - h * 0.84, bx - w * 0.3, by - h * 0.8); c.closePath(); c.fill();
  }
  c.restore();
  c.strokeStyle = rgba(fm(R.rim, P, fog, 0.8), 0.7); c.lineWidth = Math.max(1, w * 0.04); c.beginPath();
  c.moveTo(bx - w * 0.44, by - h * 0.14); c.lineTo(bx - w * 0.33, by - h * 0.42); c.lineTo(bx - w * 0.27, by - h * 0.66); c.lineTo(bx - w * 0.15, by - h * 0.84); c.lineTo(bx - w * 0.04, by - h * 0.96); c.stroke();
}
function arch(c, it, cam, world) {
  const P = world.mission.palette, R = P.rock, b = anchor(cam, it);
  if (!b) return;
  const w = it.w * b.s, h = it.h * b.s;
  if (w < 8) return;
  const fog = fogAmount(b.d, 5000), rand = mulberry32(it.seed || 55);
  c.save(); c.translate(b.x, b.y);
  c.fillStyle = rgba(fm(R.dark, P, fog, 0.8), 0.45); E(c, 0, 0, w * 0.55, Math.max(2, h * 0.05)); c.fill();
  const g = c.createLinearGradient(-w * 0.5, 0, w * 0.5, 0); g.addColorStop(0, fm(R.lit, P, fog, 0.9)); g.addColorStop(0.5, fm(R.mid, P, fog, 0.9)); g.addColorStop(1, fm(R.dark, P, fog, 0.9));
  c.fillStyle = g; c.beginPath(); c.moveTo(-0.52 * w, 0); c.lineTo(-0.5 * w, -0.28 * h); c.quadraticCurveTo(-0.5 * w, -0.62 * h, -0.34 * w, -0.82 * h); c.quadraticCurveTo(-0.16 * w, -h, 0.02 * w, -0.96 * h); c.quadraticCurveTo(0.22 * w, -0.93 * h, 0.36 * w, -0.74 * h); c.quadraticCurveTo(0.5 * w, -0.56 * h, 0.5 * w, -0.24 * h);
  c.lineTo(0.52 * w, 0); c.lineTo(0.3 * w, 0); c.quadraticCurveTo(0.3 * w, -0.3 * h, 0.2 * w, -0.5 * h); c.quadraticCurveTo(0.08 * w, -0.68 * h, -0.02 * w, -0.68 * h); c.quadraticCurveTo(-0.14 * w, -0.68 * h, -0.24 * w, -0.46 * h); c.quadraticCurveTo(-0.32 * w, -0.28 * h, -0.32 * w, 0); c.closePath(); c.fill();
  c.save(); c.clip();
  for (let i = 0; i < 6; i++) {
    const v0 = 0.12 + i * 0.15;
    c.strokeStyle = rgba(i % 2 ? R.rim : R.dark, i % 2 ? 0.22 : 0.26); c.lineWidth = Math.max(1, h * 0.028);
    c.beginPath(); c.moveTo(-w * 0.56, -h * v0); c.quadraticCurveTo(-w * 0.2, -h * (v0 + 0.035) + (rand() - 0.5) * h * 0.03, 0, -h * (v0 + 0.0175)); c.quadraticCurveTo(w * 0.22, -h * (v0 - 0.01), w * 0.56, -h * (v0 + (rand() - 0.5) * 0.06)); c.stroke();
  }
  const fl = c.createLinearGradient(-w * 0.5, 0, -w * 0.2, 0); fl.addColorStop(0, rgba('#fff0d0', 0.25)); fl.addColorStop(1, rgba('#fff0d0', 0)); c.fillStyle = fl; c.fillRect(-w * 0.52, -h, w * 0.34, h);
  c.restore();
  c.strokeStyle = rgba(fm(R.rim, P, fog, 0.7), 0.7); c.lineWidth = Math.max(1.4, w * 0.016); c.lineCap = 'round';
  c.beginPath(); c.moveTo(-w * 0.44, -h * 0.62); c.quadraticCurveTo(-w * 0.36, -h * 0.86, -w * 0.14, -h * 0.95); c.quadraticCurveTo(w * 0.04, -h * 0.99, w * 0.24, -h * 0.86); c.stroke();
  c.fillStyle = rgba(fm(R.dark, P, fog * 0.7), 0.55);
  for (const [ox, rr] of [[-0.44, 0.045], [0.43, 0.05]]) { E(c, ox * w, -rr * h * 0.5, rr * w, rr * h * 1.05); c.fill(); }
  c.restore();
}
function berg(c, it, cam, world) {
  const P = world.mission.palette, b = anchor(cam, it);
  if (!b) return;
  const w = it.w * b.s, h = it.h * b.s;
  if (w < 6) return;
  const fog = fogAmount(b.d, 5600), { x: bx, y: by } = b, rand = mulberry32(it.seed);
  c.fillStyle = rgba('#9fd8ff', 0.16); E(c, bx, by, w * 0.68, Math.max(2, w * 0.12)); c.fill();
  const ol = [[-0.52, 0], [-0.44, 0.3], [-0.28, 0.72], [-0.14, 0.52], [0.02, 1], [0.16, 0.62], [0.34, 0.58], [0.44, 0.26], [0.52, 0]];
  const pts = ol.map(([u, v], i) => [bx + (u + (i > 1 && i < 7 ? (rand() - 0.5) * 0.05 : 0)) * w, by - Math.max(0, v + (i > 1 && i < 7 ? (rand() - 0.5) * 0.06 : 0)) * h]);
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  const g = c.createLinearGradient(0, by - h, 0, by); g.addColorStop(0, fm('#f2fbff', P, fog, 0.6)); g.addColorStop(0.5, fm('#bfe0f6', P, fog, 0.8)); g.addColorStop(1, fm('#6a98c6', P, fog, 0.8));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  c.fillStyle = rgba(fm('#3f6a9c', P, fog, 0.8), 0.5); c.beginPath(); c.moveTo(bx + w * 0.06, by - h * 1.02); c.lineTo(bx + w * 0.6, by - h * 0.2); c.lineTo(bx + w * 0.6, by + 2); c.lineTo(bx + w * 0.06, by + 2); c.closePath(); c.fill();
  c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = Math.max(1, w * 0.02); c.beginPath(); c.moveTo(bx - w * 0.3, by - h * 0.66); c.lineTo(bx - w * 0.12, by - h * 0.3); c.lineTo(bx - w * 0.18, by - h * 0.05); c.stroke();
  c.restore();
}
function beacon(c, it, cam, world, t) {
  const P = world.mission.palette, b = anchor(cam, it);
  if (!b) return;
  const w = it.w * b.s, h = it.h * b.s;
  if (w < 5) return;
  const fog = fogAmount(b.d, 5000), { x: bx, y: by } = b, th = it.theme || world.theme, aur = th === 'aurora', emb = th === 'ember';
  const bright = aur ? '#9ff4ff' : emb ? '#ffb060' : '#ffd98a', tCol = aur ? '#b9d8f0' : emb ? '#c05a3c' : '#f0e2c8', tSh = aur ? '#4a70a0' : emb ? '#6e2c2c' : '#b09a8a';
  c.fillStyle = rgba(fm(tSh, P, fog, 0.8), 0.85); E(c, bx, by, w * 0.85, Math.max(2, h * 0.06)); c.fill();
  const tw = w * 0.42;
  c.beginPath(); c.moveTo(bx - tw * 0.72, by); c.lineTo(bx - tw * 0.4, by - h * 0.78); c.lineTo(bx + tw * 0.4, by - h * 0.78); c.lineTo(bx + tw * 0.72, by); c.closePath();
  const tg = c.createLinearGradient(bx - tw * 0.6, 0, bx + tw * 0.6, 0); tg.addColorStop(0, fm(tCol, P, fog, 0.8)); tg.addColorStop(0.5, fm(tCol, P, fog, 0.85)); tg.addColorStop(1, fm(tSh, P, fog, 0.8));
  c.fillStyle = tg; c.fill();
  c.save(); c.clip(); c.fillStyle = rgba(fm(tSh, P, fog, 0.8), 0.75);
  for (let i = 0; i < 3; i++) c.fillRect(bx - tw, by - h * (0.2 + i * 0.22), tw * 2, h * 0.075);
  c.restore();
  const gy = by - h * 0.78;
  c.fillStyle = fm(tSh, P, fog, 0.75); c.fillRect(bx - tw * 0.62, gy - h * 0.03, tw * 1.24, h * 0.04);
  c.fillStyle = fm(aur ? '#274a74' : '#4a3a40', P, fog, 0.7); c.fillRect(bx - tw * 0.36, gy - h * 0.13, tw * 0.72, h * 0.1);
  c.fillStyle = fm(tSh, P, fog, 0.7); c.beginPath(); c.moveTo(bx - tw * 0.5, gy - h * 0.13); c.lineTo(bx, gy - h * 0.24); c.lineTo(bx + tw * 0.5, gy - h * 0.13); c.closePath(); c.fill();
  const lx = bx, ly = gy - h * 0.08, pulse = 0.78 + 0.22 * Math.sin(t * 2.8 + it.seed), R = Math.max(8, h * 0.34 * pulse);
  const glow = c.createRadialGradient(lx, ly, 1, lx, ly, R); glow.addColorStop(0, rgba('#ffffff', 0.95)); glow.addColorStop(0.18, rgba(bright, 0.9)); glow.addColorStop(0.45, rgba(bright, 0.35)); glow.addColorStop(1, rgba(bright, 0));
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = glow; c.beginPath(); c.arc(lx, ly, R, 0, TAU); c.fill();
  const sweep = Math.sin(t * 0.7 + it.seed) * 0.5;
  for (const s of [-1, 1]) {
    const ang = -Math.PI / 2 + s * 0.5 + sweep * s * 0.5, len = Math.max(60, h * 2.2);
    const beam = c.createLinearGradient(lx, ly, lx + Math.cos(ang) * len, ly + Math.sin(ang) * len); beam.addColorStop(0, rgba(bright, 0.32)); beam.addColorStop(0.5, rgba(bright, 0.09)); beam.addColorStop(1, rgba(bright, 0));
    c.fillStyle = beam; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.cos(ang - 0.13) * len, ly + Math.sin(ang - 0.13) * len); c.lineTo(lx + Math.cos(ang + 0.13) * len, ly + Math.sin(ang + 0.13) * len); c.closePath(); c.fill();
  }
  c.fillStyle = rgba(bright, 0.8 * pulse);
  for (let i = 0; i < 3; i++) c.fillRect(bx - tw * 0.14, by - h * (0.22 + i * 0.22), tw * 0.16, h * 0.035);
  c.strokeStyle = rgba('#ffffff', 0.65 * pulse); c.lineWidth = 1.4;
  const L = Math.max(7, h * 0.26) * pulse;
  c.beginPath(); c.moveTo(lx - L, ly); c.lineTo(lx + L, ly); c.moveTo(lx, ly - L); c.lineTo(lx, ly + L); c.stroke();
  c.restore();
}
