/** Luật chơi Giao Hàng Phố Đèn. Đơn vị: mét, giây. Hướng 0 nhìn về +z. */
export const STEP = 1 / 60;
export const BLOCKS = 4;
export const PITCH = 36;
export const ROAD_HALF = 5;
/** Từ tim đường tới mặt nhà, gồm cả vỉa hè. */
export const WALL = 7;
const LANE = 2.5;
const LOOP_SIDE = PITCH - LANE * 2;
const BIKE_RADIUS = 0.65;
const CRUISE = 11;
const BOOST = 16;
export const STOP_RADIUS = 4.5;
const STOP_SPEED = 5;

export type Side = 0 | 1 | 2 | 3; // đông, nam (+z), tây, bắc
export interface Stop { block: number; side: Side; x: number; z: number }
export interface Shop extends Stop { name: string; item: string }
export interface Order { shop: Shop; home: Stop }
export interface Car { block: number; s: number; speed: number; color: number }
export interface Input { steer: number; brake: boolean; boost: boolean }
export interface Pose { x: number; z: number; heading: number }

export const SHIFTS = [
  { title: "Chiều vàng", note: "Đường thoáng, làm quen tay lái.", orders: 3, seconds: 130, cars: 7, grip: 14 },
  { title: "Giờ tan tầm", note: "Xe đông hơn, nhớ nhìn đường.", orders: 4, seconds: 150, cars: 13, grip: 14 },
  { title: "Đêm mưa", note: "Đường trơn, vào cua sớm một chút.", orders: 5, seconds: 185, cars: 11, grip: 3.6 },
] as const;
export type ShiftId = 0 | 1 | 2;

/** Hai khu không có nhà: ao sen và sân đình. */
export const POND = 6;
export const TEMPLE = 9;

export function blockRect(block: number) {
  const x = (block % BLOCKS) * PITCH;
  const z = Math.floor(block / BLOCKS) * PITCH;
  return { x0: x + WALL, x1: x + PITCH - WALL, z0: z + WALL, z1: z + PITCH - WALL };
}

export function stopAt(block: number, side: Side): Stop {
  const cx = (block % BLOCKS) * PITCH + PITCH / 2;
  const cz = Math.floor(block / BLOCKS) * PITCH + PITCH / 2;
  const reach = PITCH / 2 - 3.6;
  return {
    block, side,
    x: cx + (side === 0 ? reach : side === 2 ? -reach : 0),
    z: cz + (side === 1 ? reach : side === 3 ? -reach : 0),
  };
}

export const SHOPS: readonly Shop[] = [
  { ...stopAt(5, 3), name: "Phở Bà Sáu", item: "phở" },
  { ...stopAt(3, 2), name: "Bánh Mì Góc Phố", item: "bánh mì" },
  { ...stopAt(12, 0), name: "Trà Sen", item: "trà sen" },
  { ...stopAt(10, 1), name: "Tiệm Hoa", item: "hoa" },
];

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Vị trí xe trên vòng chạy quanh một khu nhà; khu nhà luôn ở bên phải xe. */
export function carPose({ block, s }: Pick<Car, "block" | "s">): Pose {
  const x0 = (block % BLOCKS) * PITCH + LANE;
  const z0 = Math.floor(block / BLOCKS) * PITCH + LANE;
  const edge = Math.floor(s / LOOP_SIDE) % 4;
  const along = s % LOOP_SIDE;
  if (edge === 0) return { x: x0 + LOOP_SIDE, z: z0 + along, heading: 0 };
  if (edge === 1) return { x: x0 + LOOP_SIDE - along, z: z0 + LOOP_SIDE, heading: -Math.PI / 2 };
  if (edge === 2) return { x: x0, z: z0 + LOOP_SIDE - along, heading: Math.PI };
  return { x: x0 + along, z: z0, heading: Math.PI / 2 };
}

/** Đẩy một hình tròn ra khỏi nhà và mép bản đồ. */
export function keepOnStreet(x: number, z: number, radius: number) {
  const low = -WALL + radius;
  const high = BLOCKS * PITCH + WALL - radius;
  let nx = Math.min(high, Math.max(low, x));
  let nz = Math.min(high, Math.max(low, z));
  const column = Math.floor(nx / PITCH);
  const row = Math.floor(nz / PITCH);
  if (column >= 0 && column < BLOCKS && row >= 0 && row < BLOCKS) {
    const rect = blockRect(row * BLOCKS + column);
    const west = nx - (rect.x0 - radius);
    const east = rect.x1 + radius - nx;
    const north = nz - (rect.z0 - radius);
    const south = rect.z1 + radius - nz;
    const least = Math.min(west, east, north, south);
    if (least > 0) {
      if (least === west) nx -= west;
      else if (least === east) nx += east;
      else if (least === north) nz -= north;
      else nz += south;
    }
  }
  return { x: nx, z: nz };
}

export function createRun(shift: ShiftId, seed: number) {
  const random = seeded(seed);
  const { orders: count, cars: carCount, seconds } = SHIFTS[shift];
  const orders: Order[] = [];
  const used = new Set<number>([POND, TEMPLE]);
  for (let index = 0; index < count; index++) {
    const shop = SHOPS[(index + Math.floor(seed)) % SHOPS.length]!;
    let home: Stop;
    do home = stopAt(Math.floor(random() * BLOCKS * BLOCKS), Math.floor(random() * 4) as Side);
    while (used.has(home.block) || Math.abs(home.x - shop.x) + Math.abs(home.z - shop.z) < PITCH * 1.5);
    used.add(home.block);
    orders.push({ shop, home });
  }
  // Mỗi vòng chỉ có một xe nên các xe không bao giờ đè lên nhau.
  const loops = Array.from({ length: BLOCKS * BLOCKS }, (_, block) => block);
  for (let index = loops.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [loops[index], loops[other]] = [loops[other]!, loops[index]!];
  }
  const cars: Car[] = loops.slice(0, carCount).map((block, color) => ({
    block, color, s: random() * LOOP_SIDE * 4, speed: 5 + random() * 2.5,
  }));
  return {
    shift, orders, cars,
    status: "running" as "running" | "won" | "lost",
    timeLeft: seconds as number,
    delivered: 0,
    carrying: false,
    hits: 0,
    hitCooldown: 0,
    bike: { x: PITCH * 2 + LANE - 5, z: PITCH * 1.5, heading: 0, travel: 0, speed: 0, lean: 0 },
  };
}
export type Run = ReturnType<typeof createRun>;

