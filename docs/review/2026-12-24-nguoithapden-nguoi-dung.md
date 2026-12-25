# Người Thắp Đèn: phản hồi nhập vai 4 người chơi (2026-12-24)

> **Đây là phản hồi mô phỏng, không phải người dùng thật.** Bốn nhân vật do người review tự đặt theo đề bài. Lời trong ngoặc kép là lời nhập vai. Không dùng tài liệu này làm số liệu; cần thử với người thật trước khi quyết định việc lớn.

## Kết luận

1. **Có thu hút lúc mở đầu, chưa giữ được người chơi.** Hình đẹp và khoảnh khắc thắp tháp là điểm hút chung. Trong mô phỏng, chỉ nhân viên văn phòng có khả năng chơi hết; không ai có lý do rõ để quay lại.
2. **Chỗ dễ bỏ nhất là Rừng Thì Thầm, ngay sau tháp đầu.** Mũi tên dẫn tới dưới một chiếc chuông không với tới được. Trên điện thoại xoay ngang còn không nhìn thấy chuông.
3. **Chưa nên bắt mọi người chơi với đèn cạn dần.** Nó làm hỏng phần thư giãn mà vẫn không đủ khó cho game thủ. Thử thách ngày nên làm sau khi sửa phần đầu.

**Nhãn:** [Thấy] là quan sát khi chạy game lần này. [Báo cáo] lấy từ [bản trải nghiệm](2026-12-24-nguoithapden-trai-nghiem.md) hoặc [bản đối thủ](2026-12-24-nguoithapden-doi-thu.md). [Suy ra] là phỏng đoán theo tính cách nhân vật.

## Tóm tắt

| Người chơi | Ấn tượng đầu | Dễ bỏ ở đâu | Quay lại? | Giới thiệu bạn? |
|---|---|---|---|---|
| Minh, sinh viên, điện thoại dọc | Thích hình | Hồ Gương nếu chạy thẳng; dưới chuông nếu làm nhiệm vụ | Khó | Không |
| Hạnh, văn phòng, laptop | Rất thích | Sau màn kết | Một lần, để chơi nốt | Có, với bạn thích game nhẹ |
| Khoa, game thủ, máy tính | Khen hình, nghi ngờ độ khó | Sau rừng, khi thấy không thể thua | Không | Không |
| Chị Lan và bé Bin, điện thoại ngang | Bé thích con cáo | Dưới chuông đầu tiên | Có thể, nếu bé đòi | Có, nếu qua được đoạn chuông |

Tất cả nhận định trong bảng là [Suy ra].

## Điều đã thấy khi chạy

Mở từ trang chủ, bấm thẻ "Chơi Người Thắp Đèn", điều khiển bằng chạm hoặc phím. Script đi theo mũi tên nên **nhanh hơn người thật**; các mốc giây chỉ để so sánh.

| Việc | Kết quả |
|---|---|
| Dọc 390×844, giữ nút phải, không đọc gì | Sau khoảng 30 giây tới bến Hồ Gương với 0/5 tháp. Chỉ dẫn đổi từ Maren sang Fennel rồi Pike, mũi tên quay ngược về sau. Ảnh 14. |
| Dọc 390×844, bấm nhanh qua thoại rồi theo mũi tên | Tháp đầu sáng sau khoảng 30 giây kể từ lúc bắt đầu. |
| Laptop 1280×640, dừng đọc 4 từ mỗi giây | Đọc lời Maren (72 từ) mất khoảng 18 giây. Tháp đầu sáng sau khoảng 40 giây. |
| Ngang 844×390, bấm loạn như trẻ em rồi "phụ huynh" đọc và đi tiếp | Bấm loạn mở biển chỉ đường, rồi thoại Maren. Khung thoại che cả hai nhân vật. |
| Gặp Fennel xong, theo mũi tên | Tới chỗ ghi "Chuông gió · 1 m", nhảy 4 lần không tới, ở cả hai chiều điện thoại. Ảnh 11, 12. |
| Rung chuông bằng thang và cành cây | Laptop và máy tính: rung được 2 chuông đầu. Điện thoại dọc: rung được chuông đầu; script nhảy trượt cành sau, có thể do script. |
| Chèo thuyền bằng cách giữ một nút | Qua đủ phao và trôi sang bến đông, bỏ qua đảo có Chuông Triều. |

Không có lỗi JavaScript trong các lượt chạy.

