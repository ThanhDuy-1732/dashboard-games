/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createControls } from "../src/football/controls.js";
import { createMatch, keeperChance, passTarget, shot, stepMatch, winner } from "../src/football/game.js";
import { HALF_LENGTH, HALF_WIDTH, RIVALS, STEP } from "../src/football/pitch.js";
import type { Input, Match } from "../src/football/pitch.js";
import { FOOTBALL_KEY, readSave, recordResult } from "../src/football/save.js";
import { cues } from "../src/football/sound.js";
import type { Heard } from "../src/football/sound.js";

const rival = RIVALS[0]!;
const still: Input = { x: 0, z: 0, sprint: false, pass: false, shoot: false };
const FROZEN = 1e9;

/** Trận đang đá, chỉ những cầu thủ trong `awake` cử động được; những người khác đứng yên ở mép sân. */
function arena(awake: number[], owner: number | null = null): Match {
  const match = createMatch(rival, 1);
  match.phase = "play";
  match.players.forEach((player, index) => {
    Object.assign(player, { x: -18 + index * 4, z: -11.5, speed: 0, stun: awake.includes(index) ? 0 : FROZEN });
  });
  match.ball.owner = owner;
  match.active = owner !== null && owner < 5 ? owner : 4;
  return match;
}
const put = (match: Match, index: number, x: number, z: number) => Object.assign(match.players[index]!, { x, z });
function run(match: Match, seconds: number, input: Partial<Input> = {}) {
  for (let step = 0; step < Math.round(seconds / STEP); step++) stepMatch(match, { ...still, ...input });
}
const tap = (match: Match, input: Partial<Input>) => { stepMatch(match, { ...still, ...input }); stepMatch(match, still); };

describe("bóng và cầu thủ", () => {
  it("bóng bật tường và luôn ở trong sân", () => {
    const match = arena([]);
    Object.assign(match.ball, { x: 0, y: 0, z: 11.5, vx: 0, vy: 0, vz: 20 });
    run(match, 0.1);
    expect(match.ball.vz).toBeLessThan(0);
    expect(match.counts.bounce).toBe(1);
    Object.assign(match.ball, { x: 19, z: 8, vx: 25, vz: 25 });
    for (let step = 0; step < 120; step++) {
      stepMatch(match, still);
      expect(Math.abs(match.ball.x)).toBeLessThanOrEqual(HALF_LENGTH);
      expect(Math.abs(match.ball.z)).toBeLessThanOrEqual(HALF_WIDTH);
    }
  });

  it("đẩy cần lên thì cầu thủ tiến về khung thành đối phương", () => {
    const match = arena([4], 4);
    put(match, 4, 0, 0);
    run(match, 0.5, { x: 1 });
    expect(match.players[4]!.x).toBeGreaterThan(1);
    expect(Math.abs(match.players[4]!.z)).toBeLessThan(0.1);
  });

  it("chạy nhanh hơn khi tăng tốc, tốn thể lực và hồi khi đứng yên", () => {
    const distance = (sprint: boolean) => {
      const match = arena([4]);
      put(match, 4, -10, 0);
      Object.assign(match.ball, { x: -19, z: 11 });
      match.players[4]!.stamina = 0.8;
      run(match, 2, { x: 1, sprint });
      return { x: match.players[4]!.x, stamina: match.players[4]!.stamina, match };
    };
    const jog = distance(false), sprint = distance(true);
    expect(sprint.x).toBeGreaterThan(jog.x + 2);
    expect(sprint.stamina).toBeCloseTo(0.6, 1);
    expect(jog.stamina).toBeGreaterThan(0.8);
    run(sprint.match, 1);
    expect(sprint.match.players[4]!.stamina).toBeGreaterThan(sprint.stamina + 0.05);
  });

  it("dưới 25% thể lực thì chạy chậm hơn", () => {
    const reach = (stamina: number) => {
      const match = arena([4]);
      put(match, 4, -10, 0);
      Object.assign(match.ball, { x: -19, z: 11 });
      match.players[4]!.stamina = stamina;
      run(match, 1, { x: 1 });
      return match.players[4]!.x;
    };
    expect(reach(0.1)).toBeLessThan(reach(1) - 0.8);
  });
});

