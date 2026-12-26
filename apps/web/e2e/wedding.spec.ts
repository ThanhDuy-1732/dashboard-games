import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const KEY = "nha-choi:wedding:v1";
type Saved = { wins: number; dayUnlocked: number; run: Record<string, unknown> | null; seen: { mouse: boolean; gift: boolean } };

const game = (page: Page) => page.getByRole("region", { name: "Đám Cưới Chuột" });
const button = (page: Page, name: string | RegExp) => game(page).getByRole("button", { name, exact: true });
const open = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Chơi Đám Cưới Chuột", exact: true }).click();
  await expect(game(page)).toBeVisible();
};
/** Màn vừa đổi thì game bỏ qua lần bấm trong 400 ms, để nhịp hai của bấm đúp không rơi vào nút mới. */
const settle = (page: Page) => page.waitForTimeout(450);
/** Mở game với một chuyến dựng sẵn. */
const resume = async (page: Page, run: object) => {
  const saved: Saved = { wins: 0, dayUnlocked: 0, run: run as Saved["run"], seen: { mouse: false, gift: false } };
  await page.goto("/");
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [KEY, JSON.stringify(saved)]);
  await open(page);
  await button(page, "Đi tiếp chuyến dở").click();
  await settle(page);
};
const cards = (page: Page) => game(page).getByRole("list", { name: "Bài trên tay" }).getByRole("button");
const labels = (page: Page) => cards(page).evaluateAll((nodes) => nodes.map((node) => node.querySelector(".sr-only")!.textContent!));

const deck = (...ids: string[]) => ids.map((id, index) => ({ uid: index + 1, id }));
const base = { seed: 5, day: 0, wins: 0, hearts: 4, turns: 30, offers: [] };
/** Hai mèo và năm lá có tên dài nhất, lá nào cũng bị rình: trường hợp chật nhất. */
const crowded = () => {
  const all = deck("khieng", "denlong", "banhchung", "mualan", "vosu", "ken", "ken", "long");
  return {
    ...base, stop: 5, deck: all, nextUid: 9, phase: "battle",
    battle: {
      cats: [{ id: "tamthe", fury: 61, max: 96, aims: [1, 3, 4], scratches: 0 }, { id: "khoang", fury: 52, max: 52, aims: [2, 5], scratches: 0 }],
      hand: all.slice(0, 5), draw: all.slice(5), discard: [], played: [], away: [], energy: 3, shield: 1, turn: 2,
    },
  };
};
const oneHitFrom = (stop: number, hearts = 4) => {
  const all = deck("ken", "ken", "long");
  return {
    ...base, stop, hearts, deck: all, nextUid: 4, phase: "battle",
    battle: { cats: [{ id: stop === 6 ? "gia" : "con", fury: 1, max: 220, aims: [2, 3], scratches: 0 }], hand: all, draw: [], discard: [], played: [], away: [], energy: 3, shield: 0, turn: 1 },
  };
};

test("đánh một lá, hết lượt, tải lại vẫn còn đúng tay bài", async ({ page }) => {
  await open(page);
  await button(page, "Lên đường").click();
  await settle(page);
  await expect(cards(page)).toHaveCount(5);
  await expect(game(page).getByRole("button", { name: /, 1 sức, đang bị Mèo Con rình$/ })).toHaveCount(1);
  await cards(page).first().click();
  await button(page, "Đánh").click();
  await button(page, "Hết lượt").click();
  await expect(game(page)).toHaveAttribute("data-turn", "2");
  const hand = await labels(page);
  await open(page);
  await button(page, "Đi tiếp chuyến dở").click();
  await expect(game(page)).toHaveAttribute("data-turn", "2");
  expect(await labels(page)).toEqual(hand);
});

test("chỉ dùng bàn phím để qua chặng 1 và chọn lá", async ({ page, browserName }) => {
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  const reach = async (pattern: RegExp) => {
    for (let step = 0; step < 40; step += 1) {
      const name = await page.evaluate(() => {
        const node = document.activeElement!;
        return node.closest(".wedding-stage") ? (node.querySelector(".sr-only") ?? node).textContent! : "";
      });
      if (pattern.test(name)) return;
      await page.keyboard.press(tab);
    }
    throw new Error(`Không Tab tới được ${pattern}`);
  };
  await open(page);
  await reach(/^Lên đường$/);
  await page.keyboard.press("Enter");
  await settle(page);
  for (let step = 0; step < 60 && (await game(page).getAttribute("data-phase")) === "battle"; step += 1) {
    const scare = (await labels(page)).findIndex((label) => /Kèn|Lọng|Trống|Cá Chép/.test(label));
    const energy = await game(page).locator(".wedding-stats div", { hasText: "Sức" }).locator("dd").textContent();
    if (scare < 0 || energy === "0") await reach(/^Hết lượt$/);
    else {
      await reach(/^(Chuột (Kèn|Lọng|Trống)|Cá Chép), /);
      await page.keyboard.press("Enter");
      await reach(/^Đánh$/);
    }
    await page.keyboard.press("Enter");
    await page.waitForTimeout(450);
  }
  await expect(game(page)).toHaveAttribute("data-phase", "reward");
  await settle(page);
  await reach(/lá|Dọa|Che|Rút|Cống|Dời|Bỏ một/);
  await page.keyboard.press("Enter");
  await expect(game(page)).toHaveAttribute("data-stop", "2");
});

