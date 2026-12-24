// Pseudo-3D chase-camera renderer. A camera trails the player along the spline and projects the
// world with a simple pinhole (horizon + focal / depth); road segments, shortcut ribbons, pads,
// ramps, crates, snares, scenery billboards, arches, gantry and karts are all pushed into one
// painter's list keyed by camera depth, drawn far-to-near, then wrapped with pops, speed lines
// and vignette. Also exports the camera and projection builders for other painters.
import { STAGE } from './config.js';
import { clamp, mod } from './util.js';
import { poseAt, branchPose, followPose, worldPose, lapDelta } from './track.js';
import { paintBackdrop } from './paint-sky.js';
import { paintRoadSegment, paintPad, paintRamp, paintGantry, paintFinishLine, paintCrate, paintTrap } from './paint-track.js';
import { buildDecor, paintSceneryItem, paintOverhead, paintEntrySign, paintKelpCurtain } from './paint-scenery.js';
import { paintKartAt } from './paint-karts.js';
import { paintWorldFx, paintSpeedLines, paintVignette, paintFlash } from './paint-fx.js';

const DECOR_CACHE = new Map();
function decorFor(track) {
  if (!DECOR_CACHE.has(track.route.id)) DECOR_CACHE.set(track.route.id, buildDecor(track));
  return DECOR_CACHE.get(track.route.id);
}

export function cameraPose(race) {
  const T = race.track, p = race.player;
  const boost = p.boostTimer > 0 ? clamp(p.boostPower / 0.38, 0, 1) : 0;
  const back = STAGE.CAM_BACK;
  const pose = followPose(T, p, back);
  const lat = p.x * pose.hw * 0.62;
  let cx = pose.x + pose.nx * lat, cz = pose.z + pose.nz * lat;
  const yawOff = (p.view ? p.view.yaw : 0) + p.driftVisual * 0.065 + p.steerVis * 0.012;
  const cy = Math.cos(yawOff), sy = Math.sin(yawOff);
  const fx = pose.tx * cy - pose.tz * sy;
  const fz = pose.tx * sy + pose.tz * cy;
  // Tight bends and shortcuts shorten the straight line to the kart, which would push it off
  // screen: keep it at a fixed depth and near the middle whatever the road does.
  const kart = worldPose(T, p), dx = kart.x - cx, dz = kart.z - cz;
  const ahead = dx * fx + dz * fz - back, right = dx * fz - dz * fx;
  const side = right - clamp(right, -1.7, 1.7);
  cx += fx * ahead + fz * side; cz += fz * ahead - fx * side;
  return {
    x: cx, z: cz, fx, fz, h: STAGE.CAM_H, horizon: STAGE.HORIZON,
    focal: STAGE.FOCAL * (1 - boost * 0.06),
    roll: -(p.driftVisual * 0.05 + p.steerVis * 0.01),
    shake: race.fx.shake,
  };
}

export function makeProject(cam) {
  const rx = cam.fz, rzv = -cam.fx;
  return function project(wx, wz, elev = 0) {
    const dx = wx - cam.x, dz = wz - cam.z;
    const forward = dx * cam.fx + dz * cam.fz;
    const right = dx * rx + dz * rzv;
    const rzc = Math.max(0.45, forward);
    const scale = cam.focal / rzc;
    return { sx: STAGE.CX + right * scale, sy: cam.horizon + (cam.h - elev) * scale, scale, rz: forward, visible: forward > 0.9 };
  };
}

function stripPoints(project, sample, hw, curbW, shoulderW, elev = 0) {
  const { x, z, nx, nz } = sample;
  const P = (lat) => { const g = project(x + nx * lat, z + nz * lat, elev); return { p: [g.sx, g.sy], rz: g.rz, g }; };
  const l = P(-hw), r = P(hw), cl = P(-(hw + curbW)), cr = P(hw + curbW), sl = P(-(hw + shoulderW)), sr = P(hw + shoulderW);
  return { l, r, cl, cr, sl, sr, rz: Math.min(l.rz, r.rz), scale: (l.g.scale + r.g.scale) / 2 };
}
function roadPair(A, B) {
  // paintRoadSegment expects a = near, b = far with fields l,r,cl,cr,sl,sr
  return { a: { l: A.l.p, r: A.r.p, cl: A.cl.p, cr: A.cr.p, sl: A.sl.p, sr: A.sr.p }, b: { l: B.l.p, r: B.r.p, cl: B.cl.p, cr: B.cr.p, sl: B.sl.p, sr: B.sr.p } };
}

