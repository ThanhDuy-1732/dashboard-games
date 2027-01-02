export const levels = [
  { name: "Tiệm đồ cổ", art: "shop" },
  { name: "Tiệm bánh", art: "bakery" },
  { name: "Chợ biển", art: "beach" },
  { name: "Nhà kính", art: "garden" },
  { name: "Tàu hải tặc", art: "pirate" },
  { name: "Xưởng đồ chơi", art: "winter" },
  { name: "Thư viện phép thuật", art: "magic" },
  { name: "Rạn san hô", art: "reef" },
];

export const categories = ["Đồ dùng nhà tắm", "Dụng cụ bếp", "Đồ dùng học tập", "Trái cây"];

// Each sheet holds three rows of four sprites, in reading order.
export const sheets = ["items", "bath", "kitchen", "school"];
export const items = [
  "Máy ảnh", "Bướm xanh", "Chìa khóa", "Vịt vàng", "Ấm trà", "Nấm đỏ",
  "Đồng hồ", "Thỏ sứ", "Máy bay", "Điện thoại", "Quả địa cầu", "Quả cầu tuyết",
  "Bàn chải đánh răng", "Xà phòng", "Dầu gội", "Giấy vệ sinh",
  "Bông tắm", "Khăn tắm", "Vòi sen", "Kem đánh răng",
  "Bàn chải tóc", "Máy sấy tóc", "Lược", "Gương cầm tay",
  "Nồi", "Chảo", "Cây cán bột", "Bàn nạo",
  "Thớt", "Phới đánh trứng", "Găng tay lò nướng", "Muôi",
  "Táo", "Chuối", "Dâu tây", "Dứa",
  "Bút chì", "Tẩy", "Gọt bút chì", "Vở",
  "Thước kẻ", "Hộp bút", "Ba lô", "Bảng phấn",
  "Nho", "Cam", "Dưa hấu", "Lê",
];

export const groups = [
  [3, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23],
  [4, 24, 25, 26, 27, 28, 29, 30, 31],
  [10, 36, 37, 38, 39, 40, 41, 42, 43],
  [32, 33, 34, 35, 44, 45, 46, 47],
];

function shuffle(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function deal(index, group) {
  const total = 36 + index * 6;
  const types = group ? shuffle(group) : shuffle(items.keys()).slice(0, Math.min(6 + index, 8));
  const pieces = Array.from({ length: group ? total / 3 : total }, (_, i) => types[i % types.length]);
  if (group) {
    const others = shuffle(items.keys()).filter(id => !group.includes(id));
    for (let i = 0; pieces.length < total; i++) pieces.push(others[i % others.length]);
  }
  const sizes = [62, 80, 99, 118, 137, 156];
  // Jitter the centers across the playable area, keeping room for the controls.
  const columns = 10 + Math.floor(index / 3);
  const rows = Math.ceil(total / columns);
  const cells = shuffle(Array.from({ length: rows * columns }, (_, i) => i));
  return shuffle(pieces).map((id, i) => {
    const cell = cells[i];
    const size = sizes[i % sizes.length] + Math.random() * 10 - 5;
    return {
      id, size,
      angle: Math.random() * 104 - 52,
      x: 76 + (cell % columns + Math.random()) * 684 / columns,
      y: 104 + (Math.floor(cell / columns) + Math.random()) * 232 / rows,
    };
  });
}
