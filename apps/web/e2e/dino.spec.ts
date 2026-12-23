import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const game = (page: Page) => page.getByRole("region", { name: "Thằn Lằn Núi Lửa" });
const play = (page: Page) => page.getByRole("button", { name: "Chơi", exact: true });
const score = (page: Page) => game(page).locator(".dino-score strong");

async function openGame(page: Page) {
  await page.getByRole("button", { name: "Chơi Thằn Lằn Núi Lửa" }).click();
}

/** Watches the whole stage, so it can be set up before the run starts. */
async function keyAtDistance(page: Page, meters: number, code: string) {
  await game(page).evaluate((stage, input) => {
    const press = () => {
      const meter = stage.querySelector(".dino-score strong");
      if (!meter || Number.parseInt(meter.textContent ?? "", 10) < input.meters) return;
      watch.disconnect();
      meter.dispatchEvent(new KeyboardEvent("keydown", { code: input.code, bubbles: true }));
    };
    const watch = new MutationObserver(press);
    watch.observe(stage, { childList: true, characterData: true, subtree: true });
    press();
  }, { meters, code });
}

/** Logs every fire and armor state in order: some last under a second, too short to poll for. */
async function recordPowers(page: Page) {
  await game(page).evaluate((stage) => {
    const seen: string[] = [];
    const last: Record<string, string | null | undefined> = {};
    const note = (name: string, value: string | null | undefined) => {
      if (value == null || value === last[name]) return;
      last[name] = value;
      seen.push(`${name}:${value}`);
      stage.setAttribute("data-test-powers", seen.join(" "));
    };
    new MutationObserver(() => {
      const fire = stage.querySelector(".dino-fire-action")?.getAttribute("aria-disabled");
      note("fire", fire && (fire === "true" ? "empty" : "ready"));
      note("armor", stage.getAttribute("data-armor"));
    }).observe(stage, { attributes: true, attributeFilter: ["aria-disabled", "data-armor"], childList: true, subtree: true });
  });
}

test("a held jump and a camera switch share one desktop run", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
  await page.goto("/");
  await openGame(page);
  await play(page).click();
  await page.keyboard.press("ArrowLeft");
  await expect(game(page)).toHaveAttribute("data-view", "third");

  await game(page).evaluate((stage) => {
    const watch = new MutationObserver(() => {
      if (stage.getAttribute("data-airborne") !== "true") return;
      if (stage.getAttribute("data-view") === "first") {
        stage.setAttribute("data-test-switched-in-air", "true");
        watch.disconnect();
      } else {
        stage.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyV", bubbles: true }));
      }
    });
    watch.observe(stage, { attributes: true, attributeFilter: ["data-airborne", "data-view"] });
  });
  await page.keyboard.down("Space");
  await expect(game(page)).toHaveAttribute("data-view", "first");
  await expect(game(page)).toHaveAttribute("data-test-switched-in-air", "true");
  const afterSwitch = await score(page).innerText();
  await expect(score(page)).not.toHaveText(afterSwitch);
  await expect(game(page)).toHaveAttribute("data-airborne", "false");
  const airborneAgain = await game(page).evaluate((stage) => {
    let jumped = false;
    const watch = new MutationObserver(() => {
      if (stage.getAttribute("data-airborne") === "true") jumped = true;
    });
    watch.observe(stage, { attributes: true, attributeFilter: ["data-airborne"] });
    stage.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", bubbles: true, repeat: true }));
    return new Promise<boolean>((resolve) => {
      window.setTimeout(() => { watch.disconnect(); resolve(jumped); }, 250);
    });
  });
  expect(airborneAgain).toBe(false);
  await page.keyboard.up("Space");

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(game(page)).toHaveAttribute("data-phase", "paused");
  const paused = await score(page).innerText();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: false });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(game(page)).toHaveAttribute("data-phase", "paused");
  await expect(score(page)).toHaveText(paused);
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await expect(score(page)).not.toHaveText(paused);
  await page.getByRole("button", { name: "Tạm dừng" }).click();
  await page.getByRole("button", { name: "Về Nhà Chơi" }).click();
  await expect(page.getByRole("button", { name: "Chơi Thằn Lằn Núi Lửa" })).toBeVisible();
});

test("jump and camera controls work on a touch viewport", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await openGame(page);
    await play(page).tap();
    const fire = page.getByRole("button", { name: "Phun lửa" });
    await expect(fire).toHaveAttribute("aria-disabled", "true");
    await page.getByRole("button", { name: "Nhảy", exact: true }).tap();
    await expect(game(page)).toHaveAttribute("data-airborne", "true");
    await page.getByRole("button", { name: "Đổi góc nhìn" }).tap();
    await expect(game(page)).toHaveAttribute("data-view", "first");
    await page.getByRole("button", { name: "Sang phải" }).tap();
    await expect(game(page)).toHaveAttribute("data-lane", "1");
    await page.getByRole("button", { name: "Sang trái" }).tap();
    await expect(game(page)).toHaveAttribute("data-lane", "0");
  } finally {
    await context.close();
  }
});

