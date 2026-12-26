# Đám Cưới Chuột — thiết kế

Hướng chính được duyệt trong chat ngày 26/12/2026. Mục đánh dấu *(tự chọn)* là quyết định thêm khi viết tài liệu, có thể đổi.

## Mục đích

Thêm game xây bộ bài, thể loại Nhà Chơi chưa có, chơi tốt trên điện thoại cầm dọc. Lấy ý tưởng "kẻ địch nhắm vào lá bài trên tay" từ [QUARRY](https://make.fun/s/01a27014-a688-735f-9ceb-8abe1a5e175e).

Đoàn chuột rước dâu, theo tranh Đông Hồ, phải qua mặt lũ mèo. Người chơi luôn phải chọn giữa dọa mèo và cống lễ.

Không làm trong bản đầu: nhiều nhân vật, bản đồ rẽ nhánh, chơi online, nâng cấp từng lá.

Không được: chép mã, hình, tên, chữ hay số liệu của QUARRY. Không thêm luật "lá được cứu thì mạnh lên" vì đó là luật riêng của game kia. Bản sao công khai của QUARRY không ghi giấy phép.

## Các hướng đã cân nhắc

| Hướng | Đánh đổi |
|---|---|
| **React, lá bài là nút thật, luật tách riêng (đã chọn)** | Chữ rõ trên màn dọc, dùng được bàn phím và trình đọc màn hình. Hiệu ứng đơn giản hơn. |
| Canvas toàn màn hình | Hiệu ứng tự do hơn, nhưng dễ gặp lỗi chữ nhỏ trên điện thoại. |

## Một chuyến

- Bảy chặng, chặng cuối gặp Mèo Già. Nhắm 8–10 phút.
- Kiệu có 5 tim. Qua một chặng hồi 1 tim *(tự chọn)*.
- Sau chặng 1–6, chọn một trong ba lá hoặc bỏ qua *(tự chọn)*.
- Hết tim thì chuyến kết thúc. Qua chặng 7 thì thắng.

## Một lượt

- Rút 5 lá, có 3 sức. Bài chưa đánh được bỏ xuống cuối lượt. Hết chồng rút thì xáo chồng bỏ. Lá đã đánh chỉ được xáo lại từ lượt sau, để lá rút 0 sức không xoay vòng vô hạn.
- Mèo cho thấy trước nó rình lá nào. Hai cú rình không trùng một lá. Không còn lá để rình thì mèo cào kiệu, mất 1 tim *(tự chọn)*.
- Đánh lá bị rình thì lá đó an toàn.
- Bấm Hết lượt, từng cú rình còn hiệu lực diễn ra theo thứ tự:
  - **Lá chuột:** mèo vồ mất lá đến hết chặng, kiệu mất tim.
  - **Lễ vật:** mèo ăn, giảm hung hăng theo số "Cống", kiệu không mất tim. Lá đó mất hẳn trong chuyến.
- Mèo hết hung hăng thì bỏ đi, các cú rình của nó cũng mất. Mọi mèo bỏ đi thì qua chặng.
- "Che" chặn số tim mất trong lượt, hết lượt thì hết tác dụng.
- Từ lượt 9 của một chặng, cuối lượt mà vẫn còn mèo thì mất 1 tim vì **lỡ giờ lành**, không che được. Luật này bảo đảm mọi chặng đều kết thúc *(tự chọn)*.
- Trước khi bấm Hết lượt, màn hình ghi rõ sẽ mất bao nhiêu tim và lá nào.

## 24 loại lá *(tự chọn; con số được chỉnh khi máy chơi thử)*

"Dọa" giảm hung hăng của một mèo. "Liều" là phần thêm khi đánh lúc lá đang bị rình.

| Lá | Sức | Tác dụng |
|---|---|---|
| Chuột Kèn (bộ đầu ×4) | 1 | Dọa 5. |
| Chuột Lọng (bộ đầu ×2) | 1 | Dọa 2, che 1. |
| Chuột Trống (bộ đầu ×1) | 1 | Dọa mọi mèo 3. |
| Chuột Cờ (bộ đầu ×1) | 1 | Rút 2. |
| Cá Chép, lễ vật (bộ đầu ×2) | 1 | Dọa 4. Cống 14. |
| Chuột Pháo | 2 | Dọa 15. Liều: che 2. |
| Chuột Mõ | 0 | Dọa 1. Liều: dọa thêm 2. |
| Chuột Khiêng Kiệu | 2 | Dọa 9, che 2. |
| Chuột Đèn Lồng | 0 | Bỏ một cú rình của một mèo. |
| Bà Mối | 0 | Dời cú rình từ chuột sang lễ vật, rút 1. |
| Chuột Nhắt | 0 | Rút 1. Liều: thêm 1 sức. |
| Chuột Cống | 2 | Dọa 12, che 1. Liều: dọa thêm 8. |
| Chuột Múa Lân | 2 | Dọa mọi mèo 13, che 1. |
| Phù Rể | 1 | Dọa 5. Liều: dọa thêm 4. |
| Phù Dâu | 1 | Che 2, rút 1. |
| Thầy Đồ | 0 | Rút 2. |
| Gà Trống, lễ vật | 1 | Dọa 6. Cống 24. |
| Chim Câu, lễ vật | 0 | Dọa 3. Cống 10. |
| Bánh Chưng, lễ vật | 1 | Che 1. Cống 12. |
| Buồng Cau, lễ vật | 1 | Rút 2. Cống 9. |
| Rượu Nếp, lễ vật (mở sau 1 lần thắng) | 1 | Dọa mọi mèo 3. Cống 9 cho mọi mèo. |
| Võ Sư Chuột (mở sau 1 lần thắng) | 3 | Dọa 26. Liều: che 2. |
| Tí Hon (mở sau 2 lần thắng) | 0 | Dọa 1. Liều: rút 1. |
| Cô Dâu (mở sau 2 lần thắng) | 2 | Dọa mọi mèo 14, che 1, hồi 1 tim. Một lần mỗi chặng. |

## Mèo *(tự chọn)*

| Mèo | Hung hăng | Rình |
|---|---|---|
| Mèo Con | 20 | Một lá ngẫu nhiên |
| Mèo Mướp | 56 | Hai lá, lễ vật trước |
| Mèo Khoang | 52 | Hai lá rẻ nhất |
| Mèo Mun | 80 | Hai lá đắt nhất |
| Mèo Tam Thể | 96 | Ba lá ngẫu nhiên |
| Mèo Vằn | 78 | Hai lá, lá chuột trước; mỗi lá vồ mất 2 tim |
| Mèo Già | 220 | Ba lá đắt nhất; mỗi lượt thứ ba rình bốn lá |

| Chặng | Gặp một trong hai nhóm |
|---|---|
| 1 | Mèo Con |
| 2 | Mèo Mướp · Mèo Khoang |
| 3 | Mèo Con và Mèo Khoang · Mèo Con và Mèo Mướp |
| 4 | Mèo Mun · Mèo Vằn |
| 5 | Mèo Tam Thể · Mèo Mun và Mèo Con |
| 6 | Mèo Vằn và Mèo Mướp · Mèo Tam Thể và Mèo Khoang |
| 7 | Mèo Già |

## Lý do chơi lại

Lần thắng thứ nhất và thứ hai mở thêm hai loại lá mỗi lần. Thắng một mức thì mở mức sau *(tự chọn)*:

- **Ngày lành:** mức thường.
- **Ngày gió:** mèo hung hăng hơn 8%.
- **Ngày bão:** mèo hung hăng hơn 12%, kiệu có 4 tim.

## Màn hình và thao tác

- Mèo ở trên, kiệu và sức ở giữa, năm lá ở dưới, nút Hết lượt luôn trong tầm nhìn.
- Chạm một lá để xem đủ chữ trong khung chi tiết. Bấm Đánh để dùng; có nhiều mèo thì mỗi mèo có một nút riêng.
- Lá bị rình có viền, hình mắt mèo và tên mèo, không chỉ báo bằng màu.
- Chữ nhỏ nhất 12 px, vùng chạm ít nhất 44 px. Chạy từ bề rộng 320 px, không cuộn ngang.
- Lời nhắc ngắn hiện lần đầu có lá chuột bị rình và lần đầu có lễ vật bị rình. Không có màn hướng dẫn dài.
- Nét đen dày, nền giấy điệp, ba màu đỏ son, vàng hòe và xanh chàm. Hình là SVG vẽ mới.
- Có tiếng ngắn bằng Web Audio, có nút tắt. Tôn trọng cài đặt giảm chuyển động.

## Lưu

Lưu bằng localStorage sau mọi thao tác, gồm cả hạt ngẫu nhiên, nên tải lại trang không đổi được bài. Bản lưu hỏng thì bỏ chuyến dở, giữ số lần thắng nếu còn đọc được *(tự chọn)*.

## Coi là xong khi

- Máy chơi thử 300 chuyến mỗi mức: mọi chuyến kết thúc; máy biết tính thắng 45–75% ở Ngày lành và giảm dần ở hai mức sau; máy đánh ngẫu nhiên thắng dưới 20% *(tự chọn)*.
- Chuyến thắng trung bình 25–50 lượt *(tự chọn)*.
- Chơi trọn được bằng chạm và bằng bàn phím, có mạng và không có mạng.
- Người mới hiểu chuyện mèo rình ngay chặng một mà không cần đọc luật dài. Việc này cần người thật thử trên điện thoại.
