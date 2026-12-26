# Nhà Chơi

**Người Thắp Đèn** (Wickwold: The Long Dusk) là trò phiêu lưu thế giới mở: đi qua bảy vùng của Xứ Đèn, giúp bốn nhân vật và thắp năm tháp đèn để gọi bình minh. Máy tính dùng A/D để đi, Shift chạy, Space nhảy (giữ để lượn), E tương tác, M mở bản đồ, P tạm dừng; điện thoại có nút cảm ứng. Hành trình đang dở và kỷ lục lưu trên thiết bị, chơi offline sau khi PWA tải dữ liệu.

**Đua Xe Thủy Triều** (Tideline Rally) có ba đường đua kart, năm đối thủ và bốn vật phẩm. Máy tính dùng phím mũi tên, giữ Shift để trượt, E để dùng vật phẩm; điện thoại có nút cảm ứng và tự chạy ga. Kỷ lục lưu trên thiết bị, chơi offline sau khi PWA tải dữ liệu.

**Vịnh Câu Cá**, **Võ Đài Bến Đèn** và **Hành Trình Cứu Sao** bổ sung ba thể loại câu cá, đối kháng và phiêu lưu vũ trụ. Cả ba có điều khiển cảm ứng và chơi offline khi PWA đã tải dữ liệu; tiến độ câu cá và hành trình vũ trụ lưu trên thiết bị.

**Bí Ẩn Nhà Kính** (Glasswing Hour) là trò giải đố thoát phòng với ba ổ khóa, điều khiển cảm ứng, giao diện tiếng Việt, lưu tiến độ cục bộ và chơi offline sau khi PWA tải dữ liệu.

**Bưu Điện Trên Không (Zephyr Post)** có ba chuyến bay đưa thư qua thung lũng, hẻm núi giông bão và vùng cực quang. Dùng phím mũi tên, Space/Shift tăng tốc, Z/X giảm tốc hoặc cần lái và nút cảm ứng trên điện thoại. Điểm cao, sao và âm thanh lưu riêng trên thiết bị, hỗ trợ offline sau khi PWA tải đủ dữ liệu.

**Phiêu Lưu Đảo Đèn (Lanternwing)** có ba chuyến bay vượt vòng sáng, thu thập đèn và hạ cánh. Chọn trò chơi ở trang Khám phá. Máy tính dùng phím mũi tên, Space để tăng tốc và Z để giảm tốc. Điện thoại dùng cần lái cảm ứng, giữ nút tăng/giảm tốc và có thể xoay ngang. Điểm cao, sao và tùy chọn âm thanh được lưu trên thiết bị. Game chơi offline khi PWA đã tải đủ dữ liệu.

**Rạp Bóng Giấy**, **Bưu Thiếp Gấp** và **Tiệm Băng Tua Ngược** có 10 màn giải đố mỗi game. Mở từ trang Khám phá, chơi offline trên bản web/PWA sau lần tải đầu, và tiếp tục ở màn đầu tiên chưa hoàn thành trên thiết bị. Mỗi màn có 1–3 sao tùy số lỗi hoặc gợi ý, lưu kỷ lục tốt nhất. Thử thách hằng ngày đổi theo giờ Việt Nam (UTC+7), chơi độc lập với hành trình; sáu thành tích mỗi game được lưu cùng tiến độ.

**Vườn Hoa** có Chơi nhanh, Hành trình 12 màn và **Vườn khóa bí ẩn**, với hoa phong cách 3D, kéo đổi chỗ ghép 3, combo và lưu riêng từng chế độ. Xem [hướng dẫn Vườn Hoa](docs/runbooks/flower.md).

**Lò Gốm** có ba màn xếp khối và chế độ **Vô tận** với bàn 8 × 8, 9 × 9 hoặc 10 × 10. Trong Vô tận, hoàn thành các đơn hàng luân phiên để nhận điểm thưởng. **Lò Khóa** dùng bàn 8 × 8 với năm ô mở theo lượt đặt hoặc số hàng, cột đã xóa. Tiến độ mỗi chế độ được lưu riêng. Chọn **Chơi Lò Gốm** ở trang Khám phá để bắt đầu hoặc tiếp tục. Bản PWA chơi offline sau khi đã tải đủ dữ liệu lần đầu.

Dashboard game với Cờ tỷ phú truyền thống, web/PWA trước rồi Android/iOS dùng chung lõi luật và giao diện.

Web/PWA đã đạt WEB-PASS (A1–A10): luật truyền thống đầy đủ, offline với 1–5 máy, tự lưu/tiếp tục, phòng online 2–6 người và cài PWA. Android/iOS đã dựng và chạy thử trên giả lập (B1), có lưu/tiếp tục, xử lý Back và chuyển nền. Bluetooth và chơi online mobile qua HTTPS chưa nghiệm thu.

Triển khai theo `docs/superpowers/plans/2026-11-17-game-hub-implementation.md`. `design/` là bản mẫu tương tác, không phải game hoàn chỉnh. Workspace sản phẩm ở `apps/` và `packages/`.

**Võ Đài Tò He** là trò đối kháng 2D với sáu con tò he. Mỗi pha bắt bài (gạt đòn, phạt đòn hụt, phạt sau đỡ, chặn đòn nhảy, cướp nhịp, phá thế đỡ) cho một cục bột; đủ ba cục thì nút Chiêu thành tuyệt chiêu. Có bốn chế độ: Đấu máy ba mức, Leo tháp sáu tầng, Phòng tập và Hai người trên một bàn phím. Phím: A D đi, W nhảy, S đỡ, F G H đánh; bên phải dùng phím mũi tên và J K L. Điện thoại dùng nút cảm ứng. Tiến độ tháp lưu trên thiết bị, chơi offline khi PWA đã tải đủ dữ liệu. Luật nằm ở `apps/web/src/tohe/game.ts`, chỉ số đấu sĩ ở `roster.ts`.

