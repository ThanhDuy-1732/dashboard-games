# Võ Đài Tò He Implementation Plan

**Goal:** Game đối kháng 2D offline với sáu đấu sĩ tò he và cơ chế bắt bài.
**Architecture:** Mô phỏng thuần 60 bước/giây trong `apps/web/src/tohe/game.ts`, vẽ Canvas 2D ở `draw.ts`, màn hình React ở `Screen.tsx`.
**Tech Stack:** React, Canvas 2D, Web Audio; không thêm thư viện.
**Spec:** `docs/superpowers/specs/2026-12-23-vo-dai-to-he-design.md`

## Review Focus

- Chạm rất nhanh (dưới một khung hình) vẫn phải ra đòn.
- Giữ nút không tự lặp đòn; giữ Đỡ không tự gạt được.
- Hai bên cùng gục hoặc hết giờ bằng sức: trận vẫn kết thúc.
- Dữ liệu lưu hỏng hoặc bị chặn: game vẫn mở và báo khi không lưu được.
- Ẩn tab hoặc xoay máy giữa trận: tạm dừng, không kẹt nút.

## Tasks

- [x] 1. `roster.ts`, `game.ts`: `createMatch(defs, options)`, `stepMatch(match, inputs)`; test sáu pha bắt bài, nối đòn, đỡ, hết giờ.
- [x] 2. `ai.ts`: `createCpu(level, seed)`, `think(cpu, match, side): Input`; test mọi trận kết thúc, thứ tự độ khó, cân bằng.
- [x] 3. `save.ts`, `sound.ts`: tiến độ tháp, bật tắt tiếng; test dữ liệu hỏng.
- [x] 4. `draw.ts`, `figures.ts`: đấu sĩ, sân, hạt bột, máy quay.
- [x] 5. `Screen.tsx`, `tohe.css`, đăng ký trong `App.tsx`, `Home.tsx`, `GameArt.tsx`, README, ảnh bìa.
- [x] 6. `e2e/tohe.spec.ts`: bàn phím, cảm ứng, offline, tạm dừng; chạy toàn bộ test, lint, typecheck, build.
