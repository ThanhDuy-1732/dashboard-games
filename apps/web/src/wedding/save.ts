import { z } from "zod";
import { CARD_IDS, CAT_IDS, DAYS, STOPS } from "./data.js";
import type { Card, Day, Run } from "./game.js";

const KEY = "nha-choi:wedding:v1";
const SOUND_KEY = "nha-choi:wedding:sound";

export type WeddingSave = {
  wins: number;
  dayUnlocked: Day;
  run: Run | null;
  /** Lời nhắc lần đầu đã hiện chưa. */
  seen: { mouse: boolean; gift: boolean };
};

const count = z.int().nonnegative();
const day = z.literal([0, 1, 2]);
const cards = z.array(z.object({ uid: z.int().positive(), id: z.enum(CARD_IDS) }));
const runSchema = z.object({
  seed: z.int(),
  day,
  wins: count,
  stop: count.max(STOPS.length - 1),
  hearts: count,
  deck: cards,
  nextUid: z.int().positive(),
  phase: z.enum(["battle", "reward", "won", "lost"]),
  battle: z.object({
    cats: z.array(z.object({ id: z.enum(CAT_IDS), fury: count, max: count, aims: z.array(z.int()), scratches: count })).min(1),
    hand: cards, draw: cards, discard: cards, played: cards, away: cards,
    energy: count, shield: count, turn: z.int().positive(),
  }).nullable(),
  offers: z.array(z.enum(CARD_IDS)),
  turns: count,
}).refine(playable);
// Mỗi phần hỏng thì chỉ phần đó về mặc định, kể cả khi bản sau thêm trường mới.
const flag = z.boolean().catch(false);
const saveSchema = z.object({
  wins: count.catch(0),
  dayUnlocked: day.catch(0),
  seen: z.object({ mouse: flag, gift: flag }).catch({ mouse: false, gift: false }),
  run: z.unknown(),
});

const unique = (values: unknown[]) => new Set(values).size === values.length;
/** Chuyến đọc ra phải là một thế bài có thể xảy ra, để luật không gặp lá hay mèo không tồn tại. */
function playable({ deck, nextUid, phase, battle, hearts, day: level, offers }: Run): boolean {
  if (!unique(deck.map(({ uid }) => uid)) || deck.some(({ uid }) => uid >= nextUid)) return false;
  if (hearts > DAYS[level]!.hearts || (phase === "lost") !== (hearts === 0)) return false;
  if ((phase === "battle") !== (battle !== null) || offers.length !== (phase === "reward" ? 3 : 0)) return false;
  if (!battle) return true;
  const key = ({ uid, id }: Card) => `${uid}:${id}`;
  const zones = [battle.hand, battle.draw, battle.discard, battle.played, battle.away].flat().map(key).sort();
  const aims = battle.cats.flatMap((cat) => cat.aims);
  return zones.join() === deck.map(key).sort().join()
    && unique(aims)
    && aims.every((uid) => battle.hand.some((card) => card.uid === uid))
    && battle.cats.some(({ fury }) => fury > 0)
    && battle.cats.every(({ fury, aims: own }) => fury > 0 || !own.length);
}

export function loadWedding(): WeddingSave {
  try {
    const { run, ...rest } = saveSchema.parse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return { ...rest, run: runSchema.nullable().safeParse(run).data ?? null };
  } catch {
    return { wins: 0, dayUnlocked: 0, run: null, seen: { mouse: false, gift: false } };
  }
}
// ponytail: hai tab cùng chơi thì tab lưu sau thắng; thêm revision như Lò Gốm nếu cần.
export function saveWedding(save: WeddingSave): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
export function recordWin(save: WeddingSave, run: Run): WeddingSave {
  return { ...save, wins: save.wins + 1, dayUnlocked: Math.max(save.dayUnlocked, Math.min(2, run.day + 1)) as Day };
}
export function readMuted(): boolean {
  try { return localStorage.getItem(SOUND_KEY) === "off"; } catch { return false; }
}
export function saveMuted(muted: boolean): void {
  try { localStorage.setItem(SOUND_KEY, muted ? "off" : "on"); } catch { /* Vẫn tắt được trong lần chơi này. */ }
}
