// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import { initialVoyage } from "../src/market/game.js";
import { loadMarket, saveMarket } from "../src/market/save.js";

const empty = { level: 1, runs: {} };
const store = (value: unknown) => localStorage.setItem("nha-choi-market-v1", JSON.stringify(value));
beforeEach(() => localStorage.clear());

test("keeps the open level and every run", () => {
  const save = {
    level: 2 as const,
    runs: { 2: { voyage: { ...initialVoyage, at: "tea" as const, cargo: ["house" as const], delivered: ["tea" as const], strokes: 1 }, message: "Đang chở hàng." } },
  };
  expect(saveMarket(save)).toBe(true);
  expect(loadMarket()).toEqual(save);
});

test("drops runs that the level cannot reach and starts over on unreadable data", () => {
  const run = (voyage: object) => ({ voyage: { ...initialVoyage, ...voyage }, message: "" });
  store({ level: 1, runs: { 1: run({ cargo: ["tea", "house"] }), 2: run({ at: "salt" }), 3: run({ cargo: ["tea"], delivered: ["tea"] }), 4: run({ waits: 2 }) } });
  expect(loadMarket()).toEqual({ level: 1, runs: { 4: run({ waits: 2 }) } });
  store({ level: 99, runs: {} });
  expect(loadMarket()).toEqual(empty);
  localStorage.setItem("nha-choi-market-v1", "{");
  expect(loadMarket()).toEqual(empty);
});
