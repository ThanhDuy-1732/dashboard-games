export const embeddedGames = {
  flight: { title: "Phiêu Lưu Đảo Đèn", path: "flightgame" },
  zephyr: { title: "Bưu Điện Trên Không", path: "zephyr" },
  spark: { title: "Võ Đài Bến Đèn", path: "spark" },
  gloam: { title: "Vịnh Câu Cá", path: "gloam" },
  glasswing: { title: "Bí Ẩn Nhà Kính", path: "glasswing" },
  kart: { title: "Đua Xe Thủy Triều", path: "kart" },
  attic: { title: "Tìm Đồ Vật", path: "attic" },
  wickwold: { title: "Người Thắp Đèn", path: "wickwold" },
  wick: { title: "Hành Trình Cứu Sao", path: "wick" },
};
export type EmbeddedGame = keyof typeof embeddedGames;
export const isEmbeddedGame = (page: string): page is EmbeddedGame => page in embeddedGames;
