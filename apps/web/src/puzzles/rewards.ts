import { puzzleGameIds, puzzleGames, type PuzzleGameId } from "./catalog.js";

export type Stars = 1 | 2 | 3;
export interface RewardProgress {
  stars: number[];
  daily: Record<string, Stars>;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const oldKey = (game: PuzzleGameId) => `nha-choi:puzzle-progress:v1:${game}`;
const rewardKey = (game: PuzzleGameId) => `nha-choi:puzzle-rewards:v2:${game}`;

function isStars(value: unknown): value is Stars {
  return value === 1 || value === 2 || value === 3;
}

function dayNumber(day: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const date = new Date(day + "T00:00:00Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) return null;
  return date.getTime() / DAY_MS;
}

function normalize(game: PuzzleGameId, value: unknown): RewardProgress {
  const candidate = value && typeof value === "object" ? value as Partial<RewardProgress> : {};
  const stars = Array.from({ length: puzzleGames[game].levels.length }, (_, index) => {
    const star = Array.isArray(candidate.stars) ? candidate.stars[index] : 0;
    return isStars(star) ? star : 0;
  });
  const daily: Record<string, Stars> = {};
  if (candidate.daily && typeof candidate.daily === "object" && !Array.isArray(candidate.daily)) {
    for (const [day, star] of Object.entries(candidate.daily)) {
      if (dayNumber(day) !== null && isStars(star)) daily[day] = star;
    }
  }
  return { stars, daily };
}

export function readRewards(game: PuzzleGameId): RewardProgress {
  let progress = normalize(game, null);
  try {
    progress = normalize(game, JSON.parse(localStorage.getItem(rewardKey(game)) ?? "null"));
  } catch {
    // A malformed or unreadable reward record must not hide legacy progress.
  }
  try {
    const legacy = Number(localStorage.getItem(oldKey(game)));
    if (Number.isInteger(legacy) && legacy >= 0 && legacy <= progress.stars.length) {
      for (let index = 0; index < legacy; index++) progress.stars[index] = Math.max(progress.stars[index]!, 1);
    }
  } catch {
    // A blocked storage API does not prevent a session from playing.
  }
  return progress;
}

export function recordReward(
  game: PuzzleGameId,
  current: RewardProgress,
  result: { level: number; stars: Stars; day?: string },
): { progress: RewardProgress; saved: boolean } {
  const progress = readRewards(game);
  const session = normalize(game, current);
  progress.stars = progress.stars.map((star, index) => Math.max(star, session.stars[index]!));
  for (const [day, stars] of Object.entries(session.daily)) {
    if (!progress.daily[day] || progress.daily[day] < stars) progress.daily[day] = stars;
  }
  if (!isStars(result.stars) || !Number.isInteger(result.level) ||
      result.level < 1 || result.level > progress.stars.length) return { progress, saved: false };
  if (result.day !== undefined) {
    if (dayNumber(result.day) === null || dailyLevel(game, result.day) !== result.level) return { progress, saved: false };
    const best = progress.daily[result.day];
    if (!best || best < result.stars) progress.daily[result.day] = result.stars;
  } else {
    if (result.level > completedLevels(progress) + 1) return { progress, saved: false };
    progress.stars[result.level - 1] = Math.max(progress.stars[result.level - 1]!, result.stars);
  }
  try {
    localStorage.setItem(rewardKey(game), JSON.stringify(progress));
    return { progress, saved: true };
  } catch {
    return { progress, saved: false };
  }
}

export function completedLevels(progress: RewardProgress): number {
  const locked = progress.stars.indexOf(0);
  return locked < 0 ? progress.stars.length : locked;
}

export function totalStars(progress: RewardProgress): number {
  return progress.stars.reduce((sum, star) => sum + star, 0);
}

export function dailyDate(now = new Date()): string {
  return new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function dailyLevel(game: PuzzleGameId, day: string): number {
  const date = dayNumber(day);
  if (date === null) throw new RangeError("Ngày thử thách không hợp lệ");
  const count = puzzleGames[game].levels.length;
  const offset = puzzleGameIds.indexOf(game) * 3;
  return (((date + offset) % count + count) % count) + 1;
}

export function achievements(progress: RewardProgress) {
  const levels = completedLevels(progress);
  const stars = totalStars(progress);
  const days = Object.keys(progress.daily).map(dayNumber).filter((day) => day !== null).sort((a, b) => a - b);
  let streak = 0;
  let longest = 0;
  let previous: number | undefined;
  for (const day of days) {
    streak = previous === day - 1 ? streak + 1 : 1;
    longest = Math.max(longest, streak);
    previous = day;
  }
  return [
    { id: "first-win", title: "Khởi đầu", description: "Hoàn thành màn đầu tiên.", unlocked: levels >= 1 },
    { id: "ten-levels", title: "Chinh phục thử thách", description: "Hoàn thành cả 10 màn.", unlocked: levels >= 10 },
    { id: "fifteen-stars", title: "Thu thập sao", description: "Đạt 15 sao trong hành trình.", unlocked: stars >= 15 },
    { id: "thirty-stars", title: "Hoàn hảo", description: "Đạt đủ 30 sao trong hành trình.", unlocked: stars >= 30 },
    { id: "first-daily", title: "Ngày mới", description: "Hoàn thành thử thách hằng ngày đầu tiên.", unlocked: days.length >= 1 },
    { id: "seven-days", title: "Bền bỉ", description: "Hoàn thành thử thách 7 ngày liên tiếp.", unlocked: longest >= 7 },
  ];
}
