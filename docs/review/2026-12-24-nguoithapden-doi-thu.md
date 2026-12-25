# Người Thắp Đèn so với game cùng kiểu - 24/12/2026

## Kết luận

**Có vẻ đủ thu hút để mở chơi, nhưng chưa đủ để kéo người chơi quay lại.** Hình ảnh, cách di chuyển đa dạng, tiếng Việt, miễn phí và chơi offline là nền tốt. Nhưng xong một lần là gần như hết: ván sau giống hệt ván trước, không giữ bộ sưu tập, và game không cho biết cách đạt 3 sao.

Đây là đánh giá từ mã nguồn và so sánh, **chưa có số liệu người chơi thật**.

Cách đọc nhãn:
- **[Mã]**: đã đọc trong mã game.
- **[Nguồn]**: có link.
- **[Suy luận]**: nhận định của người viết.

## 1. Game mình hiện có gì

Đường dẫn tính từ `apps/web/public/wickwold/src/`.

| Điểm | Thực tế trong mã |
|---|---|
| Nội dung | 7 vùng, 4 nhân vật, 5 tháp, 18 đốm sáng, 4 bia đá, 5 lửa trạm, 3 biển chỉ đường (`world-data.js`) |
| Nhiệm vụ | Cả 4 nhiệm vụ đều là gom đủ 3 món; hai nhiệm vụ thêm một lần bấm ở chuông hoặc Cỗ Máy Sao (`quests.js`) |
| "Câu đố chuông" | Chưa phải câu đố: chạm 3 chuông gió theo thứ tự nào cũng được; Chuông Triều chỉ cần đủ 3 phao rồi bấm (`collectibles.js`, `landmarks.js`) |
| Thử thách | Không có kẻ địch hay máu. Rơi thì về chỗ an toàn gần nhất (`game.js`, `player.js`) |
| Chấm sao | 1 sao khi xong; 2 sao khi có từ 12 đốm; 3 sao khi có từ 16 đốm và xong trong 18 phút (`quests.js`). Không màn hình nào nói điều kiện này |
| Lưu | Tự lưu mỗi giây; giữ điểm cao nhất, sao, thời gian tốt nhất và số lần hoàn thành (`storage.js`). Thời gian tốt nhất và số lần **được lưu nhưng không hiển thị** |
| Sau khi thắng | Hành trình bị xóa, chỉ có nút "Chơi lại" từ đầu (`game.js`, `screens.js`) |
| Tiến trình lâu dài | Không có nâng cấp, mở khóa, thành tích, thử thách ngày hay chia sẻ |
| Âm thanh | Nhạc nền và hiệu ứng tạo bằng mã; nhạc dày dần theo số tháp đã thắp (`audio.js`) |
| Điện thoại | Menu và nút cảm ứng riêng, khung hình bám nhân vật (`mobile.js`, `main.js`) |

Mốc 18 phút rất rộng so với bot (khoảng 136 giây, theo brief), nên 3 sao nhiều khả năng chỉ phụ thuộc vào việc nhặt đốm. [Suy luận]

## 2. Đối thủ và lý do chọn

