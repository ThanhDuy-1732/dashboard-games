import { FIGHTERS } from "./roster.js";
import type { FighterId } from "./roster.js";

export const TOHE_KEY = "nha-choi:tohe:v1";
const SOUND_KEY = "nha-choi:tohe:sound";
export const TOWER_FLOORS = 6;
/** Số tầng tháp mỗi đấu sĩ đã qua. */
export type Tower = Record<FighterId, number>;

export function readTower(): Tower {
  let data: Partial<Record<FighterId, unknown>> | null = null;
  try { data = JSON.parse(localStorage.getItem(TOHE_KEY) ?? "null") as typeof data; } catch { /* Dữ liệu hỏng thì chơi lại từ đầu. */ }
  return Object.fromEntries(FIGHTERS.map(({ id }) => {
    const floor = data?.[id];
    return [id, typeof floor === "number" && Number.isInteger(floor) && floor >= 0 && floor <= TOWER_FLOORS ? floor : 0];
  })) as Tower;
}
export function saveTower(tower: Tower): boolean {
  try { localStorage.setItem(TOHE_KEY, JSON.stringify(tower)); return true; } catch { return false; }
}
export function readMuted(): boolean {
  try { return localStorage.getItem(SOUND_KEY) === "off"; } catch { return false; }
}
export function saveMuted(muted: boolean): void {
  try { localStorage.setItem(SOUND_KEY, muted ? "off" : "on"); } catch { /* Vẫn tắt được trong lần chơi này. */ }
}
