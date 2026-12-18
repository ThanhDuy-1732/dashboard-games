export const puzzleGames = {
  shadow: {
    title: "Rạp Bóng Giấy",
    genre: "Giải đố không gian",
    description: "Xếp khối để khớp hai hình bóng cùng lúc.",
    levels: ["Tấm màn đầu", "Hai góc chiếu", "Sân khấu cuối"],
  },
  fold: {
    title: "Bưu Thiếp Gấp",
    genre: "Gấp giấy",
    description: "Gấp các mép giấy theo thứ tự để tạo hình đèn lồng.",
    levels: ["Đèn lồng Hội An", "Đèn lồng đêm hội", "Đèn lồng đêm rằm"],
  },
  tape: {
    title: "Tiệm Băng Tua Ngược",
    genre: "Giải đố thời gian",
    description: "Ghi đường đi rồi nhờ bản ghi giữ cửa cho bạn.",
    levels: ["Cuộn băng đầu", "Phòng rẽ góc", "Hai công tắc"],
  },
} as const;

export type PuzzleGameId = keyof typeof puzzleGames;
export const puzzleGameIds = Object.keys(puzzleGames) as PuzzleGameId[];

export function isPuzzleGame(page: string): page is PuzzleGameId {
  return puzzleGameIds.some((game) => game === page);
}
