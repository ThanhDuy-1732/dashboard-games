import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
const titles = { spark: "Võ Đài Bến Đèn", gloam: "Vịnh Câu Cá", wick: "Hành Trình Cứu Sao" };
async function open(page: Page, title: string) {
  await page.getByRole("button", { name: "Chơi " + title, exact: true }).click();
  return page.frameLocator('iframe[title="' + title + '"]');
}
async function home(page: Page) {
  await page.getByRole("button", { name: "Nhà Chơi", exact: true }).click();
}

test("all three games boot and play offline on desktop", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium");
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();

  const spark = await open(page, titles.spark);
  await expect(spark.locator("body")).toHaveAttribute("data-screen", "title");
  await spark.locator("canvas#game").focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(spark.locator("body")).toHaveAttribute("data-screen", "fight");
  await expect(spark.locator("body")).toHaveAttribute("data-versus", "false");
  await page.keyboard.press("Escape");
  await expect(spark.locator("body")).toHaveAttribute("data-screen", "pause");
  await home(page);

  const gloam = await open(page, titles.gloam);
  await expect(gloam.locator("body")).toHaveAttribute("data-mode", "title");
  await gloam.locator("canvas#game").focus();
  await page.keyboard.press("Enter");
  await expect(gloam.locator("body")).toHaveAttribute("data-mode", "fishing");
  await page.keyboard.press("e");
  await expect(gloam.locator("body")).toHaveAttribute("data-mode", "ledger");
  await page.keyboard.press("Enter");
  await expect(gloam.locator("body")).toHaveAttribute("data-mode", "fishing");
  await home(page);
  await page.reload();
  const restored = await open(page, titles.gloam);
  await expect(restored.locator("body")).toHaveAttribute("data-mode", "title");
  await expect.poll(() => restored.locator("body").evaluate(() => JSON.parse(localStorage.getItem("nhachoi.gloamwater.v1") || "{}").day)).toBe(2);
  await home(page);

  const wick = await open(page, titles.wick);
  await wick.getByRole("button", { name: "Khởi hành", exact: true }).click();
  await expect(wick.locator("body")).toHaveAttribute("data-mode", "flight");
  await page.keyboard.down("w");
  await expect.poll(() => wick.locator("body").evaluate(() => JSON.parse(localStorage.getItem("wickfall.voyage.v1") || "{}").oil)).toBeLessThanOrEqual(100);
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await expect(wick.getByRole("button", { name: "Tiếp tục", exact: true })).toBeVisible();
  await home(page);
});

test("mobile fighter supports two simultaneous players and pauses", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/");
    const frame = await open(page, titles.spark);
    await frame.getByRole("button", { name: "HAI NGƯỜI", exact: true }).tap();
    await expect(frame.locator("body")).toHaveAttribute("data-versus", "true");
    const players = frame.locator(".fighters .row");
    await expect(players).toHaveCount(2);
    await page.setViewportSize({ width: 844, height: 390 });
    const left = (await players.nth(0).getByRole("button", { name: "→", exact: true }).boundingBox())!;
    const right = (await players.nth(1).getByRole("button", { name: "←", exact: true }).boundingBox())!;
    const cdp = await context.newCDPSession(page);
    const a = { id: 1, x: left.x + left.width / 2, y: left.y + left.height / 2 };
    const b = { id: 2, x: right.x + right.width / 2, y: right.y + right.height / 2 };
    const positions = () => frame.locator("body").evaluate(() => {
      const match = (window as unknown as { __spark: { match: { fighters: { x: number }[]; phase: string } } }).__spark.match;
      return { gap: match.fighters[1]!.x - match.fighters[0]!.x, phase: match.phase };
    });
    await expect.poll(async () => (await positions()).phase).toBe("fight");
    const initial = (await positions()).gap;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [a] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [a, b] });
    await expect.poll(async () => (await positions()).gap).toBeLessThan(initial - 40);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await frame.getByRole("button", { name: "Dừng", exact: true }).tap();
    await expect(frame.locator("body")).toHaveAttribute("data-screen", "pause");
    await frame.getByRole("button", { name: "TIẾP TỤC", exact: true }).tap();
    await expect(frame.locator("body")).toHaveAttribute("data-screen", "fight");
  } finally { await context.close(); }
});

