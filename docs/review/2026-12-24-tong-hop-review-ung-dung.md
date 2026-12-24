# Tổng hợp review Nhà Chơi – 24/12/2026

Bản được review: nhánh `main` mới nhất (`8c9cf38`), chạy trên máy, Chromium, 6 cỡ màn hình (1440×900, 1280×640, 768×1024, 390×844, 360×640, 844×390). Chỉ review, không sửa code.

## Kết luận

1. Không có game nào hỏng hẳn: cả 19 game đều mở và chơi được (không có lỗi S1).
2. Layout vỡ tập trung ở điện thoại, nặng nhất khi xoay ngang.
3. Bốn game có hình yếu nhất: Võ Đài Bến Đèn (4), Sân Bóng Đèn Lồng (5), Thằn Lằn Núi Lửa (5), rồi Giao Hàng Phố Đèn (6).
4. Ba game dùng font không hợp tiếng Việt nên chữ ư/ơ có dấu bị méo ngay ở tiêu đề.

"Đã kiểm chứng" nghĩa là người điều phối đã tự xem lại ảnh, code hoặc chạy lại, ngoài kết quả của nhân viên review.

## Lỗi cần sửa trước (S2)

| # | Game | Lỗi | Chỗ sửa (từ `apps/web/`) | Kiểm chứng |
|---|---|---|---|---|
| 1 | Thằn Lằn Núi Lửa | Điện thoại dọc: sang làn trái là nhân vật bị cắt một nửa ở mép ([ảnh](anh/hanhdong-dino-phone-lan-trai-mat-nguoi.png)) | `src/dino/scene.ts:130`, camera lệch phải 0,65 | Đã kiểm chứng |
| 2 | Vườn Hoa | Hết ván trên màn thấp không thấy thông báo thắng/thua; kết quả nằm phía trên, trang không cuộn tới ([ảnh](anh/giaido-vuonhoa-thang-khong-thay-ket-qua-laptop.png)) | `src/flower/Screen.tsx:206` | Đã kiểm chứng |
| 3 | Cứu Sao, Đảo Đèn, Bưu Điện | Font "Iowan Old Style" làm méo dấu của ư/ơ: "Cứu", "Khởi hành" ([ảnh](anh/khampha-wick-loi-dau.png)) | `public/wick/styles.css:9`, `public/flightgame/src/config.js:6`, `public/zephyr/src/config.js:18` | Đã kiểm chứng ở Cứu Sao và Đảo Đèn; Bưu Điện dùng cùng font. Chỉ kiểm tra trên macOS |
| 4 | Bí Ẩn Nhà Kính | Sổ ghi chép: hai cột chữ đè nhau, còn "WHAT YOU HAVE NOTICED" ([ảnh](anh/khampha-glasswing-so-ghi-chep-de-chu.png)) | `public/glasswing/src/screens.js:209-227` | Đã kiểm chứng |
| 5 | Bí Ẩn Nhà Kính | Điện thoại dọc: cảnh chỉ còn 390×244, chữ trong cảnh không đọc được ([ảnh](anh/khampha-glasswing-phone-chu-nho.png)); xoay ngang thì cảnh cao hơn khung ([ảnh](anh/khampha-glasswing-ngang-bi-cat.png)) | Bố cục điện thoại của game | Đã kiểm chứng màn dọc |
| 6 | Hành Trình Cứu Sao | Điện thoại: hướng dẫn chìm vào mặt trời ([ảnh](anh/khampha-wick-phone-mo-dau.png)) | `public/wick/styles.css` | Đã kiểm chứng |
| 7 | Võ Đài Bến Đèn | Điện thoại: trận đấu chỉ chiếm khoảng 1/4 màn hình, còn lại là khoảng đen ([ảnh](anh/hanhdong-spark-phone-hinh-nho.png)) | `public/spark/mobile.css:2-3,12,17` | Đã kiểm chứng |
| 8 | Cờ Caro | Xoay ngang: nút "Đánh" ở trên đầu, bàn cờ kéo dài xuống 1239px trên màn cao 390px ([ảnh](anh/giaido-caro-nut-danh-xa-ban-landscape.png)) | `src/caro/caro.css:320` | Đã kiểm chứng |
| 9 | Rạp Bóng Giấy, Bưu Thiếp Gấp, Tiệm Băng | Xoay ngang: phần đầu trang cao 289/390px, gần như không còn chỗ cho game ([ảnh](anh/giaido-buuthiep-dau-trang-che-game-landscape.png)) | `src/puzzles/Screen.tsx:87-110` | Theo số đo của nhân viên |
| 10 | Cờ tỷ phú | Bàn 40 ô trên điện thoại: tên ô 5px, giá 4,5px ([ảnh](anh/giaido-cotyphu-chu-5px-phone.png)). Chạm vào ô thì đọc được | Đề xuất: mặc định bàn nhỏ trên điện thoại hoặc cho phóng to | Đã kiểm chứng |