**Đám Cưới Chuột** là game xây bộ bài. Đoàn chuột đưa kiệu hoa qua bảy chặng có mèo chặn đường; mèo rình ngay những lá trên tay. Đánh lá đang bị rình để cứu và hưởng phần Liều, hoặc để mèo ăn lễ vật cho bớt hung hăng. Sau mỗi chặng chọn một trong ba lá. Có 24 loại lá, bảy loại mèo và ba mức; thắng thì mở mức sau và lá mới. Chuyến đang đi được lưu trên thiết bị, chơi offline khi PWA đã tải đủ dữ liệu. Luật nằm ở `apps/web/src/wedding/game.ts`, số liệu ở `data.ts`; `bot.ts` là máy chơi thử để `wedding-balance.test.ts` kiểm tra độ khó.

**Giao Hàng Phố Đèn** là trò lái xe máy 3D giao hàng qua khu phố, có ba ca (Chiều vàng, Giờ tan tầm, Đêm mưa). Mỗi đơn giao xong thắp sáng đèn lồng của một khu nhà. Xe tự chạy; dùng ← → để lái, Space để phanh, ↑ để tăng tốc, hoặc nút cảm ứng trên điện thoại. Âm thanh tổng hợp bằng Web Audio, tắt bằng phím M hoặc nút loa. Kỷ lục lưu trên thiết bị, chơi offline khi PWA đã tải đủ dữ liệu. Luật nằm ở `apps/web/src/delivery/game.ts`.

**Sân Bóng Đèn Lồng** là trò bóng đá đường phố 3D, 5 đấu 5, mỗi trận 3 phút. Mỗi đường chuyền từ 5 m trở lên thắp một đèn lồng (tối đa năm); càng nhiều đèn, cú sút càng nhanh và chính xác, mất bóng thì đèn tắt. Có Giao hữu với ba độ khó và Cúp Phố Đèn ba trận. Bàn phím: WASD hoặc phím mũi tên để chạy, J chuyền hoặc đổi người, giữ K để sút hoặc bấm K để cướp bóng, Shift tăng tốc, M tắt tiếng; điện thoại dùng cần ảo và ba nút. Tiến độ lưu trên thiết bị, chơi offline khi PWA đã tải đủ dữ liệu. Luật nằm ở `apps/web/src/football/game.ts`, máy đá ở `ai.ts`, số cân bằng ở `pitch.ts`.

## Phát triển

Node 24, npm workspaces. Sau khi checkout: `npm ci`.

- `npm run dev:web`: giao diện web ở cổng 5173.
- `npm run dev:server`: backend online ở cổng 3001.
- `npm test`: kiểm thử core/protocol và các phần đã hoàn thành.
- `npm run typecheck`, `npm run lint`, `npm run build`: kiểm tra và build các workspace.

Bộ luật: `docs/rules/classic-v1.md`. Các phase chưa hoàn thành không được coi là tính năng đã hoạt động.

Hướng dẫn chạy, cấu hình và giới hạn: [web runbook](docs/runbooks/web.md). Bằng chứng nghiệm thu: [WEB-PASS](docs/runbooks/web-verification.md). Runtime audit không báo lỗ hổng; full audit còn cảnh báo ở công cụ phát triển, ghi cụ thể trong runbook.

## Mobile và trạng thái phase

- A1–A10: WEB-PASS, web/PWA online 2–6 người và offline với máy.
- B1: Android/iOS đã build và kiểm tra trên giả lập. Xem [hướng dẫn mobile](apps/mobile/README.md).
- B2: codec frame đã có kiểm tra; chưa tích hợp/kiểm chứng radio vì người dùng chưa có thiết bị thật.
- B3: chưa bắt đầu, chờ gate Bluetooth.
- B4: xử lý vòng đời native và Back đã có, kiểm tra giả lập; chơi chéo mobile–web chờ máy chủ HTTPS, chưa có kiểm tra Bluetooth nền.
- B5: chưa MOBILE-PASS, chưa ký/phát hành Store.

Build: `npm run build:mobile`, `npm run build:android`, `npm run build:ios`. APK debug ở `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`; iOS simulator app ở `apps/mobile/build/ios/Build/Products/Debug-iphonesimulator/App.app`.

[Bằng chứng và phần chưa kiểm tra](mobile-evidence/release-checks.md), [gate Bluetooth](mobile-evidence/bluetooth-spike.md), [các quyết định khi triển khai](docs/runbooks/implementation-decisions.md).

## Lưu online với Neon

Đã thêm lưu bền phòng/trạng thái online, proof dạng hash và phản hồi lệnh để khôi phục sau khi backend restart. Đặt DATABASE_URL ở backend hoặc root .env (không commit). Khi NODE_ENV=production, thiếu DATABASE_URL sẽ dừng. Backend chỉ chạy một instance; frontend vẫn deploy Vercel riêng.

[Hướng dẫn Neon](docs/runbooks/neon.md). `npm run test:database` chạy kiểm tra tích hợp thật bằng scope test riêng; suite mặc định không ghi vào database thật.
