import { CARDS } from "./data.js";
import { endTurn, needsCat, newRun, pickReward, playCard } from "./game.js";
import type { Day, Run } from "./game.js";

/** Máy chơi thử để cân độ khó. Chỉ test dùng, không có trong game. */
export type BotStyle = "smart" | "random";

/** Dãy số riêng của máy, để máy không biết trước bài của chuyến. */
function dice(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function moves(run: Run): Run[] {
  const { cats, hand } = run.battle!;
  return hand.flatMap(({ uid, id }) => (needsCat(id) ? cats.map((_, cat) => cat) : [undefined])
    .flatMap((cat) => playCard(run, uid, cat)?.run ?? []));
}

function score(before: Run, run: Run): number {
  const after = run.phase === "battle" ? endTurn(run)!.run : run;
  if (after.phase === "lost") return -10_000;
  const fury = after.battle?.cats.reduce((sum, cat) => sum + cat.fury, 0) ?? -20;
  const gifts = (deck: Run["deck"]) => deck.filter(({ id }) => CARDS[id].gift).length;
  return 40 * after.hearts - fury - 6 * (gifts(before.deck) - gifts(after.deck));
}

/** Xáo chồng rút để máy không nhìn trộm thứ tự bài. */
function blind(run: Run, roll: () => number): Run {
  const draw = run.battle!.draw.map((card) => ({ card, key: roll() })).sort((a, b) => a.key - b.key).map(({ card }) => card);
  return { ...run, seed: Math.floor(roll() * 2 ** 31), battle: { ...run.battle!, draw } };
}

/** Lá máy muốn thêm: ưu tiên lá dọa nhiều so với sức phải bỏ ra. */
function worth(id: Run["offers"][number]): number {
  const { ops, dare = [], gift, cost } = CARDS[id];
  const value = [...ops, ...dare].reduce((sum, item) => sum + ("n" in item ? { scare: 1, scareAll: 1.2, shield: 6, draw: 3.5, energy: 5, heal: 8 }[item.kind] * item.n : 7), 0);
  return value + (gift ? gift.feed * 0.5 : 0) - cost * 8;
}

export function playRun(seed: number, day: Day, wins: number, style: BotStyle): Run {
  const roll = dice(seed ^ 0x5bd1e995);
  const pick = <T,>(items: T[]) => items[Math.floor(roll() * items.length)]!;
  let run = newRun(seed, day, wins);
  for (let step = 0; step < 2000 && run.phase !== "won" && run.phase !== "lost"; step += 1) {
    if (run.phase === "reward") {
      run = pickReward(run, style === "random" ? pick(run.offers) : [...run.offers].sort((a, b) => worth(b) - worth(a))[0]!)!;
      continue;
    }
    if (style === "random") {
      const choice = pick([null, ...moves(run)]);
      run = choice ?? endTurn(run)!.run;
      continue;
    }
    // Chọn nước trên bản xáo rồi đánh đúng nước đó trên chuyến thật.
    const guess = blind(run, roll);
    let best = { value: score(guess, guess), uid: 0, cat: undefined as number | undefined };
    for (const { uid, id } of guess.battle!.hand) {
      for (const cat of needsCat(id) ? guess.battle!.cats.map((_, index) => index) : [undefined]) {
        const played = playCard(guess, uid, cat);
        const value = played ? score(guess, played.run) + 0.5 * (played.run.battle?.hand.length ?? 0) : -Infinity;
        if (value > best.value) best = { value, uid, cat };
      }
    }
    run = best.uid ? playCard(run, best.uid, best.cat)!.run : endTurn(run)!.run;
  }
  return run;
}