describe("chuyền, sút và đèn lồng", () => {
  it("chuyền chọn đồng đội đúng hướng ngắm, không chọn chính mình", () => {
    const match = arena([1, 2, 3, 4], 4);
    put(match, 4, 0, 0); put(match, 2, 5, -6); put(match, 3, 5, 6); put(match, 1, -9, 0);
    expect(passTarget(match, 4, 0.6, -0.7)).toBe(2);
    expect(passTarget(match, 4, 0.6, 0.7)).toBe(3);
    expect(passTarget(match, 4, -1, 0)).toBe(1);
  });

  const passTo = (match: Match, distance: number) => {
    put(match, 4, 0, 0); put(match, 3, distance, 0);
    tap(match, { x: 1, pass: true });
    run(match, 1.5);
  };
  it("đường chuyền 5 m trở lên thắp một đèn và trao quyền điều khiển", () => {
    const match = arena([3, 4], 4);
    passTo(match, 9);
    expect(match.ball.owner).toBe(3);
    expect(match.active).toBe(3);
    expect(match.lights).toEqual([1, 0]);
  });
  it("đường chuyền ngắn hơn 5 m không thắp đèn", () => {
    const match = arena([3, 4], 4);
    match.players[3]!.stun = 0;
    passTo(match, 3);
    expect(match.ball.owner).toBe(3);
    expect(match.lights).toEqual([0, 0]);
  });
  it("đèn dừng ở 5", () => {
    const match = arena([3, 4], 4);
    match.lights = [5, 0];
    passTo(match, 9);
    expect(match.lights[0]).toBe(5);
  });
  it("cứ giữ bóng 4 giây thì tắt một đèn", () => {
    const match = arena([4], 4);
    match.lights = [3, 0];
    run(match, 3.9);
    expect(match.lights[0]).toBe(3);
    run(match, 0.2);
    expect(match.lights[0]).toBe(2);
    run(match, 4);
    expect(match.lights[0]).toBe(1);
  });
  it("đối phương kiểm soát bóng thì đèn của đội mất bóng tắt hết", () => {
    const match = arena([7]);
    match.lights = [4, 0];
    put(match, 7, 0, 0);
    Object.assign(match.ball, { x: 0.3, z: 0 });
    run(match, 0.1);
    expect(match.ball.owner).toBe(7);
    expect(match.lights).toEqual([0, 0]);
  });
  it("lực và đèn làm cú sút nhanh, chính xác hơn; mệt thì kém hơn", () => {
    expect(shot(0, 0, 1)).toEqual({ speed: 14, spread: 0.14 });
    expect(shot(1, 0, 1).speed).toBe(24);
    expect(shot(1, 5, 1).speed).toBeCloseTo(28.8);
    expect(shot(1, 5, 1).spread).toBeCloseTo(0.056);
    expect(shot(1, 5, 0.2).spread).toBeCloseTo(0.096);
  });
  it("giữ rồi thả nút thì sút về phía khung thành", () => {
    const match = arena([4], 4);
    put(match, 4, 5, 0);
    run(match, 0.5, { shoot: true });
    expect(match.charge).toBeGreaterThan(0.5);
    stepMatch(match, still);
    expect(match.ball.owner).toBeNull();
    expect(match.ball.vx).toBeGreaterThan(15);
  });
});

