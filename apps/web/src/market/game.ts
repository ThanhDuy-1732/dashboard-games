export const stops = {
  dock: { name: "Bến xuất phát", x: 128, y: 265 },
  tea: { name: "Quán Trà", x: 450, y: 111 },
  house: { name: "Nhà Bà Sáu", x: 624, y: 292 },
  garden: { name: "Vườn Dừa", x: 327, y: 423 },
  bakery: { name: "Bến Bánh", x: 516, y: 414 },
  fish: { name: "Bến Cá", x: 174, y: 118 },
  salt: { name: "Bến Muối", x: 689, y: 192 },
  pottery: { name: "Bến Gốm", x: 90, y: 351 },
  leaves: { name: "Bến Lá", x: 316, y: 60 },
} as const;

export type Stop = keyof typeof stops;
export type Destination = Exclude<Stop, "dock">;

export const orders = {
  tea: { name: "Lồng tre", icon: "🧺", tall: true },
  house: { name: "Bó sen", icon: "🪷", tall: false },
  garden: { name: "Giỏ trái cây", icon: "🍊", tall: false },
  bakery: { name: "Rổ bánh", icon: "🥮", tall: false },
  fish: { name: "Giỏ cá", icon: "🐟", tall: false },
  salt: { name: "Bao muối", icon: "🧂", tall: false },
  pottery: { name: "Vò gốm", icon: "🏺", tall: false },
  leaves: { name: "Bó lá", icon: "🍃", tall: false },
} satisfies Record<Destination, { name: string; icon: string; tall: boolean }>;

type Route = {
  from: Stop;
  to: Stop;
  kind: "bridge" | "shoal" | "canal" | "current";
  curve: readonly [number, number, number, number];
};

const sharedRoutes: readonly Route[] = [
  { from: "dock", to: "tea", kind: "bridge", curve: [218, 196, 290, 158] },
  { from: "dock", to: "house", kind: "shoal", curve: [255, 292, 440, 274] },
  { from: "dock", to: "garden", kind: "canal", curve: [145, 388, 232, 452] },
  { from: "house", to: "tea", kind: "canal", curve: [647, 174, 564, 103] },
];

const currentRoute = {
  from: "garden", to: "bakery", kind: "current", curve: [382, 426, 477, 424],
} as const satisfies Route;
const bakeryToHouse: Route = { from: "bakery", to: "house", kind: "canal", curve: [563, 397, 611, 359] };
const outerRoutes: readonly Route[] = [
  ...sharedRoutes,
  { ...currentRoute, kind: "canal" },
  bakeryToHouse,
];
const outerOrders: readonly Destination[] = ["tea", "house", "garden", "bakery"];
const currentRoutes = [...sharedRoutes, currentRoute, bakeryToHouse];
const fishOrders: readonly Destination[] = ["fish", ...outerOrders];
const fishRoutes: readonly Route[] = [
  ...currentRoutes,
  { from: "dock", to: "fish", kind: "canal", curve: [114, 207, 131, 148] },
  { from: "fish", to: "tea", kind: "canal", curve: [258, 94, 348, 90] },
];
const fishDeadline = { order: "fish", beforeTurn: 2 } as const;
const saltOrders: readonly Destination[] = ["fish", "salt", ...outerOrders];
const saltRoutes: readonly Route[] = [
  ...fishRoutes,
  { from: "tea", to: "salt", kind: "canal", curve: [558, 103, 634, 126] },
  { from: "salt", to: "house", kind: "canal", curve: [715, 231, 671, 275] },
];
const saltWindow = { order: "salt", phase: "Đang rút" } as const;
const potterySpecialOrders = ["fish", "salt", "pottery"] as const;
const potteryRoutes: readonly Route[] = [
  ...saltRoutes,
  { from: "dock", to: "pottery", kind: "canal", curve: [91, 284, 87, 324] },
  { from: "pottery", to: "garden", kind: "canal", curve: [145, 405, 220, 455] },
];
const potteryWindows = [saltWindow, { order: "pottery", phase: "Đỉnh triều" }] as const;

export type LevelId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
type Level = {
  title: string;
  capacity: number;
  best: number;
  orders: readonly Destination[];
  routes: readonly Route[];
  turnLimit?: number;
  deadline?: { order: Destination; beforeTurn: number };
  timedOrders?: readonly { order: Destination; phase: (typeof tidalCycle)[number]["name"] }[];
};

