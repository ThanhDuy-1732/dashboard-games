// The three Tide Cup routes: control points, widths, par times, palettes and the world objects
// placed along each lap (tide-jet pads, driftwood ramps, bubble crate rows, shortcuts, scenery).
const SHALLOWS_SHAPE = [[0, 0], [30, 2], [58, 16], [70, 42], [56, 68], [30, 74], [10, 58], [-8, 50], [-28, 62], [-52, 56], [-66, 34], [-60, 8], [-38, -8], [-16, -6]];
const KELP_SHAPE = [[0, 0], [34, 4], [62, 22], [60, 48], [38, 60], [18, 48], [2, 30], [-16, 40], [-22, 66], [-48, 78], [-72, 62], [-74, 34], [-56, 12], [-34, 2], [-16, -8]];
const EMBER_SHAPE = [[0, 0], [40, 4], [70, 24], [76, 56], [54, 82], [24, 86], [4, 70], [-12, 48], [-36, 40], [-46, 62], [-64, 84], [-88, 76], [-98, 48], [-86, 18], [-60, -2], [-30, -10]];

export const SHALLOWS = {
  id: 'shallows', name: 'Bãi Cát Vàng', tag: 'Tập lái', theme: 'day', cup: 0,
  blurb: 'Cát vàng, vũng nước xanh và đường đua rộng dễ chạy.', hint: 'Lối tắt: Khe San Hô',
  scale: 1.26, points: SHALLOWS_SHAPE.map(([x, z]) => ({ x, z })), halfWidth: 6.5, parMs: 74000,
  pads: [{ frac: 0.72, x: 0.30 }, { frac: 0.93, x: -0.12 }],
  crates: [{ frac: 0.08, n: 3 }, { frac: 0.50, n: 3 }, { frac: 0.945, n: 4 }],
  ramps: [{ frac: 0.56, x: 0.42, half: 0.26 }],
  shortcuts: [{
    id: 'coralcut', name: 'Khe San Hô', frac: [0.20, 0.48], side: -1, lateral: 0.36, minSpeed: 0, air: 0,
    halfWidth: 3.1, shape: [{ u: 0, v: 0 }, { u: 0.25, v: 4 }, { u: 0.5, v: 9 }, { u: 0.75, v: 6 }, { u: 1, v: 0 }],
  }],
  palette: {
    skyTop: '#3FB6D9', skyMid: '#8FE3E0', skyLow: '#FFF1C9', sun: '#FFF8DC', sunGlow: '#FFE28A',
    cloud: '#FFFFFF', seaFar: '#2A9DB5', seaNear: '#17A7A0', seaBand: '#7FE3D6',
    ground1: '#F2D8A7', ground2: '#E9C489', pool: '#58D6C4', poolDeep: '#17A7A0', poolFoam: '#FFF3DC',
    road: '#E7B98A', road2: '#D9A472', lane: '#FFF3DC', curbA: '#F0553D', curbB: '#FFF3DC',
    foam: '#FFF3DC', shoulder: '#F6E3BC', fog: '#FFF1C9', pad1: '#58D6C4', pad2: '#FFF3DC',
    plant: '#2FB98A', coral: '#F0553D', rock: '#8A7F8F', accent: '#FFC93C', brazier: '#FFB52E',
  },
};

