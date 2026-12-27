import { expect, test, type FrameLocator, type Page } from "@playwright/test";
import { dailyDate, dailyLevel } from "../src/puzzles/rewards.js";
import { puzzleGames, type PuzzleGameId } from "../src/puzzles/catalog.js";

const solutions = {
  shadow: [
    [[1,2,2],[1,3,3],[2,2,1],[3,2,1]],
    [[1,1,4],[1,4,3],[2,3,2],[2,1,4],[3,1,4]],
  ],
  fold: [["trái","phải","dưới","trên"],["phải","trên","trái","dưới"]],
  tape: [["xuống","phải","Tua lại","phải","phải","phải","phải","phải"],
    ["xuống","phải","phải","Tua lại","xuống","phải","phải","phải","phải","phải","lên"]],
} as const;

// The sticky result bar covers the game's last buttons until the player scrolls down. Playwright cannot do that
// itself in WebKit, where a sandboxed iframe may not scroll its parent page. Not mouse.wheel: right after a win WebKit still clamps it to the old page height.
async function scrollPastResult(page: Page) { await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); }

function gameFrame(page: Page) { return page.frameLocator(".puzzle-frame"); }

async function solve(frame: FrameLocator, game: PuzzleGameId, level: 1 | 2) {
  if (game === "shadow") {
    for (const [floor, row, column] of solutions.shadow[level - 1]) {
      await frame.getByRole("button", { name: `Tầng ${floor}`, exact: true }).click();
      await frame.getByRole("button", { name: `Hàng ${row}, cột ${column}`, exact: true }).click();
    }
  } else if (game === "fold") {
    for (const edge of solutions.fold[level - 1]) await frame.getByRole("button", { name: `Gấp mép ${edge}`, exact: true }).click();
  } else {
    for (const move of solutions.tape[level - 1]) await frame.getByRole("button", { name: move === "Tua lại" ? move : `Đi ${move}`, exact: true }).click();
  }
}
async function penalty(frame: FrameLocator, game: PuzzleGameId) {
  await frame.getByRole("button", { name: game === "tape" ? "Đi trái" : "Gợi ý", exact: true }).click();
}
function dateFor(game: PuzzleGameId, level: number) {
  let date = new Date("2026-12-01T12:00:00Z");
  while (dailyLevel(game, dailyDate(date)) !== level) date = new Date(date.getTime() + 86400000);
  return date;
}

for (const game of ["shadow", "fold", "tape"] as const) {
  test(`${game}: 1–3 stars, best score, daily independence, reload and day rollover`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const date = dateFor(game, 2);
    await page.clock.setFixedTime(date);
    await page.goto("/");
    const title = puzzleGames[game].title;
    await page.getByRole("button", { name: `Chơi ${title}`, exact: true }).click();
    let frame = gameFrame(page);
    await expect(page.getByRole("button", { name: /Màn 2:/ })).toBeDisabled();
    await page.getByRole("button", { name: "Chơi thử thách", exact: true }).click();
    await expect(page.locator(".puzzle-frame")).toHaveAttribute("title", `${title}, màn 2`);
    await solve(frame, game, 2);
    await expect(page.getByText("Kỷ lục hôm nay: 3/3 sao")).toBeVisible();
    await expect(page.getByText("0/10 màn đã hoàn thành")).toBeVisible();
    await page.getByRole("button", { name: "Về hành trình" }).click();
    frame = gameFrame(page);
    await penalty(frame, game);
    await expect(frame.locator("#attempt-stars")).toHaveText("Sao lượt này: 2/3");
    await penalty(frame, game);
    await solve(frame, game, 1);
    await expect(page.locator(".puzzle-earned-stars")).toContainText("1/3 sao");
    const reset = game === "shadow" ? "Làm lại" : game === "fold" ? "Gấp lại" : "Chơi lại";
    await scrollPastResult(page);
    await frame.getByRole("button", { name: reset, exact: true }).click();
    await penalty(frame, game);
    await solve(frame, game, 1);
    await expect(page.locator(".puzzle-earned-stars")).toContainText("2/3 sao");
    await scrollPastResult(page);
    await frame.getByRole("button", { name: reset, exact: true }).click();
    await solve(frame, game, 1);
    await expect(page.locator(".puzzle-earned-stars")).toContainText("3/3 sao");
    await expect(page.getByRole("button", { name: /Màn 1:.*3 sao/ })).toBeVisible();
    await page.locator(".puzzle-back").click();
    await page.reload();
    await page.getByRole("button", { name: `Chơi ${title}`, exact: true }).click();
    await expect(page.getByRole("button", { name: /Màn 1:.*3 sao/ })).toBeVisible();
    await expect(page.getByText("Kỷ lục hôm nay: 3/3 sao")).toBeVisible();
    await page.locator(".puzzle-achievements summary").click();
    await expect(page.getByText("Thành tích (2/6)")).toBeVisible();
    await page.clock.setFixedTime(new Date(date.getTime() + 86400000));
    await expect(page.getByText("Chưa hoàn thành hôm nay")).toBeVisible({ timeout: 5000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}
