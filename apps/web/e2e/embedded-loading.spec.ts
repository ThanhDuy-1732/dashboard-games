import { expect, test } from "@playwright/test";
import { rmSync, writeFileSync } from "node:fs";

const titles = [
  "Phiêu Lưu Đảo Đèn", "Bưu Điện Trên Không", "Vịnh Câu Cá",
  "Võ Đài Bến Đèn", "Hành Trình Cứu Sao", "Bí Ẩn Nhà Kính",
  "Đua Xe Thủy Triều", "Người Thắp Đèn",
];

test("all embedded games load while a legacy service worker still controls the page", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium");
  const worker = "apps/web/dist/legacy-embedded-worker.js";
  // Earlier deployed workers treated every new game navigation as an app-shell navigation.
  writeFileSync(worker, `
    self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
    self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
    self.addEventListener("fetch", event => {
      if (event.request.mode === "navigate" && !new URL(event.request.url).pathname.startsWith("/flightgame/")) {
        event.respondWith(fetch("/index.html"));
      }
    });
  `);
  try {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.evaluate(() => navigator.serviceWorker.register("/legacy-embedded-worker.js"));
    await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith("/legacy-embedded-worker.js"));
    for (const title of titles) {
      await page.getByRole("button", { name: "Chơi " + title, exact: true }).click();
      const frame = page.frameLocator('iframe[title="' + title + '"]');
      await expect(frame.locator("canvas").first()).toBeVisible();
      await expect(frame.locator("body")).not.toContainText("Chọn trò để chơi");
      await expect.poll(() => frame.locator("body").evaluate(() => {
        const w = window as unknown as Record<string, unknown>;
        return Boolean(w.__lanternwing || w.__zephyr || w.__gloam || w.__spark || w.wickfall || w.__glasswing || w.__tideline || w.__wickwold);
      })).toBe(true);
      await page.getByRole("button", { name: "Nhà Chơi", exact: true }).click();
      await expect(page.locator("iframe")).toHaveCount(0);
    }
  } finally {
    rmSync(worker, { force: true });
  }
});

test("a bad game document shows a retry instead of nesting the app", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, serviceWorkers: "block" });
  try {
    const page = await context.newPage();
    await page.route("**/glasswing/index.html", route => route.fulfill({
      contentType: "text/html",
      body: "<html><head><title>Nhà Chơi</title></head><body>Trang chủ</body></html>",
    }));
    await page.goto("/");
    await page.getByRole("button", { name: "Chơi Bí Ẩn Nhà Kính", exact: true }).click();
    await expect(page.getByText("Không tải được trò chơi. Hãy kết nối mạng và thử lại.")).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    await page.unroute("**/glasswing/index.html");
    await page.getByRole("button", { name: "Thử lại", exact: true }).click();
    await expect.poll(() => page.frameLocator('iframe[title="Bí Ẩn Nhà Kính"]').locator("body").evaluate(() => Boolean((window as unknown as Record<string, unknown>).__glasswing))).toBe(true);
  } finally {
    await context.close();
  }
});

test("the current service worker leaves future game paths alone", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium");
  const fixture = "apps/web/dist/future-game.html";
  writeFileSync(fixture, "<!doctype html><html><head><title>Future game</title></head><body>Game</body></html>");
  try {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await page.goto("/future-game.html");
    await expect(page).toHaveTitle("Future game");
  } finally {
    rmSync(fixture, { force: true });
  }
});
