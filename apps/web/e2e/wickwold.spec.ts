import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

type Game = {
  time: number; screen: string; paused: boolean;
  lit: Record<string, boolean>;
  collected: { tinder: boolean[]; shrines: Record<string, boolean> };
  quests: { talked: Record<string, boolean>; lamp: boolean };
  player: { x: number; y: number; vx: number; grounded: boolean; mode: string };
  skiff: { x: number; riding: boolean };
  audio: { state: () => string | null };
  placeAtShrine: (key: string) => boolean;
};
type Wickwold = { __wickwold: { game: Game } };
const title = "Người Thắp Đèn";
const runKey = "wickwold.run.v1";
const frame = (page: Page) => page.frameLocator(`iframe[title="${title}"]`);
const read = <T>(page: Page, pick: (game: Game) => T) =>
  frame(page).locator("body").evaluate((_, source) => (0, eval)(`(${source})`)((window as unknown as Wickwold).__wickwold.game) as unknown, pick.toString()) as Promise<T>;
async function open(page: Page) {
  await page.getByRole("button", { name: `Chơi ${title}`, exact: true }).click();
  await expect(frame(page).locator("body")).toHaveAttribute("data-screen", "title");
}

test("desktop journey runs offline from the keyboard and pauses with the hub", async ({ page, context, browserName }) => {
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
  const body = frame(page).locator("body");
  // No click on the canvas first: the game takes keyboard focus when it opens.
  await page.keyboard.press("Enter");
  await expect(body).toHaveAttribute("data-screen", "play");
  await page.keyboard.down("d");
  await expect.poll(() => read(page, (g) => g.player.x)).toBeGreaterThan(830);
  await page.keyboard.up("d");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(body).toHaveAttribute("data-screen", "pause");
  await expect.poll(() => read(page, (g) => g.audio.state())).toBe("suspended");
  const time = await read(page, (g) => g.time);
  await page.waitForTimeout(400);
  expect(await read(page, (g) => g.time)).toBe(time);
  await page.keyboard.press("p");
  await expect(body).toHaveAttribute("data-screen", "play");
  await expect.poll(() => read(page, (g) => g.audio.state())).toBe("running");
  expect(errors).toEqual([]);
});

test("a journey continues after a reload and is only replaced on a second press", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await open(page);
  const body = frame(page).locator("body");
  await page.keyboard.press("Enter");
  await expect(body).toHaveAttribute("data-screen", "play");
  await page.keyboard.down("d");
  await expect.poll(() => read(page, (g) => g.collected.tinder[1])).toBe(true);
  await page.keyboard.up("d");
  await expect.poll(() => page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? "null") as { x: number } | null)?.x ?? 0, runKey)).toBeGreaterThan(1150);

  await page.reload();
  await open(page);
  // The title backdrop shows lit beacons that must never leak into the stored run.
  await page.keyboard.press("Enter");
  await expect(body).toHaveAttribute("data-screen", "play");
  const resumed = await read(page, (g) => ({ x: g.player.x, tinder: g.collected.tinder, lit: g.lit, time: g.time }));
  expect(resumed.x).toBeGreaterThan(1150);
  expect(resumed.tinder).toEqual([false, true, false]);
  expect(Object.values(resumed.lit)).not.toContain(true);
  expect(resumed.time).toBeGreaterThan(1);

  await page.keyboard.press("p");
  await expect(body).toHaveAttribute("data-screen", "pause");
  await page.keyboard.press("r");
  await page.waitForTimeout(200);
  expect(await read(page, (g) => g.collected.tinder[1])).toBe(true);
  await page.keyboard.press("r");
  await expect(body).toHaveAttribute("data-screen", "play");
  expect(await read(page, (g) => g.collected.tinder[1])).toBe(false);
  expect(errors).toEqual([]);
});

test("broken saves are ignored and unsafe positions are moved to solid ground", async ({ page }) => {
  await page.goto("/wickwold/index.html");
  const result = await page.evaluate(async () => {
    const { parseRun } = await import(/* @vite-ignore */ `${location.origin}/wickwold/src/storage.js`) as { parseRun: (value: unknown) => Record<string, unknown> | null };
    const good = { v: 1, time: 5, x: 800, y: 560, sky: 7494, collected: { tinder: [true, "yes"], motes: "x", lore: { mile: true, hack: true } }, lit: { ember: 1, root: true }, trail: [1, "a", null] };
    return {
      rejected: [null, 3, "x", {}, { ...good, time: "5" }, { ...good, x: null }, { ...good, lit: { crown: true } }].map((value) => parseRun(value)),
      kept: parseRun(good),
    };
  });
  expect(result.rejected).toEqual([null, null, null, null, null, null, null]);
  expect(result.kept).toMatchObject({ collected: { tinder: [true, false, false], lore: { mile: true } }, lit: { ember: false, root: true }, trail: [1] });
  expect((result.kept as { collected: { lore: object } }).collected.lore).not.toHaveProperty("hack");
  // x 8000 is open water.
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ v: 1, time: 5, x: 8000, y: 100, sky: 8000 })), runKey);
  await page.reload();
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-screen", "play");
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => { const g = (window as unknown as Wickwold).__wickwold.game; return { x: g.player.x, skiff: g.skiff.x }; })).toEqual({ x: 730, skiff: 7494 });
});

