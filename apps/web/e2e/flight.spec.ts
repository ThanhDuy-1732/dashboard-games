import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

function flight(page: Page) {
  return page.frameLocator('iframe[title="Phiêu Lưu Đảo Đèn"]');
}
async function openFlight(page: Page) {
  await page.getByRole("button", { name: "Chơi Phiêu Lưu Đảo Đèn", exact: true }).click();
  await expect(flight(page).locator("body")).toHaveAttribute("data-screen", "title");
}

test("desktop flight is playable after a fresh offline load", async ({ page, context, browserName }) => {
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
  await page.keyboard.press("Escape");
  await expect(flight(page).locator("body")).toHaveAttribute("data-screen", "pause");
  await page.getByRole("button", { name: "Nhà Chơi", exact: true }).click();
  await expect(page.getByRole("button", { name: "Chơi Phiêu Lưu Đảo Đèn", exact: true })).toBeVisible();
});

test("mobile flight can steer, boost, pause, rotate and restore the record", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "Mobile pointer and offline regression test uses Chromium.");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await openFlight(page);
    const frame = flight(page);
    const body = frame.locator("body");
    await frame.getByRole("button", { name: /Vịnh Hổ Phách/ }).tap();
    await expect(body).toHaveAttribute("data-screen", "flight");
    const joystick = (await frame.locator("#joystick").boundingBox())!;
    const boost = (await frame.getByRole("button", { name: "Tăng tốc" }).boundingBox())!;
    const brake = (await frame.getByRole("button", { name: "Giảm tốc" }).boundingBox())!;
    const cdp = await context.newCDPSession(page);
    const steer = { id: 1, x: joystick.x + joystick.width * 0.85, y: joystick.y + joystick.height * 0.25 };
    const accelerate = { id: 2, x: boost.x + boost.width / 2, y: boost.y + boost.height / 2 };
    const slow = { id: 3, x: brake.x + brake.width / 2, y: brake.y + brake.height / 2 };
    const readControls = () => body.evaluate(() => {
      const engine = (window as unknown as { __lanternwing: { state: () => { flight: { bank: number; boostOn: boolean; brakeOn: boolean } } } }).__lanternwing;
      return engine.state().flight;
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
    await expect(body).toHaveAttribute("data-screen", "pause");
    await page.setViewportSize({ width: 844, height: 390 });
    await frame.getByRole("button", { name: "Tiếp tục" }).tap();
    await expect(body).toHaveAttribute("data-screen", "flight");
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(body).toHaveAttribute("data-screen", "pause");
    await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, value: false }); });
    await body.evaluate(() => {
      const { __lanternwing: engine } = window as unknown as { __lanternwing: { start: (index: number) => void; setAutopilot: (active: boolean) => void; simulate: (steps: number) => void } };
      engine.start(0);
      engine.setAutopilot(true);
      engine.simulate(7800);
    });
    await expect(frame.getByText("Hạ cánh thành công!")).toBeVisible();
    await expect(frame.getByText("★★★ · 2810 điểm")).toBeVisible();
    await page.getByRole("button", { name: "Nhà Chơi", exact: true }).click();
    await openFlight(page);
    await expect(flight(page).getByRole("button", { name: /Vịnh Hổ Phách.*2810 điểm/ })).toBeVisible();
  } finally {
    await context.close();
  }
});
