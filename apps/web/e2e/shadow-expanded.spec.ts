import { expect, test } from "@playwright/test";

test("all ten shadow puzzles can be completed with hints, including the top projection", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Chơi Rạp Bóng Giấy", exact: true }).click();
  for (let level = 1; level <= 10; level++) {
    const frame = page.frameLocator(`iframe[title="Rạp Bóng Giấy, màn ${level}"]`);
    const status = frame.getByRole("status");
    await expect(frame.getByRole("heading", { name: "Rạp Bóng Giấy", level: 1 })).toBeVisible();
    for (let move = 0; move < 40; move++) {
      if ((await status.textContent())?.includes("đã khớp bóng!")) break;
      await frame.getByRole("button", { name: "Gợi ý", exact: true }).click();
      await frame.locator('.cell[data-hint="true"]').click();
    }
    await expect(status).toContainText("đã khớp bóng!");
    await expect(page.locator(".puzzle-progress")).toHaveText(`${level}/10 màn đã hoàn thành`);
    if (level < 10) await page.getByRole("button", { name: "Màn tiếp theo" }).click();
  }
  await expect(page.getByText("Bạn đã hoàn thành cả 10 màn!")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