test("fast travel brings the skiff along, so the lake can always be crossed", async ({ page }) => {
  await page.goto("/wickwold/index.html");
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-screen", "play");
  const spots = await page.evaluate(() => {
    const g = (window as unknown as Wickwold).__wickwold.game;
    Object.assign(g.collected.shrines, { mere: true, cliff: true });
    return ["mere", "cliff"].map((key) => { g.skiff.x = 9000; g.placeAtShrine(key); return g.skiff.x; });
  });
  expect(spots).toEqual([7494, 10026]);
});

test("the arrow leads to something reachable and sleeping towers name the right next step", async ({ page }) => {
  await page.goto("/wickwold/index.html");
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-screen", "play");
  const quest = (source: string) => page.evaluate(async (code) => {
    const g = (window as unknown as Wickwold).__wickwold.game;
    (0, eval)(`(${code})`)(g);
    const { activeQuest } = await import(/* @vite-ignore */ `${location.origin}/wickwold/src/quests.js`) as { activeQuest: (game: Game) => { targetX: number; targetLabel: string } };
    const { targetX, targetLabel } = activeQuest(g);
    return { targetX, targetLabel };
  }, source);
  // Chimes hang over the boughs: from the ground the arrow must show the ladder, not the nearest chime.
  expect(await quest("g => { g.lit.ember = g.quests.talked.fennel = true; g.player.x = 5030; }")).toEqual({ targetX: 5040, targetLabel: "Thang lên tán cây" });
  await page.waitForTimeout(200);
  await page.keyboard.press("e");
  await expect.poll(() => page.evaluate(() => { const p = (window as unknown as Wickwold).__wickwold.game.player; return p.mode === "foot" && p.y === 420; })).toBe(true);
  expect(await quest("g => g")).toEqual({ targetX: 5020, targetLabel: "Chuông gió" });
  // Arriving at the last hill early points back at a missing tower.
  expect((await quest("g => { g.player.x = 14300; g.player.y = 384; }")).targetX).toBeLessThan(14000);
  expect((await quest("g => { g.lit.root = g.lit.tide = g.lit.gale = true; }")).targetLabel).toBe("Tháp Bình Minh");
  // All lanterns gathered, bell still silent.
  await quest("g => { g.lit.tide = false; g.collected.buoy.fill(true); g.player.x = 10340; g.player.y = 500; }");
  await expect.poll(() => page.evaluate(() => (window as unknown as { __wickwold: { game: { nearest: { label: string } | null } } }).__wickwold.game.nearest?.label)).toBe("Xem Tháp Triều");
  await page.keyboard.press("e");
  await expect(page.locator("#status")).toHaveText("Tháp Triều còn ngủ. Rung Chuông Triều trên đảo nhỏ.");
});

test("a new journey lights a lamp at once, then Maren asks for everything on one page", async ({ page }) => {
  await page.goto("/wickwold/index.html");
  const body = page.locator("body");
  const goal = () => page.evaluate(async () => {
    const { activeQuest } = await import(/* @vite-ignore */ `${location.origin}/wickwold/src/quests.js`) as { activeQuest: (game: Game) => { targetLabel: string } };
    return activeQuest((window as unknown as Wickwold).__wickwold.game).targetLabel;
  });
  const lamp = () => page.evaluate(() => (window as unknown as Wickwold).__wickwold.game.quests.lamp);
  await page.keyboard.press("Enter");
  await expect(body).toHaveAttribute("data-screen", "play");
  expect(await goal()).toBe("Ngọn đèn bên đường");
  // No walking needed: the lamp is in reach of the starting spot.
  await page.waitForTimeout(200);
  await page.keyboard.press("e");
  await expect.poll(lamp).toBe(true);
  expect(await goal()).toBe("Maren");
  await page.evaluate(() => { (window as unknown as Wickwold).__wickwold.game.player.x = 866; });
  await page.waitForTimeout(200);
  await page.keyboard.press("e");
  await expect(body).toHaveAttribute("data-screen", "talk");
  await page.keyboard.press("e");
  await expect(body).toHaveAttribute("data-screen", "play");
  expect(await goal()).toBe("Cành mồi lửa");
  await expect.poll(() => page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? "null") as { quests: { talked: { maren: boolean } } } | null)?.quests.talked.maren, runKey)).toBe(true);
  await page.reload();
  await page.keyboard.press("Enter");
  await expect(body).toHaveAttribute("data-screen", "play");
  expect(await lamp()).toBe(true);
});