test("offline fire needs a pickup and armor absorbs one collision", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
  await page.goto("/");
  await expect(page.getByText("Đã sẵn sàng chơi với máy khi offline.")).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await openGame(page);
  // The run does not wait for the test, so every key and check is ready before it starts.
  await recordPowers(page);
  await keyAtDistance(page, 1, "KeyF");
  await keyAtDistance(page, 1, "KeyV");
  await keyAtDistance(page, 18, "KeyF");
  await keyAtDistance(page, 46, "Space");
  await play(page).click();
  await expect(game(page)).toHaveAttribute("data-view", "first");
  await expect(game(page).getByRole("heading", { name: "Kết thúc lượt" })).toBeVisible({ timeout: 20000 });
  await expect(game(page)).toHaveAttribute("data-test-powers", "fire:empty fire:ready fire:empty armor:ready armor:absorbed");
  await expect(game(page).getByText("98 m", { exact: true })).toHaveCount(2);
});

test("changing lanes offline collects a speed boost that stays active across camera views", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
  await page.goto("/");
  await expect(page.getByText("Đã sẵn sàng chơi với máy khi offline.")).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await openGame(page);
  await play(page).click();
  await page.keyboard.press("ArrowLeft");
  await keyAtDistance(page, 46, "Space");
  await expect(game(page)).toHaveAttribute("data-lane", "-1");
  const power = game(page).getByText("Tăng tốc", { exact: true });
  await expect(power).toBeVisible({ timeout: 12000 });
  await page.keyboard.press("v");
  await expect(game(page)).toHaveAttribute("data-view", "first");
  await expect(power).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-phase", "paused");
  const timer = game(page).locator(".dino-effect span").last();
  const remaining = await timer.innerText();
  await page.waitForTimeout(1100);
  await expect(timer).toHaveText(remaining);
});

test("the first visit to the 3D game and a replay work offline", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Production service-worker offline run.");
  await page.goto("/");
  await expect(page.getByText("Đã sẵn sàng chơi với máy khi offline.")).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await openGame(page);
  await play(page).click();
  await expect(game(page)).toHaveAttribute("data-phase", "running");
  await page.keyboard.press("v");
  await expect(game(page)).toHaveAttribute("data-view", "first");
  await expect(page.getByRole("heading", { name: "Kết thúc lượt" })).toBeVisible({ timeout: 15_000 });
  await expect(game(page).getByText("24 m", { exact: true })).toHaveCount(2);
  await page.getByRole("button", { name: "Chơi lại" }).click();
  await expect(game(page)).toHaveAttribute("data-phase", "running");
  await expect(game(page)).toHaveAttribute("data-view", "first");
  await page.reload();
  await openGame(page);
  await play(page).click();
  await expect(game(page).getByText("Kỷ lục 24 m")).toBeVisible();
});

test("gives a way back when WebGL 2 is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
      if (String(args[0]) === "webgl2") return null;
      return getContext.apply(this, args);
    } as typeof getContext;
  });
  await page.goto("/");
  await openGame(page);
  await expect(game(page).getByRole("heading", { name: "Không mở được cảnh 3D" })).toBeVisible();
  await page.getByRole("button", { name: "Về Nhà Chơi" }).click();
  await expect(page.getByRole("button", { name: "Chơi Thằn Lằn Núi Lửa" })).toBeVisible();
});

test("the sidebar opens the offline map picker and allows changing maps after a run", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Production service-worker offline run.");
  await page.setViewportSize({ width: 960, height: 630 });
  await page.goto("/");
  await expect(page.getByText("Đã sẵn sàng chơi với máy khi offline.")).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Chơi Cờ Caro", exact: true }).click();
  await page.locator(".sidebar-game").getByRole("button", { name: /^Thằn Lằn Núi Lửa/ }).click();
  const volcano = game(page).getByRole("radio", { name: "Núi lửa", exact: true });
  const ice = game(page).getByRole("radio", { name: "Hẻm núi băng" });
  const forest = game(page).getByRole("radio", { name: "Rừng cổ đại" });
  await expect(volcano).toBeChecked();
  await ice.check();
  await expect(game(page)).toHaveAttribute("data-map", "ice");
  await play(page).click();
  await expect(game(page).locator(".dino-map-label")).toHaveText("Hẻm núi băng");
  await expect(game(page).getByRole("heading", { name: "Kết thúc lượt" })).toBeVisible({ timeout: 12000 });
  await game(page).getByRole("button", { name: "Đổi bản đồ" }).click();
  await forest.check();
  await play(page).click();
  await expect(game(page)).toHaveAttribute("data-map", "forest");
  await expect(game(page).locator(".dino-map-label")).toHaveText("Rừng cổ đại");
  await expect(game(page)).toHaveAttribute("data-armor", "ready");
});