| Game | Vì sao so sánh |
|---|---|
| [A Short Hike](https://adamgryu.itch.io/a-short-hike) | Chuẩn mực của phiêu lưu ấm áp, ngắn, có lượn và leo (không phải 2D nhìn ngang) |
| [GRIS](https://apps.apple.com/gb/app/gris/id1445379072) | 2D nhìn ngang, không có cái chết, sống nhờ hình và nhạc |
| [Alto's Odyssey](https://apps.apple.com/gb/app/id1182456409?l=en-gb) | 2D nhìn ngang, không khí tương tự, mạnh về lý do chơi lại |
| [Sky](https://apps.apple.com/gb/app/id1462117269) | Cùng chủ đề ánh sáng và nến, có vòng chơi hằng ngày (gián tiếp, 3D trực tuyến) |
| [Fireboy and Watergirl](https://www.crazygames.com/game/fireboy-and-watergirl-the-forest-temple) (CrazyGames) | Chơi trên web, đi cảnh giải đố, rất đông người chơi |
| [Feather Park](https://jontopielski.itch.io/feather-park) (itch.io) | Chơi trên web, ấm áp, chỉ vài phút, được đánh giá cao (góc nhìn từ trên) |

Tham khảo thêm: [Echo and the Lost Candles](https://camembert0.itch.io/echo) gần nhất về chủ đề (thắp nến, 24 màn, chơi trên web) nhưng chỉ có 1 lượt chấm, chưa đủ để rút kết luận.

## 3. Ma trận tính năng

✅ có, ◐ một phần, ❌ không, ? chưa xác minh. Cột game mình lấy từ mã; các cột khác từ trang sản phẩm ở mục 2 và nguồn ở mục 4.

| | Người Thắp Đèn | A Short Hike | GRIS | Alto's Odyssey | Sky | Fireboy | Feather Park |
|---|---|---|---|---|---|---|---|
| Vào chơi nhanh | ✅ web, thư mục game 364 KB | ❌ tải, mua | ❌ 2,5 GB | ◐ cài app | ❌ 3 GB | ✅ web | ✅ web |
| Hướng dẫn | ◐ bảng phím và lời thoại | ? | ? | ? | ? | ? | ❌ tự khám phá |
| Thời lượng | Bot 136 giây; người thật chưa đo | Khoảng 1-6 giờ | Khoảng 3-4 giờ | Chơi lặp | Dài hạn | 32 màn | Vài phút |
| Chiều sâu | ◐ gom 3 món lặp lại | ✅ | ◐ câu đố nhẹ | ✅ kỹ thuật | ✅ | ✅ câu đố 2 người | ◐ trò nhỏ |
| Mục tiêu phụ | ◐ đốm, bia đá | ✅ câu cá, kho báu | ✅ vật kỷ niệm | ✅ 180 mục tiêu | ✅ | ? | ✅ trò nhỏ |
| Tiến trình lâu dài | ❌ chỉ kỷ lục | ◐ thành tựu | ◐ thành tựu | ✅ | ✅ | ◐ mở màn dần | ❌ |
| Lý do quay lại | ❌ yếu | ◐ | ◐ | ✅ | ✅ nhiệm vụ ngày | ✅ màn mới, bạn chơi | ❌ |
| Lưu | ✅ trên máy | ✅, thiếu lưu đám mây Steam | ? | ✅ iCloud | ? | ? | ? |
| Điện thoại | ✅ | ❌ (bản itch.io) | ✅ | ✅ | ✅ | ✅ | ❌ không ghi |
| Âm nhạc | ◐ tạo bằng mã | ✅ nhạc động | ✅ điểm mạnh | ✅ | ✅ | ? | ✅ |
| Chia sẻ | ❌ | ? | ? | ✅ chế độ ảnh | ✅ xã hội | ? | ? |
| Tiếng Việt | ✅ | ❌ | ❌ | ? | ✅ | ? | ? |
| Giá | Miễn phí | 7,99 USD | 4,99 GBP | 4,99 GBP | Miễn phí, bán vật phẩm | Miễn phí | Miễn phí |

## 4. Người chơi khen, chê gì

- **A Short Hike**, [4,9/5 từ 4.421 lượt](https://adamgryu.itch.io/a-short-hike). [Tổng hợp đánh giá Steam](https://vaporlens.app/app/1055540/a_short_hike.md) cho thấy người chơi khen khám phá tự do, nhân vật dễ mến, hoạt động phụ, và coi ngắn mà trọn vẹn là điểm cộng. Họ chê góc máy, thiếu bản đồ, điều khiển thuyền vụng. *Bài học: ngắn không phải lỗi, thiếu việc đáng làm mới là lỗi. Mình đã có bản đồ và đi nhanh.*
- **GRIS**, [4,4/5 từ 118 lượt ở Anh](https://apps.apple.com/gb/app/gris/id1445379072). Khen nhạc và hình; một người thấy chơi trên iPad bất tiện nếu thiếu tay cầm. Các bài phê bình chê câu đố dễ và ít giá trị chơi lại, ví dụ [TechRaptor](https://techraptor.net/content/gris-review) và [Nintendo Life](https://www.nintendolife.com/reviews/switch-eshop/gris) nằm trong nhóm kết quả này. Ý chê và thời lượng chỉ đọc qua tóm tắt tìm kiếm; trang gốc chặn truy cập nên chưa xác định bài nào nói ý nào.
- **Alto's Odyssey**, [4,4/5 từ 458 lượt ở Anh](https://apps.apple.com/gb/app/id1182456409?l=en-gb). Khen kỹ năng mới và cảnh đa dạng. Chê bão cát làm khó nhìn, và mục tiêu phụ thuộc vào địa hình ngẫu nhiên. *Bài học: thử thách ngày nên cố định, luôn làm được.*
- **Sky**, [4,8/5 từ khoảng 24 nghìn lượt ở Anh](https://apps.apple.com/gb/app/id1462117269). Khen hình, nhạc, cộng đồng. Chê phải cày nến và bán nhiều vật phẩm. *Bài học: có việc mỗi ngày, nhưng đừng phạt người nghỉ.*
- **Fireboy and Watergirl**, [8,1/10 từ 475.288 lượt](https://www.crazygames.com/game/fireboy-and-watergirl-the-forest-temple). Trang chỉ có điểm, không có nhận xét để phân tích.
- **Feather Park**, [4,7/5 từ 619 lượt](https://jontopielski.itch.io/feather-park). Một người viết: "one of the best short games i've ever played". Khen điều khiển mượt; chê bị kẹt ở vài chỗ.

Giới hạn: phần lớn nhận xét đọc được **cũ hơn 3 tháng**. Không mở được trang Steam. Mỗi trang App Store chỉ hiện 4 nhận xét.

## 5. Mốc giữ chân tham khảo

| Nguồn | Mốc | Lưu ý |
|---|---|---|
| [CrazyGames](https://docs.crazygames.com/resources/basic-launch-metrics/) (trang không ghi ngày, xem 24/12/2026) | Game mạnh: D1 khoảng 10-15%, chơi trung bình từ 10 phút, từ 80% người vào chơi ít nhất 1 phút | Sát nhất với game web, nhưng là mức của game tốt, không phải trung vị |
| [Poki](https://developers.poki.com/guide/player-fit-test) (không ghi ngày, xem 24/12/2026) | Qua vòng thử: trung bình trên 3 phút và ít nhất 25% lượt trên 3 phút. Game thành công: từ 5 phút | Đo trên 500 người chơi |
| [Tóm tắt báo cáo GameAnalytics](https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game) (4/6/2026) | PC: D1 nhóm 25% đầu là 15-16%, phiên trung vị 18 phút. Di động: D1 nhóm 25% đầu hơn 30% | Nguồn thứ cấp, không nói có gồm game web hay không |

Không tìm được trung vị D1 riêng cho game web hay cho thể loại phiêu lưu trên web. Nhà Chơi là tuyển tập nên các mốc này chỉ để định hướng.

## 6. Điểm mạnh riêng

1. **Vào là chơi, tiếng Việt, offline, không quảng cáo trong mã game.** Trong nhóm so sánh, chỉ Sky được xác nhận có tiếng Việt, và app đó nặng 3 GB.
2. **Nhiều cách di chuyển trong một game ngắn:** chạy, nhảy, lượn, leo, chèo thuyền.
3. **Thế giới đáp lại người chơi:** bầu trời và nhạc đổi dần theo từng tháp.
4. **Dễ chịu và khó lạc:** không thua, có chỉ hướng, bản đồ, đi nhanh, tự lưu.

## 7. Khoảng trống, xếp theo mức ảnh hưởng

1. **Không có lý do chơi lần hai.** Vị trí, nhiệm vụ và lời thoại chính giống hệt.
2. **Không tích lũy.** Đốm và bia đá về 0 ở mỗi hành trình.
3. **Mục tiêu bị giấu.** Người được 1-2 sao không biết còn thiếu gì; thời gian tốt nhất không hiện.
4. **Nhiệm vụ một khuôn.** Bốn lần gom 3 món, chưa có câu đố thật.
5. **Kết thúc cụt.** Gọi được bình minh nhưng không được đi dạo trong đó.
6. **Mở đầu nhiều chữ.** Bảng phím, rồi 3 trang lời Maren. [Poki khuyên](https://developers.poki.com/guide/easy-access) dạy bằng hình, giới thiệu dần từng nút và bỏ màn tiêu đề cho người mới.
7. **Ít bí mật.** Khoảng 18 đốm trên một con đường gần như thẳng, ít phần thưởng cho việc rẽ hướng. [Suy luận]
8. **Không có gì để khoe.** Không có ảnh kết quả để gửi bạn bè.

## 8. Đề xuất

S: sửa vài chỗ, dùng dữ liệu sẵn có. M: thêm luồng hoặc nội dung vừa phải. L: nhiều nội dung mới. Mọi mục đều chạy offline, không cần backend. Tác động là ước lượng, chưa kiểm chứng.

| Ưu tiên | Việc | Lấp | Tác động | Công sức |
|---|---|---|---|---|
| 1 | **Hiện rõ mục tiêu sao.** Màn kết ghi "Còn 4 đốm nữa để đạt 3 sao" và thời gian tốt nhất; bản đồ gợi ý vùng còn thiếu đốm | 3 | Cao | S |
| 2 | **Sổ Người Thắp Đèn.** Cộng dồn đốm và bia đá qua các hành trình, kèm 6-8 huy hiệu: đủ 18 đốm, đọc hết bia, không rơi lần nào, không đi nhanh... | 1, 2 | Cao | S-M |
| 3 | **Gọn phút đầu.** Lời Maren còn 1 trang; gợi ý nhảy, lượn, leo hiện đúng lúc cần | 6 | Cao | S |
| 4 | **Đi dạo sau bình minh.** Giữ thế giới đã sáng để nhặt nốt đốm; nhân vật có lời thoại mới | 1, 5 | Cao | M |
| 5 | **Ngọn đèn hôm nay.** Mỗi ngày một thử thách cố định chọn từ danh sách soạn sẵn, theo giờ Việt Nam; nghỉ không bị phạt. Nhóm game giải đố trong hub đã có mẫu ở `apps/web/src/puzzles/rewards.ts` | 1 | Cao | M |
| 6 | **Ảnh kết quả để chia sẻ.** Dùng tính năng chia sẻ của trình duyệt, không hỗ trợ thì tải ảnh về | 8 | Vừa | S-M |
| 7 | **Một câu đố chuông thật.** Rung đúng thứ tự theo manh mối trên bia đá, có tín hiệu hình cho người tắt tiếng | 4 | Vừa | M |
| 8 | **3-5 bí mật ngoài đường chính** | 7 | Vừa | M |
| 9 | Thêm vùng hoặc chương mới | 4, 7 | Chưa rõ | L, để sau |

**Không nên làm lúc này:** chiến đấu, nâng cấp chỉ số, tiền ảo. Chúng làm loãng nét ấm áp và tốn công. [Suy luận]

**Làm trước tiên, song song với mục 1:** cho 5 người chưa từng chơi thử trên điện thoại, không nhắc. Ghi lại:
- thời gian tới tháp đầu tiên và thời gian hoàn thành;
- chỗ bỏ cuộc hoặc bị kẹt;
- có tự bấm "Chơi lại" không, và vì sao.

Nếu phần lớn bỏ trước tháp đầu, đưa mục 3 lên đầu. Nếu họ chơi xong mà không chơi lại, ưu tiên mục 2, 4 và 5.

## 9. Độ tin cậy

- **Cao:** tính năng có và thiếu của game mình (đọc mã, không chơi thử trong lần này).
- **Trung bình:** so sánh đối thủ; một số ô chưa xác minh.
- **Thấp:** mức tăng giữ chân của từng đề xuất, vì chưa có dữ liệu người chơi thật.

## Bàn giao

- **it-po:** đưa mục 1, 2, 3 vào backlog trước.
- **review-user-persona:** kiểm tra mục 3 và 5 với người chơi phổ thông trên điện thoại.
- **strategy-ideation:** phát triển danh sách huy hiệu, thử thách ngày và câu đố chuông.
