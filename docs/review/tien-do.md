# Tiến độ – Review ứng dụng Nhà Chơi
Cập nhật: 2026-12-24

Review đã xong. Đợt 1 đã vào `main` (PR #10). Đợt 2 đã vào `main` (PR #11). Đợt 3 đã vào `main` (PR #12).

| Việc | Phụ trách | Trạng thái | File kết quả | Việc tiếp theo |
|---|---|---|---|---|
| Review nhóm Hành động (6 game) | review-app-tester | xong | [2026-12-24-hanhdong.md](2026-12-24-hanhdong.md) | Không |
| Review nhóm Khám phá (6 game) | review-app-tester | xong | [2026-12-24-khampha.md](2026-12-24-khampha.md) | Không |
| Review nhóm Trang chủ, cờ, giải đố (trang chủ và 7 game) | review-app-tester | xong | [2026-12-24-giaido.md](2026-12-24-giaido.md) | Không |
| Kiểm chứng và tổng hợp | trưởng phòng điều phối | xong | [2026-12-24-tong-hop-review-ung-dung.md](2026-12-24-tong-hop-review-ung-dung.md) | Người dùng đọc và chọn đợt sửa |
| So sánh đối thủ | – | bỏ qua có chủ đích | – | Chỉ làm khi người dùng yêu cầu |
| Nhập vai người dùng | – | bỏ qua có chủ đích | – | Chỉ làm khi người dùng yêu cầu |
| Đợt 1: 10 lỗi S2 và nhóm "Sửa nhanh" | phiên chính | xong, đã vào `main` | PR #10 | Không |
| Đợt 2: bố cục xoay ngang cho game bàn và giải đố; vùng chơi game bay, câu cá; lưu ván Chợ Nổi | phiên chính | xong, đã vào `main` | PR #11 | Không |
| Đợt 3: làm lại hình Thằn Lằn, Bóng Đèn Lồng, đèn lồng ở Giao Hàng; vẽ lại Võ Đài Bến Đèn; thống nhất ảnh bìa | phiên chính | xong, đã vào `main` | PR #12 | Không |

Lý do bỏ qua hai việc: người dùng chỉ hỏi về layout, lỗi và hình ảnh.

## Đã quyết định
- Võ Đài Bến Đèn: giữ game và luật chơi, vẽ lại võ sĩ và cảnh bến (người dùng chọn ngày 2026-12-24).
- Ảnh bìa: 9 game dùng ảnh chụp từ chính game, không có bảng điểm và chữ. Trò Tò He giữ ảnh cũ. Các game bàn và giải đố giữ biểu tượng riêng.

## Chưa kiểm tra
- Điện thoại thật, Safari, Firefox.
- Âm thanh, chơi khi mất mạng, tốc độ khung hình, độ khó.
- Một số màn sau: Chợ Nổi 2–9, Hành trình của Vườn Hoa, Lò Gốm màn 3.
- Màn cuối ván Cờ tỷ phú.
- Game tay lái và đối kháng do script chơi, chưa có người chơi thử.

## Tiếp theo
Cả ba đợt đã xong. Nên thử trên điện thoại thật, Safari và Firefox, trước hết là Võ Đài Bến Đèn.

## Review game Người Thắp Đèn (2026-12-24)
Bản được review: `main` 08a84af. Review đã xong; đợt 1 và đợt 2 đã sửa và vào `main` ngày 2026-12-25.

| Việc | Phụ trách | Trạng thái | File kết quả | Việc tiếp theo |
|---|---|---|---|---|
| Chơi thật và chấm điểm | review-app-tester | xong | [2026-12-24-nguoithapden-trai-nghiem.md](2026-12-24-nguoithapden-trai-nghiem.md) | Không |
| So sánh đối thủ | review-competitor-features | xong | [2026-12-24-nguoithapden-doi-thu.md](2026-12-24-nguoithapden-doi-thu.md) | Không |
| Nhập vai 4 người chơi (mô phỏng, không phải người thật) | review-user-persona | xong | [2026-12-24-nguoithapden-nguoi-dung.md](2026-12-24-nguoithapden-nguoi-dung.md) | Không |
| Kiểm chứng và tổng hợp | trưởng phòng điều phối | xong | [2026-12-24-tong-hop-nguoi-thap-den.md](2026-12-24-tong-hop-nguoi-thap-den.md) | Không |
| Đợt 1: sửa lỗi 1–7 (3 lỗi S2, 4 lỗi S3); màn kết ghi rõ còn thiếu gì để đủ sao và thời gian tốt nhất | phiên chính | xong, đã vào `main` | PR #15 | Không |
| Đợt 2: phút đầu hấp dẫn hơn (lời Maren còn 1 trang, thắp một ngọn đèn nhỏ trong khoảng 10 giây đầu) | phiên chính | xong, đã vào `main` | PR #16 | Không |
| Thử với 5 người thật, có ít nhất một cặp phụ huynh và con | chưa giao | chưa bắt đầu | – | Cần người dùng tìm người; Đợt 1 và 2 đã xong |

Kết luận: ổn để chơi; 3 lỗi S2 cần sửa trước khi giới thiệu rộng đã xong ở đợt 1. Chưa đủ để giữ chân, nhưng đây là đánh giá chuyên môn và mô phỏng, chưa có người chơi thật.
