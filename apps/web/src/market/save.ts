import { z } from "zod";
import { levels, stops } from "./game.js";
import type { Destination, LevelId, Stop, Voyage } from "./game.js";

export type Run = { voyage: Voyage; message: string };
export type MarketSave = { level: LevelId; runs: Partial<Record<LevelId, Run>> };

const KEY = "nha-choi-market-v1";
const stopIds = Object.keys(stops) as Stop[];
const destination = z.enum(stopIds.filter((id): id is Destination => id !== "dock"));
const levelId = z.literal([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const run = z.object({
  voyage: z.object({
    at: z.enum(stopIds),
    cargo: z.array(destination),
    delivered: z.array(destination),
    strokes: z.int().nonnegative(),
    waits: z.int().nonnegative(),
  }),
  message: z.string().max(300),
});
const schema = z.object({ level: levelId, runs: z.partialRecord(z.enum(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]), run) });

function playable(level: LevelId, { voyage }: Run) {
  const { orders, capacity } = levels[level];
  const taken = [...voyage.cargo, ...voyage.delivered];
  return (voyage.at === "dock" || orders.includes(voyage.at))
    && voyage.cargo.length <= capacity
    && new Set(taken).size === taken.length
    && taken.every(id => orders.includes(id));
}

export function loadMarket(): MarketSave {
  try {
    const save = schema.parse(JSON.parse(localStorage.getItem(KEY) ?? "null")) as MarketSave;
    for (const id of Object.keys(save.runs).map(Number) as LevelId[]) {
      if (!playable(id, save.runs[id]!)) delete save.runs[id];
    }
    return save;
  } catch {
    return { level: 1, runs: {} };
  }
}

// ponytail: hai tab cùng chơi thì tab lưu sau thắng; thêm revision như Lò Gốm nếu cần.
export function saveMarket(save: MarketSave) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
