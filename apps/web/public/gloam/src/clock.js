// The day's clock: which part of the day it is and the colours the sky and water take at each hour.
import { clamp } from './random.js';

const KEYS = [
  [4.0, { top: [10, 14, 34], mid: [22, 30, 62], horizon: [48, 52, 92], water: [22, 40, 70], deep: [4, 10, 22], hillFar: [30, 36, 64], hillNear: [16, 20, 40], light: 0.12 }],
  [5.6, { top: [44, 52, 110], mid: [160, 112, 150], horizon: [252, 174, 128], water: [70, 96, 130], deep: [10, 26, 44], hillFar: [112, 92, 124], hillNear: [60, 52, 80], light: 0.55 }],
  [7.5, { top: [70, 130, 200], mid: [140, 190, 230], horizon: [236, 226, 200], water: [40, 120, 150], deep: [8, 40, 60], hillFar: [110, 150, 170], hillNear: [66, 106, 104], light: 0.9 }],
  [12.0, { top: [48, 122, 212], mid: [116, 184, 236], horizon: [206, 234, 244], water: [30, 128, 160], deep: [6, 44, 70], hillFar: [118, 160, 180], hillNear: [58, 108, 98], light: 1.0 }],
  [16.0, { top: [64, 120, 196], mid: [150, 190, 226], horizon: [244, 224, 180], water: [36, 116, 146], deep: [8, 40, 62], hillFar: [128, 150, 160], hillNear: [66, 96, 88], light: 0.92 }],
  [18.3, { top: [52, 50, 112], mid: [200, 98, 112], horizon: [255, 170, 92], water: [72, 80, 120], deep: [14, 20, 44], hillFar: [124, 72, 102], hillNear: [58, 38, 66], light: 0.55 }],
  [19.6, { top: [26, 28, 70], mid: [92, 56, 104], horizon: [198, 104, 96], water: [40, 52, 92], deep: [8, 14, 32], hillFar: [64, 46, 84], hillNear: [30, 24, 48], light: 0.3 }],
  [21.0, { top: [8, 12, 32], mid: [18, 26, 58], horizon: [40, 48, 88], water: [18, 34, 64], deep: [3, 8, 20], hillFar: [28, 34, 62], hillNear: [14, 18, 36], light: 0.12 }],
  [24.0, { top: [8, 12, 32], mid: [18, 26, 58], horizon: [40, 48, 88], water: [18, 34, 64], deep: [3, 8, 20], hillFar: [28, 34, 62], hillNear: [14, 18, 36], light: 0.12 }],
];

export function periodOf(hour) {
  if (hour < 7) return 'dawn';
  if (hour < 17) return 'day';
  if (hour < 20) return 'dusk';
  return 'night';
}

export const PERIOD_LABEL = { dawn: 'Sáng', day: 'Trưa', dusk: 'Chiều', night: 'Đêm' };

export function formatClock(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// The palette at an hour, blended between the two nearest keyframes.
export function skyPalette(hour) {
  const h = clamp(hour, KEYS[0][0], KEYS[KEYS.length - 1][0]);
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const [h0, a] = KEYS[i];
  const [h1, b] = KEYS[i + 1];
  const k = (h - h0) / (h1 - h0 || 1);
  const out = {};
  for (const key of Object.keys(a)) {
    out[key] = key === 'light' ? a.light + (b.light - a.light) * k : a[key].map((v, j) => Math.round(v + (b[key][j] - v) * k));
  }
  return out;
}

export const rgb = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
export const mix = (c1, c2, k) => c1.map((v, j) => Math.round(v + (c2[j] - v) * k));
