/** @vitest-environment jsdom */
import { beforeEach, expect, it } from "vitest";
import { createState, startDay } from "../public/gloam/src/state.js";
import { buyItem, recordCatch, settleDay, SHOP_ITEMS } from "../public/gloam/src/ledger.js";
import { SPECIES } from "../public/gloam/src/species.js";
import { saveProgress, loadProgress } from "../public/gloam/src/save.js";
import { createVoyage, recordDiscovery, saveVoyage, loadVoyage } from "../public/wick/src/voyage.js";

beforeEach(() => localStorage.clear());

it("restores the fishing log, equipment, money and settled day without selling twice", () => {
  const state = createState(7);
  recordCatch(state, { sp: SPECIES[0], kg: 1 });
  settleDay(state);
  state.coins += 100;
  expect(buyItem(state, SHOP_ITEMS[0])).toBe(true);
  saveProgress(state);
  const restored = loadProgress(7);
  expect(restored.gear.rod).toBe(SHOP_ITEMS[0].id);
  expect(restored.today[0].sp.id).toBe(SPECIES[0].id);
  expect(restored.log[SPECIES[0].id].count).toBe(1);
  expect(restored.settled).toBe(true);
  const coins = restored.coins;
  settleDay(restored);
  expect(restored.coins).toBe(coins);
  startDay(restored);
  expect(restored.day).toBe(2);
  expect(restored.today).toEqual([]);
});

it("restores a voyage with a recorded discovery and rover checkpoint", () => {
  const voyage = createVoyage();
  recordDiscovery(voyage, "marrow-ember");
  const groundCheckpoint = { world: "marrow", rover: { x: 321, y: 20, vx: 0, vy: 0, grounded: true }, heard: ["marrow-seep"] };
  saveVoyage({ ...voyage, groundCheckpoint });
  expect(loadVoyage()).toMatchObject({ embers: 1, log: [{ id: "marrow-ember" }], groundCheckpoint });
});
