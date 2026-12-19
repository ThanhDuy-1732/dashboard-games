import { expect, test } from "@playwright/test";

const title = "Tiệm Băng Tua Ngược";
const paths = [
  ["DR", "RRRRR"],
  ["DRR", "DRRRRRU"],
  ["RRD", "RRRRR"],
  ["RDDL", "RDDRRRR"],
  ["DDD", "RRDDRRUU"],
  ["DDD", "RRDRRR"],
  ["UDRRULL", "RRWRRR"],
  ["UURRLL", "RRURRR"],
  ["UURRLL", "RRURRU"],
  ["UUDDRULUU", "URRWRRUU"],
] as const;
const moves = { U: "Đi lên", D: "Đi xuống", R: "Đi phải", L: "Đi trái", W: "Đợi một bước" } as const;

test.use({ viewport: { width: 320, height: 568 }, hasTouch: true });

test("all ten tape rooms unlock on touch, including timed and linked switches", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/");
  await page.getByRole("button", { name: "Chơi " + title, exact: true }).tap();
  for (const [index, [recording, replay]] of paths.entries()) {
    const frame = page.frameLocator(`iframe[title="${title}, màn ${index + 1}"]`);
    const control = (name: string) => frame.getByRole("button", { name, exact: true });
    const move = async (path: string) => {
      for (const direction of path) await control(moves[direction as keyof typeof moves]).tap();
    };
    await expect(control("Tua lại")).toBeDisabled();
    if (index === 6) {
      await expect(control("Đợi một bước")).toBeDisabled();
      await move("UDUDUDUDUD");
      await expect(frame.locator("#counter")).toHaveText("10/10 bước");
      await move("R");
      await expect(frame.locator("#hint")).toContainText("Đã hết bước ghi");
      await control("Chơi lại").tap();
    }
    if (index === 6) {
      await move(recording);
      await control("Tua lại").tap();
      await move("RRWW");
      await expect(frame.locator("#door-status")).toHaveText("Cửa đóng ở bước tới");
      await expect(frame.locator(".door")).toHaveAttribute("data-next", "false");
      await move("R");
      await expect(frame.locator("#counter")).toHaveText("4/7 bước");
      await expect(frame.locator("#hint")).toContainText("Cửa chỉ mở tại bước kế tiếp");
      await control("Chơi lại").tap();
    }
    await move(recording);
    await expect(control("Tua lại")).toBeEnabled();
    await control("Tua lại").tap();
    await move(replay);
    await expect(frame.getByRole("heading", { name: "Lấy được cuộn băng!" })).toBeVisible();
    await expect(page.getByText(`${index + 1}/10 màn đã hoàn thành`, { exact: true })).toBeVisible();
    expect(await frame.locator("html").evaluate((html) => html.scrollWidth <= html.clientWidth)).toBe(true);
    if (index < 9) await page.getByRole("button", { name: "Màn tiếp theo", exact: true }).tap();
  }
  await expect(page.getByText("Bạn đã hoàn thành cả 10 màn!")).toBeVisible();
  await page.locator(".puzzle-back").tap();
  await page.reload();
  await page.getByRole("button", { name: "Chơi " + title, exact: true }).tap();
  await expect(page.getByText("10/10 màn đã hoàn thành", { exact: true })).toBeVisible();
});
