// Fixed numbers of the arena, the clock and the controls. Everything here is in logical pixels of
// a 1280x720 stage and in frames of a fixed 60 Hz simulation step.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const ARENA = {
  floor: 610,
  left: 70,
  right: 1210,
  gravity: 0.95,
};

export const MATCH = {
  roundsToWin: 2,
  roundSeconds: 60,
  introFrames: 110,
  koFrames: 150,
  maxHealth: 1000,
  maxSurge: 100,
};

/** Hit-stop frames by hit weight: the world freezes so a hit lands with weight. */
export const HITSTOP = { light: 6, heavy: 11, super: 18, block: 4 };

/** Frames an attack press stays buffered, so a button pressed a moment early still comes out. */
export const INPUT_BUFFER = 7;

export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', light: 'Comma', heavy: 'Period', special: 'Slash' },
};

export const KEY_LABELS = {
  p1: { move: 'A / D', jump: 'W', guard: 'hold away', light: 'F', heavy: 'G', special: 'H' },
  p2: { move: '← / →', jump: '↑', guard: 'hold away', light: ',', heavy: '.', special: '/' },
};