export const levels: Record<LevelId, Level> = {
  1: {
    title: "Nước bắt đầu lên",
    capacity: 1,
    best: 5,
    orders: ["tea", "house", "garden"],
    routes: [
      ...sharedRoutes,
      { from: "garden", to: "house", kind: "canal", curve: [470, 414, 559, 388] },
    ],
  },
  2: {
    title: "Hai đơn một ghe",
    capacity: 2,
    best: 5,
    orders: outerOrders,
    routes: outerRoutes,
  },
  3: {
    title: "Nước rút, về bến",
    capacity: 2,
    best: 7,
    orders: outerOrders,
    routes: outerRoutes,
  },
  4: {
    title: "Canh con nước",
    capacity: 2,
    best: 8,
    orders: outerOrders,
    routes: outerRoutes,
  },
  5: {
    title: "Về bến đúng lượt",
    capacity: 2,
    best: 8,
    turnLimit: 9,
    orders: outerOrders,
    routes: outerRoutes,
  },
  6: {
    title: "Rạch đổi dòng",
    capacity: 2,
    best: 7,
    turnLimit: 8,
    orders: outerOrders,
    routes: currentRoutes,
  },
  7: {
    title: "Giao cá trước triều rút",
    capacity: 2,
    best: 9,
    turnLimit: 10,
    orders: fishOrders,
    deadline: fishDeadline,
    routes: fishRoutes,
  },
  8: {
    title: "Canh triều giao muối",
    capacity: 2,
    best: 12,
    turnLimit: 13,
    orders: saltOrders,
    deadline: fishDeadline,
    timedOrders: [saltWindow],
    routes: saltRoutes,
  },
  9: {
    title: "Giao gốm ở đỉnh triều",
    capacity: 2,
    best: 14,
    turnLimit: 15,
    orders: [...potterySpecialOrders, ...outerOrders],
    deadline: fishDeadline,
    timedOrders: potteryWindows,
    routes: potteryRoutes,
  },
  10: {
    title: "Giao lá lúc nước thấp",
    capacity: 2,
    best: 18,
    turnLimit: 19,
    orders: [...potterySpecialOrders, "leaves", ...outerOrders],
    deadline: fishDeadline,
    timedOrders: [...potteryWindows, { order: "leaves", phase: "Thấp" }],
    routes: [
      ...potteryRoutes,
      { from: "fish", to: "leaves", kind: "canal", curve: [211, 80, 272, 61] },
      { from: "leaves", to: "tea", kind: "canal", curve: [358, 57, 410, 89] },
    ],
  },
};

export type Voyage = {
  at: Stop;
  cargo: Destination[];
  delivered: Destination[];
  strokes: number;
  waits: number;
};

export const initialVoyage: Voyage = { at: "dock", cargo: [], delivered: [], strokes: 0, waits: 0 };

export const tidePhases = [
  { depth: 0, name: "Thấp" },
  { depth: 1, name: "Đang lên" },
  { depth: 2, name: "Đỉnh triều" },
  { depth: 1, name: "Đang rút" },
  { depth: 0, name: "Đã rút" },
] as const;
export const peakDepth = Math.max(...tidePhases.map(phase => phase.depth));
export const tidalCycle = [tidePhases[1], tidePhases[2], tidePhases[3], tidePhases[0]] as const;

export function turnsTaken(voyage: Voyage) {
  return voyage.strokes + voyage.waits;
}

export function tidePhaseIndex(turns: number, level: LevelId) {
  const startPhase = level === 6 ? 1 : level === 5 ? 2 : 0;
  return (turns + startPhase) % tidalCycle.length;
}

export function currentDirection(voyage: Voyage, level: LevelId) {
  const towardBakery = tidePhaseIndex(turnsTaken(voyage), level) < 2;
  return towardBakery
    ? { from: currentRoute.from, to: currentRoute.to }
    : { from: currentRoute.to, to: currentRoute.from };
}

export function tideDepth(voyage: Voyage, level: LevelId) {
  const deliveries = voyage.delivered.length;
  if (level >= 4) return tidalCycle[tidePhaseIndex(turnsTaken(voyage), level)]?.depth ?? 1;
  return level === 3 ? (tidePhases[deliveries] ?? tidePhases[4]).depth : deliveries;
}

export function deliveryBlock(order: Destination, voyage: Voyage, level: LevelId) {
  const window = levels[level].timedOrders?.find(item => item.order === order);
  if (window && tidalCycle[tidePhaseIndex(turnsTaken(voyage), level)]?.name !== window.phase) {
    return {
      phase: window.phase,
      message: `${orders[order].name} chỉ giao được ở pha ${window.phase}. Bạn có thể chờ ngay tại ${stops[order].name}.`,
    };
  }
}

export function routeBlock(route: Route, voyage: Voyage, level: LevelId) {
  if (route.kind === "current") {
    const { from, to } = currentDirection(voyage, level);
    if (voyage.at === to) {
      return `Rạch chỉ đi từ ${stops[from].name} đến ${stops[to].name}. Chờ dòng đổi hướng hoặc đi đường vòng.`;
    }
  }
  const tide = tideDepth(voyage, level);
  if (route.kind === "shoal") {
    if (level >= 4 && tide === 0) return "Sân đang cạn. Chờ nước lên hoặc chèo đường vòng.";
    if (tide === 0 && voyage.delivered.length > 0) return "Nước đã rút. Sân cạn trở lại, hãy chèo đường vòng.";
    if (tide === 0) return "Sân còn cạn. Lối này mở sau chuyến giao đầu tiên.";
    if (level !== 1 && tide === 1 && voyage.cargo.length > 1) {
      if (level >= 4) return "Ghe chở hai đơn chỉ qua sân ở đỉnh triều. Chờ hoặc chọn đường vòng.";
      return voyage.delivered.length > 2
        ? "Nước đang rút. Ghe chỉ qua sân được khi chở tối đa một đơn."
        : "Sân mới ngập. Ghe chỉ qua được khi chở tối đa một đơn.";
    }
  }
  if (route.kind === "bridge" && tide > 0 && voyage.cargo.some(id => orders[id].tall)) {
    if (level >= 4) return "Lồng tre quá cao để qua cầu. Chờ nước thấp hoặc chèo đường vòng.";
    return "Nước đã lên. Lồng tre quá cao để qua cầu, hãy chèo đường vòng.";
  }
}

export function routeTo(from: Stop, to: Stop, level: LevelId) {
  return levels[level].routes.find(route =>
    (route.from === from && route.to === to) || (route.to === from && route.from === to),
  );
}
