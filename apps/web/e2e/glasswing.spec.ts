import { expect, test } from "@playwright/test";

test("escape room touch controls complete a saved game offline", async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== "chromium");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.setOffline(true);
    const open = async () => {
      await page.getByRole("button", { name: "Chơi Bí Ẩn Nhà Kính", exact: true }).click();
      return page.frameLocator('iframe[title="Bí Ẩn Nhà Kính"]');
    };
    let frame = await open();
    const tap = (name: string) => frame.getByRole("button", { name, exact: true }).tap();
    await tap("Bắt đầu");
    await tap("Ô cửa trăng");
    await expect(frame.locator("#mobile")).toContainText("Trăng khuyết 3★");
    await tap("Đóng");
    await tap("Tủ dụng cụ");
    for (const digit of ["3", "6", "2"]) await tap(digit);
    await tap("✓ Mở");
    await expect(frame.getByRole("button", { name: "KÉO", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Nhà Chơi", exact: true }).click();
    await page.reload();
    frame = await open();
    await tap("Tiếp tục");
    if (await frame.getByRole("button", { name: "Về căn phòng", exact: true }).count()) await tap("Về căn phòng");
    await tap("KÉO");
    await tap("Tủ hạt giống");
    await tap("Tủ hạt giống");
    for (const [label, count] of [["Lá", 4], ["Nụ", 2], ["Hoa", 7]] as const) {
      for (let i = 0; i < count; i++) await tap("+ " + label);
    }
    await tap("Xoay tay nắm");
    await expect(frame.getByRole("button", { name: "BÌNH TƯỚI", exact: true })).toBeEnabled();
    await expect(frame.getByRole("button", { name: "Chậu hoa trăng", exact: true })).toBeVisible();
    await tap("BÌNH TƯỚI");
    await tap("Chậu hoa trăng");
    await expect(frame.locator("#mobile")).toContainText("Hoa trăng nở", { timeout: 10000 });
    await tap("Chậu hoa trăng");
    await tap("CHÌA HOA TRĂNG");
    await tap("Cổng trăng");
    await tap("Gắn chìa khóa");
    for (let i = 0; i < 4; i++) await tap("Xoay ▶");
    await tap("Kéo tay nắm");
    await expect(frame.getByRole("heading", { name: "Bạn đã thoát ra! ★ 3" })).toBeVisible({ timeout: 10000 });
    expect(await frame.locator("body").evaluate(() => localStorage.getItem("glasswing.progress.v1"))).toBeNull();
  } finally { await context.close(); }
});

test("escape room pans sideways on an upright phone without opening objects", async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== "chromium");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await page.getByRole("button", { name: "Chơi Bí Ẩn Nhà Kính", exact: true }).click();
    const frame = page.frameLocator('iframe[title="Bí Ẩn Nhà Kính"]');
    await frame.getByRole("button", { name: "Bắt đầu", exact: true }).tap();
    const state = () => frame.locator("#stage").evaluate(stage => ({
      left: stage.scrollLeft, room: stage.scrollWidth,
      zoom: (window as unknown as { __glasswing: { zoom: { kind: string } | null } }).__glasswing.zoom?.kind ?? null,
    }));
    await expect.poll(async () => (await state()).room).toBeGreaterThan(500);
    const start = (await state()).left;
    // The swipe starts on the tool locker, which a tap would open.
    const locker = async () => {
      const box = (await frame.locator("#game").boundingBox())!;
      return { x: box.x + box.width * (568 / 1280), y: box.y + box.height * (490 / 800) };
    };
    const { x, y } = await locker();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let i = 1; i <= 6; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - i * 15, y }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(async () => (await state()).left).toBeGreaterThan(start + 30);
    expect((await state()).zoom).toBeNull();
    const target = await locker();
    await page.touchscreen.tap(target.x, target.y);
    await expect.poll(async () => (await state()).zoom).toBe("keypad");
  } finally { await context.close(); }
});
