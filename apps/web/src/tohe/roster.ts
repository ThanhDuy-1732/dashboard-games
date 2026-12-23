export type FighterId = "trau" | "ga" | "rong" | "coc" | "meo" | "tom";
export type MoveId = "light" | "heavy" | "air" | "skill" | "super";
/** Bộ phận vươn ra khi đánh; hình vẽ kéo nó tới đúng tầm đòn. */
export type Limb = "fist" | "foot" | "head" | "body";

/** Thời gian tính bằng khung 1/60 giây, khoảng cách tính từ chân đấu sĩ theo hướng đang nhìn. */
export interface Move {
  name: string;
  limb: Limb;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  stun: number;
  block: number;
  push: number;
  box?: { x: number; w: number; y: number; h: number };
  hits?: number;
  drift?: { from: number; to: number; vx: number };
  leap?: { vx: number; vy: number };
  knockdown?: boolean;
  armor?: boolean;
  /** Tư thế chờ: bị đánh trong lúc ra đòn thì phản lại. */
  counter?: boolean;
  shot?: { speed: number; y: number; size: number };
}
export interface FighterDef {
  id: FighterId;
  name: string;
  style: string;
  hp: number;
  walk: number;
  jump: number;
  half: number;
  height: number;
  moves: Record<MoveId, Move>;
}