export function target(run: Run): Stop | undefined {
  const order = run.orders[run.delivered];
  return order && (run.carrying ? order.home : order.shop);
}

export function distanceTo(run: Run, stop: Stop) {
  return Math.hypot(stop.x - run.bike.x, stop.z - run.bike.z);
}

const toward = (value: number, goal: number, step: number) =>
  value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

function bump(run: Run, impact: number) {
  if (impact < 4 || run.hitCooldown > 0) return;
  run.hits++;
  run.hitCooldown = 1.2;
}

/** Tiến mô phỏng một bước; thay đổi trực tiếp `run`. */
export function stepRun(run: Run, input: Input): void {
  if (run.status !== "running") return;
  const { bike } = run;
  run.hitCooldown = Math.max(0, run.hitCooldown - STEP);

  // Xe tự chạy; giữ phanh khi đã dừng thì lùi chậm.
  const goal = input.brake ? -3 : input.boost ? BOOST : CRUISE;
  const rate = input.brake ? (bike.speed > 0 ? 24 : 5) : bike.speed > goal ? 8 : 10;
  bike.speed = toward(bike.speed, input.brake && bike.speed > 0 ? 0 : goal, rate * STEP);
  const steer = Math.max(-1, Math.min(1, input.steer));
  bike.lean = toward(bike.lean, steer, 7 * STEP);
  const turning = Math.min(1, Math.max(0.4, Math.abs(bike.speed) / 6)) * (bike.speed < 0 ? -1 : 1);
  bike.heading = wrap(bike.heading - bike.lean * 2.2 * turning * STEP);
  bike.travel = wrap(bike.travel + wrap(bike.heading - bike.travel) * Math.min(1, SHIFTS[run.shift].grip * STEP));

  const vx = Math.sin(bike.travel) * bike.speed;
  const vz = Math.cos(bike.travel) * bike.speed;
  const x = bike.x + vx * STEP;
  const z = bike.z + vz * STEP;
  const free = keepOnStreet(x, z, BIKE_RADIUS);
  if (free.x !== x || free.z !== z) {
    const impact = (free.x !== x ? Math.abs(vx) : 0) + (free.z !== z ? Math.abs(vz) : 0);
    bump(run, impact);
    // Quệt nhẹ thì trượt dọc tường, đâm thẳng thì khựng lại.
    bike.speed = Math.sign(bike.speed) * Math.max(0, Math.abs(bike.speed) - impact * (impact > 4 ? 0.8 : 0.1));
  }
  bike.x = free.x;
  bike.z = free.z;

  for (const car of run.cars) {
    const pose = carPose(car);
    const fx = Math.sin(pose.heading);
    const fz = Math.cos(pose.heading);
    const dx = bike.x - pose.x;
    const dz = bike.z - pose.z;
    const ahead = dx * fx + dz * fz;
    const across = dx * fz - dz * fx;
    // Xe nhường khi người giao hàng ở ngay phía trước.
    const blocked = ahead > 0 && ahead < 8 && Math.abs(across) < 2;
    if (!blocked) car.s = (car.s + car.speed * STEP) % (LOOP_SIDE * 4);
    const deep = 2.2 + BIKE_RADIUS - Math.abs(ahead);
    const wide = 1 + BIKE_RADIUS - Math.abs(across);
    if (deep <= 0 || wide <= 0) continue;
    bump(run, Math.abs(bike.speed) + 1);
    const pushAhead = deep < wide ? Math.sign(ahead || 1) * deep : 0;
    // Chạm mũi hoặc đuôi xe thì lách dần sang bên để hai xe không chặn nhau mãi.
    const pushAcross = Math.sign(across || 1) * (deep < wide ? 2.5 * STEP : wide);
    const out = keepOnStreet(
      bike.x + fx * pushAhead + fz * pushAcross,
      bike.z + fz * pushAhead - fx * pushAcross,
      BIKE_RADIUS,
    );
    bike.x = out.x;
    bike.z = out.z;
    bike.speed *= 0.9;
  }

  const stop = target(run);
  if (stop && Math.abs(bike.speed) <= STOP_SPEED && distanceTo(run, stop) <= STOP_RADIUS) {
    if (run.carrying) run.delivered++;
    run.carrying = !run.carrying;
    if (run.delivered === run.orders.length) {
      run.status = "won";
      return;
    }
  }
  run.timeLeft = Math.max(0, run.timeLeft - STEP);
  if (run.timeLeft === 0) run.status = "lost";
}

export const FAST_SECONDS = 50;
export const CAREFUL_HITS = 2;

export function result(run: Run) {
  const won = run.status === "won";
  const score = Math.max(0, run.delivered * 100 + (won ? Math.floor(run.timeLeft) * 10 : 0) - run.hits * 30);
  const fast = won && run.timeLeft >= FAST_SECONDS;
  const careful = won && run.hits <= CAREFUL_HITS;
  return { score, fast, careful, stars: won ? 1 + Number(fast) + Number(careful) : 0 };
}
