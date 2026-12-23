export const FOOTBALL_KEY = "nha-choi:football:v1";
export type Index = 0 | 1 | 2;
export type Mode = "friendly" | "cup";
export interface FootballSave {
  /** Số trận thắng giao hữu theo Dễ, Vừa, Khó. */
  wins: [number, number, number];
  /** Trận cúp sắp đá. */
  cupStage: Index;
  cups: number;
}

const whole = (value: unknown, max: number) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= max ? value : 0;

export function readSave(): FootballSave {
  let data: { wins?: unknown; cupStage?: unknown; cups?: unknown } = {};
  try { data = (JSON.parse(localStorage.getItem(FOOTBALL_KEY) ?? "null") ?? {}) as typeof data; } catch { /* Bản lưu hỏng thì bắt đầu lại. */ }
  const wins: unknown[] = Array.isArray(data.wins) ? data.wins : [];
  return {
    wins: [whole(wins[0], 1e6), whole(wins[1], 1e6), whole(wins[2], 1e6)],
    cupStage: whole(data.cupStage, 2) as Index,
    cups: whole(data.cups, 1e6),
  };
}

/** Ghi kết quả một trận; `saved` là false khi trình duyệt chặn lưu. */
export function recordResult(save: FootballSave, mode: Mode, index: Index, won: boolean): { save: FootballSave; saved: boolean } {
  if (!won) return { save, saved: true };
  const next: FootballSave = { ...save, wins: [...save.wins] };
  if (mode === "friendly") next.wins[index]++;
  else if (index === 2) { next.cupStage = 0; next.cups++; }
  else next.cupStage = (index + 1) as Index;
  try {
    localStorage.setItem(FOOTBALL_KEY, JSON.stringify(next));
    return { save: next, saved: true };
  } catch {
    return { save: next, saved: false };
  }
}
