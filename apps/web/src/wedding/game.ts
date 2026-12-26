import { CARDS, CARD_IDS, CATS, DAYS, ENERGY, HAND_SIZE, LATE_TURN, STOPS } from "./data.js";
import type { CardId, CatId, Op } from "./data.js";

export type Card = { uid: number; id: CardId };
/** Mèo đã bỏ đi vẫn giữ chỗ với fury 0, nên chỉ số mèo không đổi trong một chặng. */
export type Cat = { id: CatId; fury: number; max: number; aims: number[]; scratches: number };
export type Battle = {
  cats: Cat[];
  hand: Card[];
  draw: Card[];
  discard: Card[];
  /** Lá đánh trong lượt này. Chỉ xuống chồng bỏ khi hết lượt, nên lá rút 0 sức không xoay vòng được. */
  played: Card[];
  /** Lá bị vồ hoặc đã dùng xong, về lại bộ bài khi qua chặng. */
  away: Card[];
  energy: number;
  shield: number;
  turn: number;
};
export type Day = 0 | 1 | 2;
export type Run = {
  seed: number;
  day: Day;
  wins: number;
  stop: number;
  hearts: number;
  deck: Card[];
  nextUid: number;
  phase: "battle" | "reward" | "won" | "lost";
  battle: Battle | null;
  offers: CardId[];
  /** Tổng số lượt đã chơi trong chuyến. */
  turns: number;
};
export type GameEvent =
  | { kind: "scare" | "feed"; cat: number; n: number }
  | { kind: "leave" | "scratch"; cat: number }
  | { kind: "snatch" | "eat"; cat: number; uid: number }
  | { kind: "hurt"; n: number }
  | { kind: "late" };
export type Step = { run: Run; events: GameEvent[] };

/** Chép phần sẽ bị sửa; từng lá bài thì không bao giờ bị sửa nên dùng chung được. */
function copyRun(run: Run): Run {
  const { battle } = run;
  return {
    ...run,
    deck: [...run.deck],
    battle: battle && {
      ...battle,
      cats: battle.cats.map((cat) => ({ ...cat, aims: [...cat.aims] })),
      hand: [...battle.hand],
      draw: [...battle.draw],
      discard: [...battle.discard],
      played: [...battle.played],
      away: [...battle.away],
    },
  };
}

/** mulberry32: hạt nằm trong chuyến nên tải lại trang không đổi được bài. */
function random(run: Run): number {
  run.seed = (run.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(run.seed ^ (run.seed >>> 15), 1 | run.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}
function shuffle<T>(run: Run, items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random(run) * (index + 1));
    [result[index], result[other]] = [result[other]!, result[index]!];
  }
  return result;
}

function drawCards(run: Run, fight: Battle, count: number) {
  for (let drawn = 0; drawn < count; drawn += 1) {
    if (!fight.draw.length) {
      fight.draw = shuffle(run, fight.discard);
      fight.discard = [];
    }
    const card = fight.draw.shift();
    if (!card) return;
    fight.hand.push(card);
  }
}

function chooseAims(run: Run, fight: Battle) {
  const free = [...fight.hand];
  for (const cat of fight.cats) {
    cat.aims = [];
    cat.scratches = 0;
    if (cat.fury <= 0) continue;
    const { aims, picks } = CATS[cat.id];
    const count = cat.id === "gia" && fight.turn % 3 === 0 ? aims + 1 : aims;
    for (let aim = 0; aim < count; aim += 1) {
      if (!free.length) {
        cat.scratches += 1;
        continue;
      }
      const cost = ({ id }: Card) => CARDS[id].cost;
      let wanted = free;
      if (picks === "dear") wanted = [free.reduce((best, card) => (cost(card) > cost(best) ? card : best))];
      else if (picks === "cheap") wanted = [free.reduce((best, card) => (cost(card) < cost(best) ? card : best))];
      else if (picks !== "random") {
        const liked = free.filter(({ id }) => Boolean(CARDS[id].gift) === (picks === "gift"));
        if (liked.length) wanted = liked;
      }
      const card = wanted.length === 1 ? wanted[0]! : wanted[Math.floor(random(run) * wanted.length)]!;
      free.splice(free.indexOf(card), 1);
      cat.aims.push(card.uid);
    }
  }
}

