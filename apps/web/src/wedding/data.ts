export type Op =
  | { kind: "scare" | "scareAll" | "shield" | "draw" | "energy" | "heal"; n: number }
  /** Bỏ cú rình đầu tiên của mèo được chọn. */
  | { kind: "hide" }
  /** Dời cú rình từ lá chuột sang lễ vật chưa bị rình, mỗi lễ vật một cú. */
  | { kind: "bait" };

export type CardDef = {
  name: string;
  cost: number;
  ops: Op[];
  /** Có trường này thì là lễ vật: mèo rình mà để lại thì mèo ăn no thêm ngần này. */
  gift?: { feed: number; all?: true };
  /** "Liều": phần thêm khi đánh lúc lá đang bị rình. */
  dare?: Op[];
  /** Dùng một lần mỗi chặng. */
  once?: true;
  /** Số lá này trong bộ đầu. */
  start?: number;
  /** Số lần thắng cần có để lá được mời. */
  unlock?: 1 | 2;
};

const op = (kind: Extract<Op, { n: number }>["kind"], n: number): Op => ({ kind, n });

export const CARDS: Record<CardId, CardDef> = {
  ken: { name: "Chuột Kèn", cost: 1, ops: [op("scare", 5)], start: 4 },
  long: { name: "Chuột Lọng", cost: 1, ops: [op("scare", 2), op("shield", 1)], start: 2 },
  trong: { name: "Chuột Trống", cost: 1, ops: [op("scareAll", 3)], start: 1 },
  co: { name: "Chuột Cờ", cost: 1, ops: [op("draw", 2)], start: 1 },
  cachep: { name: "Cá Chép", cost: 1, ops: [op("scare", 4)], gift: { feed: 14 }, start: 2 },
  phao: { name: "Chuột Pháo", cost: 2, ops: [op("scare", 15)], dare: [op("shield", 2)] },
  mo: { name: "Chuột Mõ", cost: 0, ops: [op("scare", 1)], dare: [op("scare", 2)] },
  khieng: { name: "Chuột Khiêng Kiệu", cost: 2, ops: [op("scare", 9), op("shield", 2)] },
  denlong: { name: "Chuột Đèn Lồng", cost: 0, ops: [{ kind: "hide" }] },
  bamoi: { name: "Bà Mối", cost: 0, ops: [{ kind: "bait" }, op("draw", 1)] },
  nhat: { name: "Chuột Nhắt", cost: 0, ops: [op("draw", 1)], dare: [op("energy", 1)] },
  cong: { name: "Chuột Cống", cost: 2, ops: [op("scare", 12), op("shield", 1)], dare: [op("scare", 8)] },
  mualan: { name: "Chuột Múa Lân", cost: 2, ops: [op("scareAll", 13), op("shield", 1)] },
  phure: { name: "Phù Rể", cost: 1, ops: [op("scare", 5)], dare: [op("scare", 4)] },
  phudau: { name: "Phù Dâu", cost: 1, ops: [op("shield", 2), op("draw", 1)] },
  thaydo: { name: "Thầy Đồ", cost: 0, ops: [op("draw", 2)] },
  gatrong: { name: "Gà Trống", cost: 1, ops: [op("scare", 6)], gift: { feed: 24 } },
  chimcau: { name: "Chim Câu", cost: 0, ops: [op("scare", 3)], gift: { feed: 10 } },
  banhchung: { name: "Bánh Chưng", cost: 1, ops: [op("shield", 1)], gift: { feed: 12 } },
  buongcau: { name: "Buồng Cau", cost: 1, ops: [op("draw", 2)], gift: { feed: 9 } },
  ruounep: { name: "Rượu Nếp", cost: 1, ops: [op("scareAll", 3)], gift: { feed: 9, all: true }, unlock: 1 },
  vosu: { name: "Võ Sư Chuột", cost: 3, ops: [op("scare", 26)], dare: [op("shield", 2)], unlock: 1 },
  tihon: { name: "Tí Hon", cost: 0, ops: [op("scare", 1)], dare: [op("draw", 1)], unlock: 2 },
  codau: { name: "Cô Dâu", cost: 2, ops: [op("scareAll", 14), op("shield", 1), op("heal", 1)], once: true, unlock: 2 },
};

