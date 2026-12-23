import { expect, test } from "@playwright/test";
import type { Browser, CDPSession, Page } from "@playwright/test";

// Bộ dựng hình phần mềm chỉ đạt khoảng 12 khung/giây, nên dùng GPU khi máy có.
const gpu = process.platform === "darwin";
test.use({ launchOptions: async ({ browserName, launchOptions }, use) => {
  await use(gpu && browserName === "chromium" ? { ...launchOptions, args: ["--use-angle=metal"] } : launchOptions);
} });
test.beforeEach(({ browserName }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
});

const game = (page: Page) => page.getByRole("region", { name: "Sân Bóng Đèn Lồng" });
const open = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Chơi Sân Bóng Đèn Lồng", exact: true }).click();
  await expect(game(page)).toBeVisible();
};
const activeX = async (page: Page) => Number(await game(page).getAttribute("data-active-x"));

async function phone(browser: Browser, baseURL: string | undefined, width: number, height: number, run: (page: Page, touch: CDPSession) => Promise<void>) {
  const context = await browser.newContext({ baseURL, viewport: { width, height }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await open(page);
    await game(page).getByRole("button", { name: "Vào trận" }).tap();
    await expect(game(page)).toHaveAttribute("data-match", "play");
    await run(page, await context.newCDPSession(page));
  } finally {
    await context.close();
  }
}

test("bàn phím: vào trận, chạy lên, tạm dừng và tiếp tục", async ({ page }) => {
  await open(page);
  await game(page).getByRole("button", { name: "Vào trận" }).click();
  await expect(game(page)).toHaveAttribute("data-score", "0-0");
  await expect(game(page)).toHaveAttribute("data-match", "play");
  const from = await activeX(page);
  await page.keyboard.down("w");
  await expect.poll(() => activeX(page)).toBeGreaterThan(from + 1.5);
  await page.keyboard.up("w");
  await expect(game(page)).toHaveAttribute("data-moving", "false");
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-phase", "paused");
  const clock = game(page).getByLabel("Thời gian còn lại");
  const before = await clock.innerText();
  await page.waitForTimeout(1200);
  await expect(clock).toHaveText(before);
  await game(page).getByRole("button", { name: "Tiếp tục" }).click();
  await expect(clock).not.toHaveText(before);
});

for (const ending of ["touchEnd", "touchCancel"] as const) {
  test(`cảm ứng 390×844: kéo cần lên thì chạy, ${ending} thì dừng`, async ({ browser, baseURL }) => {
    await phone(browser, baseURL, 390, 844, async (page, touch) => {
      const from = await activeX(page);
      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 90, y: 700 }] });
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 90, y: 620 }] });
      await expect.poll(() => activeX(page)).toBeGreaterThan(from + 1.5);
      await expect(game(page)).toHaveAttribute("data-moving", "true");
      await touch.send("Input.dispatchTouchEvent", { type: ending, touchPoints: [] });
      await expect(game(page)).toHaveAttribute("data-moving", "false");
    });
  });
}

test("chạm rất nhanh nút Chuyền vẫn chuyền", async ({ browser, baseURL }) => {
  await phone(browser, baseURL, 390, 844, async (page) => {
    await expect(game(page)).toHaveAttribute("data-kicks", "0");
    // Bấm và thả trong cùng một lượt xử lý, trước khi trò chơi kịp đọc nút.
    await game(page).getByRole("button", { name: "Chuyền" }).evaluate((button) => {
      const options = { bubbles: true, cancelable: true, pointerId: 77 };
      button.dispatchEvent(new PointerEvent("pointerdown", options));
      button.dispatchEvent(new PointerEvent("pointerup", options));
    });
    await expect(game(page)).not.toHaveAttribute("data-kicks", "0", { timeout: 1000 });
  });
});

for (const [width, height] of [[390, 844], [844, 390]] as const) {
  test(`${width}×${height}: các nút và bảng tỉ số nằm gọn, không đè nhau`, async ({ browser, baseURL }) => {
    await phone(browser, baseURL, width, height, async (page) => {
      await expect(game(page).locator(".football-hint")).toBeVisible();
      const parts = game(page).locator("[data-hud]");
      const boxes = await parts.evaluateAll((nodes) => nodes.map((node) => {
        const { left, top, right, bottom } = node.getBoundingClientRect();
        return { name: node.getAttribute("data-hud"), left, top, right, bottom };
      }));
      expect(boxes.map(({ name }) => name).sort()).toEqual(["hint", "pass", "pause", "score", "shoot", "sound", "sprint", "stick"]);
      for (const [index, a] of boxes.entries()) {
        expect(a.left, a.name!).toBeGreaterThanOrEqual(0);
        expect(a.top, a.name!).toBeGreaterThanOrEqual(0);
        expect(a.right, a.name!).toBeLessThanOrEqual(width);
        expect(a.bottom, a.name!).toBeLessThanOrEqual(height);
        if (a.name !== "score" && a.name !== "hint") expect(Math.min(a.right - a.left, a.bottom - a.top), a.name!).toBeGreaterThanOrEqual(48);
        for (const b of boxes.slice(index + 1)) {
          const apart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
          expect(apart, `${a.name} đè ${b.name}`).toBe(true);
        }
      }
    });
  });
}

