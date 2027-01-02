import { expect, test } from "@playwright/test";

test("collect only the top copy, reshuffle on retry and finish all eight scenes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Chơi Tìm Đồ Vật", exact: true }).click();
  const game = page.frameLocator('iframe[title="Tìm Đồ Vật"]');
  const progress = game.locator("strong");
  const pieces = game.locator(".target");
  const layout = () => pieces.evaluateAll(nodes => nodes.map(n => n.getAttribute("style")));
  await expect(progress).toHaveText("0/36");
  const original = await layout();
  await game.locator("#pause").click();
  await game.locator("#play").click();
  expect(await layout()).toEqual(original);
  await game.locator("#pause").click();
  await game.locator("#retry").click();
  await expect(progress).toHaveText("0/36");
  await expect.poll(layout).not.toEqual(original);

  const sizes = await pieces.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width));
  expect(Math.max(...sizes)).toBeGreaterThan(2 * Math.min(...sizes));
  const lower = game.locator(".target[aria-disabled]").first();
  await expect(lower).toBeDisabled();
  await lower.dispatchEvent("click");
  await expect(progress).toHaveText("0/36");
  const top = game.locator(".target.hint");
  await expect(top).toBeEnabled();
  const name = await top.getAttribute("aria-label");
  const slot = game.locator(`li[title="${name}"]`);
  await expect(slot).toHaveAttribute("data-left", "6");
  await top.press("Enter");
  await expect(slot).toHaveAttribute("data-left", "5");
  await game.locator("#hint").click();
  await expect(top).toBeEnabled();
  await top.click();

  for (const [level, total] of [36, 42, 48, 54, 60, 66, 72, 78].entries()) {
    const remaining = level === 0 ? total - 2 : total;
    await expect(pieces).toHaveCount(remaining);
    await pieces.evaluateAll(nodes => {
      for (const node of nodes.reverse()) (node as HTMLButtonElement).click();
    });
    await expect(progress).toHaveText(total + "/" + total);
    await expect(game.locator("li:not(.done)")).toHaveCount(0);
    await expect(game.getByRole("dialog")).toBeVisible();
    await game.locator("#play").click();
  }
  await expect(progress).toHaveText("0/36");
  await expect(pieces).toHaveCount(36);
});

test("category hunts count matching copies and allow clearing their blockers", async ({ page }) => {
  await page.goto("/attic/index.html");
  const mode = page.locator("#modes");
  const progress = page.locator("strong");
  const pieces = page.locator(".target");
  await expect(progress).toHaveText("0/36");
  await mode.click();
  await page.locator("#cancel").click();
  await expect(progress).toHaveText("0/36");

  for (const name of ["Đồ dùng nhà tắm", "Dụng cụ bếp", "Đồ dùng học tập", "Trái cây"]) {
    await mode.click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator("#goal b")).toHaveText(name);
    await expect(progress).toHaveText("0/12");
    await expect(page.locator("ul")).toBeHidden();
    await expect(pieces).toHaveCount(36);
    const results = await page.evaluate(() => {
      const score = document.querySelector("strong")!;
      const hints = [];
      while (!document.querySelector<HTMLDialogElement>("dialog")!.open) {
        const before = document.querySelectorAll(".target").length;
        document.querySelector<HTMLButtonElement>("#hint")!.click();
        const hint = document.querySelector<HTMLButtonElement>(".target.hint");
        if (!hint || hint.hasAttribute("aria-disabled")) throw new Error("No reachable hint");
        const previous = score.textContent;
        hint.click();
        if (document.querySelectorAll(".target").length !== before - 1) throw new Error("Hint failed");
        if (score.textContent !== previous) hints.push(hint.getAttribute("aria-label"));
      }
      return hints;
    });
    expect(results).toHaveLength(12);
    if (name === "Đồ dùng nhà tắm") {
      expect(new Set(results).size).toBe(12);
      expect(results.some(name => name === "Bàn chải đánh răng" || name === "Xà phòng")).toBe(true);
      expect(results).not.toContain("Chuối");
    }
    await expect(progress).toHaveText("12/12");
    await page.locator("#play").click();
    await expect(progress).toHaveText("0/14");
    await expect(page.locator("#goal b")).toHaveText(name);
    await mode.click();
    await page.locator("#classic").click();
    await expect(progress).toHaveText("0/42");
    await expect(page.locator("ul")).toBeVisible();
    await page.reload();
    await expect(progress).toHaveText("0/36");
  }
});
