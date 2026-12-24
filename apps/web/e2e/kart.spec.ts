import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

type Kart = {
  __tideline: {
    app: { race: { player: { speed: number; item: string | null; drift: { active: boolean } } }; audio: { ctx: AudioContext | null } };
    step: (seconds: number) => void;
    teleport: (progress: number, x: number, speed: number) => void;
    giveItem: (id: string) => void;
    state: () => { race: { phase: string }; save: { unlocked: string[] } };
  };
};
const title = "Đua Xe Thủy Triều";
const game = (page: Page) => page.frameLocator(`iframe[title="${title}"]`);
async function open(page: Page) {
  await page.getByRole("button", { name: `Chơi ${title}`, exact: true }).click();
  await expect(game(page).locator("body")).toHaveAttribute("data-screen", "title");
}
const audio = (page: Page) => game(page).locator("body").evaluate(() => (window as unknown as Kart).__tideline.app.audio.ctx?.state);
const speed = (page: Page) => game(page).locator("body").evaluate(() => (window as unknown as Kart).__tideline.app.race.player.speed);
const skip = (page: Page, seconds: number) => game(page).locator("body").evaluate((_, time) => (window as unknown as Kart).__tideline.step(time), seconds);

test("desktop kart race runs offline from the keyboard and pauses with the hub", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Offline service worker test uses Chromium.");
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await open(page);
  const body = game(page).locator("body");
  // No click on the canvas first: the game takes keyboard focus when it opens.
  await page.keyboard.press("Enter");
  await expect(body).toHaveAttribute("data-screen", "race");
  await skip(page, 4);
  await page.keyboard.down("ArrowUp");
  await expect.poll(() => speed(page)).toBeGreaterThan(12);
  await page.keyboard.up("ArrowUp");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(body).toHaveAttribute("data-screen", "pause");
  await expect.poll(() => audio(page)).toBe("suspended");
  await page.keyboard.press("p");
  await expect(body).toHaveAttribute("data-screen", "race");
  await expect.poll(() => audio(page)).toBe("running");
  expect(errors).toEqual([]);
});

test("the kart stays on screen through every bend and shortcut", async ({ page }) => {
  await page.goto("/");
  const missed = await page.evaluate(async () => {
    const load = (file: string) => import(/* @vite-ignore */ `/kart/src/${file}.js`);
    const [{ createRace, stepRace }, { ROUTES }, { autopilotInputs }, { cameraPose, makeProject }, { worldPose }] = await Promise.all(
      ["race", "track-data", "autopilot", "render", "track"].map(load));
    const result: Record<string, number> = {};
    for (const route of ROUTES) {
      const race = createRace(route, { seed: 7 });
      let camera = cameraPose(race);
      result[route.id] = 0;
      for (let i = 0; i < 9000 && !race.cardReady; i += 1) {
        stepRace(race, autopilotInputs(race, race.player, { driftLong: true }), 1 / 60);
        const next = cameraPose(race), kart = worldPose(race.track, race.player);
        const spot = makeProject(next)(kart.x, kart.z, 0);
        const jump = Math.hypot(next.x - camera.x, next.z - camera.z);
        if (spot.sx < 380 || spot.sx > 900 || spot.sy > 760 || jump > 3) result[route.id]! += 1;
        camera = next;
      }
    }
    return result;
  });
  expect(missed).toEqual({ shallows: 0, kelp: 0, ember: 0 });
});

test("an item press is never lost on fast displays", async ({ page }) => {
  // Frames far shorter than the 1/60 s race step, as on 120 Hz and faster screens.
  await page.addInitScript(() => {
    let now = performance.now();
    window.requestAnimationFrame = (run) => window.setTimeout(() => run(now += 4), 0);
  });
  await page.goto("/kart/index.html");
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-screen", "race");
  const used = await page.evaluate(async () => {
    const kart = (window as unknown as Kart).__tideline, wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
    kart.step(4);
    let count = 0;
    for (let i = 0; i < 6; i += 1) {
      kart.giveItem("shield");
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE" }));
      window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyE" }));
      await wait(250);
      if (!kart.app.race.player.item) count += 1;
    }
    return count;
  });
  expect(used).toBe(6);
});

test("kart still draws on browsers without native roundRect", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => { delete (CanvasRenderingContext2D.prototype as Partial<CanvasRenderingContext2D>).roundRect; });
  await page.goto("/");
  await open(page);
  await page.keyboard.press("Enter");
  await expect(game(page).locator("body")).toHaveAttribute("data-screen", "race");
  await skip(page, 5);
  expect(errors).toEqual([]);
});

test("mobile kart steers, drifts and uses an item with separate fingers, then keeps the result", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "Multi-touch test uses Chromium.");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await open(page);
    const frame = game(page), body = frame.locator("body");
    await expect(frame.getByRole("button", { name: /2\. Rừng Tảo Bẹ/ })).toBeDisabled();
    await frame.getByRole("button", { name: /1\. Bãi Cát Vàng/ }).tap();
    await expect(body).toHaveAttribute("data-screen", "race");
    await skip(page, 4);
    await expect.poll(() => speed(page)).toBeGreaterThan(12);

    const cdp = await context.newCDPSession(page);
    const finger = async (name: string | RegExp, id: number) => {
      const box = (await frame.getByRole("button", { name }).boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      return { id, x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const left = await finger("Rẽ trái", 1), drift = await finger("Giữ để trượt", 2);
    await body.evaluate(() => (window as unknown as Kart).__tideline.giveItem("shield"));
    await expect(frame.getByRole("button", { name: "Dùng Khiên Bong Bóng" })).toBeEnabled();
    const item = await finger("Dùng Khiên Bong Bóng", 3);
    const touch = (type: "touchStart" | "touchEnd", touchPoints: object[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const drifting = () => body.evaluate(() => (window as unknown as Kart).__tideline.app.race.player.drift.active);
    await touch("touchStart", [left]);
    await touch("touchStart", [left, drift]);
    await expect.poll(drifting).toBe(true);
    await touch("touchStart", [left, drift, item]);
    await expect(frame.getByRole("button", { name: "Chưa có vật phẩm" })).toBeDisabled();
    await expect(frame.getByRole("button", { name: "Rẽ trái" })).toHaveClass(/held/);
    await touch("touchEnd", []);
    await expect.poll(drifting).toBe(false);
    await expect(frame.getByRole("button", { name: "Rẽ trái" })).not.toHaveClass(/held/);

    await frame.getByRole("button", { name: "Dừng", exact: true }).tap();
    await expect(body).toHaveAttribute("data-screen", "pause");
    await page.setViewportSize({ width: 844, height: 390 });
    await frame.getByRole("button", { name: "Tiếp tục" }).tap();
    await expect(body).toHaveAttribute("data-screen", "race");
    await skip(page, 180);
    await expect(frame.getByRole("heading", { name: /^Về (nhất|nhì|ba)!$/ })).toBeVisible();
    await page.getByRole("button", { name: "Nhà Chơi", exact: true }).click();
    await open(page);
    await expect(frame.getByRole("button", { name: /1\. Bãi Cát Vàng.*Kỷ lục/ })).toBeVisible();
    await expect(frame.getByRole("button", { name: /2\. Rừng Tảo Bẹ/ })).toBeEnabled();
  } finally {
    await context.close();
  }
});
