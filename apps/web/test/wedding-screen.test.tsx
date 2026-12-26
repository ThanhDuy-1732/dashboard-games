// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { CARDS, CATS } from "../src/wedding/data.js";
import { endTurn, newRun } from "../src/wedding/game.js";
import type { Run } from "../src/wedding/game.js";
import { loadWedding, saveWedding } from "../src/wedding/save.js";
import { forecast } from "../src/wedding/text.js";
import { WeddingScreen } from "../src/wedding/Screen.js";

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function (this: HTMLDialogElement) { this.open = false; } });
});
let now = 0;
beforeEach(() => { localStorage.clear(); vi.spyOn(performance, "now").mockImplementation(() => now); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const stage = () => screen.getByRole("region", { name: "Đám Cưới Chuột" });
/** Bấm ngay sau lần trước, như nhịp hai của bấm đúp. */
const tapAgain = (name: string | RegExp) => fireEvent.click(within(stage()).getByRole("button", { name }));
const press = (name: string | RegExp) => { now += 1000; tapAgain(name); };
const resume = (run: Run) => {
  saveWedding({ wins: 0, dayUnlocked: 0, run, seen: { mouse: true, gift: true } });
  render(<WeddingScreen onBack={() => undefined} />);
  press("Đi tiếp chuyến dở");
};

it("bấm đúp Hết lượt chỉ qua một lượt", () => {
  resume(newRun(5, 0, 0));
  press("Hết lượt");
  tapAgain("Hết lượt");
  expect(stage().dataset.turn).toBe("2");
  expect(loadWedding().run!.turns).toBe(2);
});

it("mèo thứ nhất bỏ đi thì lá còn lại đánh vào mèo thứ hai", () => {
  const run = newRun(5, 0, 0);
  const hand = run.deck.filter(({ id }) => id === "ken").slice(0, 2);
  run.battle = {
    ...run.battle!, hand, draw: run.deck.filter((card) => !hand.includes(card)), discard: [],
    cats: [{ id: "con", fury: 1, max: 20, aims: [hand[1]!.uid], scratches: 0 }, { id: "mun", fury: 80, max: 80, aims: [], scratches: 0 }],
  };
  resume(run);
  press("Chuột Kèn, 1 sức");
  press("Đánh vào Mèo Con");
  press("Chuột Kèn, 1 sức");
  press("Đánh");
  expect(loadWedding().run!.battle!.cats.map(({ fury }) => fury)).toEqual([0, 80 - 5]);
});

const lastHit = (stop: number): Run => {
  const run = newRun(5, 0, 0);
  const ken = run.deck.find(({ id }) => id === "ken")!;
  const cats = [{ id: stop === 6 ? "gia" as const : "con" as const, fury: 1, max: 220, aims: [], scratches: 0 }];
  return { ...run, stop, battle: { ...run.battle!, cats, hand: [ken], draw: run.deck.filter((card) => card !== ken) } };
};
it("bấm đúp đòn cuối không bỏ qua hay chọn hộ phần thưởng", () => {
  resume(lastHit(0));
  press("Chuột Kèn, 1 sức");
  press("Đánh");
  expect(stage().dataset.phase).toBe("reward");
  tapAgain("Bỏ qua");
  expect(stage().dataset.phase).toBe("reward");
  press("Bỏ qua");
  expect(stage().dataset.phase).toBe("battle");
});
it("bấm đúp đòn cuối không đóng mất màn thắng", () => {
  resume(lastHit(6));
  press("Chuột Kèn, 1 sức");
  press("Đánh");
  tapAgain("Chuyến mới");
  expect(stage().dataset.phase).toBe("won");
});
it("kết quả lượt được ghi vào cùng một vùng đọc", () => {
  resume(newRun(5, 0, 0));
  const status = within(stage()).getByRole("status");
  press("Hết lượt");
  expect(within(stage()).getByRole("status")).toBe(status);
  expect(status.textContent).toMatch(/Mèo Con/);
});

it("dự báo khớp với kết quả thật", () => {
  for (let seed = 1; seed <= 50; seed += 1) {
    let run = newRun(seed, 0, 0);
    for (let turn = 0; turn < 3 && run.phase === "battle"; turn += 1) {
      const { text } = forecast(run);
      const after = endTurn(run)!.run;
      const lost = run.hearts - after.hearts;
      expect(text.includes(`Mất ${lost} tim.`)).toBe(lost > 0);
      for (const { aims, id } of run.battle!.cats) for (const uid of aims) {
        const card = run.battle!.hand.find((item) => item.uid === uid)!;
        expect(text).toContain(`${CATS[id].name} ${CARDS[card.id].gift ? "ăn" : "vồ"} ${CARDS[card.id].name}`);
      }
      run = after;
    }
  }
});

it("đi chuyến mới khi còn chuyến dở thì phải hỏi lại", () => {
  const run = newRun(5, 0, 0);
  saveWedding({ wins: 0, dayUnlocked: 0, run, seen: { mouse: true, gift: true } });
  render(<WeddingScreen onBack={() => undefined} />);
  press("Lên đường");
  expect(loadWedding().run!.deck).toEqual(run.deck);
  const dialog = screen.getByRole("dialog", { name: "Bỏ chuyến dở?" });
  now += 1000;
  fireEvent.click(within(dialog).getByRole("button", { name: "Giữ lại" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  press("Lên đường");
  now += 1000;
  fireEvent.click(screen.getByRole("button", { name: "Bỏ, đi chuyến mới" }));
  expect(stage().dataset.phase).toBe("battle");
  expect(loadWedding().run!.seed).not.toBe(run.seed);
});

it("thắng chuyến thì mở mức sau đúng một lần", () => {
  resume(lastHit(6));
  press("Chuột Kèn, 1 sức");
  press("Đánh");
  expect(stage().dataset.phase).toBe("won");
  expect(loadWedding()).toMatchObject({ wins: 1, dayUnlocked: 1, run: null });
  expect(within(stage()).getByText(/Rượu Nếp, Võ Sư Chuột/)).toBeTruthy();
});
