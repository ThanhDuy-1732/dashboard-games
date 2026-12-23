import { DEG, TAU, clamp, lerp, mulberry32, randRange } from './util.js';
import { CRAFT } from './config.js';
function anchorsOf(m) {
  const anchors = [{ x: 0, z: 0, y: 0, hdg: 0, alt: m.segments[0].alt }], rings = [];
  let x = 0, z = 0, hdg = 0;
  m.segments.forEach((seg, i) => {
    hdg += seg.turn * DEG;
    x += Math.sin(hdg) * seg.dist; z += Math.cos(hdg) * seg.dist;
    rings.push({ i, x, y: seg.alt, z, hdg, turn: seg.turn * DEG, nx: Math.sin(hdg), nz: Math.cos(hdg), r: CRAFT.ringRadius });
    anchors.push({ x, z, y: seg.alt, hdg, alt: seg.alt });
  });
  const rw = m.runway, rwHdg = hdg + (rw.turn || 0) * DEG;
  x += Math.sin(rwHdg) * rw.dist; z += Math.cos(rwHdg) * rw.dist;
  anchors.push({ x, z, y: 0, hdg: rwHdg, alt: 0 });
  anchors.push({ x: x + Math.sin(rwHdg) * rw.length, z: z + Math.cos(rwHdg) * rw.length, y: 0, hdg: rwHdg, alt: 0 });
  return { anchors, rings, rwHdg };
}
const rightOf = (h) => ({ x: Math.cos(h), z: -Math.sin(h) });
const dirOf = (h) => ({ x: Math.sin(h), z: Math.cos(h) });
function ridgeProfile(rand, style) {
  const pts = [];
  if (style === 'mesa') {
    pts.push([-0.5, 0], [-0.47, 0.32], [-0.42, 0.78], [-0.36, 0.96]);
    for (let i = 1; i <= 5; i++) pts.push([lerp(-0.32, 0.32, i / 6), 0.96 + randRange(rand, -0.035, 0.035)]);
    pts.push([0.36, 0.97], [0.43, 0.74], [0.47, 0.3], [0.5, 0]);
    return pts;
  }
  if (style === 'cliff') {
    pts.push([-0.5, 0], [-0.46, 0.55], [-0.4, 0.92], [-0.24, 1.0]);
    for (let i = 0; i < 4; i++) pts.push([lerp(-0.18, 0.3, i / 4), 0.94 + randRange(rand, -0.05, 0.04)]);
    pts.push([0.4, 0.82], [0.46, 0.45], [0.5, 0]);
    return pts;
  }
  const peakU = randRange(rand, -0.14, 0.1), shoulderU = peakU + (rand() < 0.5 ? -1 : 1) * randRange(rand, 0.18, 0.3);
  const shoulderV = randRange(rand, 0.56, 0.78), cragU = peakU + (rand() < 0.5 ? -1 : 1) * randRange(rand, 0.07, 0.16), cragV = randRange(rand, 0.62, 0.9);
  for (let i = 0; i <= 16; i++) {
    const u = -0.5 + i / 16;
    const main = Math.pow(clamp(1 - Math.abs(u - peakU) / 0.5, 0, 1), 1.22);
    const sh = Math.pow(clamp(1 - Math.abs(u - shoulderU) / 0.34, 0, 1), 1.45) * shoulderV;
    const cg = Math.pow(clamp(1 - Math.abs(u - cragU) / 0.16, 0, 1), 1.35) * cragV;
    let v = Math.max(main, sh, cg);
    if (i > 0 && i < 16) v += randRange(rand, -0.07, 0.07);
    pts.push([u, clamp(v, 0.02, 1)]);
  }
  return pts;
}
function makePuffs(rand) {
  const puffs = [{ dx: 0, dy: 0.0, r: 0.52 }], n = 7 + Math.floor(rand() * 4);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, dome = Math.sin(t * Math.PI);
    puffs.push({ dx: lerp(-0.95, 0.95, t) + randRange(rand, -0.08, 0.08), dy: -0.1 - dome * randRange(rand, 0.12, 0.3), r: (0.28 + dome * 0.3) * randRange(rand, 0.82, 1.12) });
  }
  puffs.push({ dx: randRange(rand, -0.5, 0.5), dy: -0.34, r: 0.42 });
  return puffs;
}
export function buildWorld(m) {
  const rand = mulberry32(m.seed * 7919 + 13);
  const { anchors, rings, rwHdg } = anchorsOf(m), N = rings.length, rwSpec = m.runway;
  const rwR = rightOf(rwHdg), rwD = dirOf(rwHdg);
  const runway = {
    x: anchors[N + 1].x, z: anchors[N + 1].z, hdg: rwHdg, dirX: rwD.x, dirZ: rwD.z, rightX: rwR.x, rightZ: rwR.z,
    length: rwSpec.length, width: rwSpec.width, name: rwSpec.name, number: rwSpec.number,
    thresholdX: anchors[N + 1].x, thresholdZ: anchors[N + 1].z, endX: anchors[N + 2].x, endZ: anchors[N + 2].z,
  };
  function at(a, r, f) {
    const an = anchors[clamp(a, 0, anchors.length - 1)], rt = rightOf(an.hdg), dr = dirOf(an.hdg);
    return { x: an.x + rt.x * r + dr.x * f, z: an.z + rt.z * r + dr.z * f, hdg: an.hdg };
  }
  const scenery = [], obstacles = [];
  const plan = { dawn: buildDawn, ember: buildEmber, aurora: buildAurora }[m.theme]({ mission: m, anchors, at, rand, scenery, obstacles, runway, rwHdg });
  const fields = buildFields(m, anchors, at, N), rivers = plan.rivers || [];
  const groundMarks = buildGroundMarks(m, anchors, at, N), meadows = buildMeadows(m, anchors, at, N);
  const srand = mulberry32(m.seed * 131 + 7), stars = [];
  for (let i = 0; i < 560; i++) stars.push({ az: randRange(srand, 0, 360), el: Math.pow(srand(), 1.25) * 82 + 2.5, mag: Math.pow(srand(), 2.1), phase: srand() * TAU });
  const path = [{ x: 0, z: 0 }, ...rings.map((r) => ({ x: r.x, z: r.z })), { x: runway.x, z: runway.z }, { x: runway.endX, z: runway.endZ }];
  return {
    mission: m, id: m.id, theme: m.theme, anchors, rings, runway, scenery, fields, meadows, rivers, groundMarks, stars, obstacles, path,
    start: { x: 0, z: 0, y: m.segments[0].alt + 6, hdg: 0, speed: CRAFT.cruise },
    sun: plan.sun || m.sun, aurora: plan.aurora || null, lightning: plan.lightning || false,
  };
}
function buildDawn({ mission, at, rand, scenery, obstacles }) {
  const P = mission.palette, N = mission.segments.length;
  const peaks = [
    [4, -660, 380, 960, 800, 0.6], [4, 1120, 560, 900, 640, 0.54], [3, 860, 600, 1080, 860, 0.62], [3, -980, 720, 1220, 960, 0.65],
    [2, 860, -80, 880, 660, 0.5], [2, -860, 160, 960, 760, 0.55], [1, 800, 220, 820, 580, 0.45], [1, -800, 200, 860, 640, 0.5],
    [5, 820, 240, 900, 660, 0.5], [5, -780, 280, 860, 620, 0.46], [6, 960, 920, 1200, 880, 0.58], [6, -880, 1000, 1120, 840, 0.54],
    [6, 300, 2750, 1900, 1380, 0.68], [5, -1180, 120, 1160, 740, 0.56], [0, 880, 900, 980, 700, 0.52],
  ];
  peaks.forEach(([a, r, f, w, h, snow], pi) => {
    const p = at(a, r, f);
    scenery.push({ kind: 'mountain', style: 'peak', x: p.x, z: p.z, w, h, snow, tag: pi, sunSide: 1, profile: ridgeProfile(rand, 'peak'), seed: Math.floor(rand() * 1e6) });
  });
  const hills = [[1, 300, 280, 460, 92], [1, -320, 160, 520, 104], [2, 340, -260, 420, 80], [2, -360, 300, 500, 110], [3, -390, 120, 480, 98], [3, 430, 520, 560, 124], [4, 360, 140, 470, 96], [4, -380, 260, 540, 116], [5, 330, 60, 450, 88], [5, -340, 300, 500, 104], [6, -420, 220, 620, 130], [6, 470, 160, 640, 140], [0, -300, 320, 440, 86]];
  for (const [a, r, f, w, h] of hills) { const p = at(a, r, f); scenery.push({ kind: 'hill', x: p.x, z: p.z, w, h, seed: Math.floor(rand() * 1e6) }); }
  const castle = at(3, 300, 900); scenery.push({ kind: 'castle', x: castle.x, z: castle.z, w: 150, h: 114, seed: 11 });
  const v1 = at(2, -270, 170); scenery.push({ kind: 'village', x: v1.x, z: v1.z, w: 120, h: 46, seed: 21, theme: 'dawn' });
  const v2 = at(5, 280, 200); scenery.push({ kind: 'village', x: v2.x, z: v2.z, w: 110, h: 42, seed: 22, theme: 'dawn' });
  const wf = at(3, -360, 40); scenery.push({ kind: 'waterfall', x: wf.x, z: wf.z, w: 250, h: 165, seed: 31 });
  const pineSpots = [[1, -190, 260], [1, 220, 420], [1, -240, 520], [2, 230, 20], [2, -210, 420], [3, 210, 420], [3, -240, 360], [4, 200, 320], [4, -260, -80], [5, -200, 140], [5, 240, 380], [6, -300, 60], [6, 310, 260], [0, 190, 320]];
  for (const [a, r, f] of pineSpots) { const p = at(a, r, f); scenery.push({ kind: 'pines', x: p.x, z: p.z, w: 170, h: 44, seed: Math.floor(rand() * 1e6), count: 9 + Math.floor(rand() * 7) }); }
  const crags = [[1, 140, 430, 118, 42], [3, -150, 470, 126, 44], [5, 150, 470, 116, 40], [2, 200, -240, 108, 40]];
  for (const [a, r, f, h, w] of crags) {
    const p = at(a, r, f);
    scenery.push({ kind: 'spire', style: 'crag', x: p.x, z: p.z, w, h, seed: Math.floor(rand() * 1e6), snow: 0.2 });
    obstacles.push({ x: p.x, z: p.z, r: w * 0.42, h, kind: 'crag' });
  }
  const beacon = at(N + 1, -58, -70); scenery.push({ kind: 'beacon', x: beacon.x, z: beacon.z, w: 22, h: 54, seed: 41 });
  addClouds(scenery, at, N, { count: 16, altMin: 460, altMax: 1020, rMin: 420, rMax: 1800, sizeMin: 80, sizeMax: 170, tone: 0, seed: 7001 });
  const rivers = [{
    color: P.river, hi: P.riverHi, width: 27,
    pts: [at(0, -270, 60), at(0, -200, 430), at(1, -220, 260), at(1, -130, 640), at(2, -180, 320), at(2, -320, 40), at(3, -340, -100), at(3, -290, 220), at(3, -190, 540), at(4, -240, 300), at(4, -110, 580), at(5, 150, 330), at(5, 350, 200), at(6, 390, 160), at(6, 440, 360)].map((p) => ({ x: p.x, z: p.z })),
  }, {
    color: P.river, hi: P.riverHi, width: 0, lake: true,
    pts: [at(6, 250, 150), at(6, 430, 200), at(6, 560, 360), at(6, 480, 500), at(6, 280, 470), at(6, 190, 320)].map((p) => ({ x: p.x, z: p.z })),
  }];
  return { sun: mission.sun, rivers };
}
function buildEmber({ mission, at, rand, scenery, obstacles }) {
  const P = mission.palette, N = mission.segments.length;
  const mesas = [
    [1, 940, 300, 680, 250], [1, -960, 140, 720, 270], [2, -900, 240, 760, 280], [2, 1000, -140, 700, 240], [3, 940, 180, 720, 300],
    [3, -980, 360, 800, 280], [4, -1000, 80, 860, 330], [4, 980, 420, 700, 260], [5, 940, 220, 720, 280], [5, -960, 200, 740, 270],
    [6, -1120, 700, 1040, 380], [6, 1140, 580, 960, 350], [6, -400, 2100, 1500, 520], [6, 700, 2300, 1360, 480], [0, -900, 480, 640, 220],
  ];
  for (const [a, r, f, w, h] of mesas) { const p = at(a, r, f); scenery.push({ kind: 'mountain', style: 'mesa', x: p.x, z: p.z, w, h, snow: 0, sunSide: 1, profile: ridgeProfile(rand, 'mesa'), seed: Math.floor(rand() * 1e6) }); }
  const spires = [[1, 150, 440, 134, 46], [2, -160, 470, 140, 48], [4, 155, 500, 136, 46], [5, -150, 450, 144, 48], [3, 250, -220, 124, 44], [0, -230, 520, 120, 42], [6, 130, 1100, 190, 70]];
  for (const [a, r, f, h, w] of spires) {
    const p = at(a, r, f);
    scenery.push({ kind: 'spire', style: 'spire', x: p.x, z: p.z, w, h, seed: Math.floor(rand() * 1e6), snow: 0 });
    if (a <= 6 && f < 1000) obstacles.push({ x: p.x, z: p.z, r: w * 0.42, h, kind: 'spire' });
  }
  const arch1 = at(3, -250, 240); scenery.push({ kind: 'arch', x: arch1.x, z: arch1.z, w: 210, h: 140, seed: 55 });
  const arch2 = at(5, 250, 280); scenery.push({ kind: 'arch', x: arch2.x, z: arch2.z, w: 190, h: 126, seed: 56 });
  const pueblo = at(3, 280, 70); scenery.push({ kind: 'village', x: pueblo.x, z: pueblo.z, w: 130, h: 50, seed: 61, theme: 'adobe' });
  const pueblo2 = at(5, -280, 200); scenery.push({ kind: 'village', x: pueblo2.x, z: pueblo2.z, w: 120, h: 46, seed: 62, theme: 'adobe' });
  for (const [a, r, f] of [[1, -220, 300], [2, 250, 380], [4, -240, 300], [5, 260, 120]]) {
    const p = at(a, r, f);
    scenery.push({ kind: 'pines', x: p.x, z: p.z, w: 150, h: 30, seed: Math.floor(rand() * 1e6), count: 7, scrub: true });
  }
  const beacon = at(N + 1, -60, -72); scenery.push({ kind: 'beacon', x: beacon.x, z: beacon.z, w: 22, h: 58, seed: 42, theme: 'ember' });
  addClouds(scenery, at, N, { count: 9, altMin: 620, altMax: 1000, rMin: 460, rMax: 1700, sizeMin: 110, sizeMax: 190, tone: 0.85, seed: 8101 });
  const srand = mulberry32(8801);
  for (const [a, r, f, alt, size] of [[5, 200, 1500, 840, 240], [5, 780, 1200, 780, 200], [4, -560, 1700, 900, 230], [4, 700, 1400, 820, 210], [6, -680, 2200, 940, 240], [6, 560, 2400, 880, 220], [3, 720, 2400, 920, 220], [2, -820, 2300, 880, 200], [1, 780, 2400, 900, 200]]) {
    const p = at(a, r, f);
    scenery.push({ kind: 'cloud', x: p.x, z: p.z, y: alt, size, puffs: makePuffs(srand), tone: 1, seed: Math.floor(srand() * 1e6), drift: 2.6, storm: true });
  }
  const rivers = [{
    color: P.river, hi: P.riverHi, width: 20,
    pts: [at(0, 250, 60), at(0, 190, 360), at(1, 150, 260), at(1, 230, 600), at(2, 160, 320), at(2, 70, 580), at(3, 90, 280), at(3, 190, 540), at(4, 100, 300), at(4, -70, 560), at(5, -190, 330), at(5, -310, 160), at(6, -360, 20), at(6, -300, 320)].map((p) => ({ x: p.x, z: p.z })),
  }];
  return { sun: mission.sun, rivers, lightning: true };
}
function buildAurora({ mission, at, rand, scenery, obstacles }) {
  const N = mission.segments.length;
  const peaks = [
    [1, 880, 120, 820, 560, 0.78], [1, -900, 220, 860, 600, 0.8], [2, -840, 160, 900, 680, 0.82], [2, 880, 240, 880, 640, 0.8],
    [3, 920, 220, 920, 720, 0.84], [3, -960, 120, 900, 680, 0.82], [4, -920, 300, 1000, 800, 0.86], [4, 940, 160, 900, 720, 0.82],
    [5, -940, 200, 920, 700, 0.82], [5, 980, 260, 960, 740, 0.84], [6, 1040, 880, 1100, 800, 0.86], [6, -1060, 980, 1100, 780, 0.86],
    [6, -340, 2850, 1900, 1150, 0.88], [0, 960, 560, 820, 560, 0.76], [0, -980, 660, 860, 600, 0.78],
  ];
  peaks.forEach(([a, r, f, w, h, snow], pi) => {
    const p = at(a, r, f);
    scenery.push({ kind: 'mountain', style: 'peak', x: p.x, z: p.z, w, h, snow, tag: pi, sunSide: -1, profile: ridgeProfile(rand, 'peak'), seed: Math.floor(rand() * 1e6) });
  });
  const hills = [[1, 600, 320, 400, 86], [2, -620, 260, 440, 96], [3, 640, 320, 420, 92], [4, -630, 320, 460, 102], [5, 640, 160, 420, 88], [6, -700, 280, 520, 112], [6, 720, 260, 520, 108]];
  for (const [a, r, f, w, h] of hills) { const p = at(a, r, f); scenery.push({ kind: 'hill', x: p.x, z: p.z, w, h, seed: Math.floor(rand() * 1e6), snow: true }); }
  for (const [a, r, f, w, h] of [[1, 160, 540, 84, 44], [2, -180, 420, 74, 40], [3, 170, 580, 92, 50], [4, -200, 440, 88, 46], [5, -160, 350, 76, 42], [5, 190, -150, 100, 52], [0, 200, 640, 90, 48], [2, 240, -160, 80, 42]]) {
    const p = at(a, r, f);
    scenery.push({ kind: 'iceberg', x: p.x, z: p.z, w, h, seed: Math.floor(rand() * 1e6) });
  }
  for (const [a, r, f, h, w] of [[1, 140, 460, 128, 44], [3, -150, 480, 132, 46], [4, 155, 500, 136, 46], [5, -140, 420, 130, 44], [2, -190, -220, 118, 42]]) {
    const p = at(a, r, f);
    scenery.push({ kind: 'spire', style: 'needle', x: p.x, z: p.z, w, h, seed: Math.floor(rand() * 1e6), snow: 0.65 });
    obstacles.push({ x: p.x, z: p.z, r: w * 0.42, h, kind: 'needle' });
  }
  for (const [a, r, f, seed, w, h] of [[2, 290, 150, 71, 128, 50], [4, -280, 160, 72, 112, 46], [5, 300, 260, 73, 118, 48]]) {
    const c = at(a, r, f);
    scenery.push({ kind: 'village', x: c.x, z: c.z, w, h, seed, theme: 'cabin' });
  }
  for (const [a, r, f] of [[1, -280, 380], [3, 270, 420], [5, -250, 200], [0, -230, 360]]) {
    const p = at(a, r, f);
    scenery.push({ kind: 'pines', x: p.x, z: p.z, w: 150, h: 42, seed: Math.floor(rand() * 1e6), count: 8, snow: true });
  }
  const beacon = at(N + 1, -62, -74); scenery.push({ kind: 'beacon', x: beacon.x, z: beacon.z, w: 24, h: 62, seed: 43, theme: 'aurora' });
  addClouds(scenery, at, N, { count: 9, altMin: 480, altMax: 940, rMin: 520, rMax: 1900, sizeMin: 80, sizeMax: 160, tone: 0.55, seed: 9201 });
  const rivers = [{
    color: '#0c2040', hi: '#6aa8d4', width: 30,
    pts: [at(0, 230, 80), at(0, 180, 420), at(1, 220, 200), at(1, 140, 560), at(2, 250, 320), at(2, 330, 60), at(3, 260, 130), at(3, 160, 420), at(4, 120, 260), at(4, 240, 520), at(5, 180, 300), at(6, 300, 120), at(6, 340, 380)].map((p) => ({ x: p.x, z: p.z })),
  }];
  return { sun: mission.sun, rivers, aurora: true };
}
function addClouds(scenery, at, lastRing, cfg) {
  const crand = mulberry32(cfg.seed);
  for (let i = 0; i < cfg.count; i++) {
    const a = 0.4 + (i / cfg.count) * (lastRing + 1.6), side = i % 2 === 0 ? 1 : -1, r = side * randRange(crand, cfg.rMin, cfg.rMax);
    // Preserve the seeded cloud sequence used by the original routes.
    randRange(crand, -180, 620);
    const frac = (a / (lastRing + 1.6)) % 1;
    const an = at(Math.floor(a), 0, 0), nx = at(Math.min(Math.ceil(a), lastRing + 2), 0, 0);
    scenery.push({
      kind: 'cloud', x: lerp(an.x, nx.x, frac) + r * Math.cos(an.hdg), z: lerp(an.z, nx.z, frac) - r * Math.sin(an.hdg),
      y: randRange(crand, cfg.altMin, cfg.altMax), size: randRange(crand, cfg.sizeMin, cfg.sizeMax), puffs: makePuffs(crand),
      tone: cfg.tone, seed: Math.floor(crand() * 1e6), drift: randRange(crand, 1.2, 3.2), storm: !!cfg.storm,
    });
  }
}
function buildFields(m, anchors, at, N) {
  const P = m.palette, frand = mulberry32(m.seed * 53 + 5), fields = [];
  const perSegment = m.theme === 'dawn' ? 10 : 5;
  for (let s = 0; s < N + 1; s++) {
    for (let k = 0; k < perSegment; k++) {
      const a = s + 1, side = k % 2 === 0 ? 1 : -1;
      const r = randRange(frand, m.theme === 'dawn' ? 36 : 46, m.theme === 'dawn' ? 330 : 270) * side, f = randRange(frand, -400, 450), c = at(a, r, f);
      if (m.theme === 'ember' || m.theme === 'aurora') {
        const ember = m.theme === 'ember';
        const rx = randRange(frand, ember ? 44 : 26, ember ? 130 : 95), rz = randRange(frand, ember ? 34 : 20, ember ? 96 : 70);
        const rot = ember ? frand() * Math.PI : frand() * Math.PI, n = ember ? 6 : 7, pts = [];
        for (let q = 0; q < n; q++) {
          const ang = (q / n) * Math.PI * 2, wob = (ember ? 0.68 : 0.66) + frand() * (ember ? 0.5 : 0.52), px = Math.cos(ang) * rx * wob, pz = Math.sin(ang) * rz * wob;
          pts.push({ x: c.x + px * Math.cos(rot) - pz * Math.sin(rot), z: c.z + px * Math.sin(rot) + pz * Math.cos(rot) });
        }
        const tone = frand();
        if (ember) fields.push({ pts, color: P.fields[Math.floor(tone * P.fields.length) % P.fields.length], edge: tone > 0.5 ? '#8a3a2c' : '#d98a5c', alpha: 0.5, stripe: false, floe: false, rock: true, rot });
        else fields.push({ pts, color: tone > 0.45 ? (tone > 0.78 ? '#dcebf8' : '#b6d2ea') : (tone > 0.2 ? '#3c6690' : '#1f446c'), edge: tone > 0.45 ? '#ffffff' : '#6f9cc4', alpha: tone > 0.45 ? 0.86 : 0.72, stripe: false, floe: true, rot });
        continue;
      }
      const w = randRange(frand, 90, 230), d = randRange(frand, 80, 200), rot = anchors[a].hdg + randRange(frand, -0.4, 0.4);
      const ux = Math.cos(rot), uz = -Math.sin(rot), vx = Math.sin(rot), vz = Math.cos(rot), hw = w / 2, hd = d / 2;
      fields.push({
        pts: [{ x: c.x - ux * hw - vx * hd, z: c.z - uz * hw - vz * hd }, { x: c.x + ux * hw - vx * hd, z: c.z + uz * hw - vz * hd }, { x: c.x + ux * hw + vx * hd, z: c.z + uz * hw + vz * hd }, { x: c.x - ux * hw + vx * hd, z: c.z - uz * hw + vz * hd }],
        color: P.fields[Math.floor(frand() * P.fields.length)], alpha: 0.92, stripe: frand() < 0.55, rot,
      });
    }
  }
  return fields;
}
function buildMeadows(m, anchors, at, N) {
  const mrand = mulberry32(m.seed * 191 + 3), out = [];
  const waves = m.theme === 'dawn' ? ['#6ea355', '#c9b45e', '#4f8f4c', '#8fb85e', '#d6b265'] : m.theme === 'ember' ? ['#a44633', '#8a3a2e', '#c26246', '#96402f'] : ['#1b3f66', '#2b5584', '#bcd4ea', '#22476f'];
  const alpha = m.theme === 'aurora' ? 0.17 : m.theme === 'ember' ? 0.24 : 0.34;
  for (let i = 0; i < (N + 2) * 9; i++) {
    const c = at(1 + Math.floor(mrand() * (N + 1)), randRange(mrand, -560, 560), randRange(mrand, -420, 420));
    const rx = randRange(mrand, 110, 300), rz = randRange(mrand, 80, 200), rot = mrand() * Math.PI, pts = [];
    for (let k = 0; k < 7; k++) {
      const ang = (k / 7) * Math.PI * 2, wob = 0.72 + mrand() * 0.5, px = Math.cos(ang) * rx * wob, pz = Math.sin(ang) * rz * wob;
      pts.push({ x: c.x + px * Math.cos(rot) - pz * Math.sin(rot), z: c.z + px * Math.sin(rot) + pz * Math.cos(rot) });
    }
    out.push({ pts, color: waves[Math.floor(mrand() * waves.length)], alpha });
  }
  return out;
}
function buildGroundMarks(m, anchors, at, N) {
  const mrand = mulberry32(m.seed * 97 + 11), marks = [], kind = m.theme === 'dawn' ? 'tuft' : m.theme === 'ember' ? 'dust' : 'glint';
  for (let i = 0; i < 420; i++) {
    const p = at(1 + Math.floor(mrand() * (N + 1)), randRange(mrand, -520, 520), randRange(mrand, -360, 360));
    marks.push({ x: p.x, z: p.z, s: randRange(mrand, 3, 12), a: randRange(mrand, 0.25, 0.7), phase: mrand() * TAU, kind });
  }
  return marks;
}