export const FIGHTERS: readonly FighterDef[] = [
  {
    id: "trau", name: "Trâu Mực", style: "Chậm mà khỏe, húc xuyên qua đòn", hp: 1070, walk: 2.7, jump: 15.5, half: 36, height: 142,
    moves: {
      light: { name: "Thúc vai", limb: "fist", startup: 6, active: 3, recovery: 10, damage: 48, stun: 19, block: 10, push: 5, box: { x: 10, w: 78, y: 70, h: 40 } },
      heavy: { name: "Hất sừng", limb: "head", startup: 14, active: 5, recovery: 22, damage: 112, stun: 26, block: 14, push: 9, box: { x: 10, w: 92, y: 60, h: 100 } },
      air: { name: "Dậm vó", limb: "foot", startup: 7, active: 14, recovery: 6, damage: 80, stun: 22, block: 12, push: 6, box: { x: -20, w: 72, y: -14, h: 60 } },
      skill: { name: "Húc bờ ruộng", limb: "head", startup: 16, active: 14, recovery: 24, damage: 104, stun: 28, block: 14, push: 12, box: { x: 10, w: 66, y: 30, h: 80 }, drift: { from: 12, to: 30, vx: 9 }, armor: true, knockdown: true },
      super: { name: "Trâu điên phá mâm", limb: "head", startup: 12, active: 26, recovery: 28, damage: 270, stun: 40, block: 22, push: 15, box: { x: 6, w: 90, y: 0, h: 140 }, drift: { from: 8, to: 38, vx: 13 }, armor: true, knockdown: true },
    },
  },
  {
    id: "ga", name: "Gà Tía", style: "Nhanh, đá liên hoàn sát người", hp: 1010, walk: 4.3, jump: 17, half: 26, height: 128,
    moves: {
      light: { name: "Mổ thóc", limb: "head", startup: 4, active: 3, recovery: 8, damage: 38, stun: 17, block: 9, push: 4, box: { x: 8, w: 68, y: 76, h: 36 } },
      heavy: { name: "Đá cựa", limb: "foot", startup: 9, active: 4, recovery: 18, damage: 84, stun: 23, block: 12, push: 8, box: { x: 10, w: 88, y: 50, h: 50 } },
      air: { name: "Đá song phi", limb: "foot", startup: 5, active: 14, recovery: 5, damage: 66, stun: 20, block: 11, push: 5, box: { x: 0, w: 74, y: -4, h: 56 } },
      skill: { name: "Cựa liên hoàn", limb: "foot", startup: 9, active: 18, recovery: 20, damage: 34, stun: 18, block: 8, push: 4, box: { x: 8, w: 76, y: 30, h: 80 }, hits: 3, drift: { from: 6, to: 26, vx: 4.5 } },
      super: { name: "Gáy vỡ bình minh", limb: "foot", startup: 9, active: 42, recovery: 26, damage: 52, stun: 22, block: 9, push: 3, box: { x: 4, w: 88, y: 10, h: 110 }, hits: 7, drift: { from: 6, to: 48, vx: 5.5 } },
    },
  },
  {
    id: "rong", name: "Rồng Xanh", style: "Phun lửa giữ khoảng cách", hp: 940, walk: 3.4, jump: 16.5, half: 30, height: 138,
    moves: {
      light: { name: "Vuốt mây", limb: "fist", startup: 5, active: 3, recovery: 10, damage: 42, stun: 18, block: 10, push: 5, box: { x: 10, w: 76, y: 74, h: 36 } },
      heavy: { name: "Quật râu", limb: "head", startup: 12, active: 4, recovery: 21, damage: 94, stun: 24, block: 13, push: 9, box: { x: 14, w: 104, y: 66, h: 54 } },
      air: { name: "Lượn vuốt", limb: "fist", startup: 6, active: 13, recovery: 6, damage: 68, stun: 20, block: 11, push: 5, box: { x: 0, w: 80, y: 0, h: 60 } },
      skill: { name: "Phun lửa", limb: "head", startup: 16, active: 2, recovery: 29, damage: 58, stun: 24, block: 14, push: 7, shot: { speed: 7.5, y: 82, size: 24 } },
      super: { name: "Long hỏa cầu", limb: "head", startup: 13, active: 2, recovery: 32, damage: 270, stun: 40, block: 24, push: 13, shot: { speed: 11, y: 80, size: 58 }, knockdown: true },
    },
  },
  {
    id: "coc", name: "Cóc Vàng", style: "Nhảy cao, đè từ trên xuống", hp: 1030, walk: 3.1, jump: 19, half: 34, height: 116,
    moves: {
      light: { name: "Lè lưỡi", limb: "fist", startup: 5, active: 3, recovery: 10, damage: 40, stun: 18, block: 10, push: 5, box: { x: 10, w: 82, y: 60, h: 34 } },
      heavy: { name: "Húc bụng", limb: "body", startup: 11, active: 5, recovery: 20, damage: 94, stun: 24, block: 13, push: 10, box: { x: 10, w: 74, y: 20, h: 86 }, drift: { from: 8, to: 15, vx: 5 } },
      air: { name: "Đạp ao", limb: "foot", startup: 5, active: 18, recovery: 5, damage: 76, stun: 21, block: 12, push: 5, box: { x: -26, w: 76, y: -14, h: 58 } },
      skill: { name: "Cóc nhảy đè", limb: "body", startup: 8, active: 40, recovery: 17, damage: 96, stun: 26, block: 14, push: 9, box: { x: -20, w: 72, y: -6, h: 90 }, leap: { vx: 6.5, vy: 16 }, knockdown: true },
      super: { name: "Cóc kiện trời", limb: "body", startup: 8, active: 46, recovery: 20, damage: 270, stun: 40, block: 24, push: 14, box: { x: -60, w: 150, y: -10, h: 130 }, leap: { vx: 8, vy: 19 }, knockdown: true },
    },
  },
  {
    id: "meo", name: "Mèo Mướp", style: "Chờ đối thủ ra tay rồi phản đòn", hp: 1060, walk: 4.2, jump: 17.5, half: 27, height: 128,
    moves: {
      light: { name: "Cào nhanh", limb: "fist", startup: 4, active: 3, recovery: 9, damage: 40, stun: 17, block: 9, push: 4, box: { x: 10, w: 70, y: 70, h: 40 } },
      heavy: { name: "Vả vuốt", limb: "fist", startup: 10, active: 4, recovery: 18, damage: 88, stun: 24, block: 12, push: 8, box: { x: 10, w: 90, y: 46, h: 80 } },
      air: { name: "Vồ chuột", limb: "fist", startup: 5, active: 14, recovery: 5, damage: 66, stun: 20, block: 11, push: 5, box: { x: 0, w: 74, y: -4, h: 60 } },
      skill: { name: "Xù lông", limb: "body", startup: 4, active: 26, recovery: 16, damage: 118, stun: 34, block: 0, push: 11, counter: true },
      super: { name: "Chín mạng", limb: "fist", startup: 8, active: 36, recovery: 26, damage: 60, stun: 22, block: 9, push: 3, box: { x: 4, w: 92, y: 20, h: 100 }, hits: 6, drift: { from: 5, to: 40, vx: 6.5 } },
    },
  },
  {
    id: "tom", name: "Tôm Hồng", style: "Càng dài, búng lùi giữ khoảng cách", hp: 950, walk: 3.5, jump: 16, half: 28, height: 130,
    moves: {
      light: { name: "Kẹp càng", limb: "fist", startup: 6, active: 3, recovery: 11, damage: 42, stun: 18, block: 10, push: 7, box: { x: 14, w: 92, y: 74, h: 32 } },
      heavy: { name: "Phóng càng", limb: "fist", startup: 13, active: 4, recovery: 23, damage: 92, stun: 24, block: 13, push: 11, box: { x: 20, w: 126, y: 68, h: 34 } },
      air: { name: "Quạt đuôi", limb: "foot", startup: 6, active: 13, recovery: 6, damage: 66, stun: 20, block: 11, push: 6, box: { x: 0, w: 80, y: -6, h: 56 } },
      skill: { name: "Búng lùi", limb: "fist", startup: 17, active: 5, recovery: 20, damage: 96, stun: 26, block: 14, push: 12, box: { x: 10, w: 138, y: 40, h: 60 }, drift: { from: 2, to: 13, vx: -7 }, knockdown: true },
      super: { name: "Sóng thần mâm gỗ", limb: "fist", startup: 14, active: 12, recovery: 32, damage: 260, stun: 40, block: 24, push: 16, box: { x: 10, w: 300, y: 0, h: 100 }, knockdown: true },
    },
  },
];

export const fighter = (id: FighterId) => FIGHTERS.find((def) => def.id === id)!;
export const reach = (move: Move) => move.box ? move.box.x + move.box.w : move.shot ? 700 : 60;