export function paintWorld(ctx, race, animT) {
  const T = race.track, pal = T.palette, theme = T.theme, p = race.player;
  const cam = cameraPose(race);
  const proj = makeProject(cam);
  const items = [];        // upright sprites: scenery, gantry, crates, traps, karts
  const roadItems = [];    // flat road layer: ribbons, finish line, tide-jet pads, ramps
  paintBackdrop(ctx, theme, pal, animT);

  ctx.save();
  if (cam.roll !== 0 || cam.shake > 0.01) {
    ctx.translate(STAGE.CX, STAGE.H * 0.56); ctx.rotate(cam.roll);
    if (cam.shake > 0.01) ctx.translate(Math.sin(animT * 83) * cam.shake * 13, Math.cos(animT * 67) * cam.shake * 9);
    ctx.translate(-STAGE.CX, -STAGE.H * 0.56);
  }

  // ---- main road ribbon ----
  const startIdx = Math.floor(mod(p.dist - 14, T.length) / T.spacing);
  const visibleSamples = Math.floor(158 / T.spacing);
  let prev = null;
  for (let j = 0; j < visibleSamples; j++) {
    const idx = (startIdx + j) % T.n;
    const smp = T.samples[idx];
    const cur = stripPoints(proj, smp, smp.hw, 0.62, 2.9, 0);
    if (prev) {
      const depth = (prev.rz + cur.rz) / 2;
      if (prev.rz > 1.15 && cur.rz > 1.15 && depth < 152) {
        const { a, b } = roadPair(prev, cur);
        const fog = clamp((depth - 50) / 92, 0, 0.8);
        const scale = (prev.scale + cur.scale) / 2;
        const gi = (startIdx + j - 1) % T.n;
        roadItems.push({ k: depth, draw: () => paintRoadSegment(ctx, a, b, pal, theme, { idx: gi, fog, scale, branch: false }) });
      }
    }
    prev = cur;
  }
  // checkered finish line across the main road at s = 0..2 m
  {
    const sA = T.samples[0], sB = T.samples[1];
    const A = stripPoints(proj, sA, sA.hw, 0, 0, 0.02), B = stripPoints(proj, sB, sB.hw, 0, 0, 0.02);
    if (A.rz > 1.15 && B.rz > 1.15 && (A.rz + B.rz) / 2 < 150) {
      const q = { nl: A.l.p, nr: A.r.p, fl: B.l.p, fr: B.r.p };
      roadItems.push({ k: Math.min(A.rz, B.rz) - 0.5, draw: () => paintFinishLine(ctx, q) });
    }
  }
  // ---- shortcut ribbons ----
  for (const br of T.branches) {
    const probe = proj(br.samples[Math.floor(br.n / 2)].x, br.samples[Math.floor(br.n / 2)].z, 0);
    if (!probe.visible && probe.rz < -40) continue;
    if (Math.abs(probe.rz) > 150 && Math.hypot(probe.sx - STAGE.CX, probe.sy - STAGE.H / 2) > 2400) continue;
    let pb = null;
    for (let j = 0; j < br.n - 1; j++) {
      const smp = br.samples[j];
      const cur = stripPoints(proj, smp, br.spacing * 0 + br.halfWidth, 0.46, 1.7, 0);
      if (pb) {
        const depth = (pb.rz + cur.rz) / 2;
        if (pb.rz > 1.15 && cur.rz > 1.15 && depth < 150) {
          const { a, b } = roadPair(pb, cur);
          const fog = clamp((depth - 50) / 92, 0, 0.8);
          const scale = (pb.scale + cur.scale) / 2;
          roadItems.push({ k: depth, draw: () => paintRoadSegment(ctx, a, b, pal, theme, { idx: j + 2, fog, scale, branch: true }) });
        }
      }
      pb = cur;
    }
  }

  // ---- scenery billboards, overhead arches, shortcut signs ----
  const decor = decorFor(T);
  for (const it of decor) {
    const delta = lapDelta(T, p.dist, it.s);
    if (delta < -10 || delta > 138) continue;
    const pose = poseAt(T, it.s);
    if (it.type === 'overhead') {
      const lBase = proj(pose.x - pose.nx * (pose.hw + 0.9), pose.z - pose.nz * (pose.hw + 0.9), 0);
      const rBase = proj(pose.x + pose.nx * (pose.hw + 0.9), pose.z + pose.nz * (pose.hw + 0.9), 0);
      if (!lBase.visible || !rBase.visible) continue;
      const rzm = (lBase.rz + rBase.rz) / 2;
      if (rzm > 140) continue;
      const lTop = proj(pose.x - pose.nx * (pose.hw + 0.9), pose.z - pose.nz * (pose.hw + 0.9), 5.6);
      const rTop = proj(pose.x + pose.nx * (pose.hw + 0.9), pose.z + pose.nz * (pose.hw + 0.9), 5.6);
      const lCap = proj(pose.x - pose.nx * (pose.hw + 0.9), pose.z - pose.nz * (pose.hw + 0.9), 6.5);
      const rCap = proj(pose.x + pose.nx * (pose.hw + 0.9), pose.z + pose.nz * (pose.hw + 0.9), 6.5);
      const g = { lb: [lBase.sx, lBase.sy], rb: [rBase.sx, rBase.sy], lTop: [lTop.sx, lTop.sy], rTop: [rTop.sx, rTop.sy], lCap: [lCap.sx, lCap.sy], rCap: [rCap.sx, rCap.sy], scale: (lBase.scale + rBase.scale) / 2 };
      const kind = it.kind;
      items.push({ k: rzm - 0.45, draw: () => { ctx.save(); ctx.translate(0, 0); paintOverheadArch(ctx, kind, g, pal, animT); ctx.restore(); } });
      continue;
    }
    if (it.type === 'kelpcurtain') {
      const br = it.branch;
      const g = (v, h) => { const lat = v * pose.hw; const q = proj(pose.x + pose.nx * lat, pose.z + pose.nz * lat, h); return { x: q.sx, y: q.sy, scale: q.scale, band: pose.hw * q.scale * 2 }; };
      const mid = proj(pose.x, pose.z + 0.01, 0);
      if (mid.visible && mid.rz < 130) items.push({ k: mid.rz - 0.55, draw: () => paintKelpCurtain(ctx, g, pal, animT) });
      void br;
      continue;
    }
    const extra = it.extra || 1.8;
    const side = it.side || 1;
    const wx = pose.x + pose.nx * side * (pose.hw + extra);
    const wz = pose.z + pose.nz * side * (pose.hw + extra);
    const g = proj(wx, wz, 0);
    if (!g.visible || g.rz > 140 || g.sx < -140 || g.sx > STAGE.W + 140 || g.sy > STAGE.H + 260) continue;
    if (it.type === 'entrysign') {
      const item = it;
      items.push({ k: g.rz - 0.5, draw: () => { paintEntrySign(ctx, g.sx, g.sy, g.scale, item.branch, pal, animT); } });
    } else {
      const item = it;
      items.push({ k: g.rz - 0.5, draw: () => { paintSceneryItem(ctx, item, g.sx, g.sy, g.scale, pal, theme, animT); } });
    }
  }

  // ---- start/finish gantry at s = 0 ----
  {
    const pose = T.samples[0];
    const lBase = proj(pose.x - pose.nx * (pose.hw + 1.0), pose.z - pose.nz * (pose.hw + 1.0), 0);
    const rBase = proj(pose.x + pose.nx * (pose.hw + 1.0), pose.z + pose.nz * (pose.hw + 1.0), 0);
    if (lBase.visible && rBase.visible) {
      const rzm = (lBase.rz + rBase.rz) / 2;
      if (rzm > 145) {
        // too far: skip
      } else {
        const lTop = proj(pose.x - pose.nx * (pose.hw + 1.0), pose.z - pose.nz * (pose.hw + 1.0), 5.4);
        const rTop = proj(pose.x + pose.nx * (pose.hw + 1.0), pose.z + pose.nz * (pose.hw + 1.0), 5.4);
        const lCap = proj(pose.x - pose.nx * (pose.hw + 1.0), pose.z - pose.nz * (pose.hw + 1.0), 6.4);
        const rCap = proj(pose.x + pose.nx * (pose.hw + 1.0), pose.z + pose.nz * (pose.hw + 1.0), 6.4);
        const g = { lb: [lBase.sx, lBase.sy], rb: [rBase.sx, rBase.sy], lt: [lTop.sx, lTop.sy], rt: [rTop.sx, rTop.sy], lTop: [lCap.sx, lCap.sy], rTop: [rCap.sx, rCap.sy], scale: (lBase.scale + rBase.scale) / 2 };
        items.push({ k: rzm - 0.5, draw: () => paintGantry(ctx, g, pal, animT, theme) });
      }
    }
  }

  // ---- tide-jet pads ----
  for (const pad of T.pads) {
    if (pad.branch === 0) {
      const delta = lapDelta(T, p.dist, pad.s);
      if (delta < -10 || delta > 140) continue;
      const s0 = pad.s, s1 = pad.s + 5.0;
      const pA = poseAt(T, s0), pB = poseAt(T, s1);
      const x0 = pad.x - pad.half, x1 = pad.x + pad.half;
      const nl = proj(pA.x + pA.nx * x0 * pA.hw, pA.z + pA.nz * x0 * pA.hw, 0.03);
      const nr = proj(pA.x + pA.nx * x1 * pA.hw, pA.z + pA.nz * x1 * pA.hw, 0.03);
      const fl = proj(pB.x + pB.nx * x0 * pB.hw, pB.z + pB.nz * x0 * pB.hw, 0.03);
      const fr = proj(pB.x + pB.nx * x1 * pB.hw, pB.z + pB.nz * x1 * pB.hw, 0.03);
      if (!nl.visible || !nr.visible || !fl.visible || !fr.visible) continue;
      const depth = (nl.rz + nr.rz + fl.rz + fr.rz) / 4;
      if (depth > 140) continue;
      const q = { nl: [nl.sx, nl.sy], nr: [nr.sx, nr.sy], fl: [fl.sx, fl.sy], fr: [fr.sx, fr.sy], scale: (nl.scale + nr.scale + fl.scale + fr.scale) / 4 };
      const nearD = Math.min(nl.rz, nr.rz, fl.rz, fr.rz);
      roadItems.push({ k: nearD - 0.5, draw: () => paintPad(ctx, q, pal, animT) });
      void depth;
    } else {
      const br = T.branches[pad.branch - 1];
      const s0 = pad.s, s1 = Math.min(br.length - 0.5, pad.s + 4.6);
      const pA = branchPose(br, s0), pB = branchPose(br, s1);
      const x0 = pad.x - 0.30, x1 = pad.x + 0.30;
      const nl = proj(pA.x + pA.nx * x0 * pA.hw, pA.z + pA.nz * x0 * pA.hw, 0.03);
      const nr = proj(pA.x + pA.nx * x1 * pA.hw, pA.z + pA.nz * x1 * pA.hw, 0.03);
      const fl = proj(pB.x + pB.nx * x0 * pB.hw, pB.z + pB.nz * x0 * pB.hw, 0.03);
      const fr = proj(pB.x + pB.nx * x1 * pB.hw, pB.z + pB.nz * x1 * pB.hw, 0.03);
      if (!nl.visible || !nr.visible || !fl.visible || !fr.visible) continue;
      const depth = (nl.rz + nr.rz + fl.rz + fr.rz) / 4;
      if (depth > 140) continue;
      const q = { nl: [nl.sx, nl.sy], nr: [nr.sx, nr.sy], fl: [fl.sx, fl.sy], fr: [fr.sx, fr.sy], scale: (nl.scale + nr.scale + fl.scale + fr.scale) / 4 };
      const nearD = Math.min(nl.rz, nr.rz, fl.rz, fr.rz);
      roadItems.push({ k: nearD - 0.5, draw: () => paintPad(ctx, q, pal, animT) });
      void depth;
    }
  }

  // ---- driftwood ramps ----
  for (const ramp of T.ramps) {
    const delta = lapDelta(T, p.dist, ramp.s);
    if (delta < -10 || delta > 140) continue;
    const pA = poseAt(T, ramp.s), pB = poseAt(T, ramp.s + 4.4);
    const x0 = ramp.x - ramp.half, x1 = ramp.x + ramp.half;
    const P = (p, x, h) => proj(p.x + p.nx * x * p.hw, p.z + p.nz * x * p.hw, h);
    const nl = P(pA, x0, 0), nr = P(pA, x1, 0), fl = P(pB, x0, 0), fr = P(pB, x1, 0);
    const ntl = P(pA, x0, 0.14), ntr = P(pA, x1, 0.14), ftl = P(pB, x0, 1.05), ftr = P(pB, x1, 1.05);
    if (!nl.visible || !nr.visible || !fl.visible || !fr.visible) continue;
    const depth = (nl.rz + nr.rz + fl.rz + fr.rz) / 4;
    if (depth > 130) continue;
    const g = { nl: [nl.sx, nl.sy], nr: [nr.sx, nr.sy], fl: [fl.sx, fl.sy], fr: [fr.sx, fr.sy], ntl: [ntl.sx, ntl.sy], ntr: [ntr.sx, ntr.sy], ftl: [ftl.sx, ftl.sy], ftr: [ftr.sx, ftr.sy], scale: (nl.scale + nr.scale) / 2 };
    roadItems.push({ k: Math.min(nl.rz, nr.rz, fl.rz, fr.rz) - 0.5, draw: () => paintRamp(ctx, g, pal, ramp.gap, animT) });
    void depth;
  }

  // ---- bubble crates ----
  for (const c of race.items.crates) {
    const delta = lapDelta(T, p.dist, c.s);
    if (delta < -5 || delta > 138) continue;
    const pose = poseAt(T, c.s);
    const g = proj(pose.x + pose.nx * c.x * pose.hw, pose.z + pose.nz * c.x * pose.hw, 0);
    if (!g.visible || g.rz > 135 || g.sx < -80 || g.sx > STAGE.W + 80) continue;
    items.push({ k: g.rz - 0.45, draw: () => paintCrate(ctx, g.sx, g.sy, g.scale, animT, c.active, c.timer, c.id) });
  }

  // ---- kelp snares ----
  for (const trap of race.items.traps) {
    const s = mod(trap.prog, T.length);
    const delta = lapDelta(T, p.dist, s);
    if (delta < -14 || delta > 120) continue;
    const pose = poseAt(T, s);
    const g = proj(pose.x + pose.nx * trap.x * pose.hw, pose.z + pose.nz * trap.x * pose.hw, 0);
    if (!g.visible || g.rz > 120 || g.sx < -80 || g.sx > STAGE.W + 80) continue;
    items.push({ k: g.rz - 0.5, draw: () => paintTrap(ctx, g.sx, g.sy, g.scale, animT) });
  }

  // ---- karts ----
  for (const kart of race.karts) {
    const pose = worldPose(T, kart);
    const g = proj(pose.x, pose.z, 0);
    if (!g.visible || g.rz > 140) continue;
    const kartRef = kart;
    items.push({ k: g.rz - 0.95, draw: () => paintKartAt(ctx, kartRef, proj, race, animT) });
  }

  roadItems.sort((a, b) => b.k - a.k);
  for (const it of roadItems) it.draw();
  items.sort((a, b) => b.k - a.k);
  for (const it of items) it.draw();

  // world-anchored effects (waves, bursts, pops) under the roll transform
  paintWorldFx(ctx, race, proj);
  ctx.restore();

  // screen-space polish
  paintSpeedLines(ctx, race, animT);
  paintVignette(ctx);
  paintFlash(ctx, race.fx);
  return { cam, proj };
}

function paintOverheadArch(ctx, kind, g, pal, animT) {
  paintOverhead(ctx, kind, { ...g, lb: g.lb, rb: g.rb, lTop: g.lTop, rTop: g.rTop }, pal, animT);
}
