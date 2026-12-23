import { describe, expect, it } from "vitest";
import { createMatch, stepMatch, winner } from "../src/football/game.js";
import { CUP, FRIENDLY, GOAL_HALF, HALF_LENGTH, HALF_WIDTH, RIVALS, STEP } from "../src/football/pitch.js";
import type { Match, Rival } from "../src/football/pitch.js";

const still = { x: 0, z: 0, sprint: false, pass: false, shoot: false };

// Mỗi bài mô phỏng hàng chục trận nên cần thời hạn rộng hơn mặc định khi máy bận.
describe("máy đá", { timeout: 30_000 }, () => {
  const seeds = Array.from({ length: 40 }, (_, index) => index + 1);
  function play(rival: Rival, seed: number, watch?: (match: Match) => void) {
    const match = createMatch(rival, seed);
    for (let step = 0; step < 60 * 600 && match.phase !== "over"; step++) {
      stepMatch(match, null);
      watch?.(match);
    }
    return match;
  }
  const byRival = new Map<Rival, Match[]>();
  const season = (rival: Rival) => {
    if (!byRival.has(rival)) byRival.set(rival, seeds.map((seed) => play(rival, seed)));
    return byRival.get(rival)!;
  };
  const wins = (rival: Rival) => season(rival).filter((match) => winner(match) === 0).length;

  it("có ba độ khó và ba đối thủ cúp", () => {
    expect(FRIENDLY.map(({ id }) => id)).toEqual(["de", "vua", "kho"]);
    expect(CUP.map(({ id }) => id)).toEqual(["xom-chai", "pho-co", "ben-xe"]);
  });

  it.each(RIVALS)("$name: 40 trận đều kết thúc với số bàn hợp lý", (rival) => {
    const matches = season(rival);
    expect(matches.every(({ phase }) => phase === "over")).toBe(true);
    const goals = matches.reduce((sum, { score }) => sum + score[0] + score[1], 0) / matches.length;
    expect(goals).toBeGreaterThan(1.5);
    expect(goals).toBeLessThan(8);
  });

  it("đội nhà thắng ít dần từ Dễ, Vừa tới Khó, và Khó vẫn thắng được", () => {
    const [easy, medium, hard] = FRIENDLY.map(wins) as [number, number, number];
    expect(easy).toBeGreaterThan(medium);
    expect(medium).toBeGreaterThan(hard);
    expect(hard).toBeGreaterThan(0);
  });

  it("cùng seed cho cùng kết quả", () => {
    expect(play(FRIENDLY[1], 7)).toEqual(play(FRIENDLY[1], 7));
  });

  it("mọi vị trí hữu hạn, trong sân hoặc trong lưới, và bóng tự do không nằm yên", () => {
    for (const rival of RIVALS) {
      let loose = 0;
      play(rival, 11, ({ ball, players, phase }) => {
        const inNet = phase !== "play" && Math.abs(ball.z) <= GOAL_HALF;
        if (!(Math.abs(ball.x) <= HALF_LENGTH + (inNet ? 1.5 : 0) && Math.abs(ball.z) <= HALF_WIDTH && ball.y >= 0)) throw new Error(`bóng ra ngoài: ${JSON.stringify(ball)}`);
        if (players.some(({ x, z }) => !(Math.abs(x) <= HALF_LENGTH && Math.abs(z) <= HALF_WIDTH))) throw new Error("cầu thủ ra ngoài");
        loose = phase === "play" && ball.owner === null ? loose + STEP : 0;
        if (loose > 5) throw new Error("bóng bị bỏ quên");
      });
    }
  });

  it.each([[20, 12], [20, -12], [-20, 12], [-20, -12]])("bóng ở góc (%f, %f) được nhặt trong 5 giây", (x, z) => {
    const match = createMatch(FRIENDLY[1], 3);
    match.phase = "play";
    Object.assign(match.ball, { x, z, owner: null, free: 1 });
    for (let step = 0; step < 300 && match.ball.owner === null; step++) stepMatch(match, null);
    expect(match.ball.owner).not.toBeNull();
  });

  it("hai cầu thủ đứng trùng chỗ không làm hỏng vị trí", () => {
    const match = createMatch(FRIENDLY[2], 1);
    match.phase = "play";
    match.players.forEach((player) => Object.assign(player, { x: 0, z: 0 }));
    for (let step = 0; step < 120; step++) stepMatch(match, null);
    expect(match.players.every(({ x, z }) => Number.isFinite(x) && Number.isFinite(z))).toBe(true);
  });

  it("đồng đội vẫn chơi khi người chơi buông tay", () => {
    const match = createMatch(FRIENDLY[0], 5);
    for (let step = 0; step < 60 * 600 && match.phase !== "over"; step++) stepMatch(match, still);
    expect(match.phase).toBe("over");
  });

  it("chỉ chờ bóng rồi sút xa hết lực thì không thắng nổi Đội Khó", () => {
    let won = 0;
    for (const seed of seeds) {
      const match = createMatch(FRIENDLY[2], seed);
      let held = 0;
      for (let step = 0; step < 60 * 600 && match.phase !== "over"; step++) {
        held = match.ball.owner === match.active && held < 50 ? held + 1 : 0;
        stepMatch(match, { ...still, x: held ? 1 : 0, shoot: held > 0 });
      }
      if (winner(match) === 0) won++;
    }
    expect(won / seeds.length).toBeLessThan(0.4);
  });

  it("Bến Xe áp sát cao hơn Xóm Chài", () => {
    const height = (rival: Rival) => {
      let total = 0, count = 0;
      for (const seed of [1, 2, 3, 4, 5]) play(rival, seed, ({ ball, phase, players }) => {
        if (phase !== "play" || ball.owner === null || ball.owner >= 5) return;
        for (let index = 6; index < 10; index++) { total += players[index]!.x; count++; }
      });
      return total / count;
    };
    expect(height(CUP[2])).toBeLessThan(height(CUP[0]) - 2);
  });
});
