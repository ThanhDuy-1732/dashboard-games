import { expect, test, type FrameLocator, type Page } from "@playwright/test";

const shadow = "Rạp Bóng Giấy";
const fold = "Bưu Thiếp Gấp";
const tape = "Tiệm Băng Tua Ngược";

async function enter(page: Page, game: string, level = 1) {
  await page.getByRole("button", { name: `Chơi ${game}`, exact: true }).click();
  const frame = board(page, game, level);
  await expect(frame.getByRole("heading", { name: game, level: 1 })).toBeVisible();
  return frame;
}

function board(page: Page, game: string, level: number) {
  return page.frameLocator(`iframe[title="${game}, màn ${level}"]`);
}

async function nextLevel(page: Page) {
  await page.getByRole("button", { name: "Màn tiếp theo", exact: true }).click();
}

async function place(frame: FrameLocator, blocks: [floor: number, row: number, column: number][]) {
  for (const [floor, row, column] of blocks) {
    await frame.getByRole("button", { name: `Tầng ${floor}`, exact: true }).click();
    await frame.getByRole("button", { name: `Hàng ${row}, cột ${column}`, exact: true }).click();
  }
}

test("the shadow puzzles unlock sequentially and resume after returning to Khám phá", async ({ page }) => {
  await page.goto("/");
  const first = await enter(page, shadow);
  await expect(first.getByText("Màn trước đọc cột", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: /Màn 2:/ })).toBeDisabled();
  await first.getByRole("button", { name: "Gợi ý", exact: true }).click();
  await expect(first.getByRole("status")).toContainText("hàng 2, cột 2");
  await place(first, [[1, 2, 2], [1, 3, 3], [2, 2, 1], [3, 2, 1]]);
  await expect(first.getByRole("status")).toHaveText("Cả hai màn đã khớp bóng!");
  await expect(page.getByRole("button", { name: /Màn 2:/ })).toBeEnabled();
  await first.getByRole("button", { name: "Làm lại", exact: true }).click();
  await expect(page.getByRole("button", { name: "Màn tiếp theo" })).toBeHidden();
  await expect(page.getByRole("button", { name: /Màn 2:/ })).toBeEnabled();
  await page.locator(".puzzle-back").click();
  await page.reload();
  const second = await enter(page, shadow, 2);
  await place(second, [[1, 1, 4], [1, 4, 3], [2, 3, 2], [2, 1, 4], [3, 1, 4]]);
  await nextLevel(page);
  const third = board(page, shadow, 3);
  await place(third, [[1, 1, 2], [1, 2, 3], [1, 3, 4], [2, 4, 1], [2, 2, 3], [2, 3, 4], [3, 2, 3]]);
  await expect(page.getByText("Đã hoàn thành màn 3.", { exact: true })).toBeVisible();
});

test("the postcard designs require distinct folds and allow an incorrect fold to be undone", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await enter(page, fold);
  const answers = [["trái", "phải", "dưới", "trên"], ["phải", "trên", "trái", "dưới"], ["dưới", "trái", "trên", "phải"]];
  for (const [index, answer] of answers.entries()) {
    const frame = board(page, fold, index + 1);
    if (index === 0) {
      await frame.getByRole("button", { name: "Gấp mép trên" }).click();
      await expect(frame.getByRole("status")).toContainText("Thứ tự đang lệch mẫu");
      await expect(frame.getByRole("status")).toBeInViewport();
      await frame.getByRole("button", { name: "Gợi ý" }).click();
      await expect(frame.locator("#undo")).toHaveAttribute("data-suggested", "");
      await frame.getByRole("button", { name: "Hoàn tác" }).click();
      await expect(frame.getByText("Đã gấp 0/4 mép")).toBeVisible();
      await frame.getByRole("button", { name: "Gợi ý" }).click();
      await expect(frame.getByRole("button", { name: "Gấp mép trái" })).toHaveAttribute("data-suggested", "");
    }
    for (const edge of answer) await frame.getByRole("button", { name: `Gấp mép ${edge}` }).click();
    await expect(frame.getByRole("status")).toContainText("Đèn lồng đã khớp!");
    if (index < 2) await nextLevel(page);
  }
  await expect(page.getByText("Đã hoàn thành màn 3.", { exact: true })).toBeVisible();
  // Scroll past the sticky result bar: in WebKit Playwright cannot, as a sandboxed iframe may not scroll its parent page.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await board(page, fold, 3).getByRole("button", { name: "Hoàn tác" }).click();
  await expect(page.getByText("Đã hoàn thành màn 3.", { exact: true })).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a postcard hint scrolls the page to the suggested button", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const frame = await enter(page, fold);
  const hint = async () => {
    await page.locator(".puzzle-frame").evaluate(element => element.scrollIntoView({ block: "start", behavior: "instant" }));
    await frame.getByRole("button", { name: "Gợi ý" }).click();
  };
  await frame.getByRole("button", { name: "Gấp mép trên" }).click();
  await hint();
  await expect(frame.locator("#undo")).toBeInViewport({ ratio: 1 });
  await frame.locator("#undo").click();
  for (const edge of ["trái", "phải"]) await frame.getByRole("button", { name: `Gấp mép ${edge}` }).click();
  await hint();
  await expect(frame.getByRole("button", { name: "Gấp mép dưới" })).toBeInViewport({ ratio: 1 });
});

