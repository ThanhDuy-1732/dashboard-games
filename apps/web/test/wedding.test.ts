import { describe, expect, it } from "vitest";
import { CARDS, CATS, DAYS, cardText } from "../src/wedding/data.js";
import type { CardId, CatId } from "../src/wedding/data.js";
import { aimOf, endTurn, newRun, pickReward, playCard } from "../src/wedding/game.js";
import type { Card, Run } from "../src/wedding/game.js";

type Foe = { id: CatId; fury?: number; aims?: number[]; scratches?: number };

/** Thế bài định sẵn ở chặng 1. Lá trên tay mang uid 1, 2, 3… theo thứ tự. */
function battle(hand: CardId[], foes: Foe[], draw: CardId[] = [], over: Partial<Run> = {}): Run {
  const all: Card[] = [...hand, ...draw].map((id, index) => ({ uid: index + 1, id }));
  return {
    ...newRun(1, 0, 0),
    deck: all,
    nextUid: all.length + 1,
    battle: {
      cats: foes.map(({ id, fury = CATS[id].fury, aims = [], scratches = 0 }) => ({ id, fury, max: Math.max(fury, CATS[id].fury), aims, scratches })),
      hand: all.slice(0, hand.length),
      draw: all.slice(hand.length),
      discard: [],
      played: [],
      away: [],
      energy: 3,
      shield: 0,
      turn: 1,
    },
    ...over,
  };
}
const uids = (cards: Card[]) => cards.map(({ uid }) => uid);

describe("dữ liệu và chuyến mới", () => {
  it("có 24 loại lá và bộ đầu 10 lá", () => {
    expect(Object.keys(CARDS)).toHaveLength(24);
    expect(newRun(1, 0, 0).deck).toHaveLength(10);
  });
  it("mô tả lá được ghép từ số liệu", () => {
    expect(cardText("ken")).toBe(`Dọa ${op("ken", "scare")}.`);
    expect(cardText("cachep")).toBe(`Dọa ${op("cachep", "scare")}. Cống ${CARDS.cachep.gift!.feed}.`);
    expect(cardText("nhat")).toBe("Rút 1. Liều: thêm 1 sức.");
    expect(cardText("codau")).toContain("Một lần mỗi chặng.");
  });
  it("cùng hạt cho cùng chuyến và không sửa đầu vào", () => {
    const run = newRun(7, 0, 0);
    const copy = structuredClone(run);
    expect(endTurn(run)).toEqual(endTurn(newRun(7, 0, 0)));
    expect(run).toEqual(copy);
    expect(newRun(8, 0, 0).battle!.hand).not.toEqual(run.battle!.hand);
  });
  it("lượt đầu có 5 lá, 3 sức và mèo rình lá trên tay", () => {
    const { battle: fight, hearts } = newRun(3, 0, 0);
    expect(fight!.hand).toHaveLength(5);
    expect(fight!.energy).toBe(3);
    expect(hearts).toBe(5);
    expect(uids(fight!.hand)).toContain(fight!.cats[0]!.aims[0]);
  });
  it("Ngày bão có 4 tim và mèo hung hăng hơn", () => {
    const run = newRun(3, 2, 0);
    expect(run.hearts).toBe(4);
    expect(run.battle!.cats[0]!.fury).toBe(Math.round(CATS.con.fury * DAYS[2]!.fury));
  });
});

const op = (id: CardId, kind: string) => {
  const found = CARDS[id].ops.find((item) => item.kind === kind);
  return found && "n" in found ? found.n : 0;
};

