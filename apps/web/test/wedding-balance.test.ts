import { describe, expect, it } from "vitest";
import { playRun } from "../src/wedding/bot.js";
import type { Day } from "../src/wedding/game.js";

const RUNS = 300;
const play = (day: Day, style: "smart" | "random") => {
  const runs = Array.from({ length: RUNS }, (_, index) => playRun(index * 7919 + 1, day, 0, style));
  const won = runs.filter(({ phase }) => phase === "won");
  return {
    finished: runs.filter(({ phase }) => phase === "won" || phase === "lost").length,
    rate: won.length / RUNS,
    turns: won.reduce((sum, run) => sum + run.turns, 0) / won.length,
  };
};

describe("máy chơi thử Đám Cưới Chuột", () => {
  it("mọi chuyến kết thúc, độ khó tăng đúng thứ tự, tính toán hơn hẳn đánh bừa", () => {
    const [fair, windy, stormy] = ([0, 1, 2] as const).map((day) => play(day, "smart")) as [ReturnType<typeof play>, ReturnType<typeof play>, ReturnType<typeof play>];
    const careless = ([0, 1, 2] as const).map((day) => play(day, "random"));
    console.info("Tỉ lệ thắng", [fair, windy, stormy].map(({ rate, turns }) => `${rate.toFixed(2)} (${turns.toFixed(0)} lượt)`).join(" · "), "· đánh bừa", careless[0]!.rate.toFixed(2));
    for (const { finished } of [fair, windy, stormy, ...careless]) expect(finished).toBe(RUNS);
    expect(fair.rate).toBeGreaterThanOrEqual(0.45);
    expect(fair.rate).toBeLessThanOrEqual(0.75);
    expect(fair.rate).toBeGreaterThan(windy.rate);
    expect(windy.rate).toBeGreaterThan(stormy.rate);
    expect(careless[0]!.rate).toBeLessThan(0.2);
    expect(fair.turns).toBeGreaterThanOrEqual(25);
    expect(fair.turns).toBeLessThanOrEqual(50);
  }, 60_000);
});