export const KELP_CATHEDRAL = {
  id: 'kelp', name: 'Rừng Tảo Bẹ', tag: 'Rừng xanh', theme: 'kelp', cup: 1,
  blurb: 'Vòm tảo khổng lồ, tia nắng xanh và đường ván phủ rêu.', hint: 'Lối tắt: Rèm Tảo',
  scale: 1.40, points: KELP_SHAPE.map(([x, z]) => ({ x, z })), halfWidth: 5.5, parMs: 88000,
  pads: [{ frac: 0.08, x: 0.32 }, { frac: 0.952, x: -0.22 }],
  crates: [{ frac: 0.12, n: 3 }, { frac: 0.50, n: 3 }, { frac: 0.89, n: 3 }],
  ramps: [{ frac: 0.62, x: -0.40, half: 0.26 }],
  shortcuts: [{
    id: 'kelpcurtain', name: 'Rèm Tảo', frac: [0.16, 0.44], side: -1, lateral: 0.34, minSpeed: 0, air: 0,
    halfWidth: 2.6, shape: [{ u: 0, v: 0 }, { u: 0.25, v: 4 }, { u: 0.5, v: 8 }, { u: 0.75, v: 5 }, { u: 1, v: 0 }],
    branchPad: { frac: 0.5, x: 0 },
  }],
  palette: {
    skyTop: '#0E4B4A', skyMid: '#1C7A6A', skyLow: '#9BE0A8', sun: '#F4FFD9', sunGlow: '#B9F5B0',
    cloud: '#CFF5DC', seaFar: '#1E6E66', seaNear: '#0F5852', seaBand: '#4FC79B',
    ground1: '#2F7A58', ground2: '#236349', pool: '#2FA98E', poolDeep: '#137A6E', poolFoam: '#DFFFE8',
    road: '#B98B5E', road2: '#A2744B', lane: '#F6E7B8', curbA: '#F2C14E', curbB: '#2E5D46',
    foam: '#E9FFE4', shoulder: '#3F8A5E', fog: '#7FCB95', pad1: '#58F0C8', pad2: '#FFF3DC',
    plant: '#2FA862', coral: '#E8B44C', rock: '#3C6558', accent: '#FFD257', brazier: '#FFCE5C',
  },
};

export const EMBER_TIDE = {
  id: 'ember', name: 'Vịnh Hoàng Hôn', tag: 'Chặng cuối', theme: 'ember', cup: 2,
  blurb: 'Hoàng hôn tím, mặt trời cam và những dòng nước phát sáng.', hint: 'Lối tắt: Khe Sóng',
  scale: 1.30, points: EMBER_SHAPE.map(([x, z]) => ({ x, z })), halfWidth: 5.0, parMs: 108000,
  pads: [{ frac: 0.06, x: 0.32 }, { frac: 0.952, x: -0.26 }],
  crates: [{ frac: 0.10, n: 3 }, { frac: 0.48, n: 3 }, { frac: 0.86, n: 3 }],
  ramps: [{ frac: 0.14, x: -0.46, half: 0.24 }, { frac: 0.62, x: 0.38, half: 0.24 }],
  shortcuts: [{
    id: 'wavegap', name: 'Khe Sóng', frac: [0.16, 0.40], side: -1, lateral: 0.42, minSpeed: 16.5, air: 0.66, gapRamp: 0.14,
    halfWidth: 2.9, shape: [{ u: 0, v: 0 }, { u: 0.25, v: 3 }, { u: 0.5, v: 7 }, { u: 0.75, v: 5 }, { u: 1, v: 0 }],
  }],
  palette: {
    skyTop: '#2B1B5A', skyMid: '#7A3D86', skyLow: '#FFB48A', sun: '#FFD9A0', sunGlow: '#FF8E6E',
    cloud: '#F3A6B8', seaFar: '#4A2C78', seaNear: '#2D2A6E', seaBand: '#FF7FA8',
    ground1: '#3B3A66', ground2: '#2E2C54', pool: '#FF6FB5', poolDeep: '#59E6E0', poolFoam: '#FFE0F0',
    road: '#4A5470', road2: '#3D4660', lane: '#7FF2E6', curbA: '#FF6FB5', curbB: '#59E6E0',
    foam: '#FFD1E8', shoulder: '#56527F', fog: '#C97AA8', pad1: '#59E6E0', pad2: '#FFE9A8',
    plant: '#3E7D78', coral: '#FF7A8A', rock: '#2F2C52', accent: '#FFD257', brazier: '#FF9E4A',
  },
};

export const ROUTES = [SHALLOWS, KELP_CATHEDRAL, EMBER_TIDE];

export function routeById(id) {
  return ROUTES.find((r) => r.id === id) || ROUTES[0];
}

export function routeIndex(id) {
  return Math.max(0, ROUTES.findIndex((r) => r.id === id));
}
