import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// Bộ dựng hình phần mềm vẽ chậm, nên dùng GPU khi máy có.
const gpu = process.platform === "darwin";
test.use({ launchOptions: async ({ browserName, launchOptions }, use) => {
  await use(gpu && browserName === "chromium" ? { ...launchOptions, args: ["--use-angle=metal", "--enable-gpu-rasterization"] } : launchOptions);
} });

/** Cho đồng hồ của trang chạy nhanh gấp đôi để bài thử trọn trận không quá lâu. */
function doubleTime() {
  const frame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => frame((time) => callback(time * 2));
}

const game = (page: Page) => page.getByRole("region", { name: "Võ Đài Tò He" });
const choice = (page: Page) => page.getByRole("button", { name: "Chơi Võ Đài Tò He", exact: true });
const button = (page: Page, name: string) => game(page).getByRole("button", { name });
const open = async (page: Page) => {
  await page.goto("/");
  await choice(page).click();
};
/** Sức còn lại của hai bên, đúng như thanh máu đang hiện. */
const strength = async (page: Page) => (await game(page).getAttribute("data-hp"))!.split(" ").map(Number) as [number, number];

test("hai người trên một bàn phím đánh trọn trận rồi đấu lại", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(doubleTime);
  await open(page);
  await game(page).getByRole("radio", { name: "Hai người" }).check();
  await button(page, "Vào đấu").click();
  await page.keyboard.down("d");
  await expect(async () => {
    await page.keyboard.press("g");
    await expect(game(page)).toHaveAttribute("data-phase", "finished", { timeout: 50 });
  }).toPass({ timeout: 100_000, intervals: [60] });
  await page.keyboard.up("d");
  await expect(game(page).getByRole("heading", { name: "Gà Tía thắng!" })).toBeVisible();
  await expect(game(page).getByText("Tỉ số hiệp 2 – 0.")).toBeVisible();
  await button(page, "Đấu lại").click();
  await expect(game(page)).toHaveAttribute("data-round", "1");
  // Bên phải dùng phím riêng: chỉ đấu sĩ thứ hai lùi ra, đấu sĩ thứ nhất đứng yên.
  await expect.poll(() => strength(page)).toEqual([100, 100]);
  await expect(game(page)).toHaveAttribute("data-state", "free");
  await page.waitForTimeout(1500);
  await page.keyboard.press("l");
  await expect(game(page)).toHaveAttribute("data-state", "free");
});

test("leo tháp: thắng thì lên tầng, tải lại vẫn còn, lên đỉnh thì leo lại được", async ({ page }) => {
  test.setTimeout(180_000);
  await page.addInitScript(doubleTime);
  await page.addInitScript(() => {
    if (!localStorage.getItem("nha-choi:tohe:v1")) localStorage.setItem("nha-choi:tohe:v1", JSON.stringify({ ga: 6 }));
  });
  await open(page);
  await game(page).getByRole("radio", { name: "Leo tháp" }).check();
  await expect(game(page).getByText("Tầng 1/6")).toBeVisible();
  await expect(game(page).getByText("Bạn đã lên đỉnh")).toBeVisible();
  await game(page).getByRole("radio", { name: /^Trâu Mực/ }).check();
  await expect(game(page).getByText("0/6 tầng").first()).toBeVisible();
  const win = async () => {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      // Bấm phím thật từ trong trang: áp sát, đỡ khi máy vừa đánh trúng, còn lại đánh.
      await page.evaluate(() => new Promise<void>((done) => {
        const key = (type: string, code: string) => document.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
        let turn = 0;
        const timer = window.setInterval(() => {
          const stage = document.querySelector<HTMLElement>(".tohe-stage")!;
          if (stage.dataset.phase !== "running") { window.clearInterval(timer); done(); return; }
          key("keydown", "KeyD");
          const code = ["KeyF", "KeyG", "KeyH"][turn % 3]!;
          turn += 1;
          key("keydown", code); key("keyup", code);
        }, 110);
      }));
      if (await game(page).getByRole("heading", { name: "Bạn thắng!" }).isVisible()) return;
      await button(page, "Đấu lại").click();
    }
    throw new Error("Không thắng nổi tầng này sau 6 lần");
  };
  await button(page, "Vào đấu").click();
  await win();
  await expect(button(page, "Lên tầng 2")).toBeVisible();
  await page.reload();
  await choice(page).click();
  await game(page).getByRole("radio", { name: "Leo tháp" }).check();
  await game(page).getByRole("radio", { name: /^Trâu Mực/ }).check();
  await expect(game(page).getByText("Tầng 2/6")).toBeVisible();
  // Leo lại từ đầu: thắng tầng 1 thì phải lên tầng 2 chứ không kẹt.
  await page.evaluate(() => localStorage.setItem("nha-choi:tohe:v1", JSON.stringify({ trau: 6 })));
  await page.reload();
  await choice(page).click();
  await game(page).getByRole("radio", { name: "Leo tháp" }).check();
  await game(page).getByRole("radio", { name: /^Trâu Mực/ }).check();
  await button(page, "Vào đấu").click();
  await win();
  await button(page, "Lên tầng 2").click();
  await expect(game(page).getByLabel("Sức của Rồng Xanh")).toBeVisible();
});