### Vấn đề mới so với hai báo cáo trước

- **Mũi tên chọn chuông gần nhất theo chiều ngang, không theo đường leo** [Thấy]. Từ chỗ Fennel, nó chỉ chuông bên trái ở vị trí 4650, trong khi thang ở 5040. Chỉ dẫn không ghi "ở trên cao". Mã: `quests.js`, hàm `questInfo`.
- **Dễ chạy lố thang trên điện thoại** [Thấy một phần]. Nút Chạy bật sẵn; vùng nhận thang rộng 68 px, chạy qua mất khoảng 0,2 giây (tính từ mã). Script chạy lố nhiều lần; người thật cần kiểm lại.
- **Hai cách đếm tháp cùng lúc** [Thấy]. Thanh trên ghi "Tháp 1/5", thông báo ghi "Đã thắp Tháp Lửa (1/4)".
- **Xoay ngang, thông báo che ngọn lửa của tháp vừa thắp** [Thấy]. Ảnh 13. Đây là phần thưởng lớn nhất của phút đầu.

## 1. Minh, 20 tuổi, sinh viên

Điện thoại dọc, chờ xe 3 phút, chưa đọc gì. Rành công nghệ, bỏ game rất nhanh. **Việc cần:** giết thời gian ngắn mà có cảm giác xong một việc.

- **10 giây:** "Ủa hình đẹp ghê, con cáo cầm đèn. Bấm phát chơi luôn, không bắt đăng ký."
- **1 phút, nếu chạy thẳng:** "Chạy hoài qua phải mà vẫn 0 tháp. Giờ nó bảo quay lại 19 mét tìm ông Pike nào đó. Ai vậy?"
- **1 phút, nếu theo mũi tên:** "Thắp được cái tháp, lửa bùng lên đã mắt. Tháp tiếp theo cách 352 mét, thôi cũng được."
- **5 phút** [Suy ra]: "Xe tới lâu rồi." Phiên chơi của Minh chỉ có 3 phút.
- **Bối rối:** tên người lạ liên tục đổi; "Chuông gió · 1 m" mà nhảy không tới; 1/5 hay 1/4.
- **Muốn thoát:** khi mũi tên quay ngược, hoặc sau vài lần nhảy hụt dưới chuông.
- **Thích:** nút to, chạy sẵn, thoát ra vào lại vẫn còn chỗ cũ.
- **Chơi lại, giới thiệu:** khó. "Đẹp nhưng chưa có gì để khoe." Không trả tiền.
- **Một thay đổi để ở lại:** thắp được một ngọn đèn trong 10 giây đầu, trước khi phải đọc.
- **Đèn cạn dần:** "Có thì hồi hộp hơn, nhưng đang chờ xe mà chết giữa chừng là tắt." Trung lập.
- **Thử thách ngày:** chỉ hợp nếu xong trong khoảng 1 phút. Minh sẽ không tự nhớ để mở lại.

## 2. Hạnh, 29 tuổi, nhân viên văn phòng

Laptop 1280×640, nghỉ trưa 15–20 phút, thích game thư giãn. **Việc cần:** đầu óc được nghỉ, không bị phạt.

- **10 giây:** "Màu trời tím này dễ chịu quá. Nhưng chữ bé, phải ghé sát màn hình."
- **1 phút:** "Lời bà Maren dễ thương. Thắp tháp xong trời đổi màu, thích thật."
- **5 phút** [Suy ra]: "Leo cây rung chuông là đoạn vui nhất. Không ai đuổi mình cả."
- **Bối rối:** bản đồ có quá nhiều chữ nhỏ [Thấy]; "Lửa 0/5" khác gì "Tháp đèn 0/5".
- **Muốn thoát:** khi mỏi mắt, hoặc khi nhiệm vụ thứ ba vẫn là gom 3 món.
- **Thích:** không thua, tự lưu, giờ nghỉ hết thì đóng máy rồi mai chơi tiếp.
- **Chơi lại, giới thiệu:** quay lại để chơi nốt; xong rồi thì thôi. Sẽ gửi cho một người bạn cùng gu. Có thể ủng hộ một khoản nhỏ nếu có thêm vùng mới.
- **Một thay đổi để ở lại:** cho đi dạo trong Xứ Đèn sau bình minh, gặp lại bốn nhân vật. Chữ to hơn là điều kiện cần.
- **Đèn cạn dần:** "Đừng. Cả sáng đã chạy deadline rồi." Phản đối rõ nếu là mặc định.
- **Thử thách ngày:** hợp nếu nhẹ, như "hôm nay tìm 3 đốm ở Hồ Gương", và nghỉ một ngày không mất gì.

