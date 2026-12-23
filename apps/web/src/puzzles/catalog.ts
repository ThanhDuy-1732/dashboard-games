export const puzzleGames = {
  shadow: {
    title: "Rạp Bóng Giấy",
    genre: "Giải đố không gian",
    description: "Xếp khối để khớp các hình bóng cùng lúc.",
    levels: ["Tấm màn đầu", "Hai góc chiếu", "Sân khấu cuối", "Bậc thang", "Cánh cửa lớn", "Cầu ánh sáng", "Tháp bốn tầng", "Vũ điệu ba bóng", "Mê cung ánh sáng", "Đêm diễn lớn"],
  },
  fold: {
    title: "Bưu Thiếp Gấp",
    genre: "Gấp giấy",
    description: "Gấp các mép giấy theo thứ tự để tạo bưu thiếp Việt Nam.",
    levels: ["Đèn lồng Hội An", "Đèn lồng đêm hội", "Đèn lồng đêm rằm", "Nón lá quê hương", "Hoa sen Tây Hồ", "Cầu Tràng Tiền", "Bánh chưng ngày Tết", "Chợ nổi miền Tây", "Trống đồng Đông Sơn", "Phong cảnh Hạ Long"],
  },
  tape: {
    title: "Tiệm Băng Tua Ngược",
    genre: "Giải đố thời gian",
    description: "Ghi đường đi rồi nhờ bản ghi giữ cửa cho bạn.",
    levels: ["Cuộn băng đầu", "Phòng rẽ góc", "Hai công tắc", "Lối vòng xuống kho", "Cửa hai nhánh", "Hành lang gấp khúc", "Băng chạy qua nút", "Cửa tranh thủ", "Hai khóa đúng nhịp", "Chuyến tua cuối"],
  },
} as const;

export type PuzzleGameId = keyof typeof puzzleGames;
export const puzzleGameIds = Object.keys(puzzleGames) as PuzzleGameId[];

export function isPuzzleGame(page: string): page is PuzzleGameId {
  return puzzleGameIds.some((game) => game === page);
}