test("P pauses a conversation, and Space keeps the results that explain the stars", async ({ page }) => {
  await page.goto("/wickwold/index.html");
  const body = page.locator("body");
  await page.keyboard.press("Enter");
  await expect(body).toHaveAttribute("data-screen", "play");
  await page.evaluate(() => { (window as unknown as Wickwold).__wickwold.game.player.x = 866; });
  await page.waitForTimeout(200);
  await page.keyboard.press("e");
  await expect(body).toHaveAttribute("data-screen", "talk");
  await page.keyboard.press("p");
  await expect(body).toHaveAttribute("data-screen", "pause");
  await page.keyboard.press("p");
  await expect(body).toHaveAttribute("data-screen", "talk");
  await page.keyboard.press("e");
  await expect(body).toHaveAttribute("data-screen", "play");

  await page.evaluate(() => {
    const g = (window as unknown as { __wickwold: { game: Game & { collected: { motes: boolean[] } } } }).__wickwold.game;
    Object.assign(g.lit, { ember: true, root: true, tide: true, gale: true });
    g.collected.motes.fill(true, 0, 13); g.time = 1100;
    g.player.x = 14290; g.player.y = 384;
  });
  await page.waitForTimeout(400);
  await page.keyboard.press("e");
  await expect(body).toHaveAttribute("data-screen", "ending", { timeout: 10_000 });
  await expect(page.locator("#status")).toContainText("Để được 3 sao: nhặt thêm 3 đốm sáng và về đích trong 18 phút.");
  await page.keyboard.press("Space");
  await page.waitForTimeout(300);
  await expect(body).toHaveAttribute("data-screen", "ending");
  await page.keyboard.press("Enter");
  await expect(body).toHaveAttribute("data-screen", "play");
});

test("mobile journey walks and jumps with separate fingers, talks, reaches dawn and keeps the record", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "Multi-touch test uses Chromium.");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await open(page);
    const game = frame(page), body = game.locator("body");
    const set = (source: string) => body.evaluate((_, code) => { (0, eval)(`(${code})`)((window as unknown as Wickwold).__wickwold.game); }, source);
    await game.getByRole("button", { name: "Bắt đầu hành trình" }).tap();
    await expect(body).toHaveAttribute("data-screen", "play");

    const cdp = await context.newCDPSession(page);
    const finger = async (name: string, id: number) => {
      const box = (await game.getByRole("button", { name, exact: true }).boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      return { id, x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const touch = (type: "touchStart" | "touchEnd", touchPoints: object[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const left = await finger("Sang trái", 1), jump = await finger("Nhảy", 2);
    await touch("touchStart", [left]);
    await expect.poll(() => read(page, (g) => g.player.vx)).toBeLessThan(-250);
    await touch("touchStart", [left, jump]);
    await expect.poll(() => read(page, (g) => !g.player.grounded && g.player.vx < -200)).toBe(true);
    await touch("touchEnd", []);
    await expect.poll(() => read(page, (g) => g.player.vx)).toBe(0);

    await set("g => { g.player.x = 866; }");
    await game.getByRole("button", { name: "Nói chuyện với Maren" }).tap();
    await expect(body).toHaveAttribute("data-screen", "talk");
    await expect(game.getByRole("heading", { name: "Maren" })).toBeVisible();
    await game.getByRole("button", { name: "Đóng", exact: true }).tap();
    await expect(body).toHaveAttribute("data-screen", "play");
    expect(await read(page, (g) => g.quests.talked.maren)).toBe(true);

    await set("g => { g.collected.shrines.wood = true; }");
    await game.getByRole("button", { name: "Bản đồ", exact: true }).tap();
    await expect(game.getByRole("button", { name: /Lửa trạm Bến Hồ/ })).toBeDisabled();
    await game.getByRole("button", { name: "Lửa trạm Cửa Rừng" }).tap();
    await expect(body).toHaveAttribute("data-screen", "play");
    expect(await read(page, (g) => g.player.x)).toBeCloseTo(3990, 0);

    await game.getByRole("button", { name: "Dừng", exact: true }).tap();
    await expect(body).toHaveAttribute("data-screen", "pause");
    await page.setViewportSize({ width: 844, height: 390 });
    await game.getByRole("button", { name: "Đi tiếp" }).tap();
    await set("g => { Object.assign(g.lit, { ember: true, root: true, tide: true, gale: true }); g.collected.shrines.crown = true; g.placeAtShrine('crown'); g.player.x = 14290; g.player.y = 384; }");
    await game.getByRole("button", { name: "Thắp Tháp Bình Minh" }).tap();
    await expect(game.getByRole("heading", { name: "Bình Minh Trở Lại" })).toBeVisible({ timeout: 10_000 });
    expect(await page.evaluate((key) => localStorage.getItem(key), runKey)).toBeNull();
    await page.getByRole("button", { name: "Nhà Chơi", exact: true }).click();
    await open(page);
    await expect(game.getByText(/^Kỷ lục .* điểm/)).toBeVisible();
    await expect(game.getByRole("button", { name: "Bắt đầu hành trình" })).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});
