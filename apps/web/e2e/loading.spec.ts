import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

for (const { name, file } of [
  { name: "Võ Đài Tò He", file: /\/assets\/Screen-.*\.js/ },
  { name: "Võ Đài Bến Đèn", file: "**/spark/src/main.js" },
]) {
  test(`${name} hiện hiệu ứng chờ cho tới khi game sẵn sàng`, async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route(file, async (route) => { await held; await route.continue(); });
    await page.goto("/");
    await page.getByRole("button", { name: `Chơi ${name}`, exact: true }).click();
    const loading = page.getByRole("status").filter({ hasText: `Đang mở ${name}…` });
    await expect(loading).toBeVisible();
    await expect(loading.locator(".game-loading-lantern")).toBeVisible();
    expect((await loading.locator(".game-loading-lantern").boundingBox())!.height).toBeGreaterThan(80);
    release();
    await expect(loading).toHaveCount(0);
    await expect(page.getByRole("region", { name }).locator("canvas, iframe").first()).toBeVisible();
  });
}