function startTurn(run: Run, fight: Battle) {
  fight.turn += 1;
  run.turns += 1;
  fight.energy = ENERGY;
  fight.shield = 0;
  drawCards(run, fight, HAND_SIZE);
  chooseAims(run, fight);
}

function startStop(run: Run) {
  const groups = STOPS[run.stop]!;
  const group = groups[Math.floor(random(run) * groups.length)]!;
  const cats = group.map((id): Cat => {
    const fury = Math.round(CATS[id].fury * DAYS[run.day]!.fury);
    return { id, fury, max: fury, aims: [], scratches: 0 };
  });
  run.phase = "battle";
  run.battle = { cats, hand: [], draw: shuffle(run, run.deck), discard: [], played: [], away: [], energy: 0, shield: 0, turn: 0 };
  startTurn(run, run.battle);
}

export function newRun(seed: number, day: Day, wins: number): Run {
  const deck = CARD_IDS.flatMap((id) => Array.from({ length: CARDS[id].start ?? 0 }, () => id)).map((id, index) => ({ uid: index + 1, id }));
  const run: Run = {
    seed, day, wins, stop: 0, hearts: DAYS[day]!.hearts, deck, nextUid: deck.length + 1,
    phase: "battle", battle: null, offers: [], turns: 0,
  };
  startStop(run);
  return run;
}

/** Lá phải chỉ vào một con mèo khi còn nhiều hơn một con. */
export function needsCat(id: CardId): boolean {
  return CARDS[id].ops.some(({ kind }) => kind === "scare" || kind === "hide");
}
/** Chỉ số mèo đang rình lá, hoặc null. */
export function aimOf(fight: Battle, uid: number): number | null {
  const index = fight.cats.findIndex(({ aims }) => aims.includes(uid));
  return index < 0 ? null : index;
}

function calm(fight: Battle, index: number, n: number, kind: "scare" | "feed", events: GameEvent[]) {
  const cat = fight.cats[index]!;
  if (cat.fury <= 0) return;
  cat.fury = Math.max(0, cat.fury - n);
  events.push({ kind, cat: index, n });
  if (cat.fury > 0) return;
  cat.aims = [];
  cat.scratches = 0;
  events.push({ kind: "leave", cat: index });
}

function finishStop(run: Run) {
  if (run.battle!.cats.some(({ fury }) => fury > 0)) return false;
  run.battle = null;
  if (run.stop === STOPS.length - 1) {
    run.phase = "won";
    return true;
  }
  run.hearts = Math.min(DAYS[run.day]!.hearts, run.hearts + 1);
  run.phase = "reward";
  run.offers = shuffle(run, CARD_IDS.filter((id) => !CARDS[id].start && (CARDS[id].unlock ?? 0) <= run.wins)).slice(0, 3);
  return true;
}

function applyOp(run: Run, fight: Battle, item: Op, target: number, events: GameEvent[]) {
  switch (item.kind) {
    case "scare": calm(fight, target, item.n, "scare", events); break;
    case "scareAll": fight.cats.forEach((_, index) => calm(fight, index, item.n, "scare", events)); break;
    case "shield": fight.shield += item.n; break;
    case "draw": drawCards(run, fight, item.n); break;
    case "energy": fight.energy += item.n; break;
    case "heal": run.hearts = Math.max(run.hearts, Math.min(DAYS[run.day]!.hearts, run.hearts + item.n)); break;
    case "hide": fight.cats[target]!.aims.shift(); break;
    case "bait": {
      const isGift = (uid: number) => Boolean(CARDS[fight.hand.find((card) => card.uid === uid)!.id].gift);
      const gifts = fight.hand.filter(({ uid }) => isGift(uid) && aimOf(fight, uid) === null).map(({ uid }) => uid);
      for (const cat of fight.cats) cat.aims = cat.aims.map((uid) => (isGift(uid) ? uid : gifts.shift() ?? uid));
      break;
    }
  }
}