## 3. Khoa, 24 tuổi, game thủ platformer

Máy tính 1440×900, bỏ qua thoại, luôn giữ Shift. **Việc cần:** thấy mình giỏi lên.

- **10 giây:** "Art ổn. Nhảy có cảm giác được, lượn được. Để xem có gì khó."
- **1 phút:** "Nhặt ba cành cây, bấm E. Chưa có cú nhảy nào phải tính."
- **5 phút** [Suy ra, dựa trên Báo cáo]: "Cây chuông gió là màn platformer duy nhất. Rơi thì đi bộ lại, không mất gì. Giữ nút phải là hết map."
- **Bối rối:** bấm W ở thang không leo mà lại nhảy; không biết 3 sao tính thế nào.
- **Muốn thoát:** sau khu rừng, khi đoán được các vùng sau cũng gom 3 món.
- **Thích:** điều khiển nhận nhanh, có nhảy trễ và lượn, đường trên cành cây.
- **Chơi lại, giới thiệu:** không. "Có đồng hồ và bảng kỷ lục thì tôi chạy speedrun." Không trả tiền cho bản hiện tại.
- **Một thay đổi để ở lại:** một đường chạy tính giờ tùy chọn ở mỗi vùng, có kỷ lục và chơi lại ngay.
- **Đèn cạn dần:** "Đồng hồ đếm ngược không phải thử thách. Cho tôi cú nhảy khó." Không đủ để giữ Khoa.
- **Thử thách ngày:** hợp nhất trong bốn người, nếu có giờ, có mốc để vượt và chơi lại tức thì.

## 4. Chị Lan, 40 tuổi, và bé Bin, 8 tuổi

Điện thoại ngang 844×390, chị ít chơi game, bé bấm còn mẹ đọc. **Việc cần:** một trò an toàn để chơi chung.

- **10 giây:** Bé: "Con cáo! Con bấm nha." Mẹ: "Không thấy quảng cáo, tốt."
- **1 phút:** Mẹ: "Đang đọc mà con cứ bấm Tiếp." Bé: "Con cáo đâu mất rồi?" Khung thoại đang che nhân vật.
- **5 phút** [Suy ra]: Bé: "Nó nói chuông ở đây mà có thấy đâu!" Mẹ: "Mẹ cũng chịu, hay đổi trò khác."
- **Bối rối:** không có tín hiệu nhìn lên; thang nằm sau nút Bản đồ và Tương tác; từ "mồi lửa", "lửa trạm" khó với bé.
- **Muốn thoát:** dưới chiếc chuông không nhìn thấy. Đây là điểm bỏ rõ nhất trong bốn người.
- **Thích:** không máu, không chết, nút to, thắp tháp sáng bừng.
- **Chơi lại, giới thiệu:** có nếu bé đòi; chị sẽ kể trong nhóm phụ huynh vì tiếng Việt và lành. Chị chỉ nghĩ tới trả tiền nếu có nhiều màn cho bé và không có quảng cáo.
- **Một thay đổi để ở lại:** mũi tên dẫn tới thang, khung hình ngước lên cho thấy chuông.
- **Đèn cạn dần:** không hợp. Bé sẽ cuống, còn chị phải gỡ rối.
- **Thử thách ngày:** bé khó hiểu "mỗi ngày". Dán hình vào sổ sưu tập hợp hơn.

## Hai ý còn tranh luận

| Ý | Minh | Hạnh | Khoa | Lan và Bin | Kết luận |
|---|---|---|---|---|---|
| Đèn cạn dần | Trung lập | Phản đối | Không đủ khó | Không hợp | **Không làm mặc định.** Nếu thử, để trong chế độ thử thách tự chọn. |
| Thử thách ngày | Chỉ khi rất ngắn | Hợp nếu nhẹ | Hợp nếu tính giờ | Ít hợp | **Làm sau.** Hữu ích cho người đã thích game, không cứu được người bỏ ở phút đầu. |

Tôi không đồng ý với đề xuất số 2 của báo cáo trải nghiệm nếu áp dụng cho mọi người. Báo cáo đó có gợi ý giữ chế độ thong thả; theo tôi, thong thả phải là mặc định.