export const CARD_IDS = [
  "ken", "long", "trong", "co", "cachep", "phao", "mo", "khieng", "denlong", "bamoi", "nhat", "cong", "mualan",
  "phure", "phudau", "thaydo", "gatrong", "chimcau", "banhchung", "buongcau", "ruounep", "vosu", "tihon", "codau",
] as const;
export type CardId = (typeof CARD_IDS)[number];

export const CAT_IDS = ["con", "muop", "khoang", "mun", "tamthe", "van", "gia"] as const;
export type CatId = (typeof CAT_IDS)[number];
export type CatDef = {
  name: string;
  fury: number;
  /** Số lá rình mỗi lượt. */
  aims: number;
  /** Số tim mất khi mèo vồ một lá chuột. */
  bite: number;
  picks: "random" | "gift" | "cheap" | "dear" | "mouse";
};

export const CATS: Record<CatId, CatDef> = {
  con: { name: "Mèo Con", fury: 20, aims: 1, bite: 1, picks: "random" },
  muop: { name: "Mèo Mướp", fury: 56, aims: 2, bite: 1, picks: "gift" },
  khoang: { name: "Mèo Khoang", fury: 52, aims: 2, bite: 1, picks: "cheap" },
  mun: { name: "Mèo Mun", fury: 80, aims: 2, bite: 1, picks: "dear" },
  tamthe: { name: "Mèo Tam Thể", fury: 96, aims: 3, bite: 1, picks: "random" },
  van: { name: "Mèo Vằn", fury: 78, aims: 2, bite: 2, picks: "mouse" },
  gia: { name: "Mèo Già", fury: 220, aims: 3, bite: 1, picks: "dear" },
};

/** Mỗi chặng gặp một trong các nhóm mèo. */
export const STOPS: CatId[][][] = [
  [["con"]],
  [["muop"], ["khoang"]],
  [["con", "khoang"], ["con", "muop"]],
  [["mun"], ["van"]],
  [["tamthe"], ["mun", "con"]],
  [["van", "muop"], ["tamthe", "khoang"]],
  [["gia"]],
];

export const DAYS = [
  { name: "Ngày lành", fury: 1, hearts: 5 },
  { name: "Ngày gió", fury: 1.08, hearts: 5 },
  { name: "Ngày bão", fury: 1.12, hearts: 4 },
];

export const HAND_SIZE = 5;
export const ENERGY = 3;
/** Từ lượt này của một chặng, cuối lượt mất 1 tim vì lỡ giờ lành. */
export const LATE_TURN = 9;

function opsText(ops: Op[], dare = false) {
  return ops.map((item) => {
    switch (item.kind) {
      case "scare": return dare ? `dọa thêm ${item.n}` : `dọa ${item.n}`;
      case "scareAll": return `dọa mọi mèo ${item.n}`;
      case "shield": return `che ${item.n}`;
      case "draw": return `rút ${item.n}`;
      case "energy": return `thêm ${item.n} sức`;
      case "heal": return `hồi ${item.n} tim`;
      case "hide": return "bỏ một cú rình của một mèo";
      case "bait": return "dời cú rình từ chuột sang lễ vật";
    }
  }).join(", ");
}

/** Chữ trên lá, ghép từ số liệu để không bao giờ lệch với luật. */
export function cardText(id: CardId): string {
  const { ops, dare, gift, once } = CARDS[id];
  const main = opsText(ops);
  return [
    `${main[0]!.toLocaleUpperCase("vi")}${main.slice(1)}.`,
    dare && `Liều: ${opsText(dare, true)}.`,
    gift && `Cống ${gift.feed}${gift.all ? " cho mọi mèo" : ""}.`,
    once && "Một lần mỗi chặng.",
  ].filter(Boolean).join(" ");
}
