# Sân Bóng Đèn Lồng — thiết kế

Bản rút gọn 5 đấu 5 được duyệt trong chat ngày 23/12/2026. Mục đánh dấu *(tự chọn)* là quyết định thêm khi viết tài liệu, có thể đổi.

## Mục đích

Thêm một game bóng đá vào Nhà Chơi, lấy cảm hứng từ cơ chế của [Lantern Coast](https://make.fun/s/01a2562b-6556-71b8-8ab1-885044c3b380): chuyền bóng tốt thì cú sút hiểm hơn. Một trận ngắn, chơi tốt trên điện thoại, chơi được offline.

Không làm: 11 đấu 11, việt vị, thẻ phạt, mùa giải, bình luận trận đấu, chơi online.

Không được: chép code, tên đội, hình hay lời thoại của Lantern Coast. Bản gốc không ghi license và tác giả giữ quyền.

## Các hướng đã cân nhắc

| Hướng | Đánh đổi |
|---|---|
| Nhúng bản gốc | Đủ nội dung ngay, nhưng cần xin phép, tự làm cảm ứng và Việt hoá |
| Tự viết 11 đấu 11 | Gần bản gốc, nhưng rất lớn và khó điều khiển trên điện thoại |
| **Tự viết 5 đấu 5 (đã chọn)** | Trận ngắn, hợp cảm ứng, bớt được nhiều luật phụ |

## Trận đấu

- Sân phố ban đêm có tường bao. Bóng bật tường, không có bóng ra ngoài.
- Mỗi đội có một thủ môn và bốn cầu thủ. Trận dài 3 phút, một hiệp.
- Hoà thì đá bàn thắng vàng: đội ghi bàn trước thắng. Càng về sau thủ môn càng xuống sức để trận chắc chắn kết thúc *(tự chọn)*.

## Đèn lồng

- Mỗi đường chuyền thành công thắp một đèn, tối đa năm đèn. Đèn làm cú sút nhanh và chính xác hơn.
- Chỉ tính đường chuyền đi ít nhất 5 m, để không chuyền qua lại sát nhau lấy đèn *(tự chọn)*.
- Một cầu thủ giữ bóng quá 4 giây thì tắt một đèn, rồi cứ 4 giây tắt thêm một đèn *(tự chọn)*.
- Đối phương kiểm soát bóng hoặc có bàn thắng thì đèn tắt hết.
- Hai đội cùng theo luật này. Đèn trên sân hiển thị số đèn của đội đang có bóng.

## Thể lực

Chạy nhanh tốn sức, chạy thường và đứng yên thì hồi. Dưới 25% thì chạy chậm và sút kém chính xác. Đội bị kéo chạy theo bóng sẽ tự xuống sức.

## Điều khiển

Máy quay luôn nhìn theo hướng tấn công, nên đẩy lên là tiến về khung thành đối phương, cả khi cầm dọc lẫn cầm ngang *(tự chọn)*.

| | Có bóng | Không có bóng | Bàn phím |
|---|---|---|---|
| Cần ảo | Chạy và ngắm | Chạy | WASD hoặc phím mũi tên |
| Nút 1 | Chuyền | Đổi người | J |
| Nút 2 | Sút, giữ để mạnh hơn | Cướp bóng | K |
| Nút 3 | Tăng tốc | Tăng tốc | Shift |

Chạm rất nhanh vẫn phải được nhận. Nút giữ từ lúc phòng ngự không được biến thành cú sút khi vừa có bóng.

## Chế độ

- **Giao hữu:** ba độ khó Dễ, Vừa, Khó. Lưu số trận thắng.
- **Cúp Phố Đèn:** ba trận liên tiếp. Thua thì đá lại trận đó, tiến độ được giữ sau khi đóng game *(tự chọn)*.
  1. Xóm Chài: lùi sâu, phản công.
  2. Phố Cổ: chuyền ngắn.
  3. Bến Xe: áp sát từ sân đối phương.
- Trận đang đá dở không được lưu *(tự chọn)*. Chuyển tab hoặc ẩn app thì tự tạm dừng.

## Kỹ thuật

React và Three.js 0.187 có sẵn, không thêm thư viện. Theo cấu trúc của Giao Hàng Phố Đèn: luật tách khỏi phần hiển thị, mô phỏng bước cố định 1/60 giây, âm thanh tổng hợp bằng Web Audio, lưu bằng localStorage. Tôn trọng cài đặt giảm chuyển động. Máy không có WebGL thì báo rõ.

## Coi là xong khi

- Người chơi thử trên điện thoại thật hiểu được đèn lồng và ghi được bàn mà không cần đọc luật dài.
- Máy đấu máy cho tỉ số hợp lý, độ khó tăng đúng thứ tự, mọi trận đều kết thúc.
- Chơi được bằng cảm ứng và bàn phím, có mạng và không có mạng.