## Điểm chung

- Hình và khoảnh khắc thắp tháp khiến cả bốn muốn xem tiếp.
- Cả bốn thấy nhiệm vụ gom 3 món lặp lại, sớm hay muộn.
- Chỉ dẫn nói **cái gì** nhưng thiếu **đi đường nào**.
- Không ai biết chơi xong thì còn gì để làm.

## Chỗ mâu thuẫn

- **Áp lực:** Khoa cần thử thách; Hạnh và chị Lan ở lại vì không có áp lực. Cách gỡ: đường chính nhẹ, thử thách nằm ngoài và tự chọn.
- **Lời thoại:** Hạnh thích đọc; Minh và Khoa bỏ qua; bé Bin cần thật ngắn. Cách gỡ: 1 trang bắt buộc, phần còn lại hỏi thêm mới có.
- **Tốc độ:** Minh thích chạy sẵn, nhưng chạy sẵn dễ lố thang. Cách gỡ: nới vùng nhận thang, giữ nguyên tốc độ.
- **Lý do quay lại:** Khoa cần kỷ lục, Hạnh cần thế giới để dạo, bé Bin cần sưu tập. Một tính năng khó phục vụ cả ba.

## Ba việc nên làm trước

1. **Sửa chỉ đường.** Ở rừng, dẫn tới thang trước rồi mới tới chuông; ghi "ở trên cao"; khung hình ngước lên khi đứng dưới chuông; nới vùng nhận thang. Khi người chơi bỏ qua tháp, chỉ về tháp còn thiếu. *Giúp Minh, Lan và Bin.*
2. **Cho thắp đèn trong 10 giây đầu.** Thắp một đèn nhỏ rồi mới gặp Maren, lời Maren còn 1 trang. Trên màn hình ngang, đừng để thông báo che ngọn lửa. *Giúp cả bốn, nhất là Minh.*
3. **Cho thấy còn gì để làm.** Màn kết ghi rõ còn thiếu gì để đủ sao và thời gian tốt nhất; sau đó thêm đường chạy tính giờ tự chọn. *Giúp Hạnh và Khoa.*

Việc nhỏ nên làm kèm: tăng cỡ chữ ở cửa sổ thấp, vì đây là điều đầu tiên Hạnh phàn nàn; thống nhất cách đếm 1/5 và 1/4.

## Giới hạn

- Mỗi lượt chạy dài nhất tới khoảng 2 phút 45 giây trong game. **Mọi cảm nhận mốc 5 phút là suy ra**, không ai chơi đủ 5 phút.
- Lần này không chơi Vách Cầu Mây, Đồi Sao Rơi hay màn kết; phần đó dựa vào báo cáo trước.
- Chạy trên trình duyệt giả lập, không phải điện thoại thật; không nghe được âm thanh.
- Tôi đã đọc hai báo cáo và mã trước khi nhập vai, nên không thật sự "mới" như người chơi lần đầu.
- Không chấm điểm NPS để tránh bị hiểu nhầm là số đo thật.

**Cách kiểm với người thật:** mời 5 người chưa chơi, gồm ít nhất một cặp phụ huynh và con, dùng điện thoại, không nhắc. Ghi ba điều: có tự tìm ra thang không, dừng ở đâu, sau khi xong có tự chơi tiếp không.

## Ảnh

- [11: xoay ngang, đứng dưới chuông mà không thấy chuông](anh/nguoithapden-11-ngang-khong-thay-chuong.png)
- [12: màn hình dọc, chuông ngoài tầm nhảy](anh/nguoithapden-12-doc-duoi-chuong.png)
- [13: xoay ngang, thông báo che ngọn lửa](anh/nguoithapden-13-ngang-thap-bi-che.png)
- [14: giữ nút phải khoảng 30 giây, 0/5 tháp](anh/nguoithapden-14-giu-phai-27-giay.png)

## Bàn giao

- **strategy-user-needs-analyst:** chạy buổi thử với 5 người thật ở trên.
- **it-po:** đưa việc 1 và 2 vào đợt gần nhất; việc 3 ngay sau đó; để đèn cạn dần ngoài đường chính.
- **mkt-content:** nhấn vào "tiếng Việt, không quảng cáo, không thua, vào là chơi"; đừng hứa thử thách khi chưa có.