describe("đánh lá", () => {
  it("đánh lá bị rình thì cứu được", () => {
    const played = playCard(battle(["ken"], [{ id: "con", aims: [1] }]), 1)!.run;
    expect(played.battle!.cats[0]!.aims).toEqual([]);
    const after = endTurn(played)!.run;
    expect(after.hearts).toBe(5);
    expect(after.battle!.away).toEqual([]);
  });
  it("Phù Rể mạnh hơn khi đang bị rình", () => {
    const fury = (aims: number[]) => playCard(battle(["phure"], [{ id: "gia", fury: 60, aims }]), 1)!.run.battle!.cats[0]!.fury;
    const dare = CARDS.phure.dare![0]!;
    expect(fury([])).toBe(60 - op("phure", "scare"));
    expect(fury([1])).toBe(60 - op("phure", "scare") - ("n" in dare ? dare.n : 0));
  });
  it("Bà Mối dời cú rình sang lễ vật", () => {
    const { battle: after } = playCard(battle(["bamoi", "ken", "cachep"], [{ id: "mun", aims: [2] }]), 1)!.run;
    expect(aimOf(after!, 3)).toBe(0);
    expect(aimOf(after!, 2)).toBeNull();
  });
  it("Bà Mối để yên khi không còn lễ vật trống", () => {
    const { battle: after } = playCard(battle(["bamoi", "ken", "cachep"], [{ id: "tamthe", aims: [3, 2] }]), 1)!.run;
    expect(after!.cats[0]!.aims).toEqual([3, 2]);
  });
  it("Chuột Đèn Lồng bỏ một cú rình của mèo được chọn", () => {
    const { battle: after } = playCard(battle(["denlong", "ken", "ken"], [{ id: "con", aims: [2] }, { id: "mun", aims: [3] }]), 1, 1)!.run;
    expect(after!.cats.map(({ aims }) => aims)).toEqual([[2], []]);
  });
  it("Cô Dâu dùng một lần mỗi chặng và tim không quá mức", () => {
    const hurt = playCard(battle(["codau"], [{ id: "gia" }], [], { hearts: 3 }), 1)!.run;
    expect(hurt.hearts).toBe(4);
    expect(uids(hurt.battle!.away)).toEqual([1]);
    expect(playCard(battle(["codau"], [{ id: "gia" }]), 1)!.run.hearts).toBe(5);
  });
  it("mèo bỏ đi giữa lượt thì mất cú rình, mèo kia giữ chỉ số", () => {
    const { run, events } = playCard(battle(["ken", "phao"], [{ id: "con", fury: 1, aims: [2] }, { id: "mun" }]), 1, 0)!;
    expect(events).toContainEqual({ kind: "leave", cat: 0 });
    expect(aimOf(run.battle!, 2)).toBeNull();
    expect(run.battle!.cats[1]!.id).toBe("mun");
    const next = playCard(run, 2)!.run; // Chỉ còn một mèo nên không cần chọn.
    expect(next.battle!.cats[1]!.fury).toBe(CATS.mun.fury - op("phao", "scare"));
  });
  it("rút quá số bài đang có thì chỉ rút hết", () => {
    expect(playCard(battle(["thaydo"], [{ id: "mun" }], ["ken"]), 1)!.run.battle!.hand).toHaveLength(1);
  });
  it("lá đã đánh chỉ xáo lại từ lượt sau, nên không xoay vòng vô hạn", () => {
    let run = battle(["nhat", "nhat"], [{ id: "gia" }]);
    run = playCard(run, 1)!.run;
    expect(uids(run.battle!.hand)).toEqual([2]);
    run = playCard(run, 2)!.run;
    expect(run.battle!.hand).toEqual([]);
    expect(uids(endTurn(run)!.run.battle!.hand).sort()).toEqual([1, 2]);
  });
  it("từ chối thao tác sai", () => {
    const two = battle(["ken", "vosu"], [{ id: "con" }, { id: "mun" }]);
    expect(playCard(two, 1)).toBeNull();
    expect(playCard(two, 99, 0)).toBeNull();
    expect(playCard(two, 1, 5)).toBeNull();
    const poor = structuredClone(two);
    poor.battle!.energy = 0;
    expect(playCard(poor, 1, 0)).toBeNull();
    const gone = structuredClone(two);
    gone.battle!.cats[0]!.fury = 0;
    expect(playCard(gone, 1, 0)).toBeNull();
    expect(playCard({ ...two, phase: "lost" }, 1, 0)).toBeNull();
    expect(endTurn({ ...two, phase: "reward" })).toBeNull();
    expect(pickReward(two, null)).toBeNull();
  });
});

