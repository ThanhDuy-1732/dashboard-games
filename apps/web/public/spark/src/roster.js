// The two fighters and their move tables. Frame data is in 60 Hz frames: startup before the
// hitbox appears, active frames it can hit, recovery after. A hitbox is measured from the
// fighter's centre toward the way it faces: it spans `x` to `x + w` forward and `y` to `y + h`
// above the feet, so `x + w` is the move's reach.
//
// Volta is quick and short: fast jabs, a zap that crosses the screen, little reach up close.
// Morrah is slow and long: an oar that out-ranges every Volta button, but long recovery to punish.

export const VOLTA = {
  id: 'volta',
  name: 'VOLTA',
  title: 'Sứ giả Sét',
  height: 168,
  halfWidth: 30,
  walkSpeed: 5.6,
  backSpeed: 4.2,
  jumpSpeed: 19.5,
  airSpeed: 5.4,
  colors: { skin: '#e8b48a', main: '#ffcf3a', trim: '#ff6a2b', dark: '#3a2a1a', glow: '#fff2a0', spark: '#ffe45c' },
  moves: {
    light: {
      name: 'Đấm Tia Lửa', startup: 4, active: 3, recovery: 8, damage: 45, hitstun: 15, blockstun: 9, push: 5,
      weight: 'light', hit: { x: 18, w: 64, y: 108, h: 34 }, cancels: ['light', 'heavy', 'special'],
    },
    heavy: {
      name: 'Đá Vòng Cung', startup: 8, active: 4, recovery: 17, damage: 85, hitstun: 21, blockstun: 13, push: 9,
      weight: 'heavy', hit: { x: 20, w: 92, y: 58, h: 46 }, lunge: 2.5, cancels: ['special'],
    },
    special: {
      name: 'Tia Điện', startup: 13, active: 1, recovery: 24, damage: 70, hitstun: 22, blockstun: 14, push: 6,
      weight: 'heavy', projectile: { speed: 11.5, y: 112, w: 46, h: 30, life: 110 }, cancels: [],
    },
    air: {
      name: 'Đá Bổ', startup: 5, active: 10, recovery: 6, damage: 65, hitstun: 18, blockstun: 11, push: 5,
      weight: 'heavy', hit: { x: 0, w: 70, y: 10, h: 60 }, cancels: [],
    },
    surge: {
      name: 'Lôi Quang', startup: 10, active: 1, recovery: 30, damage: 220, hitstun: 40, blockstun: 18, push: 10,
      weight: 'super', projectile: { speed: 17, y: 100, w: 90, h: 70, life: 90 }, knockdown: true, cancels: [],
    },
  },
};

export const MORRAH = {
  id: 'morrah',
  name: 'MORRAH',
  title: 'Hộ vệ Triều',
  height: 192,
  halfWidth: 38,
  walkSpeed: 3.9,
  backSpeed: 3.2,
  jumpSpeed: 17.5,
  airSpeed: 4.2,
  colors: { skin: '#8d5a3c', main: '#1fb5a8', trim: '#6b3fa0', dark: '#10252b', glow: '#9ffcf0', spark: '#7ff4ff' },
  moves: {
    light: {
      name: 'Đâm Chèo', startup: 7, active: 4, recovery: 12, damage: 55, hitstun: 16, blockstun: 10, push: 7,
      weight: 'light', hit: { x: 40, w: 108, y: 112, h: 26 }, cancels: ['heavy', 'special'],
    },
    heavy: {
      name: 'Quét Sóng', startup: 13, active: 5, recovery: 27, damage: 115, hitstun: 30, blockstun: 16, push: 12,
      weight: 'heavy', hit: { x: 30, w: 158, y: 0, h: 44 }, knockdown: true, cancels: [],
    },
    special: {
      name: 'Dòng Ngầm', startup: 15, active: 12, recovery: 24, damage: 95, hitstun: 24, blockstun: 15, push: 14,
      weight: 'heavy', hit: { x: 20, w: 80, y: 70, h: 90 }, lunge: 13, armor: true, cancels: [],
    },
    air: {
      name: 'Chèo Bổ', startup: 8, active: 8, recovery: 10, damage: 80, hitstun: 20, blockstun: 12, push: 6,
      weight: 'heavy', hit: { x: 10, w: 90, y: 0, h: 70 }, cancels: [],
    },
    surge: {
      name: 'Triều Xoáy', startup: 12, active: 16, recovery: 30, damage: 240, hitstun: 42, blockstun: 20, push: 16,
      weight: 'super', hit: { x: 10, w: 120, y: 30, h: 140 }, lunge: 16, armor: true, knockdown: true, cancels: [],
    },
  },
};

export const ROSTER = [VOLTA, MORRAH];

/** A move's reach in pixels from the fighter's centre: the far edge of its hitbox, or "screen" for a projectile. */
export function moveReach(move) {
  if (move.projectile) return Infinity;
  return move.hit.x + move.hit.w + (move.lunge ?? 0) * move.active;
}
