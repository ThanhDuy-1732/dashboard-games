# Người Thắp Đèn: đánh giá trải nghiệm (2026-12-24)

Bản chạy: `http://127.0.0.1:5373`, main 08a84af, Chromium headless qua Playwright. Mã nguồn: `apps/web/public/wickwold/`.

## Kết luận

1. **Đã ổn để chơi:** đi hết game không gặp lỗi chặn (S1), không có lỗi JavaScript, lưu và chơi tiếp đúng, nút cảm ứng dùng được.
2. **Chưa đủ lôi cuốn:** hình đẹp và mở đầu rõ, nhưng game gần như không có thử thách. Giữ phím chạy sang phải và bấm E ở thuyền, thang là tới cuối bản đồ sau 48 giây.
3. **Nên sửa trước khi quảng bá:** chỉ đường khi người chơi bỏ qua nhiệm vụ, chữ quá nhỏ trên cửa sổ thấp, và thêm thử thách cùng lý do chơi lại.

**Cách đọc bằng chứng.** [QS] là đã quan sát khi chạy. [QS-đặt] là quan sát sau khi script đặt sẵn vị trí hoặc trạng thái. [Code] là đọc từ mã. [PĐ] là phỏng đoán. Script và bot không chứng minh được game vui hay chán; nhận xét về độ lôi cuốn là đánh giá của người review, cần người thật kiểm lại.

## Bảng điểm (1–10)

| Mục | Điểm | Lý do |
|---|---|---|
| Ổn định | 8,5 | Bot đi trọn game, 0 lỗi trang. Lưu rồi chơi tiếp giữ đúng vị trí và vật phẩm. Còn một yêu cầu 404 khi mở từ trang chủ. |
| Dễ hiểu | 7 | Có mũi tên, khoảng cách và nhãn hành động ở mọi bước. Mất điểm vì nhiệm vụ đổi theo vùng, gợi ý sai ở 2 tháp, luật sao không được nói. |
| Điều khiển | 8 | Đi, nhảy, lượn, leo, chèo đều nhận đúng bằng phím và cảm ứng. Thang phải bấm E, không dùng W hoặc mũi tên lên. |
| Hình ảnh | 8 | Phong cách thống nhất, mỗi vùng có nét riêng, bầu trời đổi khi thắp tháp. Chân dung lời thoại dùng chung một hình. |
| Âm thanh | Không chấm | Không nghe được. Code có nhạc nền tổng hợp nhanh dần theo số tháp và khoảng 20 hiệu ứng. |
| Chiều sâu | 4 | Không thua, không đối thủ, không nâng cấp. Bốn nhiệm vụ đều là gom 3 món rồi thắp. |
| Lý do chơi lại | 3 | Bản đồ và vật phẩm cố định, không mở khóa gì. Chỉ có điểm, sao và kỷ lục. |
| Điện thoại | 7,5 | Nút to, không tràn ở cả 3 cỡ. Trừ điểm vì cảnh kết bị cắt và lời thoại che nhân vật khi xoay ngang. |

## Lỗi theo mức

**S1:** không thấy.

### S2

**S2-1. Bỏ qua nhiệm vụ thì tới cuối bản đồ với 0/4 tháp và không được chỉ đường quay lại** [QS]
- Tái hiện: bắt đầu, giữ Shift + D, bấm E khi hiện thuyền, bến đông hoặc thang. Không nói chuyện với ai.
- Kết quả: tới Tháp Bình Minh ở giây 47,8. Bảng nhiệm vụ tự đổi Lửa, Rễ, Triều, Gió, Bình Minh theo vùng dù chưa làm xong cái nào. Ở cuối, mũi tên chỉ vào chính tháp đang ngủ, không chỉ tháp còn thiếu. Bản đồ (M) có liệt kê việc cần làm.
- Ảnh: `anh/nguoithapden-06-cuoi-ban-do-0-thap.png`. Mã: `src/quests.js:45-58`.
- Sửa: khi chưa đủ 4 tháp, ở Đồi Sao Rơi hãy chỉ về tháp thiếu gần nhất. Khi rời vùng còn dở, nhắc "Tháp Lửa chưa sáng".

**S2-2. Chữ quá nhỏ trên cửa sổ thấp** [QS, tính từ code]
- Tái hiện: mở từ trang chủ ở 1280×640, bắt đầu, nhấn M.
- Số đo: canvas thu còn 0,7425 lần. Chữ nhỏ nhất trên bản đồ 9,5 px còn khoảng 7 px; nhãn nhiệm vụ 10,5 px còn 7,8 px; dòng phím và ô vật phẩm 12,5 px còn 9,3 px. Ở 1440×900 tỉ lệ là 1,07 nên đọc được.
- Ảnh: `anh/nguoithapden-08-ban-do-1280x640.png`. Mã: `src/main.js:34`, `src/hud.js:74-101`, `src/paint-atlas.js`.
- Sửa: đặt cỡ chữ tối thiểu khoảng 12 px sau khi thu, hoặc phóng riêng lớp HUD.

### S3

