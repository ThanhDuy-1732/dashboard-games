/** Kiểu dữ liệu và hằng số của Sân Bóng Đèn Lồng. Đơn vị: mét, giây. Đội 0 tấn công về +x. */
export const STEP = 1 / 60;
export const HALF_LENGTH = 20;
export const HALF_WIDTH = 12;
export const GOAL_HALF = 2.5;
export const GOAL_HEIGHT = 2.2;
export const MATCH_SECONDS = 180;
export const MAX_LIGHTS = 5;
export const TIRED = 0.25;

export type Team = 0 | 1;
/** Hướng 0 nhìn về +z, giống các game 3D khác. */
export interface Player { x: number; z: number; heading: number; speed: number; stamina: number; stun: number }
export interface Ball {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  owner: number | null;
  lastTouch: number;
  /** Giây kể từ cú chạm cuối. */
  free: number;
  /** Thủ môn đã phản ứng với cú sút này. */
  judged: boolean;
  /** Đường chuyền đang bay, tính từ chỗ người chuyền. */
  pass: { from: number; to: number; x: number; z: number } | null;
}
export interface Input { x: number; z: number; sprint: boolean; pass: boolean; shoot: boolean }
export interface Order { x: number; z: number; sprint: boolean; act: "none" | "pass" | "shoot" | "tackle" }
export interface Rival {
  id: "de" | "vua" | "kho" | "xom-chai" | "pho-co" | "ben-xe";
  name: string;
  color: number;
  /** Hệ số tốc độ, giây phản xạ, hệ số cản phá của thủ môn. */
  pace: number; reaction: number; keeper: number;
  /** Số người áp sát, độ dâng đội hình (mét), thiên hướng chuyền 0..1. */
  press: 1 | 2 | 3; line: number; passing: number;
}
export interface Match {
  rival: Rival;
  rng: number;
  tick: number;
  players: Player[];
  orders: Order[];
  ball: Ball;
  lights: [number, number];
  /** Giây người hiện tại đã giữ bóng. */
  held: number;
  active: number;
  charge: number | null;
  previous: { pass: boolean; shoot: boolean };
  phase: "kickoff" | "play" | "goal" | "over";
  phaseTime: number;
  timeLeft: number;
  /** Giây đã đá bàn thắng vàng. */
  golden: number | null;
  score: [number, number];
  counts: { kick: number; bounce: number; tackle: number; save: number; light: number };
}

/** 0–4 là đội nhà, 5–9 là đối thủ; 0 và 5 là thủ môn. */
export const teamOf = (index: number): Team => (index < 5 ? 0 : 1);
export const isKeeper = (index: number) => index % 5 === 0;
/** Chiều tấn công theo trục x. */
export const attack = (team: Team) => (team === 0 ? 1 : -1);
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export const RIVALS: readonly Rival[] = [
  { id: "de", name: "Đội Dễ", color: 0x4a90c2, pace: 0.97, reaction: 0.36, keeper: 0.8, press: 1, line: 0, passing: 0.4 },
  { id: "vua", name: "Đội Vừa", color: 0x4a90c2, pace: 1, reaction: 0.31, keeper: 0.9, press: 1, line: 1, passing: 0.5 },
  { id: "kho", name: "Đội Khó", color: 0x4a90c2, pace: 0.98, reaction: 0.29, keeper: 0.98, press: 2, line: 2, passing: 0.6 },
  { id: "xom-chai", name: "Xóm Chài", color: 0x2f9c95, pace: 0.98, reaction: 0.31, keeper: 0.85, press: 1, line: -3, passing: 0.3 },
  { id: "pho-co", name: "Phố Cổ", color: 0xe0b23c, pace: 1, reaction: 0.3, keeper: 0.92, press: 1, line: 1, passing: 0.85 },
  { id: "ben-xe", name: "Bến Xe", color: 0x7a5cc0, pace: 0.98, reaction: 0.3, keeper: 0.95, press: 3, line: 4, passing: 0.5 },
];
export const FRIENDLY = [RIVALS[0]!, RIVALS[1]!, RIVALS[2]!] as const;
export const CUP = [RIVALS[3]!, RIVALS[4]!, RIVALS[5]!] as const;

/** Số ngẫu nhiên 0..1 theo seed của trận. */
export function random(match: Match): number {
  match.rng = (match.rng + 0x6d2b79f5) >>> 0;
  let t = Math.imul(match.rng ^ (match.rng >>> 15), 1 | match.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