describe("hết lượt", () => {
  it("chuột bị vồ mất đến hết chặng và kiệu mất tim", () => {
    const { run, events } = endTurn(battle(["ken"], [{ id: "con", aims: [1] }], ["long"]))!;
    expect(run.hearts).toBe(4);
    expect(uids(run.battle!.away)).toEqual([1]);
    expect(uids(run.deck)).toContain(1);
    expect(events).toContainEqual({ kind: "snatch", cat: 0, uid: 1 });
  });
  it("mèo ăn lễ vật thì bớt hung hăng, lá mất hẳn, kiệu không mất tim", () => {
    const { run } = endTurn(battle(["cachep"], [{ id: "gia", fury: 60, aims: [1] }], ["long"]))!;
    expect(run.battle!.cats[0]!.fury).toBe(60 - CARDS.cachep.gift!.feed);
    expect(run.hearts).toBe(5);
    expect(uids(run.deck)).toEqual([2]);
    expect(uids([...run.battle!.away, ...run.battle!.discard, ...run.battle!.hand])).toEqual([2]);
  });
  it("Rượu Nếp cống cho mọi mèo", () => {
    const { run } = endTurn(battle(["ruounep"], [{ id: "mun", aims: [1] }, { id: "gia" }], ["long"]))!;
    expect(run.battle!.cats.map(({ id, fury }) => CATS[id].fury - fury)).toEqual([CARDS.ruounep.gift!.feed, CARDS.ruounep.gift!.feed]);
  });
  it("che chặn vồ rồi hết tác dụng", () => {
    const guarded = playCard(battle(["long", "ken"], [{ id: "mun", aims: [2] }]), 1)!.run;
    expect(guarded.battle!.shield).toBe(1);
    const after = endTurn(guarded)!.run;
    expect(after.hearts).toBe(5);
    expect(after.battle!.shield).toBe(0);
  });
  it("Mèo Vằn vồ mất 2 tim", () => {
    expect(endTurn(battle(["ken"], [{ id: "van", aims: [1] }], ["long"]))!.run.hearts).toBe(3);
  });
  it("mèo no giữa chừng thì bỏ cú rình còn lại", () => {
    const { run } = endTurn(battle(["cachep", "ken"], [{ id: "tamthe", fury: 1, aims: [1, 2] }]))!;
    expect(run.phase).toBe("reward");
    expect(run.hearts).toBe(5);
  });
  it("không còn lá thì mèo cào kiệu và ván không treo", () => {
    let run = battle([], [{ id: "con", scratches: 1 }]);
    for (let turn = 0; turn < 5; turn += 1) run = endTurn(run)!.run;
    expect(run.phase).toBe("lost");
    expect(run.hearts).toBe(0);
  });
  it("từ lượt 9 mất 1 tim vì lỡ giờ lành dù đã che", () => {
    const at = (turn: number) => {
      const run = battle(["ken"], [{ id: "gia" }]);
      run.battle!.turn = turn;
      run.battle!.shield = 5;
      return endTurn(run)!;
    };
    expect(at(8).run.hearts).toBe(5);
    expect(at(9).run.hearts).toBe(4);
    expect(at(9).events).toContainEqual({ kind: "late" });
  });
  it("vừa kịp tiễn mèo cuối ở lượt 9 thì không bị phạt", () => {
    const run = battle(["cachep"], [{ id: "con", fury: 1, aims: [1] }], [], { hearts: 1 });
    run.battle!.turn = 9;
    expect(endTurn(run)!.run.phase).toBe("reward");
  });
  it("hết tim được xét trước khi thắng chặng", () => {
    const { run } = endTurn(battle(["ken", "cachep"], [{ id: "con", fury: 1, aims: [1, 2] }], [], { hearts: 1 }))!;
    expect(run.phase).toBe("lost");
  });
  it("Mèo Già rình thêm một lá ở mỗi lượt thứ ba", () => {
    let run = battle([], [{ id: "gia" }], ["ken", "ken", "ken", "ken", "long", "long", "co", "trong", "mo", "nhat", "phao", "phao", "phao"], { hearts: 99 });
    const aims: number[] = [];
    for (let turn = 0; turn < 3; turn += 1) {
      run = endTurn(run)!.run;
      run.battle!.away = [];
      aims.push(run.battle!.cats[0]!.aims.length);
    }
    expect(aims).toEqual([CATS.gia.aims, CATS.gia.aims + 1, CATS.gia.aims]); // lượt 2, 3, 4
  });
  it("mỗi mèo rình đúng sở thích và không trùng lá", () => {
    const aimed = (id: CatId, draw: CardId[]) => {
      const { battle: fight } = endTurn(battle([], [{ id }], draw))!.run;
      return fight!.cats[0]!.aims.map((uid) => fight!.hand.find((card) => card.uid === uid)!.id);
    };
    expect(aimed("mun", ["mo", "ken", "vosu"])).toEqual(["vosu", "ken"]);
    expect(aimed("khoang", ["mo", "ken", "vosu"])).toEqual(["mo", "ken"]);
    expect(aimed("muop", ["ken", "cachep", "long"])[0]).toBe("cachep");
    expect(aimed("van", ["gatrong", "ken", "cachep"])[0]).toBe("ken");
    expect(new Set(aimed("tamthe", ["ken", "long", "co", "mo"])).size).toBe(3);
  });
});

describe("qua chặng", () => {
  const winStop = (over: Partial<Run> = {}) => playCard(battle(["phao"], [{ id: "con", fury: 1, aims: [1] }], ["ken"], over), 1)!.run;
  it("hồi 1 tim, mời ba lá khác nhau rồi sang chặng sau với đủ bài", () => {
    const run = winStop({ hearts: 3 });
    expect(run).toMatchObject({ phase: "reward", hearts: 4, battle: null, stop: 0 });
    expect(new Set(run.offers).size).toBe(3);
    const next = pickReward(run, run.offers[0]!)!;
    expect(next).toMatchObject({ phase: "battle", stop: 1, offers: [] });
    expect(next.deck.map(({ id }) => id)).toEqual(["phao", "ken", run.offers[0]]);
    expect(new Set(uids(next.deck)).size).toBe(3);
    expect(next.battle!.hand).toHaveLength(3);
    expect(pickReward(run, null)!.deck).toHaveLength(2);
    expect(pickReward(run, "ken")).toBeNull();
  });
  it("lá chưa mở không được mời, thắng hai lần thì có đủ", () => {
    const seen = (wins: number) => new Set(Array.from({ length: 200 }, (_, seed) => winStop({ seed, wins }).offers).flat());
    const locked = (Object.keys(CARDS) as CardId[]).filter((id) => CARDS[id].unlock);
    expect(locked).toHaveLength(4);
    expect(locked.filter((id) => seen(0).has(id))).toEqual([]);
    expect(locked.filter((id) => seen(1).has(id))).toHaveLength(2);
    expect(locked.filter((id) => seen(2).has(id))).toHaveLength(4);
  });
  it("qua chặng 7 thì thắng", () => {
    expect(winStop({ stop: 6 })).toMatchObject({ phase: "won", battle: null, offers: [] });
  });
});
