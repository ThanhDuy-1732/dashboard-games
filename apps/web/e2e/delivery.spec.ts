import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// Bộ dựng hình phần mềm chỉ đạt khoảng 12 khung/giây, nên dùng GPU khi máy có.
const gpu = process.platform === "darwin";
test.use({ launchOptions: async ({ browserName, launchOptions }, use) => {
  await use(gpu && browserName === "chromium" ? { ...launchOptions, args: ["--use-angle=metal"] } : launchOptions);
} });

const game = (page: Page) => page.getByRole("region", { name: "Giao Hàng Phố Đèn" });
const choice = (page: Page) => page.getByRole("button", { name: "Xem Giao Hàng Phố Đèn", exact: true });
const open = async (page: Page) => {
  await choice(page).click();
  await page.getByRole("button", { name: "Giao Hàng Phố Đèn", exact: true }).click();
};

/** Lái bằng phím thật, chỉ đọc những gì người chơi thấy trên bản đồ nhỏ. */
function autopilot() {
  const PITCH = 36;
  const held = new Set<string>();
  const press = (code: string, on: boolean) => {
    if (on === held.has(code)) return;
    if (on) held.add(code); else held.delete(code);
    document.dispatchEvent(new KeyboardEvent(on ? "keydown" : "keyup", { code, bubbles: true, cancelable: true }));
  };
  const near = (value: number) => Math.round(value / PITCH) * PITCH;
  let last = { x: 0, z: 0, at: 0 };
  let speed = 0;
  const timer = window.setInterval(() => {
    const stage = document.querySelector<HTMLElement>(".delivery-stage");
    if (stage?.dataset.phase !== "running") { window.clearInterval(timer); return; }
    const pose = /translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)/.exec(stage.querySelector(".delivery-map-bike")?.getAttribute("transform") ?? "");
    const mark = stage.querySelector(".delivery-map-stop");
    if (!pose || !mark) return;
    const [x, z, turn] = [Number(pose[1]), Number(pose[2]), Number(pose[3])];
    const now = performance.now();
    if (now - last.at > 250) { speed = Math.hypot(x - last.x, z - last.z) / ((now - last.at) / 1000); last = { x, z, at: now }; }
    const [sx, sz] = [Number(mark.getAttribute("cx")), Number(mark.getAttribute("cy"))];
    const vertical = Math.abs(sx - near(sx)) < Math.abs(sz - near(sz));
    const road = near(vertical ? sx : sz);
    const [across, along] = vertical ? [x, z] : [z, x];
    const goal = vertical ? sz : sx;
    let a = near(across), b = along;
    if (Math.abs(across - road) < 5.5) { a = Math.abs(goal - along) < 14 ? (vertical ? sx : sz) : road; b = along + Math.sign(goal - along) * Math.min(7, Math.abs(goal - along)); }
    else if (Math.abs(along - near(along)) < 5) { a = across + Math.sign(road - across) * 7; b = near(along); }
    else b = along + Math.sign(near(along) - along) * 7;
    const [tx, tz] = vertical ? [a, b] : [b, a];
    const heading = (180 - turn) * Math.PI / 180;
    const raw = Math.atan2(tx - x, tz - z) - heading;
    const error = Math.atan2(Math.sin(raw), Math.cos(raw));
    press("ArrowLeft", error > 0.1);
    press("ArrowRight", error < -0.1);
    const close = Math.hypot(sx - x, sz - z) < 9;
    press("Space", speed > (close ? 4 : Math.abs(error) > 0.7 ? 6 : 99));
  }, 30);
}

/** Cho đồng hồ của trang chạy nhanh gấp đôi để bài thử trọn ca không quá lâu. */
function doubleTime() {
  const now = performance.now.bind(performance);
  const frame = window.requestAnimationFrame.bind(window);
  performance.now = () => now() * 2;
  window.requestAnimationFrame = (callback) => frame((time) => callback(time * 2));
}

