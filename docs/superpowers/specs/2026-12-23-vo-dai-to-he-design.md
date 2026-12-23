# Võ Đài Tò He — thiết kế

Được duyệt trong chat ngày 23/12/2026. Mục đánh dấu *(tự chọn)* là quyết định thêm khi làm, có thể đổi.

## Mục đích

Thêm một game đối kháng có chiều sâu, chơi tốt trên điện thoại, học ý tưởng "gọi tên pha đọc bài" của [SELVAGE](https://make.fun/s/01a22c0e-cf71-7718-a0f9-7d8baec9e479). Bản gốc không ghi license nên không chép code, hình, tên nhân vật hay tên đòn.

Không làm: đấu online, 16 nhân vật, bảng số liệu từng khung hình, hai người trên cùng điện thoại.

## Các hướng đã cân nhắc

| Hướng | Đánh đổi |
|---|---|
| Nâng cấp Võ Đài Bến Đèn | Nhanh hơn, nhưng trang không có thêm game |
| **Game mới bằng React và Canvas 2D (đã chọn)** | Làm nhiều hơn, có bản sắc riêng, dùng lại khung màn hình của Giao Hàng Phố Đèn |

## Luật

- Thắng 2 hiệp, mỗi hiệp 60 giây. Hết giờ thì bên còn nhiều sức hơn theo tỉ lệ thắng; bằng nhau thì hiệp hoà. Tối đa 5 hiệp *(tự chọn)*.
- Nút: di chuyển, nhảy, đỡ, Nhẹ, Mạnh, Chiêu. Nút Chiêu ra đòn riêng của đấu sĩ; đủ ba cục bột thì thành tuyệt chiêu *(tự chọn)*.
- Giữ đỡ mãi sẽ cạn sức đỡ và bị vỡ thế *(tự chọn)*.
- Đòn trúng được nối: Nhẹ → Mạnh → Chiêu. Sát thương giảm dần, tối đa sáu đòn một chuỗi.

Mỗi pha bắt bài được gọi tên, cho một cục bột và cộng 20% sát thương:

| Pha | Điều kiện |
|---|---|
| Gạt đòn | Bấm đỡ trong 8 khung trước khi trúng |
| Phạt đòn hụt | Đánh khi đối thủ đang thu đòn hụt |
| Phạt sau đỡ | Đánh khi đối thủ đang thu đòn đã bị đỡ |
| Chặn đòn nhảy | Đứng dưới đất đánh trúng đối thủ trên không |
| Cướp nhịp | Đánh khi đối thủ đang lấy đà |
| Phá thế đỡ | Đánh cạn sức đỡ của đối thủ |

## Đấu sĩ và sân

Trâu Mực (khỏe, húc xuyên đòn), Gà Tía (nhanh, đá liên hoàn), Rồng Xanh (phun lửa), Cóc Vàng (nhảy đè), Mèo Mướp (phản đòn), Tôm Hồng (càng dài, búng lùi). Sân: Đêm Trung Thu, Chợ quê, Sân đình.

## Chế độ

Đấu máy ba độ khó; Leo tháp sáu trận, lưu tiến độ riêng từng đấu sĩ, trận cuối gặp chính mình *(tự chọn)*; Phòng tập có danh sách sáu pha bắt bài; hai người chung bàn phím.

## Coi là xong khi

Mọi trận máy đấu máy đều kết thúc, độ khó cao thắng độ khó thấp, không đấu sĩ nào quá mạnh hoặc quá yếu; chơi được bằng cảm ứng và bàn phím, có mạng và không có mạng.
