import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

function flight(page: Page) {
  return page.frameLocator('iframe[title="Bưu Điện Trên Không"]');
}
async function openFlight(page: Page) {
  await page.getByRole("button", { name: "Chơi Bưu Điện Trên Không", exact: true }).click();
  await expect(flight(page).locator("body")).toHaveAttribute("data-screen", "title");
}

test("desktop Zephyr flight is playable after a fresh offline load", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Offline service worker test uses Chromium.");
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await openFlight(page);
  await flight(page).locator("canvas#game").focus();
  await page.keyboard.press("Enter");
  await expect(flight(page).locator("body")).toHaveAttribute("data-screen", "flight");
  const readThrottle = () => flight(page).locator("body").evaluate(() => (window as unknown as { __zephyr: { f: { throttle: string } } }).__zephyr.f.throttle);
  await page.keyboard.down("Space");
  await expect.poll(readThrottle).toBe("boost");
  await page.keyboard.up("Space");
  await page.keyboard.down("z");
  await expect.poll(readThrottle).toBe("brake");
  await page.keyboard.up("z");
  await page.keyboard.press("Escape");
  await expect(flight(page).locator("body")).toHaveAttribute("data-screen", "paused");
  await page.getByRole("button", { name: "Nhà Chơi", exact: true }).click();
  await expect(page.getByRole("button", { name: "Chơi Bưu Điện Trên Không", exact: true })).toBeVisible();
});

test("mobile Zephyr flight can steer, boost, pause, rotate and restore the record", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "Mobile pointer and offline regression test uses Chromium.");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await openFlight(page);
    const frame = flight(page);
    const body = frame.locator("body");
    await frame.getByRole("button", { name: /Đèo Bình Minh/ }).tap();
    await expect(body).toHaveAttribute("data-screen", "flight");
    const joystick = (await frame.locator("#joystick").boundingBox())!;
    const boost = (await frame.getByRole("button", { name: "Tăng tốc" }).boundingBox())!;
    const brake = (await frame.getByRole("button", { name: "Giảm tốc" }).boundingBox())!;
    const cdp = await context.newCDPSession(page);
    const steer = { id: 1, x: joystick.x + joystick.width * 0.85, y: joystick.y + joystick.height * 0.25 };
    const accelerate = { id: 2, x: boost.x + boost.width / 2, y: boost.y + boost.height / 2 };
    const slow = { id: 3, x: brake.x + brake.width / 2, y: brake.y + brake.height / 2 };
    const readControls = () => body.evaluate(() => {
      const engine = (window as unknown as { __zephyr: { f: { roll: number; lastInput: { boost: boolean; brake: boolean } } } }).__zephyr;
      return { bank: engine.f.roll, boostOn: engine.f.lastInput.boost, brakeOn: engine.f.lastInput.brake };
    });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [steer] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [steer, accelerate] });
    await expect.poll(async () => { const controls = await readControls(); return controls.bank > 0.1 && controls.boostOn; }).toBe(true);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(async () => (await readControls()).boostOn).toBe(false);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [slow] });
    await expect.poll(async () => (await readControls()).brakeOn).toBe(true);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    await expect.poll(async () => (await readControls()).brakeOn).toBe(false);
    await frame.getByRole("button", { name: "Tạm dừng" }).tap();
    await expect(body).toHaveAttribute("data-screen", "paused");
    await page.setViewportSize({ width: 844, height: 390 });
    await frame.getByRole("button", { name: "Tiếp tục" }).tap();
    await expect(body).toHaveAttribute("data-screen", "flight");
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(body).toHaveAttribute("data-screen", "paused");
    await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, value: false }); });
    await body.evaluate(() => {
      const { __zephyr: engine } = window as unknown as { __zephyr: { startRoute: (index: number) => void; setAssist: (active: boolean) => void; simulate: (steps: number) => void } };
      engine.startRoute(0);
      engine.setAssist(true);
      engine.simulate(7800);
    });
    await expect(frame.getByText("Giao thư thành công!")).toBeVisible();
    await expect(frame.getByText("★★★ · 3915 điểm")).toBeVisible();
    await page.getByRole("button", { name: "Nhà Chơi", exact: true }).click();
    await openFlight(page);
    await expect(flight(page).getByRole("button", { name: /Đèo Bình Minh.*3915 điểm/ })).toBeVisible();
  } finally {
    await context.close();
  }
});