test("Cúp mở đúng trận đã lưu và ghi kết quả khi hết trận", async ({ page }) => {
  test.setTimeout(100_000);
  await page.addInitScript(() => {
    if (!localStorage.getItem("nha-choi:football:v1")) localStorage.setItem("nha-choi:football:v1", '{"wins":[1,0,0],"cupStage":1,"cups":0}');
    // Mỗi khung hình tính là 0,1 giây, mức tối đa trò chơi nhận.
    const frame = window.requestAnimationFrame.bind(window);
    let time = 0;
    window.requestAnimationFrame = (callback) => frame(() => callback(time += 100));
  });
  await open(page);
  await game(page).getByRole("radio", { name: "Cúp Phố Đèn" }).check();
  await expect(game(page).getByRole("listitem")).toHaveText([/Xóm Chài.*Đã thắng/, /Phố Cổ.*Trận này/, /Bến Xe/]);
  await game(page).getByRole("button", { name: "Vào trận" }).click();
  await expect(game(page).locator("[data-hud=score]")).toContainText("Phố Cổ");
  await expect(game(page)).toHaveAttribute("data-phase", "finished", { timeout: 80_000 });
  const [home, away] = (await game(page).getAttribute("data-score"))!.split("-").map(Number) as [number, number];
  const won = home > away;
  await expect(game(page).getByRole("button", { name: won ? "Trận tiếp: Bến Xe" : "Đá lại", exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("nha-choi:football:v1")!).cupStage)).toBe(won ? 2 : 1);
});

test("âm thanh dừng khi tạm nghỉ, tắt được và nhớ lựa chọn", async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      constructor() { super(); (window as unknown as { audio: AudioContext }).audio = this; }
    };
  });
  const state = () => page.evaluate(() => (window as unknown as { audio?: AudioContext }).audio?.state);
  await open(page);
  expect(await state()).toBeUndefined();
  await game(page).getByRole("button", { name: "Vào trận" }).click();
  await expect.poll(state).toBe("running");
  await page.keyboard.press("Escape");
  await expect.poll(state).toBe("suspended");
  await game(page).getByRole("button", { name: "Tiếp tục" }).click();
  await expect.poll(state).toBe("running");
  await page.keyboard.press("m");
  await expect.poll(state).toBe("suspended");
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "Về Nhà Chơi" }).click();
  await expect.poll(state).toBe("closed");
  await open(page);
  await expect(game(page).getByRole("button", { name: "Âm thanh: đang tắt" })).toBeVisible();
});

test("người mới thấy nhắc nhở, người đã thắng thì không", async ({ page }) => {
  await open(page);
  await game(page).getByRole("button", { name: "Vào trận" }).click();
  await expect(game(page).locator(".football-hint")).toBeVisible();
  await page.evaluate(() => localStorage.setItem("nha-choi:football:v1", '{"wins":[1,0,0],"cupStage":0,"cups":0}'));
  await open(page);
  await game(page).getByRole("button", { name: "Vào trận" }).click();
  await expect(game(page)).toHaveAttribute("data-match", "play");
  await page.waitForTimeout(800);
  await expect(game(page).locator(".football-hint")).toHaveCount(0);
});

test("điện thoại chơi được khi offline", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByText("Đã sẵn sàng chơi với máy khi offline.")).toBeVisible();
    await page.reload();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    await open(page);
    await game(page).getByRole("button", { name: "Vào trận" }).tap();
    await expect(game(page)).toHaveAttribute("data-match", "play");
  } finally {
    await context.close();
  }
});

test("tạm dừng khi đang lấy đà thì không tự sút, bấm trong lúc chờ giao bóng vẫn được nhận", async ({ page }) => {
  await open(page);
  await game(page).getByRole("button", { name: "Vào trận" }).click();
  await page.keyboard.down("k");
  await expect(game(page)).toHaveAttribute("data-match", "play");
  await page.waitForTimeout(150);
  await page.keyboard.press("Escape");
  await page.keyboard.up("k");
  const kicks = await game(page).getAttribute("data-kicks");
  await game(page).getByRole("button", { name: "Tiếp tục" }).click();
  await page.waitForTimeout(150);
  await expect(game(page)).toHaveAttribute("data-kicks", kicks!);
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "Bỏ trận này" }).click();
  await game(page).getByRole("button", { name: "Vào trận" }).click();
  await expect(game(page)).toHaveAttribute("data-match", "kickoff");
  await page.keyboard.press("j");
  await expect(game(page)).toHaveAttribute("data-match", "play");
  await expect(game(page)).not.toHaveAttribute("data-kicks", "0", { timeout: 600 });
});

test("khi tạm dừng, phím Tab chỉ đi trong bảng tạm nghỉ", async ({ page }) => {
  await open(page);
  await game(page).getByRole("button", { name: "Vào trận" }).click();
  await page.keyboard.press("Escape");
  await expect(game(page).getByRole("button", { name: "Tiếp tục" })).toBeFocused();
  for (let press = 0; press < 8; press++) {
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => document.activeElement?.closest("[data-hud]")?.getAttribute("data-hud") ?? null)).toBeNull();
  }
});

test("bỏ trận khi đang có câu nhắc rồi đá lại thì câu nhắc hiện ngay", async ({ page }) => {
  await open(page);
  await game(page).getByRole("button", { name: "Vào trận" }).click();
  await expect(game(page).locator(".football-hint")).toBeVisible();
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "Bỏ trận này" }).click();
  await game(page).getByRole("button", { name: "Vào trận" }).click();
  await expect(game(page)).toHaveAttribute("data-match", "play");
  await expect(game(page).locator(".football-hint")).toBeVisible({ timeout: 1_000 });
});
