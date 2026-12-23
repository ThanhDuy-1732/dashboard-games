import { describe, expect, it } from "vitest";
import { createMatch, passTarget, shot, stepMatch } from "../src/football/game.js";
import { HALF_LENGTH, HALF_WIDTH, RIVALS, STEP } from "../src/football/pitch.js";
import type { Input, Match } from "../src/football/pitch.js";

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