test("phòng tập không tính giờ, bấm thật nhanh vẫn ra đòn và tạm dừng không kẹt phím", async ({ page }) => {
  await open(page);
  await game(page).getByRole("radio", { name: "Phòng tập" }).check();
  await button(page, "Vào tập").click();
  await expect(game(page).getByLabel("Thời gian còn lại")).toHaveText("∞");
  await page.waitForTimeout(1800);
  // Nhấn và nhả trong cùng một khung hình.
  await page.evaluate(() => { for (const type of ["keydown", "keyup"]) document.dispatchEvent(new KeyboardEvent(type, { code: "KeyG", bubbles: true })); });
  await expect(game(page)).toHaveAttribute("data-state", "attack");
  await expect(game(page)).toHaveAttribute("data-state", "free");
  await page.keyboard.down("s");
  await expect(game(page)).toHaveAttribute("data-state", "guard");
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-phase", "paused");
  await page.keyboard.up("s");
  await button(page, "Tiếp tục").click();
  await expect(game(page)).toHaveAttribute("data-state", "free");
  await button(page, "Đối thủ đứng yên").click();
  await expect(button(page, "Đối thủ luôn đỡ")).toBeVisible();
  await page.keyboard.press("Escape");
  await button(page, "Về Nhà Chơi").click();
  await expect(choice(page)).toBeVisible();
});

test("điện thoại đấu bằng nút cảm ứng, kể cả khi offline", async ({ browser, browserName, baseURL }) => {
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
    await choice(page).click();
    await expect(game(page).getByRole("radio", { name: "Hai người" })).toHaveCount(0);
    await game(page).getByRole("radio", { name: "Phòng tập" }).check();
    await button(page, "Vào tập").tap();
    await page.waitForTimeout(1800);
    const input = await context.newCDPSession(page);
    const middle = async (name: string) => {
      const box = await game(page).getByRole("button", { name, exact: true }).boundingBox();
      if (!box) throw new Error(`Thiếu nút ${name}`);
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    // Một ngón giữ nút đi, ngón kia bấm đánh.
    const walk = { ...await middle("Sang phải"), id: 1 };
    await input.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [walk] });
    await page.waitForTimeout(900);
    const strike = { ...await middle("Mạnh"), id: 2 };
    await expect(async () => {
      await input.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [walk, strike] });
      await input.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [walk] });
      await page.waitForTimeout(500);
      expect((await strength(page))[1]).toBeLessThan(100);
    }).toPass({ timeout: 10_000 });
    await input.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await context.close();
  }
});

test("tiếng dừng khi tạm nghỉ, tắt được và nhớ lựa chọn", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Reads the Chromium audio state.");
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      constructor() { super(); (window as unknown as { audio: AudioContext }).audio = this; }
    };
  });
  const state = () => page.evaluate(() => (window as unknown as { audio?: AudioContext }).audio?.state);
  await open(page);
  expect(await state()).toBeUndefined();
  await button(page, "Vào đấu").click();
  await expect.poll(state).toBe("running");
  await page.keyboard.press("Escape");
  await expect.poll(state).toBe("suspended");
  await button(page, "Tiếp tục").click();
  await expect.poll(state).toBe("running");
  await page.keyboard.press("m");
  await expect.poll(state).toBe("suspended");
  await page.keyboard.press("Escape");
  await button(page, "Về Nhà Chơi").click();
  await expect.poll(state).toBe("closed");
  await page.reload();
  await choice(page).click();
  await expect(button(page, "Âm thanh: đang tắt")).toBeVisible();
});

test("viền của nút chính không che chữ nằm ngay dưới", async ({ page }) => {
  await open(page);
  /** Phần viền kem quanh nút lấn vào dòng ngay dưới bao nhiêu điểm ảnh khi đã cuộn hết bảng. */
  const covered = () => game(page).locator(".tohe-action").evaluate((action) => {
    const panel = action.parentElement!;
    panel.scrollTop = panel.scrollHeight;
    const below = [...panel.children].slice([...panel.children].indexOf(action) + 1).find((item) => item.getClientRects().length)!;
    const reach = getComputedStyle(action).boxShadow.split(/,(?![^(]*\))/).map((shadow) => {
      const [, y = 0, blur = 0, spread = 0] = (shadow.match(/-?[\d.]+px/g) ?? []).map(parseFloat);
      return y + blur + spread;
    });
    return Math.max(0, ...reach) - (below.getBoundingClientRect().top - action.getBoundingClientRect().bottom);
  });
  for (const size of [{ width: 1280, height: 720 }, { width: 390, height: 700 }, { width: 800, height: 380 }]) {
    await page.setViewportSize(size);
    expect(await covered()).toBeLessThan(0.01); // Firefox trả về sai số làm tròn cỡ 0,00002 px
    await button(page, "Vào đấu").click();
    await page.keyboard.press("Escape");
    await expect(button(page, "Tiếp tục")).toBeVisible();
    expect(await covered()).toBeLessThan(0.01); // Firefox trả về sai số làm tròn cỡ 0,00002 px
    await button(page, "Bỏ trận, chọn lại").click();
  }
});
