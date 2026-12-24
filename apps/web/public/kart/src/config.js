// Core constants: stage geometry, palette tokens, key bindings, physics tuning, items and the cast.
export const STAGE = { W: 1280, H: 800, CX: 640, HORIZON: 232, FOCAL: 760, CAM_H: 3.55, CAM_BACK: 6.0 };

export const PALETTE = {
  ink: '#12263A', cream: '#FFF3DC', sand: '#F2D8A7', turq: '#17A7A0', sea: '#58D6C4',
  coral: '#F0553D', lemon: '#FFC93C', lav: '#9B7EDE', tangerine: '#FF8B3D', slate: '#42596B',
  white: '#FFFFFF', mint: '#BFF3E4', gold: '#FFD257', rose: '#FF8FA3',
};

export const SAVE_KEY = 'tideline.save.v1';
export const LAPS = 3;
export const STEP = 1 / 60;

export const KEYS = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  drift: ['ShiftLeft', 'ShiftRight', 'Space'], item: ['KeyE', 'KeyX'], pause: ['KeyP', 'Escape'],
  restart: ['KeyR'], mute: ['KeyM'], confirm: ['Enter'], help: ['KeyH'], back: ['Escape'],
  route1: ['Digit1'], route2: ['Digit2'], route3: ['Digit3'],
};

export const TUNING = {
  baseTop: 17.2, accel: 13.2, brake: 26, reverseTop: 7, coastDrag: 5.6,
  steerRate: 1.62, driftSteer: 2.05, driftSteerIn: 2.35, driftSteerOut: 1.15, driftSpeedKeep: 0.965,
  offroadCap: 0.55, offroadClamp: 1.35, offroadRate: 1.35,
  hopTime: 0.12, driftMinSpeed: 8,
  chargeLevels: [0.55, 1.35, 2.4],
  boostPower: [0.22, 0.30, 0.38], boostTime: [0.55, 0.9, 1.3],
  padPower: 0.28, padTime: 1.1, padHalf: 0.34,
  riptidePower: 0.35, riptideTime: 2.6,
  spinTime: 0.7, spinSpeedCut: 0.45, invulnTime: 1.5,
  shieldTime: 12, trapLife: 20, trapReach: 1.7, trapHalf: 0.26, conchRange: 28, conchSpread: 0.46,
  crateRespawn: 4.0, crateReach: 1.8, crateHalf: 0.17,
  rampAir: 0.66, rampMinSpeed: 10, gapMinSpeed: 16.5,
  kmh: 6.1, rubberBand: 0.036, finishCoast: 1.25,
};

export const DRIFT_LEVELS = [
  { id: 0, name: '', color: '#FFFFFF' },
  { id: 1, name: 'Sủi Bọt', color: '#6BF2E2' },
  { id: 2, name: 'Lách Tách', color: '#FFB52E' },
  { id: 3, name: 'Sóng Lớn', color: '#FF7A5C' },
];

export const ITEMS = {
  conch: { id: 'conch', name: 'Tù Và Ốc', blurb: 'Thổi sóng âm làm các xe phía trước quay vòng.', color: '#FF8A5C', accent: '#FFF3DC' },
  kelp: { id: 'kelp', name: 'Bẫy Tảo', blurb: 'Thả bẫy phía sau, xe nào chạm vào sẽ quay vòng.', color: '#3E9E52', accent: '#FFD257' },
  shield: { id: 'shield', name: 'Khiên Bong Bóng', blurb: 'Đỡ giúp bạn một đòn rồi vỡ.', color: '#6FD8F2', accent: '#FFFFFF' },
  riptide: { id: 'riptide', name: 'Sóng Cuốn', blurb: 'Tăng tốc mạnh, chạy ngoài đường không bị chậm.', color: '#FFD257', accent: '#58D6C4' },
};

export const ITEM_ROLLS = {
  front: [['kelp', 45], ['shield', 35], ['conch', 20]],
  mid: [['conch', 35], ['kelp', 30], ['shield', 20], ['riptide', 15]],
  back: [['riptide', 40], ['conch', 30], ['shield', 20], ['kelp', 10]],
};

export const KART_DEFS = [
  { id: 'kettle', kart: 'Kettle', driver: 'Pip', species: 'Hermit crab', body: '#F0553D', body2: '#FF8068', accent: '#FFF3DC', trim: '#12263A', isPlayer: true },
  { id: 'peri', kart: 'Peri', driver: 'Marlow', species: 'Periwinkle snail', body: '#2FB98A', body2: '#66D9AE', accent: '#FFF3DC', trim: '#12263A' },
  { id: 'skitter', kart: 'Skitter', driver: 'Skipper', species: 'Glass shrimp', body: '#FFC93C', body2: '#FFE07A', accent: '#12263A', trim: '#12263A' },
  { id: 'puff', kart: 'Puff', driver: 'Brine', species: 'Pufferfish', body: '#9B7EDE', body2: '#BEA7F2', accent: '#FFF3DC', trim: '#12263A' },
  { id: 'tangelo', kart: 'Tangelo', driver: 'Coral', species: 'Octopus', body: '#FF8B3D', body2: '#FFB070', accent: '#FFF3DC', trim: '#12263A' },
  { id: 'turt', kart: 'Turt', driver: 'Dune', species: 'Sea turtle', body: '#1F7A8C', body2: '#3AA3B3', accent: '#D9A441', trim: '#12263A' },
];

export const GRID_ORDER = ['turt', 'skitter', 'puff', 'kettle', 'tangelo', 'peri'];
export const GRID_SLOTS = [0, 1, 0, 1, 0, 1].map((col, i) => ({
  back: 4 + Math.floor(i / 2) * 3.6, x: i % 2 === 0 ? -0.34 : 0.34,
}));
