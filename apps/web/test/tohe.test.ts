// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from "vitest";
import { createCpu, think } from "../src/tohe/ai.js";
import type { Level } from "../src/tohe/ai.js";
import { IDLE, MAX_COMBO, createMatch, stepMatch } from "../src/tohe/game.js";
import type { GameEvent, Input, Match, Read } from "../src/tohe/game.js";
import { FIGHTERS, fighter } from "../src/tohe/roster.js";
import type { FighterId } from "../src/tohe/roster.js";
import { TOHE_KEY, readTower, saveTower } from "../src/tohe/save.js";

const press = (input: Partial<Input>): Input => ({ ...IDLE, ...input });
/** Trận đã qua phần chào, hai bên cách nhau `gap`. */
function ready(a: FighterId, b: FighterId, gap: number, training = false): Match {
  const match = createMatch([fighter(a), fighter(b)], { training });
  while (match.phase !== "fight") stepMatch(match, [IDLE, IDLE]);
  match.fighters[0].x = 500 - gap / 2;
  match.fighters[1].x = 500 + gap / 2;
  return match;
}
function run(match: Match, frames: number, inputs: (frame: number) => [Input, Input] = () => [IDLE, IDLE]) {
  const events: GameEvent[] = [];
  for (let frame = 0; frame < frames; frame += 1) {
    stepMatch(match, inputs(frame));
    events.push(...match.events);
  }
  return events;
}
const readsOf = (events: GameEvent[]) => events.flatMap((event) => event.kind === "read" ? [`${event.side}:${event.read}`] : []) as `${0 | 1}:${Read}`[];

describe("bắt bài", () => {
  test("đỡ sớm chỉ là đỡ, bấm đỡ sát lúc trúng là gạt đòn", () => {
    const early = ready("ga", "ga", 80);
    const events = run(early, 30, (f) => [f >= 1 ? press({ heavy: f === 20 }) : IDLE, press({ guard: true })]);
    expect(readsOf(events)).toEqual([]);
    const late = ready("ga", "ga", 80);
    expect(readsOf(run(late, 30, (f) => [press({ heavy: f === 0 }), press({ guard: f >= 6 })]))).toEqual(["1:parry"]);
    expect(late.fighters[1].hp).toBe(fighter("ga").hp);
    expect(late.fighters[1].dough).toBe(1);
  });
  test("bấm đỡ liên tục không gạt được", () => {
    const match = ready("ga", "ga", 80);
    expect(readsOf(run(match, 60, (f) => [press({ heavy: f === 30 }), press({ guard: f % 4 < 3 })]))).toEqual([]);
  });
  test("phạt đòn hụt", () => {
    const match = ready("ga", "ga", 190);
    const events = run(match, 60, (f) => {
      if (f === 16) match.fighters[1].x = match.fighters[0].x + 80;
      return [press({ heavy: f === 0 }), press({ light: f === 16 })];
    });
    expect(readsOf(events)).toEqual(["1:whiff"]);
  });
  test("phạt sau đỡ", () => {
    const match = ready("trau", "ga", 90);
    expect(readsOf(run(match, 60, (f) => [press({ heavy: f === 0 }), press({ guard: f < 33, heavy: f === 33 })]))).toEqual(["1:block"]);
  });
  test("chặn đòn nhảy", () => {
    const match = ready("ga", "trau", 230);
    expect(readsOf(run(match, 60, (f) => [press({ up: f === 0, move: 1 }), press({ heavy: f === 17 })]))).toEqual(["1:air"]);
  });
  test("cướp nhịp", () => {
    const match = ready("trau", "ga", 80);
    expect(readsOf(run(match, 30, (f) => [press({ heavy: f === 0 }), press({ light: f === 1 })]))).toEqual(["1:steal"]);
  });
  test("đỡ mãi thì vỡ thế", () => {
    const match = ready("ga", "trau", 80);
    const events = run(match, 700, (f) => {
      match.fighters[0].x = match.fighters[1].x - 80;
      return [press({ heavy: f % 36 === 20 }), press({ guard: true })];
    });
    expect(readsOf(events)[0]).toBe("0:crush");
  });
  test("mèo xù lông phản lại đòn đánh gần", () => {
    const match = ready("ga", "meo", 80);
    expect(readsOf(run(match, 40, (f) => [press({ heavy: f === 4 }), press({ skill: f === 0 })]))).toEqual(["1:parry"]);
    expect(match.fighters[0].hp).toBeLessThan(fighter("ga").hp);
  });
});

test("giữ nút chỉ ra một đòn", () => {
  const match = ready("ga", "trau", 400);
  run(match, 200, () => [press({ light: true }), IDLE]);
  expect(match.fighters[0].attack).toBe(1);
});

