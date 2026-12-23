import { expect, test } from "@playwright/test";

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

const title = "Bưu Thiếp Gấp";
const orders = [
  ["trái", "phải", "dưới", "trên"],
  ["phải", "trên", "trái", "dưới"],
  ["dưới", "trái", "trên", "phải"],
  ["trái", "dưới", "phải", "trên"],
  ["phải", "dưới", "trên", "trái"],
  ["trên", "phải", "trái", "dưới"],
  ["dưới", "phải", "trái", "trên"],
  ["góc trên trái", "phải", "trái", "góc dưới phải", "trên", "dưới"],
  ["dưới", "góc dưới phải", "trên", "góc trên trái", "trái", "phải"],
  ["phải", "góc trên trái", "dưới", "trái", "góc dưới phải", "trên"],
];

test("all ten postcards can be solved with touch, including the two diagonal folds", async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Chơi Bưu Thiếp Gấp", exact: true }).tap();
  for (const [index, answer] of orders.entries()) {
    const frame = page.frameLocator(`iframe[title="${title}, màn ${index + 1}"]`);
    const fold = (edge: string) => frame.getByRole("button", { name: `Gấp mép ${edge}`, exact: true }).tap();
    await expect(frame.locator(".hotspot:visible")).toHaveCount(answer.length);
    if (index === 9) {
      const wrong = [answer[1]!, answer[0]!, ...answer.slice(2)];
      for (const edge of wrong) await fold(edge);
      await expect(frame.getByRole("status")).toContainText("Thứ tự đang lệch mẫu");
      await expect(frame.locator("#current-pattern")).not.toHaveText((await frame.locator("#target-pattern").textContent())!);
      await frame.getByRole("button", { name: "Gợi ý" }).tap();
      await expect(frame.locator("#undo")).toHaveAttribute("data-suggested", "");
      await frame.getByRole("button", { name: "Gấp lại" }).tap();
    }
    for (const edge of answer) await fold(edge);
    await expect(frame.getByRole("status")).toContainText("Bưu thiếp của bạn đã sẵn sàng.");
    if (index >= 3) await expect(frame.locator("#current-pattern")).toHaveText((await frame.locator("#target-pattern").textContent())!);
    if (index < orders.length - 1) await page.getByRole("button", { name: "Màn tiếp theo" }).tap();
  }
  await expect(page.getByText("Bạn đã hoàn thành cả 10 màn!")).toBeVisible();
  await page.locator(".puzzle-back").tap();
  await page.reload();
  await page.getByRole("button", { name: "Chơi Bưu Thiếp Gấp", exact: true }).tap();
  await expect(page.getByText("10/10 màn đã hoàn thành")).toBeVisible();
});