test("thắng Mèo Già thì mở Ngày gió", async ({ page }) => {
  await resume(page, oneHitFrom(6));
  await cards(page).first().click();
  await button(page, "Đánh").click();
  await expect(game(page).getByRole("heading", { name: "Rước dâu thành công!" })).toBeVisible();
  await settle(page);
  await button(page, "Chuyến mới").click();
  await expect(game(page).getByRole("radio", { name: /^Ngày gió/ })).toBeEnabled();
  await expect(game(page).getByRole("radio", { name: /^Ngày bão/ })).toBeDisabled();
});

const reward = () => ({ ...crowded(), phase: "reward", battle: null, offers: ["codau", "banhchung", "bamoi"] });

for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1280, 800]] as const) {
  test(`màn đấu vừa khung ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await resume(page, crowded());
    for (const pick of [false, true]) {
      if (pick) await cards(page).first().click();
      await expect(button(page, "Hết lượt")).toBeInViewport({ ratio: 1 });
      const problems = await game(page).evaluate(async (stage) => {
        await Promise.all(stage.getAnimations({ subtree: true }).map(({ finished }) => finished));
        const found: string[] = [];
        if (stage.scrollWidth > stage.clientWidth || document.documentElement.scrollWidth > innerWidth) found.push("cuộn ngang");
        for (const node of stage.querySelectorAll<HTMLElement>("*")) {
          if (!node.getClientRects().length) continue;
          const words = [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent!.trim());
          if (words && parseFloat(getComputedStyle(node).fontSize) < 12) found.push(`chữ nhỏ: ${node.textContent}`);
          const box = node.getBoundingClientRect();
          if (node.matches("button") && (box.width < 44 || box.height < 44)) found.push(`nút nhỏ: ${node.textContent}`);
        }
        // Khay ở đáy không được đè lên bài.
        const dock = stage.querySelector(".wedding-dock")!.getBoundingClientRect();
        for (const card of stage.querySelectorAll(".wedding-card")) {
          const box = card.getBoundingClientRect();
          if (box.bottom > dock.top + 1 && box.right > dock.left) found.push(`khay đè lên ${card.textContent}`);
        }
        return found;
      });
      expect(problems).toEqual([]);
    }
  });
}

for (const [width, height] of [[320, 568], [360, 740], [390, 844]] as const) test(`phóng chữ 200% ở ${width}×${height} vẫn đọc, đánh được lá và hết lượt được`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await resume(page, crowded());
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  const spilled = await cards(page).evaluateAll((nodes) => nodes.flatMap((node) => [node, ...node.querySelectorAll<HTMLElement>("strong, .wedding-aim")])
    .filter((node) => node.scrollWidth > node.clientWidth + 1).map((node) => node.textContent));
  expect(spilled).toEqual([]);
  await expect(button(page, "Hết lượt")).toBeInViewport({ ratio: 1 });
  // Cuộn tới lá cuối rồi hỏi trình duyệt chạm vào giữa lá thì trúng gì: khay không được che.
  for (const card of await cards(page).all()) {
    expect(await card.evaluate((node) => {
      node.scrollIntoView({ block: "start" });
      const box = node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    })).toBe(true);
  }
  await cards(page).first().click();
  await expect(cards(page).first()).toHaveAttribute("aria-pressed", "true");
  await settle(page);
  await button(page, "Hết lượt").click();
  await expect(game(page)).toHaveAttribute("data-turn", "3");
});

test("không có lỗi trợ năng ở cả bốn màn", async ({ page }) => {
  const check = async () => {
    const { violations } = await new AxeBuilder({ page }).include(".wedding-stage").withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]!.html}`)).toEqual([]);
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await check();
  await resume(page, crowded());
  await check();
  await cards(page).first().click();
  await check();
  await resume(page, reward());
  await check();
  await resume(page, oneHitFrom(2, 1));
  await button(page, "Hết lượt").click();
  await expect(game(page)).toHaveAttribute("data-phase", "lost");
  await check();
});

test("giảm chuyển động thì không có hoạt hình nào chạy", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await resume(page, crowded());
  await cards(page).first().click();
  expect(await game(page).evaluate((stage) => stage.getAnimations({ subtree: true }).length)).toBe(0);
});

test("nhớ lựa chọn tắt tiếng sau khi tải lại", async ({ page }) => {
  await open(page);
  await button(page, "Âm thanh: đang bật").click();
  await open(page);
  await expect(button(page, "Âm thanh: đang tắt")).toBeVisible();
});

test.describe("offline", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("mất mạng vẫn mở được game và qua một lượt bằng cảm ứng", async ({ page, context, browserName }) => {
    test.skip(browserName === "webkit", "WebKit của Playwright không tải lại được qua service worker khi offline.");
    await page.goto("/");
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await page.getByRole("button", { name: "Chơi Đám Cưới Chuột", exact: true }).tap();
    await button(page, "Lên đường").tap();
    await settle(page);
    await cards(page).first().tap();
    await button(page, "Hết lượt").tap();
    await expect(game(page)).toHaveAttribute("data-turn", "2");
  });
});

test("bấm đúp thật vào đòn cuối vẫn còn nguyên phần thưởng", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await resume(page, oneHitFrom(0));
  await cards(page).first().click();
  await button(page, "Đánh").dblclick();
  await settle(page);
  await expect(game(page)).toHaveAttribute("data-phase", "reward");
});