test("new maps, runners and a winged form work offline in both views", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
  await page.goto("/");
  await expect(page.getByText("Đã sẵn sàng chơi với máy khi offline.")).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await openGame(page);
  await expect(game(page).getByRole("radio", { name: "Thằn lằn", exact: true })).toBeChecked();
  await game(page).getByRole("radio", { name: "Sa mạc đỏ" }).check();
  await game(page).getByRole("radio", { name: "Raptor" }).check();
  await expect(game(page)).toHaveAttribute("data-map", "desert");
  await expect(game(page)).toHaveAttribute("data-runner", "raptor");

  await game(page).getByRole("radio", { name: "Đầm lầy sương" }).check();
  await game(page).getByRole("radio", { name: "Tam giác long" }).check();
  await play(page).click();
  await keyAtDistance(page, 20, "Space");
  await expect(game(page)).toHaveAttribute("data-map", "swamp");
  await expect(game(page)).toHaveAttribute("data-runner", "triceratops");
  await expect(game(page)).toHaveAttribute("data-view", "third");
  await expect(game(page)).toHaveAttribute("data-evolution", "winged");
  await page.keyboard.press("v");
  await expect(game(page)).toHaveAttribute("data-view", "first");
  await expect(game(page).getByText("Có cánh", { exact: true })).toBeVisible();
});

test("a seeded run warns about a pit and a falling rock in different lanes", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
  test.setTimeout(45000);
  await page.goto("/");
  await openGame(page);
  await page.evaluate(() => { Math.random = () => 0; });
  await play(page).click();
  await page.keyboard.press("ArrowLeft");
  await keyAtDistance(page, 46, "Space");
  await expect(game(page).getByText("Hố mở · làn phải")).toBeVisible({ timeout: 22000 });
  await expect(game(page).getByText("Đá rơi · làn giữa")).toBeVisible({ timeout: 7000 });
  await expect.poll(async () => Number.parseInt(await score(page).innerText(), 10)).toBeGreaterThan(167);
});

test("a low desert arch requires ducking and lowers the first-person view", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
  await page.goto("/");
  await expect(page.getByText("Đã sẵn sàng chơi với máy khi offline.")).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await openGame(page);
  const stage = game(page);
  for (const name of ["Giáp long", "Kiếm long", "Dực long"]) {
    const option = stage.getByRole("radio", { name });
    await option.check();
    await expect(option).toBeChecked();
  }
  await stage.getByRole("radio", { name: "Sa mạc đỏ" }).check();
  await play(page).click();
  await expect(stage.getByText("Vòm đá thấp · Giữ cúi")).toBeVisible();
  await expect(stage.getByRole("heading", { name: "Kết thúc lượt" })).toBeVisible({ timeout: 9500 });
  await expect(stage.getByText("24 m", { exact: true })).toHaveCount(2);
  await stage.getByRole("button", { name: "Chơi lại" }).click();
  await page.keyboard.press("v");
  await page.keyboard.down("ArrowDown");
  await expect(stage).toHaveAttribute("data-view", "first");
  await expect(stage).toHaveAttribute("data-ducking", "true");
  await expect.poll(async () => Number.parseInt(await score(page).innerText(), 10), { timeout: 9500 }).toBeGreaterThan(26);
  await page.keyboard.up("ArrowDown");
  await expect(stage).toHaveAttribute("data-ducking", "false");
});

test("the touch duck button stays active until the finger lifts", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "Uses Chromium touch input.");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await openGame(page);
    await play(page).tap();
    const button = game(page).getByRole("button", { name: "Cúi", exact: true });
    const bounds = await button.boundingBox();
    if (!bounds) throw new Error("Missing duck button");
    const input = await context.newCDPSession(page);
    const touch = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    await input.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [touch] });
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await input.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(button).toHaveAttribute("aria-pressed", "false");
    const fire = game(page).getByRole("button", { name: "Phun lửa", exact: true });
    await expect(fire).toHaveAttribute("aria-disabled", "false");
    await fire.tap();
    await expect(fire).toHaveAttribute("aria-disabled", "true");
  } finally {
    await context.close();
  }
});