test("the cassette doors require a recording and room three requires both plates", async ({ page }) => {
  await page.goto("/");
  const first = await enter(page, tape);
  await expect(page.locator(".puzzle-frame")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(first.locator("#counter")).toHaveText("1 bước");
  await expect(first.getByRole("button", { name: "Tua lại" })).toBeDisabled();
  await first.getByRole("button", { name: "Chơi lại" }).click();
  const moves = [
    { record: ["xuống", "phải"], replay: ["phải", "phải", "phải", "phải", "phải"] },
    { record: ["xuống", "phải", "phải"], replay: ["xuống", "phải", "phải", "phải", "phải", "phải", "lên"] },
    { record: ["phải", "phải", "xuống"], replay: ["phải", "phải", "phải", "phải", "phải"] },
  ];
  for (const [index, { record, replay }] of moves.entries()) {
    const frame = board(page, tape, index + 1);
    const move = (direction: string) => frame.getByRole("button", { name: `Đi ${direction}` }).click();
    if (index === 2) {
      await move("phải");
      await move("phải");
      await move("phải");
      await expect(frame.getByText("Để mở cửa, bản ghi giữ ô 1 và bạn giữ ô 2.")).toBeVisible();
      await frame.getByRole("button", { name: "Chơi lại" }).click();
    }
    for (const direction of record) await move(direction);
    await frame.getByRole("button", { name: "Tua lại" }).click();
    for (const [step, direction] of replay.entries()) {
      await move(direction);
      if (index === 2 && step === 1) await expect(frame.locator("#door-status")).toHaveText("Cửa mở ở bước tới");
    }
    await expect(frame.getByRole("heading", { name: "Lấy được cuộn băng!" })).toBeVisible();
    if (index < 2) await nextLevel(page);
  }
  await expect(page.getByText("Đã hoàn thành màn 3.", { exact: true })).toBeVisible();
  await board(page, tape, 3).getByRole("button", { name: "Chơi lại" }).click();
  await expect(page.getByText("Đã hoàn thành màn 3.", { exact: true })).toBeHidden();
});

test("all three games can open for the first time offline after PWA caching", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByText("Đã sẵn sàng chơi với máy khi offline.", { exact: false })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  for (const game of [shadow, fold, tape]) {
    await enter(page, game);
    await page.locator(".puzzle-back").click();
  }
});

test("previous three-level saves unlock level four and show the ten-level campaign on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  await page.evaluate(() => {
    for (const game of ["shadow", "fold", "tape"]) {
      localStorage.setItem("nha-choi:puzzle-progress:v1:" + game, "3");
    }
  });
  for (const game of [shadow, fold, tape]) {
    await enter(page, game, 4);
    await expect(page.locator(".puzzle-progress")).toHaveText("3/10 màn đã hoàn thành");
    const levels = page.getByRole("navigation", { name: "Chọn màn" });
    await expect(levels.getByRole("button")).toHaveCount(10);
    await expect(levels.getByRole("button", { name: /Màn 5:/ })).toBeDisabled();
    await expect(levels.getByRole("button", { name: /Màn 10:/ })).toBeDisabled();
    await expect(levels.getByRole("button", { name: /Màn 4:/ })).toHaveAttribute("aria-current", "step");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await levels.getByRole("button", { name: /Màn 1:/ }).click();
    await expect(board(page, game, 1).getByRole("heading", { name: game, level: 1 })).toBeVisible();
    await page.locator(".puzzle-back").click();
  }
});

test("a sideways phone shows the targets beside the board and keeps the result in view", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  await page.getByRole("button", { name: `Chơi ${shadow}`, exact: true }).click();
  const frame = board(page, shadow, 1);
  await expect(frame.locator("html")).toHaveClass(/compact/);
  const target = (await frame.locator(".projections").boundingBox())!;
  const cells = (await frame.locator("#board").boundingBox())!;
  expect(target.x + target.width).toBeLessThan(cells.x);
  expect(Math.max(target.y + target.height, cells.y + cells.height) - Math.min(target.y, cells.y)).toBeLessThan(390);
  await place(frame, [[1, 3, 3], [2, 2, 1], [3, 2, 1], [1, 2, 2]]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByRole("button", { name: "Màn tiếp theo", exact: true })).toBeInViewport({ ratio: 1 });
});