export function playCard(run: Run, uid: number, cat?: number): Step | null {
  if (run.phase !== "battle" || !run.battle) return null;
  const card = run.battle.hand.find((item) => item.uid === uid);
  if (!card || CARDS[card.id].cost > run.battle.energy) return null;
  const alive = run.battle.cats.flatMap(({ fury }, index) => (fury > 0 ? [index] : []));
  const target = cat ?? (alive.length === 1 ? alive[0]! : undefined);
  if (needsCat(card.id) && (target === undefined || !alive.includes(target))) return null;

  const next = copyRun(run);
  const fight = next.battle!;
  const events: GameEvent[] = [];
  const { cost, ops, dare, once } = CARDS[card.id];
  const hunter = aimOf(fight, uid);
  if (hunter !== null) fight.cats[hunter]!.aims = fight.cats[hunter]!.aims.filter((item) => item !== uid);
  fight.energy -= cost;
  fight.hand = fight.hand.filter((item) => item.uid !== uid);
  for (const item of [...ops, ...(hunter !== null && dare ? dare : [])]) applyOp(next, fight, item, target ?? 0, events);
  (once ? fight.away : fight.played).push(card);
  finishStop(next);
  return { run: next, events };
}

export function endTurn(run: Run): Step | null {
  if (run.phase !== "battle" || !run.battle) return null;
  const next = copyRun(run);
  const fight = next.battle!;
  const events: GameEvent[] = [];
  const hurt = (n: number, shielded = true) => {
    const blocked = shielded ? Math.min(fight.shield, n) : 0;
    fight.shield -= blocked;
    const lost = Math.min(next.hearts, n - blocked);
    if (!lost) return;
    next.hearts -= lost;
    events.push({ kind: "hurt", n: lost });
  };

  fight.cats.forEach((cat, index) => {
    for (const uid of [...cat.aims]) {
      if (cat.fury <= 0) return;
      const card = fight.hand.find((item) => item.uid === uid)!;
      fight.hand = fight.hand.filter((item) => item !== card);
      const { gift } = CARDS[card.id];
      if (gift) {
        next.deck = next.deck.filter((item) => item.uid !== uid);
        events.push({ kind: "eat", cat: index, uid });
        if (gift.all) fight.cats.forEach((_, other) => calm(fight, other, gift.feed, "feed", events));
        else calm(fight, index, gift.feed, "feed", events);
      } else {
        fight.away.push(card);
        events.push({ kind: "snatch", cat: index, uid });
        hurt(CATS[cat.id].bite);
      }
    }
    for (let scratch = cat.scratches; scratch > 0; scratch -= 1) {
      events.push({ kind: "scratch", cat: index });
      hurt(1);
    }
  });
  if (fight.turn >= LATE_TURN && next.hearts > 0 && fight.cats.some(({ fury }) => fury > 0)) {
    events.push({ kind: "late" });
    hurt(1, false);
  }
  if (next.hearts <= 0) {
    next.phase = "lost";
    next.battle = null;
  } else if (!finishStop(next)) {
    fight.discard.push(...fight.played, ...fight.hand);
    fight.played = [];
    fight.hand = [];
    startTurn(next, fight);
  }
  return { run: next, events };
}

export function pickReward(run: Run, id: CardId | null): Run | null {
  if (run.phase !== "reward" || (id !== null && !run.offers.includes(id))) return null;
  const next = copyRun(run);
  if (id) next.deck.push({ uid: next.nextUid++, id });
  next.offers = [];
  next.stop += 1;
  startStop(next);
  return next;
}