test("chơi trọn ca đầu, mở ca sau và giữ kỷ lục sau khi tải lại", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
  test.setTimeout(gpu ? 100_000 : 180_000);
  if (gpu) await page.addInitScript(doubleTime);
  await page.goto("/");
  await open(page);
  await expect(game(page).getByRole("radio", { name: /^Giờ tan tầm/ })).toBeDisabled();
  await page.evaluate(() => { Math.random = () => 0.4; });
  await game(page).getByRole("button", { name: "Bắt đầu ca" }).click();
  await page.evaluate(autopilot);
  await expect(game(page)).toHaveAttribute("data-carrying", "true", { timeout: 40_000 });
  await expect(game(page)).toHaveAttribute("data-delivered", "1", { timeout: 60_000 });
  await expect(game(page).getByRole("heading", { name: "Phố đã lên đèn!" })).toBeVisible({ timeout: 140_000 });
  await expect(game(page).getByRole("button", { name: "Ca tiếp: Giờ tan tầm" })).toBeVisible();
  await page.reload();
  await open(page);
  await expect(game(page).getByRole("radio", { name: /^Giờ tan tầm/ })).toBeChecked();
});

test("tạm dừng giữ nguyên thời gian và quay về được trang chủ", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
  await page.goto("/");
  await open(page);
  await game(page).getByRole("button", { name: "Bắt đầu ca" }).click();
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-phase", "paused");
  const clock = game(page).getByLabel("Thời gian còn lại");
  const before = await clock.innerText();
  await page.waitForTimeout(1300);
  await expect(clock).toHaveText(before);
  await game(page).getByRole("button", { name: "Tiếp tục" }).click();
  await expect(clock).not.toHaveText(before);
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "Về Nhà Chơi" }).click();
  await expect(choice(page)).toBeVisible();
});

test("điện thoại lái bằng nút cảm ứng, kể cả khi offline", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== "chromium", "Uses Chromium touch input.");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByText("Đã sẵn sàng chơi với máy khi offline.")).toBeVisible();
    await page.reload();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    await page.reload();
    await open(page);
    await game(page).getByRole("button", { name: "Bắt đầu ca" }).tap();
    const bike = game(page).locator(".delivery-map-bike");
    const turn = async () => Number(/rotate\(([-\d.]+)\)/.exec(await bike.getAttribute("transform") ?? "")?.[1]);
    expect(await turn()).toBe(180);
    const bounds = await game(page).getByRole("button", { name: "Rẽ phải" }).boundingBox();
    if (!bounds) throw new Error("Missing steering button");
    const input = await context.newCDPSession(page);
    await input.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }] });
    await expect.poll(turn).toBeGreaterThan(200);
    await input.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await context.close();
  }
});

test("tiếng dừng khi tạm nghỉ, tắt được và nhớ lựa chọn", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The 3D suite uses the Chromium WebGL test runner.");
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      constructor() { super(); (window as unknown as { audio: AudioContext }).audio = this; }
    };
  });
  const state = () => page.evaluate(() => (window as unknown as { audio?: AudioContext }).audio?.state);
  await page.goto("/");
  await open(page);
  expect(await state()).toBeUndefined();
  await game(page).getByRole("button", { name: "Bắt đầu ca" }).click();
  await expect.poll(state).toBe("running");
  await page.keyboard.press("Escape");
  await expect.poll(state).toBe("suspended");
  await game(page).getByRole("button", { name: "Tiếp tục" }).click();
  await expect.poll(state).toBe("running");
  await game(page).getByRole("button", { name: "Tắt âm thanh" }).click();
  await expect.poll(state).toBe("suspended");
  await page.keyboard.press("m");
  await expect.poll(state).toBe("running");
  await page.keyboard.press("m");
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "Về Nhà Chơi" }).click();
  await expect.poll(state).toBe("closed");
  await page.reload();
  await open(page);
  await expect(game(page).getByRole("button", { name: "Âm thanh: đang tắt" })).toBeVisible();
});
