export const VIEW = { w: 1280, h: 800, focal: 720, cx: 640, cy: 400 };
export const CRAFT = {
  name: 'Hornbill', cruise: 92, boost: 137, brake: 47, glide: 56, stallSpeed: 30, maxSpeed: 152,
  maxBank: 1.06, maxPitch: 0.4, bankRate: 5.4, levelRate: 4.0, pitchRate: 5.0, levelPitchRate: 2.4,
  turnRateAtCruise: 0.64, turnSpeedLo: 0.6, turnSpeedHi: 1.36, climbEfficiency: 0.86,
  bankSink: 3.4, gravityOnSpeed: 1.05, speedResponse: 0.9, boostResponse: 1.15, idleResponse: 0.24,
  fuelCruise: 0.8, fuelBoost: 2.05, fuelBrake: 0.55,
  landMaxSpeedKt: 120, landMaxSink: 6.4, landMaxHeading: 0.44, landSmoothSink: 3.2, landSmoothSpeedKt: 110,
  touchdownAlt: 0.9, bounceAlt: 2.6, rolloutDecel: 8.2, rolloutTime: 3.6, strikeClearance: 3.2,
  ringRadius: 27, ringTube: 2.5, perfectFrac: 0.44,
};
export const PHYS = { fuelIdle: 0.34, bankDrag: 2.4, windResponse: 1.0, maxDt: 1 / 60 };
export const SCORE = { ring: 250, perfect: 100, landBase: 500, landGreased: 150, hullPip: 150, fuelPerPct: 8, stormPerSecond: 15, starFinish: 1, starClean: 1, starAce: 1 };
export const CAMERA = { dist: 24, distPerSpeed: 0.055, distMin: 21, distMax: 27, height: 5.5, pitchDown: 0.072, pitchFollow: 0.5, rollFollow: 0.3, yawRate: 7.0, shakeDecay: 5.2, boostFovKick: 0.035 };
export const STORAGE_KEY = 'zephyr-post-v1';
export const FONT = {
  ui: '"Avenir Next", "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif',
  display: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  mono: '"SF Mono", Menlo, Consolas, monospace',
};
export const INK = {
  navy: '#0b1226', glass: 'rgba(9,16,34,0.68)', glassSoft: 'rgba(9,16,34,0.5)', edge: 'rgba(255,223,170,0.30)', edgeSoft: 'rgba(255,223,170,0.16)',
  cream: '#fff4dc', amber: '#ffcf78', gold: '#ffb347', coral: '#ff7d6b', mint: '#8fe8bd', aqua: '#7fe3e0', sky: '#9fd4ff',
  dim: 'rgba(255,244,220,0.62)', faint: 'rgba(255,244,220,0.36)',
};
export const KEY_HELP = [
  ['A / D hoặc ← / →', 'Nghiêng và rẽ'], ['W / S hoặc ↑ / ↓', 'Lên cao và hạ thấp'], ['Chuột', 'Lái theo con trỏ'],
  ['Space hoặc chuột trái', 'tăng tốc'], ['Z hoặc chuột phải', 'Giảm tốc để hạ cánh'], ['P  ·  M  ·  R', 'Tạm dừng · âm thanh · bay lại'],
];
