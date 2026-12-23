import { expect, test } from "@playwright/test";

test("the home slider advances every five seconds and wraps through all games", async ({ page }) => {
  const start = new Date("2026-01-01T00:00:00Z");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  await page.goto("/");
  const slider = page.getByRole("region", { name: "Chọn trò để chơi" });
  const game = (name: string) => slider.getByRole("button", { name, exact: true });
  const tiles = page.getByRole("region", { name: "Tất cả trò chơi" }).getByRole("button");
  await expect(game("Cờ tỷ phú")).toBeVisible();
  const count = await tiles.count();
  const titles: string[] = [];
  for (let index = 0; index < count; index += 1) {
    titles.push((await slider.locator(".hero-game").getAttribute("aria-label"))!);
    await game("Trò tiếp theo").click();
  }
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  expect(titles.slice(0, 2)).toEqual(["Cờ tỷ phú", "Cờ Caro"]);
  expect(new Set(titles).size).toBe(count);
  const first = titles[0]!;
  const last = titles.at(-1)!;

  await expect(game(first)).toBeVisible();
  await page.clock.runFor(4999);
  await expect(game(first)).toBeVisible();
  await page.clock.runFor(1);
  await expect(game(titles[1]!)).toBeVisible();
  for (const title of [...titles.slice(2), first]) {
    await page.clock.runFor(5000);
    await expect(game(title)).toBeVisible();
  }

  await page.clock.resume();
  await game("Tạm dừng tự động chuyển trò").click();
  await page.mouse.move(0, 0);
  await page.clock.runFor(5000);
  await expect(game(first)).toBeVisible();
  await game("Trò trước").click();
  await expect(game(last)).toBeVisible();
  await game("Trò tiếp theo").click();
  await expect(game(first)).toBeVisible();
});

for (const width of [360, 390, 720, 721, 801, 1024, 1151, 1281, 1440]) {
  test(`the mosaic fills its rectangle and keeps labels clear at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const mosaic = page.locator(".mosaic");
    await expect(mosaic).toBeVisible();
    const report = await mosaic.evaluate((grid) => {
      const box = grid.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(grid).columnGap);
      const pieces = [...grid.children].map((piece) => ({ piece, rect: piece.getBoundingClientRect() }));
      const area = pieces.reduce((sum, { rect }) => sum + (rect.width + gap) * (rect.height + gap), 0);
      const clashes = pieces.filter(({ piece, rect }) => {
        const label = piece.querySelector(".piece-label")!.getBoundingClientRect();
        const art = piece.querySelector(".game-art")!.getBoundingClientRect();
        const outside = label.left < rect.left || label.right > rect.right || label.top < rect.top;
        return outside || (piece.classList.contains("piece-small") && label.top < art.bottom - 1);
      }).map(({ piece }) => piece.getAttribute("aria-label"));
      return { filled: area / ((box.width + gap) * (box.height + gap)), clashes, overflow: document.documentElement.scrollWidth - innerWidth };
    });
    expect(report.filled).toBeCloseTo(1, 2);
    expect(report.clashes).toEqual([]);
    expect(report.overflow).toBeLessThanOrEqual(0);
  });
}