## Lỗi khó chịu (S3) nên sửa cùng đợt

**Sửa nhanh**
- Đảo Đèn: chữ căn giữa bị lệch trái và lòi khỏi bảng tạm dừng; `public/flightgame/src/screens.js:72` trừ `w`, đúng ra là `w / 2`. *Đã kiểm chứng.*
- Nhà Kính: nút "Kéo tay nắm — the moon is full" còn tiếng Anh; `public/glasswing/src/zooms.js:226`. *Đã kiểm chứng trong code.*
- Nhà Kính: ba vật phẩm hiện như đã có dù chưa nhặt; chữ trên thẻ treo tràn ra ngoài. *Đã kiểm chứng.*
- Bến Đèn: chữ trên nút đang chọn nhòe thành cục; `public/spark/src/render/hud.js:14-16`. *Đã kiểm chứng.*
- Bến Đèn: chữ trong Bảng chiêu đè nhau; `public/spark/src/render/screens.js:93-94`.
- Bưu Điện: thanh thời gian bão lệch khỏi khung; `public/zephyr/src/hud.js:81-86`.
- Cờ tỷ phú: huy hiệu chủ đất che chữ đầu tên ô ("uyên Quang"); `src/styles.css:2255`. *Đã kiểm chứng.*
- Cờ tỷ phú online: ai cũng mặc định chọn ô tô nên người vào bằng link mời gặp lỗi trùng quân; `src/screens/Setup.tsx:43`. *Đã kiểm chứng trong code.*
- Thằn Lằn: mở game là bảng tự cuộn, xoay ngang mất tiêu đề; `src/dino/Screen.tsx:145`.
- Cứu Sao: nút "Đào / Cất cánh" bị cắt chữ trên điện thoại.

**Cần chỉnh bố cục**
- Đua Xe: xe phía sau phóng to che xe mình. *Đã kiểm chứng ảnh; vị trí code `public/kart/src/render.js:54` mới là nghi ngờ.*
- Tò He xoay ngang: nút "Vào đấu" cắt ngang hàng đấu sĩ, che phần chọn đối thủ. *Đã kiểm chứng.*
- Lò Gốm: xoay ngang thì khay mảnh ở ngoài màn; thắng xong nút "Màn tiếp theo" bị che trên điện thoại nhỏ.
- Bưu Điện, Đảo Đèn, Câu Cá trên điện thoại dọc: vùng chơi nhỏ, chữ 4–8px; vẫn hướng dẫn phím bàn phím.
- Chợ Nổi: điện thoại phải cuộn để bấm "Giao hàng"; thoát ra là mất ván và kết quả (`src/market/Screen.tsx:36-37`, chỉ giữ trong bộ nhớ; *đã kiểm chứng trong code*).
- Giải đố: thanh kết quả nằm dưới mép màn, kể cả trên máy tính.
- "Luật chơi" ở trang chủ chỉ hiện luật Cờ tỷ phú mà không ghi tên game.