describe("phòng ngự và thủ môn", () => {
  it("sút càng mạnh thủ môn càng khó cản, đá vàng càng lâu càng yếu", () => {
    expect(keeperChance(14, 1, null)).toBeCloseTo(0.95);
    expect(keeperChance(28.8, 1, null)).toBeCloseTo(0.432);
    expect(keeperChance(28.8, 1, 60)).toBeLessThan(0.2);
  });

  it("thủ môn phản ứng đúng một lần và cản được phần lớn cú sút nhẹ", () => {
    let saved = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const match = arena([5]);
      match.rng = seed;
      match.rival = { ...rival, keeper: 0.75 };
      put(match, 5, 19, 0);
      Object.assign(match.ball, { x: 13, z: 0, vx: 18, lastTouch: 4 });
      run(match, 1);
      if (match.score[0] === 0) saved++;
      expect(match.counts.save).toBeLessThanOrEqual(1);
    }
    expect(saved).toBeGreaterThan(45); // 0.95 - 4 * 0.035 rồi nhân 0.75
    expect(saved).toBeLessThan(80);
  });

  /** Cầu thủ 4 đứng cạnh cầu thủ 9 đang giữ bóng. */
  function duel(seed: number) {
    const match = arena([4, 9], 9);
    match.rng = seed;
    match.active = 4;
    put(match, 9, 0, 0); put(match, 4, -1.2, 0);
    match.held = 1;
    return match;
  }
  it("cướp bóng làm bóng rời chân hoặc người cướp khựng lại 0,6 giây", () => {
    let won = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const match = duel(seed);
      stepMatch(match, { ...still, shoot: true });
      expect(match.counts.tackle).toBe(1);
      if (match.ball.owner === null) won++;
      else expect(match.players[4]!.stun).toBeCloseTo(0.6);
    }
    expect(won).toBeGreaterThan(35);
    expect(won).toBeLessThan(85);
  });
  it("người vừa đoạt bóng không bị cướp ngay, đứng xa thì không cướp được", () => {
    const fresh = duel(1);
    fresh.held = 0.1;
    stepMatch(fresh, { ...still, shoot: true });
    expect(fresh.ball.owner).toBe(9);
    expect(fresh.players[4]!.stun).toBe(0);
    const far = duel(1);
    put(far, 4, -4, 0);
    stepMatch(far, { ...still, shoot: true });
    expect(far.counts.tackle).toBe(0);
  });

  it("đổi người chọn đồng đội gần bóng tiếp theo, không chọn thủ môn", () => {
    const match = arena([1, 2, 3, 4, 9], 9);
    match.active = 4;
    put(match, 9, 0, 0); put(match, 4, -4, 0); put(match, 0, -2, 3); put(match, 2, -6, 0); put(match, 3, -10, 0);
    tap(match, { pass: true });
    expect(match.active).toBe(2);
    tap(match, { pass: true });
    expect(match.active).toBe(4);
  });

  it("giữ nút từ lúc phòng ngự, có bóng rồi thả tay thì không sút", () => {
    const match = arena([4]);
    match.active = 4;
    put(match, 4, 0, 0);
    Object.assign(match.ball, { x: 3, z: 0, vx: -6 });
    run(match, 1.2, { shoot: true });
    expect(match.ball.owner).toBe(4);
    stepMatch(match, still);
    expect(match.ball.owner).toBe(4);
    expect(match.counts.kick).toBe(0);
  });

  it("mất bóng khi đang lấy đà thì huỷ cú sút", () => {
    const match = arena([4, 9], 4);
    put(match, 4, 0, 0); put(match, 9, 1.2, 0);
    run(match, 0.6, { shoot: true });
    expect(match.charge).toBeGreaterThan(0);
    for (let step = 0; step < 600 && match.ball.owner === 4; step++) {
      match.players[9]!.stun = 0;
      match.orders[9] = { x: 0, z: 0, sprint: false, act: "tackle" };
      stepMatch(match, { ...still, shoot: true });
    }
    expect(match.ball.owner).not.toBe(4);
    expect(match.charge).toBeNull();
    stepMatch(match, still);
    expect(match.counts.kick).toBe(0);
  });

  it("thủ môn nhặt được bóng bật ra đã hết đà", () => {
    const match = arena([5]);
    put(match, 5, 18.5, 0);
    Object.assign(match.ball, { x: 18, z: 0, judged: true, free: 1 });
    run(match, 1);
    expect(match.ball.owner).toBe(5);
  });
  it("thủ môn nhà vừa phát bóng thì người chơi không còn cầm thủ môn", () => {
    const match = arena([0, 1, 2, 3, 4], 0);
    run(match, 3.05);
    expect(match.ball.owner).toBeNull();
    expect(match.active).not.toBe(0);
  });
  it("giữ nút sút từ lúc chờ giao bóng thì vào trận là lấy đà", () => {
    const match = createMatch(rival, 1);
    run(match, 1.3, { shoot: true });
    expect(match.phase).toBe("play");
    expect(match.charge).toBeGreaterThan(0.2);
  });
  it("thủ môn giữ bóng tối đa 3 giây rồi phát lên", () => {
    const match = arena([0, 1, 2, 3, 4], 0);
    run(match, 2.9);
    expect(match.ball.owner).toBe(0);
    run(match, 0.2);
    expect(match.counts.kick).toBe(1);
  });
});

