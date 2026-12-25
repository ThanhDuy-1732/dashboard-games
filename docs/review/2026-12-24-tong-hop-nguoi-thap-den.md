# Tổng hợp review Người Thắp Đèn – 24/12/2026

Bản được review: `main` tại `08a84af`, chạy trên máy, Chromium. Chỉ review, không sửa code.

## Trả lời

1. **Game đã ổn chưa?** Ổn để chơi: không thấy lỗi làm hỏng game, chơi trọn được từ đầu đến cuối. Nên sửa ba lỗi S2 bên dưới trước khi giới thiệu rộng, nhất là lỗi chỉ đường ở Rừng Thì Thầm.
2. **Đã thu hút chưa?** Có vẻ đủ đẹp để người ta mở chơi, nhưng chưa đủ để giữ chân. Phút đầu chậm, gần như không có thử thách và chơi xong là hết lý do quay lại.

Câu 2 là đánh giá chuyên môn cộng với mô phỏng người chơi. **Chưa có người chơi thật nào thử**, nên chưa kết luận chắc được.

## Điểm (nhân viên chơi thử chấm, thang 10)

| Mục | Điểm |
|---|---|
| Ổn định | 8,5 |
| Hình ảnh | 8 |
| Điều khiển | 8 |
| Điện thoại | 7,5 |
| Dễ hiểu | 7 |
| Chiều sâu | 4 |
| Lý do chơi lại | 3 |

Âm thanh không chấm vì không nghe được. Điểm "Dễ hiểu" chấm trước khi phát hiện lỗi S2 số 1.

## Lỗi cần sửa

"Đã kiểm chứng" nghĩa là người điều phối tự chạy lại hoặc tự đọc code.

| # | Mức | Lỗi | Chỗ sửa (từ `apps/web/public/wickwold/src/`) | Kiểm chứng |
|---|---|---|---|---|
| 1 | S2 | Rừng Thì Thầm, ngay sau tháp đầu: từ chỗ Fennel, mũi tên dẫn tới chuông gió ở x=4650. Chuông ở trên cao, nhảy không tới, không có gợi ý leo thang; thang nằm cách đó khoảng 390 đơn vị, ở x=5040 | `quests.js`, `questInfo` chọn chuông gần nhất theo chiều ngang | Đã chạy lại ở 3 cỡ màn: nhảy 4 lần đều không chạm |
| 2 | S2 | Chạy thẳng tới Đồi Sao Rơi khi thiếu tháp: mũi tên chỉ vào chính Tháp Bình Minh, không chỉ tháp còn thiếu | `quests.js:45-58` | Đã đọc code |
| 3 | S2 | Cửa sổ thấp 1280×640: chữ nhỏ nhất còn khoảng 7–8 px | `main.js:34` | Đã đọc code; số px theo nhân viên |
| 4 | S3 | Tháp Triều và Tháp Gió vẫn bảo đi gom đồ khi đã gom đủ | `landmarks.js:66` | Đã đọc code |
| 5 | S3 | Space ở màn kết bắt đầu ván mới ngay, mất bảng kết quả | `screens.js:24` | Đã đọc code |
| 6 | S3 | Phím P trong lời thoại bỏ qua cả đoạn thay vì tạm dừng | `screens.js:46` | Đã đọc code |
| 7 | S3 | Không màn nào nói điều kiện sao (3 sao: từ 16 đốm và trong 18 phút); thời gian tốt nhất được lưu mà không hiện | `quests.js:68`, `game.js:99` | Đã đọc code |
| 8 | S3 | Điện thoại dọc: cảnh bình minh không thấy tháp | `main.js` | Theo nhân viên, có ảnh |
| 9 | S3 | Bốn nhân vật dùng chung một chân dung | `hud.js:129-130` | Theo nhân viên |

**Không phải lỗi:** yêu cầu 404 tới `/src/main.js` khi mở từ trang chủ. Game vẫn tải đúng tệp và chạy bình thường; Đua Xe Thủy Triều cũng có yêu cầu này, do cách nhúng chung.

## Vì sao chưa giữ chân

- **Phút đầu chậm:** 3 trang thoại rồi đi nhặt cành cây. Người chỉ chạy tới có thể hết 60 giây mà chưa thắp tháp nào.
- **Bốn nhiệm vụ chính giống nhau:** đều là gom 3 món. Chuông gió chạm theo thứ tự nào cũng được nên chưa phải câu đố.
- **Không có cách thua, đối thủ hay nâng cấp.** Hợp người thích thư giãn, không giữ được người thích thử thách.
- **Không tích lũy:** đốm sáng và bia đá về 0 ở mỗi hành trình, chỉ giữ kỷ lục.

## Bốn người chơi mô phỏng

| Người chơi | Phản ứng |
|---|---|
| Sinh viên, điện thoại dọc, có 3 phút | Thích hình, dễ bỏ trong 3 phút |
| Nhân viên văn phòng, laptop | Hợp nhất, có thể chơi hết; chê chữ nhỏ |
| Game thủ, máy tính | Khen điều khiển, bỏ sau khu rừng vì quá dễ |
| Phụ huynh và con 8 tuổi, điện thoại ngang | Thích vì không thua, dễ kẹt ở chuông đầu tiên |

Đây là nhập vai, không phải số liệu. Mỗi vai chơi tối đa khoảng 2 phút 45 giây trong game.

## Đề xuất thứ tự làm

**Đợt 1, nhỏ:** sửa lỗi 1–7. Màn kết ghi rõ còn thiếu gì để đủ sao, kèm thời gian tốt nhất.

**Đợt 2, nhỏ đến vừa:** phút đầu hấp dẫn hơn. Lời Maren còn 1 trang, thắp một ngọn đèn nhỏ trong khoảng 10 giây đầu.

**Đo với người thật:** 5 người mới chơi thử sau đợt 1 và 2, có ít nhất một cặp phụ huynh và con. Ghi thời gian tới tháp đầu, chỗ bỏ cuộc, có tự chơi lại không.

**Đợt 3, chọn sau khi có kết quả thử:** sổ sưu tập cộng dồn và huy hiệu; đường chạy tính giờ tự chọn; đi dạo sau bình minh; thử thách ngày.

**Không nên làm lúc này:** đèn cạn dần làm luật mặc định. Nhân viên chơi thử đề xuất ý này để tăng áp lực, nhưng nó làm hỏng chất thư giãn của nhóm người chơi hợp game nhất. Nếu thử thì để ở chế độ tự chọn.

## Mốc tham khảo

- CrazyGames: game mạnh có khoảng 10–15% người quay lại hôm sau và chơi trung bình từ 10 phút ([nguồn](https://docs.crazygames.com/resources/basic-launch-metrics/)).
- Poki: vòng thử cần trung bình trên 3 phút chơi ([nguồn](https://developers.poki.com/guide/player-fit-test)).

Theo nhân viên so sánh đối thủ, xem ngày 24/12/2026; người điều phối chưa mở lại hai trang này.

## Chưa kiểm tra

Người chơi thật, điện thoại thật, nghe âm thanh, tốc độ khung hình trên điện thoại, chơi trọn ván bằng cảm ứng.

## Báo cáo chi tiết

- [Chơi thật và chấm điểm](2026-12-24-nguoithapden-trai-nghiem.md)
- [So sánh đối thủ](2026-12-24-nguoithapden-doi-thu.md)
- [Nhập vai người chơi](2026-12-24-nguoithapden-nguoi-dung.md)
