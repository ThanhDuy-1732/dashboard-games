// @vitest-environment jsdom
import { beforeEach, expect, it } from "vitest";
import { achievements, completedLevels, dailyDate, dailyLevel, readRewards, recordReward, totalStars, type Stars } from "../src/puzzles/rewards.js";
import { puzzleGameIds } from "../src/puzzles/catalog.js";

beforeEach(() => localStorage.clear());

it("migrates old campaign progress, keeps best stars and merges stale sessions", () => {
  localStorage.setItem("nha-choi:puzzle-progress:v1:shadow", "3");
  const original = readRewards("shadow");
  expect(original.stars).toEqual([1, 1, 1, 0, 0, 0, 0, 0, 0, 0]);
  expect(completedLevels(original)).toBe(3);
  const upgraded = recordReward("shadow", original, { level: 1, stars: 3 });
  expect(upgraded.saved).toBe(true);
  expect(recordReward("shadow", original, { level: 1, stars: 1 }).progress.stars[0]).toBe(3);
  expect(recordReward("shadow", original, { level: 4, stars: 2 }).progress.stars.slice(0, 5)).toEqual([3, 1, 1, 2, 0]);
  expect(totalStars(readRewards("shadow"))).toBe(7);
  expect(readRewards("fold").stars).toEqual(Array(10).fill(0));
});

it("validates storage and refuses locked levels or dates unrelated to a daily challenge", () => {
  localStorage.setItem("nha-choi:puzzle-progress:v1:tape", "2");
  localStorage.setItem("nha-choi:puzzle-rewards:v2:tape", "{");
  expect(completedLevels(readRewards("tape"))).toBe(2);
  localStorage.setItem("nha-choi:puzzle-rewards:v2:tape", JSON.stringify({
    stars: [3, "3", -1, null], daily: { "2026-02-30": 3, "2026-02-28": 2, "2026-01-01": 4, invalid: 1 },
  }));
  const progress = readRewards("tape");
  expect(progress.stars).toEqual([3, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  expect(progress.daily).toEqual({ "2026-02-28": 2 });
  expect(recordReward("tape", progress, { level: 5, stars: 3 }).saved).toBe(false);
  expect(recordReward("tape", progress, { level: 1, stars: 4 as Stars }).saved).toBe(false);
  expect(recordReward("tape", progress, { level: 1, stars: 3, day: "2026-02-30" }).saved).toBe(false);
  const day = "2026-02-27";
  expect(recordReward("tape", progress, { level: dailyLevel("tape", day) % 10 + 1, stars: 2, day }).saved).toBe(false);
});

it("rotates challenges every Vietnam midnight and awards daily stars independently", () => {
  expect(dailyDate(new Date("2026-12-15T16:59:59Z"))).toBe("2026-12-15");
  expect(dailyDate(new Date("2026-12-15T17:00:00Z"))).toBe("2026-12-16");
  for (const game of puzzleGameIds) {
    const days = Array.from({ length: 10 }, (_, index) => `2026-12-${String(index + 1).padStart(2, "0")}`);
    expect(new Set(days.map(day => dailyLevel(game, day))).size).toBe(10);
    const day = days[0]!;
    const level = dailyLevel(game, day);
    const original = readRewards(game);
    expect(recordReward(game, original, { level, stars: 3, day }).saved).toBe(true);
    const lower = recordReward(game, original, { level, stars: 1, day }).progress;
    expect(lower.daily[day]).toBe(3);
    expect(completedLevels(lower)).toBe(0);
  }
  expect(() => dailyLevel("shadow", "not-a-day")).toThrow(RangeError);
});

it("unlocks achievements based on permanent campaign and historical daily milestones", () => {
  const game = "fold";
  let progress = readRewards(game);
  expect(achievements(progress).every(item => !item.unlocked)).toBe(true);
  for (let level = 1; level <= 10; level++) {
    progress = recordReward(game, progress, { level, stars: 3 }).progress;
  }
  expect(achievements(progress).filter(item => item.unlocked)).toHaveLength(4);
  for (const day of ["2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"]) {
    progress = recordReward(game, progress, { level: dailyLevel(game, day), stars: 1, day }).progress;
  }
  expect(achievements(progress).find(item => item.id === "seven-days")?.unlocked).toBe(false);
  const day = "2027-01-02";
  progress = recordReward(game, progress, { level: dailyLevel(game, day), stars: 1, day }).progress;
  expect(achievements(progress).every(item => item.unlocked)).toBe(true);
});