Danh sách đủ, gồm lỗi vặt, nằm trong ba báo cáo nhóm.

## Hình ảnh, xếp từ yếu nhất

| Game | Điểm | Vấn đề | Đề xuất |
|---|---|---|---|
| Võ Đài Bến Đèn | 4 | Người que màu phẳng, tay chân rời, cảnh tối | Vẽ lại nhân vật; hoặc gộp vào Tò He vì trùng thể loại |
| Sân Bóng Đèn Lồng | 5 | Cầu thủ khối hộp nhỏ, khán giả là cột màu không mặt | Dựng lại cầu thủ, khán giả; đèn sáng rõ hơn |
| Thằn Lằn Núi Lửa | 5 | Đá nâu thô, dung nham một màu, giáp là lưới dây; khác hẳn ảnh bìa | Dung nham có chuyển động và phát sáng, giáp mờ, đổi mô hình khủng long |
| Giao Hàng Phố Đèn | 6 | Đèn lồng là quả cầu nâu không sáng cả ban đêm; phố vắng | Cho đèn phát sáng, thêm người và biển hiệu |
| Vịnh Câu Cá | 6 | Cá và đáy biển phẳng | Thêm lớp nền, chi tiết cá |
| Cờ Caro | 6 | Quân chỉ là chữ X/O | Dùng quân đất nặn như biểu tượng của game |
| Bưu Điện, Chợ Nổi, Lò Gốm, Rạp Bóng, Bưu Thiếp, Tiệm Băng | 7 | Chỉn chu | Chỉ cần tinh chỉnh |
| Đua Xe, Tò He, Đảo Đèn, Nhà Kính, Cứu Sao, Cờ tỷ phú, Vườn Hoa | 8 | Đẹp, có phong cách riêng | Giữ |

**Ảnh bìa trang chủ (7):** trộn ba phong cách: biểu tượng đất nặn, ảnh chụp còn dính bảng điểm, biểu tượng phẳng. Ba ảnh còn tiếng Anh ("GLASSWING HOUR", "RING 3 OF 6"). Trên điện thoại nhãn tên che 35–48% nhiều ô ảnh.

Điểm hình ảnh là đánh giá chủ quan của từng nhân viên theo cùng một thang.

## Đã nghi nhưng không phải lỗi

Nhóm Hành động chưa kết luận được nút đánh cảm ứng ở Bến Đèn và Tò He. Người điều phối thử lại: cả hai đều ra đòn và trừ máu đối thủ.

## Chưa kiểm tra

Điện thoại thật, Safari, Firefox, âm thanh, chơi khi mất mạng, tốc độ khung hình, độ khó. Một số màn sau (Chợ Nổi 2–9, Hành trình của Vườn Hoa, Lò Gốm màn 3) và màn cuối ván Cờ tỷ phú. Game tay lái và đối kháng do script chơi.

## Đề xuất thứ tự làm

1. **Đợt 1, phòng IT:** 10 lỗi S2 và nhóm "Sửa nhanh".
2. **Đợt 2, phòng IT:** bố cục điện thoại xoay ngang cho game bàn và giải đố; vùng chơi của game bay, câu cá; lưu ván Chợ Nổi.
3. **Đợt 3, phòng Design rồi IT:** làm lại hình Thằn Lằn, Bóng Đèn Lồng, đèn lồng ở Giao Hàng; quyết định vẽ lại hay bỏ Bến Đèn; thống nhất ảnh bìa.

## Báo cáo từng nhóm

- [Hành động](2026-12-24-hanhdong.md): 6 game
- [Khám phá](2026-12-24-khampha.md): 6 game
- [Trang chủ, cờ và giải đố](2026-12-24-giaido.md): trang chủ và 7 game