test("mobile fishing holds and releases the cast and persists the next day", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/");
    const frame = await open(page, titles.gloam);
    await frame.getByRole("button", { name: "Bắt đầu câu cá" }).tap();
    const state = () => frame.locator("body").evaluate(() => {
      const { state } = (window as unknown as { __gloam: { state: { cast: { phase: string }; day: number; settled: boolean } } }).__gloam;
      return { phase: state.cast.phase, day: state.day, settled: state.settled };
    });
    const cast = (await frame.getByRole("button", { name: "Giữ để câu" }).boundingBox())!;
    const cdp = await context.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ id: 1, x: cast.x + cast.width / 2, y: cast.y + cast.height / 2 }] });
    await expect.poll(async () => (await state()).phase).toBe("charging");
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(async () => (await state()).phase).not.toBe("charging");
    await expect.poll(async () => (await state()).phase).toBe("waiting");
    await frame.getByRole("button", { name: "Thu dây" }).tap();
    await expect.poll(async () => (await state()).phase).toBe("idle");
    await frame.getByRole("button", { name: "Bán cá" }).tap();
    await expect(frame.getByRole("heading", { name: "Kết thúc ngày 1" })).toBeVisible();
    await frame.getByRole("button", { name: "Sang ngày tiếp theo" }).tap();
    await expect.poll(async () => (await state()).day).toBe(2);
    await home(page);
    const reopened = await open(page, titles.gloam);
    await expect(reopened.getByRole("button", { name: "Tiếp tục ngày 2" })).toBeVisible();
  } finally { await context.close(); }
});

test("mobile Wickfall works with the 2D sky fallback and continues a saved voyage", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    await context.addInitScript(() => {
      if (window === window.top) return;
      const getContext = HTMLCanvasElement.prototype.getContext;
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", { value: function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        if (type === "webgl2") return null;
        return Reflect.apply(getContext, this, [type, ...args]);
      } });
    });
    const page = await context.newPage();
    await page.goto("/");
    const frame = await open(page, titles.wick);
    await frame.getByRole("button", { name: "Khởi hành", exact: true }).tap();
    await expect(frame.locator("body")).toHaveAttribute("data-mode", "flight");
    expect(await frame.locator("body").evaluate(() => document.createElement("canvas").getContext("webgl2") === null)).toBe(true);
    await frame.getByRole("button", { name: "Quét", exact: true }).tap();
    await frame.getByRole("button", { name: "Nhật ký", exact: true }).tap();
    await expect(frame.getByRole("heading", { name: "Nhật ký tàu Moth" })).toBeVisible();
    await frame.getByRole("button", { name: "Nhật ký", exact: true }).tap();
    await frame.getByRole("button", { name: "Dừng", exact: true }).tap();
    await expect(frame.getByRole("button", { name: "Tiếp tục", exact: true })).toBeVisible();
    await home(page);
    const reopened = await open(page, titles.wick);
    await reopened.getByRole("button", { name: "Tiếp tục hành trình", exact: true }).tap();
    await expect(reopened.locator("body")).toHaveAttribute("data-mode", "flight");
    await reopened.locator("body").evaluate(async () => {
      const modulePath = "/wick/src/worlds.js";
      const { worldById } = await import(modulePath);
      const { wickfall: game } = window as unknown as { wickfall: { arrive: (choice: { world: unknown; slow: boolean }) => void; ground: { expedition: { rover: { x: number } } } } };
      game.arrive({ world: worldById.marrow, slow: true });
    });
    await expect(reopened.locator("body")).toHaveAttribute("data-mode", "ground");
    await reopened.getByRole("button", { name: "Dừng", exact: true }).evaluate(button => {
      const { wickfall: game } = window as unknown as { wickfall: { ground: { expedition: { rover: { x: number } } } } };
      game.ground.expedition.rover.x = 321;
      (button as HTMLButtonElement).click();
    });
    await home(page);
    const rover = await open(page, titles.wick);
    // Read the restored coordinate before the next physics frame can move the rover.
    const x = await rover.getByRole("button", { name: "Tiếp tục hành trình", exact: true }).evaluate(button => {
      (button as HTMLButtonElement).click();
      return (window as unknown as { wickfall: { ground: { expedition: { rover: { x: number } } } } }).wickfall.ground.expedition.rover.x;
    });
    await expect(rover.locator("body")).toHaveAttribute("data-mode", "ground");
    expect(x).toBeCloseTo(321, 0);
  } finally { await context.close(); }
});
