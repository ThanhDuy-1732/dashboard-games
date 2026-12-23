import { SHIFTS } from "./game.js";

export const DELIVERY_KEY = "nha-choi:delivery:v1";
export interface ShiftBest { score: number; stars: number }

const empty = (): ShiftBest[] => SHIFTS.map(() => ({ score: 0, stars: 0 }));
const whole = (value: unknown, max: number) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= max ? value : 0;

export function readBests(): ShiftBest[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(DELIVERY_KEY) ?? "null");
    if (!Array.isArray(data)) return empty();
    return SHIFTS.map((_, index) => {
      const entry = data[index] as Partial<ShiftBest> | null | undefined;
      return { score: whole(entry?.score, 1e6), stars: whole(entry?.stars, 3) };
    });
  } catch {
    return empty();
  }
}

/** Giữ điểm và số sao cao nhất; `saved` là false khi trình duyệt chặn lưu. */
export function saveBest(bests: ShiftBest[], shift: number, score: number, stars: number) {
  const next = bests.map((best, index) => index === shift
    ? { score: Math.max(best.score, score), stars: Math.max(best.stars, stars) }
    : best);
  try {
    localStorage.setItem(DELIVERY_KEY, JSON.stringify(next));
    return { bests: next, saved: true };
  } catch {
    return { bests: next, saved: false };
  }
}