| Mã | Vấn đề và tái hiện | Bằng chứng, vị trí | Đề xuất |
|---|---|---|---|
| S3-1 | **Gợi ý sai ở Tháp Triều và Tháp Gió.** Đã đủ 3 phao nhưng chưa rung chuông, bấm E ở Tháp Triều: game vẫn bảo "hãy chèo thuyền qua các phao đèn", trong khi bảng nhiệm vụ ghi "Rung Chuông Triều". Tháp Gió tương tự với Cỗ Máy Sao. | [QS-đặt] `anh/nguoithapden-07-goi-y-sai-thap-trieu.png`, `src/landmarks.js:66` | Dùng câu mục tiêu hiện tại của nhiệm vụ. |
| S3-2 | **Phím Space ở màn kết chơi lại ngay.** Màn kết hiện 1,2 giây, nhấn Space: về đầu game, mất bảng kết quả. Người đang bấm nhảy dễ dính. | [QS-đặt] `src/screens.js:24`, `src/input.js:3` | Bỏ Space ở màn này, hoặc khóa phím khoảng 1,5 giây. |
| S3-3 | **Cảnh bình minh trên điện thoại dọc không thấy tháp.** Camera bám nhân vật nên tháp nằm ngoài khung. Sau 3,5 giây, menu với ảnh bìa hoàng hôn che hết cảnh. | [QS-đặt] 390×844, `anh/nguoithapden-09-binh-minh-dien-thoai.png`, `src/main.js:28-33`, `src/mobile.js:47-54` | Lia khung tới tháp; dùng ảnh bình minh ở màn kết. |
| S3-4 | **Không nói cách được sao.** 2 sao cần 12 đốm; 3 sao cần 16 đốm và dưới 18 phút. Không màn nào ghi điều này. Trên điện thoại còn thiếu phần tách điểm. | [QS] màn kết, [Code] `src/quests.js:68`, `src/mobile.js:50-54` | Ghi "Còn 2 đốm nữa để được 3 sao". |
| S3-5 | **Chân dung lời thoại sai nhân vật.** Maren, cú, diệc đều dùng một hình đầu có tai mèo. | [QS] Maren `anh/nguoithapden-03-thoai-maren.png`; [Code] các vai khác `src/hud.js:129-130` | Vẽ đầu riêng cho 4 nhân vật. |
| S3-6 | **P trong lời thoại không tạm dừng** mà bỏ qua toàn bộ thoại và nhận nhiệm vụ, dù màn đầu ghi P là tạm dừng. | [QS-đặt] với Wren, `src/screens.js:46` | P tạm dừng; Esc bỏ qua và có ghi chú. |

### S4

- Mở từ trang chủ sinh một yêu cầu 404 tới `/src/main.js` rồi mới tải đúng [QS]. Trình duyệt có vẻ tải trước khi đọc thẻ `base` [PĐ]. Mã: `apps/web/src/flight/Screen.tsx:28-37`.
- `/api/telemetry` trả 502 ở trang chủ [QS]. Có thể chỉ do máy thử không có backend [PĐ]; không thuộc game này.
- Tên "Tháp Bình Minh" bị khung đếm tháp đè lên; tên "Tháp Triều" chồng chữ tên vùng [QS]. Ảnh 06, 07.
- Hai bộ đếm cùng dạng 0/5: "Tháp đèn 0/5" và "Lửa 0/5" (lửa trạm). Dễ nhầm với Tháp Lửa [QS]. Nên ghi "Lửa trạm".
- Mặt trăng nằm ngay sau chữ của bảng nhiệm vụ, làm chữ kém rõ [QS]. Ảnh 01.
- Điện thoại xoay ngang: khung thoại che Fennel và nhân vật chính [QS-đặt].
- Tiếng Việt nhìn chung tự nhiên. Vài chỗ gượng: "áo choàng diều", "Về sớm +851", "chạm đèn vào chậu lửa".

## 60 giây đầu

Máy tính 1440×900. Script chạm Maren, đọc thoại, rồi chỉ giữ phím sang phải.

| Mốc | Trên màn hình | Nhận xét |
|---|---|---|
| Trước khi chơi | Thẻ game đứng đầu danh sách. Từ lúc bấm tới màn đầu khoảng 1,5 giây (máy cục bộ). | Có bảng phím và một nút chính rõ ràng. |
| 0 giây | Làng, tên vùng, Maren cách 17 m, câu "Hãy nói chuyện với Maren". Ảnh 01. | Biết ngay việc cần làm. Hình là điểm hút mạnh nhất. |
| 5 giây | Không có gì mới nếu đứng yên. Ảnh 02. | Không có mối nguy hay sự kiện mở màn. |
| 6–15 giây | Gặp Maren, 3 trang thoại, 72 tiếng. Ảnh 03. | Thoại rõ, nhưng phải đọc trước khi được làm gì thú vị. |
| 30 giây | Đã ở Rừng Thì Thầm, có 2/3 cành mồi, chưa thắp tháp nào. Ảnh 04. | Nhiệm vụ đầu biến khỏi bảng. Cành thứ ba nằm ngược hướng. |
| 60 giây | Đứng ở bến Hồ Gương, 0/5 tháp. Ảnh 05. | Người chỉ chạy tới có thể hết phút đầu mà chưa thấy khoảnh khắc thắp đèn. |

