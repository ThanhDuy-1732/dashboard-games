import { expect, test } from "@playwright/test";

test("the home slider advances every five seconds and wraps through all games", async ({ page }) => {
  const start = new Date("2026-01-01T00:00:00Z");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  await page.goto("/");
  const slider = page.getByRole("region", { name: "Chọn trò để chơi" });
  const game = (name: string) => slider.getByRole("button", { name, exact: true });
  const choices = slider.getByRole("group", { name: "Chuyển đến trò chơi" });
  await expect(game("Xem Cờ Caro")).toBeVisible();
  const titles = await choices.getByRole("button").allTextContents();
  expect(titles).toEqual([
    "Cờ tỷ phú",
    "Cờ Caro",
    "Vườn Hoa",
    "Lò Gốm",
    "Thằn Lằn Núi Lửa",
    "Chợ Nổi Cuối Ngày",
    "Giao Hàng Phố Đèn",
    "Phiêu Lưu Đảo Đèn",
    "Bưu Điện Trên Không",
    "Vịnh Câu Cá",
    "Võ Đài Bến Đèn",
    "Hành Trình Cứu Sao",
    "Bí Ẩn Nhà Kính",
    "Rạp Bóng Giấy",
    "Bưu Thiếp Gấp",
    "Tiệm Băng Tua Ngược",
  ]);
  const first = titles[0]!;
  const last = titles.at(-1)!;

  await expect(game(first)).toBeVisible();
  await page.clock.runFor(4999);
  await expect(game(first)).toBeVisible();
  await page.clock.runFor(1);
  await expect(game(titles[1]!)).toBeVisible();
  for (const title of [...titles.slice(2), first]) {
    await page.clock.runFor(5000);
    await expect(game(title)).toBeVisible();
  }

  await page.clock.resume();
  await game("Tạm dừng tự động chuyển trò").click();
  await page.mouse.move(0, 0);
  await page.clock.runFor(5000);
  await expect(game(first)).toBeVisible();
  await game("Trò trước").click();
  await expect(game(last)).toBeVisible();
  await game("Trò tiếp theo").click();
  await expect(game(first)).toBeVisible();
  await game(`Xem ${last}`).click();
  await expect(game(last)).toBeVisible();
});
