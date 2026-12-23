import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/** Đo sau khi khung hình mới đã vẽ xong: ResizeObserver chỉnh cỡ quân cờ ngay trước lúc vẽ. */
const fitsWidth = (page: Page) =>
  page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
    return document.documentElement.scrollWidth <= innerWidth;
  });

test("keyboard_dialogs_and_responsive_game_are_accessible", async ({
  page,
}) => {
  await page.goto("/");
  const rules = page
    .getByRole("button", { name: "Luật chơi", exact: true })
    .first();
  await rules.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Luật chơi Cờ tỷ phú" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(rules).toBeFocused();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await fitsWidth(page)).toBe(true);
  }
  await page.getByRole("button", { name: "Chơi Cờ tỷ phú" }).click();
  await page.getByRole("textbox", { name: "Tên của bạn" }).fill("Bàn phím");
  await page.getByRole("button", { name: "Bắt đầu ván", exact: true }).click();
  await page.locator(".board").waitFor();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await fitsWidth(page)).toBe(true);
  }
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    scan.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        message: n.failureSummary,
      })),
    })),
  ).toEqual([]);
  const tile = page.locator(".board-cell").nth(1);
  await tile.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tile).toBeFocused();
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
  ).toBe(true);
});
test("resizing_during_a_move_keeps_pawns_on_the_board", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await page.getByRole("button", { name: "Chơi Cờ tỷ phú" }).click();
  await page.getByRole("textbox", { name: "Tên của bạn" }).fill("Xoay máy");
  await page.getByRole("button", { name: "Bắt đầu ván", exact: true }).click();
  await page.locator(".board").waitFor();
  // Giữ quân cờ ở giữa đường đi để lần đổi cỡ nào cũng rơi đúng lúc đang chạy.
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      if (this.matches(".board-pawn")) {
        animation.pause();
        (window as unknown as { pawnMoved: boolean }).pawnMoved = true;
      }
      return animation;
    };
  });
  const roll = page.getByRole("button", { name: /^Gieo/ });
  await expect(async () => {
    if (await roll.isEnabled({ timeout: 100 }).catch(() => false)) await roll.click({ timeout: 500 });
    expect(await page.evaluate(() => "pawnMoved" in window)).toBe(true);
  }).toPass({ timeout: 15_000 });
  await page.setViewportSize({ width: 360, height: 1000 });
  expect(await fitsWidth(page)).toBe(true);
});
test("supports_legacy_webviews_without_native_dialog_methods", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(HTMLDialogElement.prototype, "close", {
      value: undefined,
      configurable: true,
    });
  });
  await page.goto("/");
  const trigger = page
    .getByRole("button", { name: "Luật chơi", exact: true })
    .first();
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("dialog", { name: "Luật chơi Cờ tỷ phú" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mình hiểu rồi" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
