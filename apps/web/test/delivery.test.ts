/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BLOCKS, PITCH, SHIFTS, carPose, createRun, distanceTo, keepOnStreet, result, stepRun, stopAt, target,
} from "../src/delivery/game.js";
import type { Input, Run, ShiftId, Side } from "../src/delivery/game.js";
import { cues } from "../src/delivery/sound.js";
import { DELIVERY_KEY, readBests, saveBest } from "../src/delivery/save.js";

const idle: Input = { steer: 0, brake: false, boost: false };

/** Người lái đơn giản: chạy theo tim đường tới giao lộ rồi rẽ vào phố có điểm đến. */
function drive(run: Run): Input {
  const stop = target(run);
  if (!stop) return idle;
  const { bike } = run;
  const near = (value: number) => Math.round(value / PITCH) * PITCH;
  const vertical = stop.side % 2 === 0; // điểm đến nằm trên phố chạy dọc z
  const road = near(vertical ? stop.x : stop.z);
  const [px, pz] = vertical ? [bike.x, bike.z] : [bike.z, bike.x];
  const goalAlong = vertical ? stop.z : stop.x;
  let ax: number;
  let az: number;
  if (Math.abs(px - road) < 5.5) {
    ax = Math.abs(goalAlong - pz) < 14 ? (vertical ? stop.x : stop.z) : road;
    az = pz + Math.sign(goalAlong - pz) * Math.min(7, Math.abs(goalAlong - pz));
  } else {
    const cross = Math.min(BLOCKS * PITCH, Math.max(0, near(pz)));
    if (Math.abs(pz - cross) < 5) { ax = px + Math.sign(road - px) * 7; az = cross; }
    else { ax = near(px); az = pz + Math.sign(cross - pz) * 7; }
  }
  const [tx, tz] = vertical ? [ax, az] : [az, ax];
  const angle = Math.atan2(tx - bike.x, tz - bike.z) - bike.heading;
  const error = Math.atan2(Math.sin(angle), Math.cos(angle));
  const close = distanceTo(run, stop) < 9;
  return { steer: -error * 2.5, brake: bike.speed > (close ? 4.5 : Math.abs(error) > 0.7 ? 6 : 99), boost: false };
}

describe("Giao Hàng Phố Đèn", () => {
  it.each([0, 1, 2] as ShiftId[])("ca %i giao kịp mà không cần tăng tốc", (shift) => {
    const left: number[] = [];
    for (let seed = 1; seed <= 40; seed++) {
      const run = createRun(shift, seed);
      while (run.status === "running") stepRun(run, drive(run));
      left.push(run.status === "won" ? run.timeLeft : -run.orders.length + run.delivered);
    }
    const won = left.filter((seconds) => seconds > 0).length;
    expect(won).toBeGreaterThanOrEqual(38);
  });

  it("chỉ nhận hàng khi đã giảm tốc", () => {
    const run = createRun(0, 1);
    const stop = target(run)!;
    Object.assign(run.bike, { x: stop.x, z: stop.z, speed: 11 });
    stepRun(run, idle);
    expect(run.carrying).toBe(false);
    run.bike.speed = 2;
    stepRun(run, { ...idle, brake: true });
    expect(run.carrying).toBe(true);
    expect(target(run)).toBe(run.orders[0]!.home);
  });

  it("đâm tường tính một lần va chạm và không xuyên vào nhà", () => {
    const run = createRun(0, 1);
    run.cars.length = 0;
    Object.assign(run.bike, { x: 0, z: PITCH / 2, heading: Math.PI / 2, travel: Math.PI / 2, speed: 11 });
    for (let step = 0; step < 45; step++) stepRun(run, idle);
    expect(run.hits).toBe(1);
    expect(run.bike.x).toBeLessThan(7);
    expect(run.status).toBe("running");
  });

  it("đối đầu với ô tô thì tự lách qua, không kẹt", () => {
    const run = createRun(0, 1);
    run.cars.splice(1);
    Object.assign(run.cars[0]!, { block: 5, s: 15 });
    const car = carPose(run.cars[0]!);
    Object.assign(run.bike, { x: car.x, z: car.z + 6, heading: Math.PI, travel: Math.PI, speed: 11 });
    for (let step = 0; step < 240; step++) stepRun(run, idle);
    expect(run.hits).toBe(1);
    expect(run.bike.z).toBeLessThan(car.z - 5);
  });

  it("mọi điểm dừng và làn xe đều nằm trên đường", () => {
    for (let block = 0; block < BLOCKS * BLOCKS; block++) {
      for (const side of [0, 1, 2, 3] as Side[]) {
        const { x, z } = stopAt(block, side);
        expect(keepOnStreet(x, z, 1)).toEqual({ x, z });
      }
      for (let s = 0; s < 124; s += 3.1) {
        const { x, z } = carPose({ block, s });
        expect(keepOnStreet(x, z, 1)).toEqual({ x, z });
      }
    }
  });

  it("hết giờ thì thua và không có sao", () => {
    const run = createRun(0, 1);
    for (let step = 0; step < SHIFTS[0].seconds * 60 + 5; step++) stepRun(run, { ...idle, brake: true });
    expect(run.status).toBe("lost");
    expect(result(run)).toMatchObject({ stars: 0, score: 0 });
  });
});

describe("lưu kỷ lục giao hàng", () => {
  beforeEach(() => localStorage.clear());

  it("bỏ qua dữ liệu hỏng", () => {
    for (const bad of ["{", "null", '{"a":1}', '[{"score":-4,"stars":9},null]']) {
      localStorage.setItem(DELIVERY_KEY, bad);
      expect(readBests()).toEqual(SHIFTS.map(() => ({ score: 0, stars: 0 })));
    }
  });

  it("giữ điểm và sao cao nhất", () => {
    const first = saveBest(readBests(), 1, 400, 2).bests;
    saveBest(first, 1, 300, 3);
    expect(readBests()[1]).toEqual({ score: 400, stars: 3 });
  });

  it("báo khi không lưu được", () => {
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Quota"); });
    expect(saveBest(readBests(), 0, 100, 1)).toMatchObject({ saved: false, bests: [{ score: 100, stars: 1 }, {}, {}] });
    set.mockRestore();
  });
});

describe("âm thanh", () => {
  const heard = { carrying: false, delivered: 0, hits: 0, timeLeft: 60, status: "running" } as const;
  it("phát đúng tiếng cho từng việc", () => {
    expect(cues(heard, { ...heard, timeLeft: 59 })).toEqual([]);
    expect(cues(heard, { ...heard, carrying: true })).toEqual(["pickup"]);
    expect(cues({ ...heard, carrying: true }, { ...heard, delivered: 1, hits: 1 })).toEqual(["hit", "deliver"]);
    expect(cues({ ...heard, timeLeft: 11.01 }, { ...heard, timeLeft: 10.99 })).toEqual([]);
    expect(cues({ ...heard, timeLeft: 9.01 }, { ...heard, timeLeft: 8.99 })).toEqual(["tick"]);
    expect(cues({ ...heard, carrying: true }, { ...heard, delivered: 3, status: "won" })).toEqual(["won"]);
    expect(cues({ ...heard, timeLeft: 0.01 }, { ...heard, timeLeft: 0, status: "lost" })).toEqual(["lost"]);
  });
});