describe("đồng đội", () => {
  it("vẫn có người lên áp sát dù người chơi đang đứng gần bóng nhất", () => {
    const match = arena([1, 2, 3, 4], 9);
    match.active = 4;
    put(match, 9, 0, 0); put(match, 4, -3, 0); put(match, 1, -8, 0); put(match, 2, -9, -6); put(match, 3, -9, 6);
    run(match, 1.2);
    expect(Math.min(...[1, 2, 3].map((mate) => Math.hypot(match.players[mate]!.x - match.ball.x, match.players[mate]!.z - match.ball.z)))).toBeLessThan(2.5);
  });
});

describe("bàn thắng và hết trận", () => {
  const shootAt = (match: Match, z: number, y = 0.5) => Object.assign(match.ball, { x: 18, y, z, vx: 25, vy: 0, vz: 0, owner: null, lastTouch: 4 });

  it("bóng qua vạch giữa hai cột, dưới xà thì tính bàn", () => {
    const inside = arena([]);
    shootAt(inside, 2.3);
    run(inside, 0.2);
    expect(inside.score).toEqual([1, 0]);
    expect(inside.phase).toBe("goal");
    const wide = arena([]);
    shootAt(wide, 3);
    run(wide, 0.2);
    expect(wide.score).toEqual([0, 0]);
    const high = arena([]);
    shootAt(high, 0, 3);
    run(high, 0.15);
    expect(high.score).toEqual([0, 0]);
    expect(high.ball.vx).toBeLessThan(0);
  });

  it("sau bàn thắng, đội thủng lưới giao bóng và đèn tắt hết", () => {
    const match = arena([]);
    match.lights = [4, 0];
    shootAt(match, 0);
    run(match, 0.2);
    expect(match.lights).toEqual([0, 0]);
    const clock = match.timeLeft;
    run(match, 2);
    expect(match.phase).toBe("kickoff");
    expect(match.ball.owner).toBe(9);
    expect(match.timeLeft).toBe(clock);
  });

  it("hết giờ có tỉ số thì kết thúc, hoà thì đá bàn thắng vàng", () => {
    const won = arena([]);
    won.score = [2, 1];
    won.timeLeft = 0.05;
    run(won, 0.1);
    expect(won.phase).toBe("over");
    expect(winner(won)).toBe(0);

    const level = arena([]);
    level.timeLeft = 0.05;
    run(level, 1);
    expect(level.phase).toBe("play");
    expect(level.golden).toBeGreaterThan(0.8);
    expect(winner(level)).toBeNull();
    Object.assign(level.ball, { x: -18, y: 0.5, z: 0, vx: -25, owner: null });
    run(level, 0.2);
    expect(level.phase).toBe("over");
    expect(winner(level)).toBe(1);
  });
});

describe("đèn lồng trong trận", () => {
  it("cùng vị trí sút, năm đèn ghi nhiều bàn hơn hẳn không đèn", () => {
    const goals = (lights: number) => {
      let total = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const match = arena([4, 5], 4);
        match.rng = seed * 7919;
        match.lights = [lights, 0];
        put(match, 4, 10, 0); put(match, 5, 18.5, 0);
        run(match, 0.5, { shoot: true, z: 1 });
        run(match, 1.2);
        total += match.score[0];
      }
      return total;
    };
    const dark = goals(0), lit = goals(5);
    expect(lit).toBeGreaterThan(dark + 30);
  });
});