test("đủ ba cục bột thì Chiêu thành tuyệt chiêu và dùng hết bột", () => {
  const match = ready("ga", "trau", 400);
  match.fighters[0].dough = 3;
  run(match, 3, (f) => [press({ skill: f === 0 }), IDLE]);
  expect(match.fighters[0]).toMatchObject({ move: "super", dough: 0 });
});

test("chuỗi đòn có giới hạn và mọi tuyệt chiêu đều gây sát thương", () => {
  for (const def of FIGHTERS) {
    const match = ready(def.id, "trau", 100);
    match.fighters[0].dough = 3;
    let longest = 0;
    run(match, 160, (f) => { longest = Math.max(longest, match.fighters[1].combo); return [press({ skill: f === 0 }), IDLE]; });
    const lost = fighter("trau").hp - match.fighters[1].hp;
    expect(lost, def.name).toBeGreaterThan(150);
    expect(lost, def.name).toBeLessThan(420);
    expect(longest).toBeLessThanOrEqual(MAX_COMBO + 1);
  }
});

test("hai bên đứng yên hoặc cùng gục thì trận vẫn kết thúc", () => {
  const idle = createMatch([fighter("ga"), fighter("ga")]);
  run(idle, 5 * (80 + 3600 + 130) + 10);
  expect(idle).toMatchObject({ phase: "done", winner: null, wins: [0, 0] });
  const both = ready("ga", "ga", 80);
  both.fighters[0].hp = both.fighters[1].hp = 1;
  run(both, 30, (f) => [press({ light: f === 0 }), press({ light: f === 0 })]);
  expect(both).toMatchObject({ phase: "over", roundWinner: null, wins: [0, 0] });
});

test("phòng tập không hết giờ và không hạ gục được", () => {
  const match = ready("trau", "ga", 80, true);
  run(match, 5000, (f) => { match.fighters[0].x = match.fighters[1].x - 80; return [press({ heavy: f % 60 === 0 }), IDLE]; });
  expect(match.phase).toBe("fight");
  expect(match.fighters[1].hp).toBeGreaterThan(0);
});

function duel(a: FighterId, b: FighterId, levels: [Level, Level], seed: number) {
  const match = createMatch([fighter(a), fighter(b)]);
  const cpus = [createCpu(levels[0], seed), createCpu(levels[1], seed + 7919)] as const;
  let frames = 0;
  while (match.phase !== "done" && frames < 30_000) {
    stepMatch(match, [think(cpus[0], match, 0), think(cpus[1], match, 1)]);
    for (const f of match.fighters) if (!Number.isFinite(f.x + f.y) || f.y < 0 || f.x < 0 || f.x > 1000) throw new Error("ra khỏi sân");
    frames += 1;
  }
  return { match, frames };
}

test("máy đấu máy luôn kết thúc, độ khó đúng thứ tự, sáu đấu sĩ cân sức", () => {
  const wins = new Map(FIGHTERS.map(({ id }) => [id, 0]));
  let decided = 0;
  const upsets = [0, 0];
  const each = 14;
  for (const a of FIGHTERS) for (const b of FIGHTERS) {
    if (a.id !== b.id) for (let seed = 0; seed < each; seed += 1) {
      const { match } = duel(a.id, b.id, [1, 1], seed * 101 + 3);
      expect(match.phase).toBe("done");
      if (match.winner !== null) { decided += 1; const id = [a, b][match.winner]!.id; wins.set(id, wins.get(id)! + 1); }
    }
    for (const low of [0, 1] as const) if (duel(a.id, b.id, [(low + 1) as Level, low], 11).match.winner !== 0) upsets[low]! += 1;
  }
  const rates = Object.fromEntries([...wins].map(([id, won]) => [id, Math.round(100 * won / (10 * each))]));
  if (process.env.TOHE_REPORT) console.log({ rates, decided, upsets });
  expect(upsets[0]).toBeLessThan(9);
  expect(upsets[1]).toBeLessThan(12);
  for (const [id, rate] of Object.entries(rates)) { expect(rate, id).toBeGreaterThan(32); expect(rate, id).toBeLessThan(68); }
}, 60_000);

describe("lưu tiến độ", () => {
  beforeEach(() => localStorage.clear());
  test("đọc lại được và bỏ qua dữ liệu hỏng", () => {
    expect(saveTower({ ...readTower(), ga: 4 })).toBe(true);
    expect(readTower().ga).toBe(4);
    for (const bad of ["{", "null", "[]", '{"ga":99,"meo":"x","tom":-1}']) {
      localStorage.setItem(TOHE_KEY, bad);
      expect(Object.values(readTower())).toEqual([0, 0, 0, 0, 0, 0]);
    }
  });
});