Nếu làm đúng nhiệm vụ, bot thắp tháp đầu ở giây 18,8 trong game (không tính lúc đọc thoại). Người thật sẽ lâu hơn; chưa đo.

## Cả ván

- Bot đi trọn: 135,8 giây trong game, 2/3 sao, 14/18 đốm, 0/4 bia. Đây là đường tối ưu, không phải thời gian của người.
- **Thua, áp lực** [Code]: không có máu, kẻ địch, giờ đếm ngược hay thua cuộc. Rơi chỉ đưa về chỗ an toàn (`src/player.js:93`). Cầu phủ kín hẻm núi và mép hồ chặn người chơi. Khi cố nhảy loạn trên cầu và gần khe vực, số lần rơi vẫn là 0 [QS-đặt].
- **Chuông gió:** đoạn chơi hay nhất, có leo, nhảy cành và nhìn trước đường đi. Bằng cảm ứng lấy được chuông đầu.
- **Thuyền:** giữ một nút là qua đủ 3 phao [QS-đặt]. Không cần lái hay canh nhịp.
- **Mảnh sao:** lượn qua khe là lần duy nhất cần canh nhảy; trượt thì có thang lên.
- **Đi nhanh:** chạy đúng, nhưng ít cần vì cả bản đồ băng qua trong 48 giây. Lửa trạm không cộng điểm.
- **Màn kết:** trời sáng là phần thưởng đẹp trên máy tính, nhưng ngắn và không có lời nào của 4 nhân vật đã gặp.
- **Lưu, tạm dừng:** rời về Nhà Chơi rồi vào lại vẫn đúng vị trí và vật phẩm. Tạm dừng có đủ nút.

## Điểm dễ bỏ cuộc [PĐ, dựa trên các quan sát trên]

1. **Giây 10–30:** đọc xong thoại rồi đi nhặt cành cây, chưa có gì bất ngờ.
2. **Lạc nhịp nhiệm vụ:** chạy tới trước, bảng nhiệm vụ đổi liên tục mà chưa hoàn thành cái nào.
3. **Hồ Gương:** nhận ra nhiệm vụ thứ ba vẫn là gom 3 món, còn dễ hơn hai nhiệm vụ trước.
4. **Đồi Sao Rơi với 0–3 tháp:** bị báo thiếu và phải quay lại mà không có mũi tên.
5. **Sau màn kết:** không biết thiếu gì để đủ sao, chơi lại y hệt.

## Năm cải thiện đáng làm nhất

1. **Đưa khoảnh khắc thắp đèn lên sớm:** cho thắp một đèn nhỏ trong 10 giây đầu, đổi sáng cả làng, rồi mới giao nhiệm vụ.
2. **Thêm áp lực nhẹ hợp chủ đề:** bóng tối lan, ngọn đèn cạn dần và nạp lại ở lửa trạm. Có thể giữ chế độ thong thả.
3. **Làm mỗi vùng một kiểu chơi:** chuông rung đúng thứ tự, thuyền tránh đá hoặc dòng nước, gió đẩy khi lượn.
4. **Sửa chỉ đường và gợi ý:** S2-1, S3-1, S3-4. Đây là phần rẻ nhất.
5. **Cho lý do chơi lại:** nói rõ luật sao, thử thách thời gian, mỗi tháp mở một khả năng, bí mật cho đủ 18 đốm và 4 bia.

Song song, sửa chữ nhỏ (S2-2) vì ảnh hưởng mọi cửa sổ thấp.

## Nên giữ

- Bầu trời và nhạc thay đổi theo số tháp.
- Nhãn hành động nói rõ việc sẽ làm ("Leo thang lên", "Thắp Tháp Lửa").
- Nút cảm ứng lớn, tự chạy sẵn, lưu tự động.

## Phạm vi đã kiểm và chưa kiểm

- **Đã kiểm:** 1440×900, 1280×640, 390×844, 360×640, 844×390. Trên 390×844 và 844×390 có thử chuông đầu, thuyền, chơi tiếp, tạm dừng, màn kết. 360×640 chỉ thử phần mở đầu và bản đồ.
- **Chưa kiểm:** người thật, điện thoại thật, Safari và Firefox, tốc độ khung hình, nghe âm thanh, trình đọc màn hình, đo tương phản, chơi trọn ván bằng cảm ứng, chơi khi mất mạng (có test sẵn, tôi không chạy).

## Bàn giao

- **it-fe:** S2-1, S2-2, S3-1 đến S3-6, lỗi 404 ở `Screen.tsx`.
- **it-qa:** thêm test cho S2-1, S3-1, S3-2 sau khi sửa.
- **review-user-persona:** cho người mới chơi 5 phút, ghi lúc muốn thoát và lý do.
- **strategy-quality-manager:** quyết định có thêm thử thách hay giữ game thư giãn ngắn.
