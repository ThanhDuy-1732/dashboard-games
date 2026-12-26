import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { endTurn, newRun, pickReward } from "../src/wedding/game.js";
import type { Run } from "../src/wedding/game.js";
import { loadWedding, readMuted, recordWin, saveMuted, saveWedding } from "../src/wedding/save.js";
import type { WeddingSave } from "../src/wedding/save.js";

const KEY = "nha-choi:wedding:v1";
const empty: WeddingSave = { wins: 0, dayUnlocked: 0, run: null, seen: { mouse: false, gift: false } };
const withRun = (run: Run | null): WeddingSave => ({ wins: 2, dayUnlocked: 1, run, seen: { mouse: true, gift: false } });

const items = new Map<string, string>();
beforeEach(() => {
  items.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, value); },
  });
});
afterEach(() => vi.unstubAllGlobals());

const reward: Run = { ...newRun(5, 0, 2), phase: "reward", battle: null, offers: ["phao", "mo", "vosu"] };

it("lưu rồi đọc ra y nguyên ở mọi giai đoạn", () => {
  const middle = endTurn(newRun(11, 1, 2))!.run;
  const won: Run = { ...reward, phase: "won", stop: 6, offers: [] };
  const lost: Run = { ...reward, phase: "lost", hearts: 0, offers: [] };
  for (const run of [null, newRun(9, 2, 0), middle, reward, pickReward(reward, "vosu")!, won, lost]) {
    expect(saveWedding(withRun(run))).toBe(true);
    expect(loadWedding()).toEqual(withRun(run));
  }
});
it("chưa có gì hoặc dữ liệu hỏng thì bắt đầu mới", () => {
  expect(loadWedding()).toEqual(empty);
  for (const raw of ["{", "null", "[]", "7", JSON.stringify({ wins: -1 })]) {
    items.set(KEY, raw);
    expect(loadWedding()).toEqual(empty);
  }
});
it("chuyến bị sửa thì bỏ chuyến, giữ số lần thắng", () => {
  const good = newRun(5, 0, 2);
  const fight = good.battle!;
  const broken: unknown[] = [
    { ...good, deck: [{ uid: 1, id: "rong" }] },
    { ...good, deck: [...good.deck, good.deck[0]] },
    { ...good, battle: { ...fight, cats: [{ ...fight.cats[0], aims: [999] }] } },
    { ...good, battle: { ...fight, hand: [...fight.hand, fight.hand[0]] } },
    { ...good, battle: { ...fight, draw: [] } },
    { ...good, battle: { ...fight, cats: [{ ...fight.cats[0], fury: 0, aims: [] }] } },
    { ...good, battle: null },
    { ...good, hearts: 6 },
    { ...good, hearts: 0 },
    { ...good, stop: 7 },
    { ...good, nextUid: 1 },
    { ...good, day: 3 },
    { ...reward, offers: ["phao"] },
    "hỏng",
  ];
  for (const run of broken) {
    items.set(KEY, JSON.stringify({ ...withRun(null), run }));
    expect(loadWedding(), JSON.stringify(run).slice(0, 200)).toEqual(withRun(null));
  }
});
it("phần khác hỏng thì vẫn giữ số lần thắng", () => {
  const good = withRun(newRun(5, 0, 2));
  for (const part of [{ seen: undefined }, { seen: { mouse: true } }, { dayUnlocked: 9 }]) {
    items.set(KEY, JSON.stringify({ ...good, wins: 7, ...part }));
    expect(loadWedding()).toMatchObject({ wins: 7, run: good.run });
  }
  items.set(KEY, JSON.stringify({ ...good, wins: "x" }));
  expect(loadWedding()).toMatchObject({ wins: 0, dayUnlocked: 1 });
});
it("bộ nhớ từ chối thì báo để giao diện nhắc", () => {
  vi.stubGlobal("localStorage", { getItem: () => { throw new Error("cấm"); }, setItem: () => { throw new Error("đầy"); } });
  expect(saveWedding(empty)).toBe(false);
  expect(loadWedding()).toEqual(empty);
  expect(readMuted()).toBe(false);
  expect(() => saveMuted(true)).not.toThrow();
});
it("thắng thì mở mức sau, không khóa lại mức đã mở", () => {
  const at = (day: 0 | 1 | 2): Run => ({ ...reward, day, phase: "won", offers: [] });
  const first = recordWin(empty, at(0));
  expect(first).toMatchObject({ wins: 1, dayUnlocked: 1 });
  const top = recordWin(first, at(1));
  expect(top).toMatchObject({ wins: 2, dayUnlocked: 2 });
  expect(recordWin(top, at(0))).toMatchObject({ wins: 3, dayUnlocked: 2 });
  expect(recordWin(top, at(2)).dayUnlocked).toBe(2);
});
it("nhớ lựa chọn tắt tiếng", () => {
  saveMuted(true);
  expect(readMuted()).toBe(true);
  saveMuted(false);
  expect(readMuted()).toBe(false);
});