describe("điều khiển", () => {
  it("bấm và thả giữa hai khung hình vẫn được nhận đúng một lần", () => {
    const controls = createControls();
    controls.press("p1", "pass");
    controls.release("p1");
    expect(controls.read().pass).toBe(true);
    expect(controls.read().pass).toBe(false);
  });
  it("nhả rồi bấm lại giữa hai lần đọc vẫn là hai lần bấm", () => {
    const controls = createControls();
    controls.press("KeyJ", "pass");
    expect(controls.read().pass).toBe(true);
    controls.release("KeyJ");
    controls.press("KeyJ", "pass");
    expect([controls.read().pass, controls.read().pass, controls.read().pass]).toEqual([false, true, true]);
  });
  it("đang giữ mà bấm thêm bằng nguồn khác thì không bị coi là nhả", () => {
    const controls = createControls();
    controls.press("p1", "shoot");
    controls.read();
    controls.press("KeyK", "shoot");
    expect(controls.read().shoot).toBe(true);
  });
  it("hai nguồn cùng giữ một nút, thả một nguồn thì nút vẫn giữ", () => {
    const controls = createControls();
    controls.press("p1", "shoot");
    controls.press("KeyK", "shoot");
    controls.read();
    controls.release("p1");
    expect(controls.read().shoot).toBe(true);
    controls.release("KeyK");
    expect(controls.read().shoot).toBe(false);
  });
  it("clear đưa cần về giữa và thả mọi nút", () => {
    const controls = createControls();
    controls.stick(1, 0);
    controls.press("p1", "sprint");
    controls.press("p2", "pass");
    controls.clear();
    expect(controls.read()).toEqual(still);
  });
  it("đẩy chéo không nhanh hơn đẩy thẳng", () => {
    const controls = createControls();
    controls.stick(1, 1);
    const { x, z } = controls.read();
    expect(Math.hypot(x, z)).toBeCloseTo(1);
  });
});

describe("lưu tiến độ", () => {
  beforeEach(() => localStorage.clear());
  const fresh = { wins: [0, 0, 0], cupStage: 0, cups: 0 };

  it("đếm trận thắng giao hữu theo từng độ khó, thua thì không đổi", () => {
    const won = recordResult(readSave(), "friendly", 1, true);
    expect(won).toEqual({ save: { ...fresh, wins: [0, 1, 0] }, saved: true });
    expect(readSave()).toEqual(won.save);
    expect(recordResult(won.save, "friendly", 1, false).save).toEqual(won.save);
  });
  it("thắng trận cúp thì sang trận sau, thắng trận ba thì có cúp và bắt đầu lại", () => {
    let { save } = recordResult(readSave(), "cup", 0, true);
    expect(save.cupStage).toBe(1);
    ({ save } = recordResult(save, "cup", 1, true));
    ({ save } = recordResult(save, "cup", 2, true));
    expect(save).toMatchObject({ cupStage: 0, cups: 1 });
    expect(readSave()).toEqual(save);
  });
  it("thua trận cúp thì đá lại đúng trận đó", () => {
    const { save } = recordResult(readSave(), "cup", 0, true);
    expect(recordResult(save, "cup", 1, false).save.cupStage).toBe(1);
  });
  it.each(["{", "null", "[]", '{"wins":[-1,"a",1e99],"cupStage":9,"cups":-2}', '{"wins":7}'])("bản lưu hỏng %s trở về giá trị an toàn", (bad) => {
    localStorage.setItem(FOOTBALL_KEY, bad);
    expect(readSave()).toEqual(fresh);
  });
  it("trình duyệt chặn lưu thì vẫn giữ tiến độ trong lần chơi này", () => {
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    try {
      expect(recordResult(readSave(), "cup", 0, true)).toEqual({ save: { ...fresh, cupStage: 1 }, saved: false });
    } finally { blocked.mockRestore(); }
  });
});

describe("âm thanh", () => {
  const quiet: Heard = { counts: { kick: 0, bounce: 0, tackle: 0, save: 0, light: 0 }, score: [0, 0], phase: "play" };
  it("im lặng khi không có gì xảy ra", () => expect(cues(quiet, quiet)).toEqual([]));
  it.each(["kick", "bounce", "tackle", "save", "light"] as const)("%s phát đúng một tiếng", (name) => {
    expect(cues(quiet, { ...quiet, counts: { ...quiet.counts, [name]: 1 } })).toEqual([name]);
  });
  it("ghi bàn và thủng lưới khác tiếng", () => {
    expect(cues(quiet, { ...quiet, score: [1, 0], phase: "goal" })).toEqual(["goal"]);
    expect(cues(quiet, { ...quiet, score: [0, 1], phase: "goal" })).toEqual(["conceded"]);
  });
  it("thổi còi khi giao bóng và khi hết trận", () => {
    expect(cues({ ...quiet, phase: "kickoff" }, quiet)).toEqual(["whistle"]);
    expect(cues(quiet, { ...quiet, phase: "over" })).toEqual(["whistle"]);
  });
});
