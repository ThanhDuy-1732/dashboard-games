import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { TOKEN_NAMES } from "../src/components/TokenArt.js";
import type { Token } from "@nha-choi/game-core";

test("an unreachable room request can be cancelled, times out, and can be retried", async ({
  page,
  context,
}) => {
  await page.clock.install();
  // WebKit keeps WebSockets working while offline, so close them here; the retry then uses HTTP polling.
  await page.routeWebSocket("**/socket.io/**", (socket) => socket.close());
  await page.goto("/");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Chơi Cờ tỷ phú" }).click();
  await page.getByRole("button", { name: /^Chơi online/ }).click();
  const name = page.getByRole("textbox", { name: "Tên của bạn" });
  await name.fill("Thử lại");
  const create = page.getByRole("button", { name: "Tạo phòng", exact: true });
  const cancel = page.getByRole("button", { name: "Hủy kết nối" });

  await create.click();
  await expect(
    page.getByRole("status").filter({ hasText: "Đang kết nối phòng" }),
  ).toBeVisible();
  await cancel.click();
  await expect(create).toBeEnabled();
  await expect(name).toHaveValue("Thử lại");

  await create.click();
  await expect(cancel).toBeVisible();
  await page.clock.fastForward(31000);
  await expect(page.getByRole("alert")).toHaveText(/Máy chủ chưa phản hồi/);
  await expect(create).toBeEnabled();

  await context.setOffline(false);
  await create.click();
  await expect(page.getByTestId("room-code")).toBeVisible();
});

async function setup(page: Page, name: string, token: Token, code?: string, size = 40) {
  await page.goto(code ? `/?room=${code}` : "/");
  const onlineConnection = page.waitForEvent("websocket", {
    predicate: (socket) => socket.url().includes("/socket.io/"),
    timeout: 5000,
  });
  await page.getByRole("button", { name: "Chơi Cờ tỷ phú" }).click();
  await page.getByRole("button", { name: /^Chơi online/ }).click();
  await expectNoHorizontalOverflow(page);
  await onlineConnection;
  await page.getByRole("textbox", { name: "Tên của bạn" }).fill(name);
  await page
    .getByRole("button", {
      name: `Chọn quân ${TOKEN_NAMES[token]}`,
      exact: true,
    })
    .click();
  if (code) {
    await page.getByLabel("Phòng chơi", { exact: true }).selectOption("join");
    await page.getByRole("textbox", { name: "Mã phòng" }).fill(code);
  } else {
    // Always pick it: the default is 24 on phones and 40 on wider screens.
    await page.getByLabel("Số ô trên bàn cờ").selectOption(String(size));
  }
  await page
    .getByRole("button", {
      name: code ? "Vào phòng" : "Tạo phòng",
      exact: true,
    })
    .click();
  await page.getByTestId("room-code").waitFor();
}
for (const { count, size } of [
  { count: 2, size: 40 },
  { count: 6, size: 40 },
  { count: 2, size: 24 },
  { count: 2, size: 32 },
])
  test(`online_${count}_players_share_${size}_tile_board_and_resume_after_reload`, async ({
    browser,
  }) => {
    test.setTimeout(count === 6 ? 60000 : 30000);
    const contexts = await Promise.all(
      Array.from({ length: count }, () => browser.newContext()),
    );
    try {
      const pages = await Promise.all(
        contexts.map((context) => context.newPage()),
      );
      if (count === 6)
        await pages[0]!.setViewportSize({ width: 375, height: 812 });
      else await pages[1]!.setViewportSize({ width: 320, height: 800 });
      const tokens = ["lotus", "cyclo", "hat", "ship", "dog", "plane"] as const;
      await setup(pages[0]!, "Chủ phòng", tokens[0]!, undefined, size);
      const code = (
        await pages[0]!.getByTestId("room-code").textContent()
      ).trim();
      await Promise.all(
        pages
          .slice(1)
          .map((page, index) =>
            setup(
              page,
              count === 2 ? "W".repeat(20) : `Bạn ${index + 1}`,
              tokens[index + 1]!,
              code,
            ),
          ),
      );
      if (count === 2) await expectNoHorizontalOverflow(pages[1]!);
      for (const page of pages) {
        await page
          .getByRole("button", { name: "Sẵn sàng", exact: true })
          .click();
        await expect(
          page.getByRole("button", { name: "Hủy sẵn sàng", exact: true }),
        ).toBeEnabled();
      }
      await pages[0]!
        .getByRole("button", { name: "Bắt đầu ván", exact: true })
        .click();
      for (const page of pages) {
        await expect(page.locator(".board-cell")).toHaveCount(size);
        await expectNoHorizontalOverflow(page);
        const sizes = await page.locator(".board-cell").evaluateAll((cells) =>
          cells.flatMap((cell) => {
            const { width, height } = cell.getBoundingClientRect();
            return [width, height];
          }),
        );
        expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
        const pawns = page.locator(".cell-pawns");
        await expect(pawns).toHaveCount(1);
        await expectPawnsCentered(pawns);
        await expect(pawns.locator(".board-pawn")).toHaveCount(count);
        expect(
          await pawns.locator(".board-pawn, img, .own-pawn-label").evaluateAll(
            (pieces) =>
              pieces.every((piece) => {
                const pawn = piece.getBoundingClientRect();
                const cell = piece.closest(".board-cell")!.getBoundingClientRect();
                return (
                  pawn.left >= cell.left &&
                  pawn.right <= cell.right &&
                  pawn.top >= cell.top &&
                  pawn.bottom <= cell.bottom
                );
              }),
          ),
        ).toBe(true);
        const ownPawn = pawns.locator(".own-pawn");
        await expect(ownPawn).toHaveCount(1);
        await expect(ownPawn.locator("img")).toHaveJSProperty(
          "naturalWidth",
          96,
        );
      }
      const actor = (
        await Promise.all(
          pages.map(async (page) =>
            (await page.getByRole("button", { name: /^Gieo/ }).count()) > 0
              ? page
              : null,
          ),
        )
      ).find(Boolean)!;
      const before = Number(
        await pages[0]!
          .locator("[data-revision]")
          .getAttribute("data-revision"),
      );
      await actor.getByRole("button", { name: /^Gieo/ }).click();
      for (const page of pages)
        await expect(page.locator("[data-revision]")).toHaveAttribute(
          "data-revision",
          String(before + 1),
        );
      for (const page of pages) {
        await expect(page.locator(".dice-rolling")).toHaveCount(1);
        await expect(page.locator(".dice-rolling")).toHaveAttribute(
          "aria-label",
          /^Xúc xắc [1-6] và [1-6]$/,
        );
      }
      if (count === 2) {
        await expect(actor.locator(".die-face")).toHaveCount(12);
        const timings = await actor
          .locator(".own-pawn")
          .evaluate((pawn) =>
            pawn
              .getAnimations()
              .map((animation) => animation.effect?.getTiming()),
          );
        expect(timings).toContainEqual(
          expect.objectContaining({ delay: 820, fill: "backwards" }),
        );
        await expect
          .poll(() =>
            actor.locator(".die-cube").evaluateAll((cubes) =>
              cubes.every((cube) => {
                const face = cube.querySelector(
                  `[data-face="${cube.getAttribute("data-result")}"]`,
                )!;
                const cubeMatrix = new DOMMatrix(
                  getComputedStyle(cube).transform,
                );
                const faceMatrix = new DOMMatrix(
                  getComputedStyle(face).transform,
                );
                return (
                  cube
                    .getAnimations()
                    .every((animation) => animation.playState === "finished") &&
                  cubeMatrix.multiply(faceMatrix).m33 > 0.8
                );
              }),
            ),
          )
          .toBe(true);
      }
      const ids = await Promise.all(
        pages.map((page) =>
          page.locator("[data-viewer-id]").getAttribute("data-viewer-id"),
        ),
      );
      expect(new Set(ids).size).toBe(count);
      for (const page of pages)
        await expect(page.locator(".activity-panel ol")).toHaveText(
          await pages[0]!.locator(".activity-panel ol").textContent(),
        );
      await pages[1]!.reload();
      await pages[1]!.getByRole("button", { name: "Chơi Cờ tỷ phú" }).click();
      await pages[1]!.getByRole("button", { name: /^Chơi online/ }).click();
      await pages[1]!
        .getByRole("button", { name: "Kết nối lại phòng trước" })
        .click();
      await expect(pages[1]!.locator(".board-cell")).toHaveCount(size);
      await expect(pages[1]!.locator(".activity-panel ol")).toHaveText(
        await pages[0]!.locator(".activity-panel ol").textContent(),
      );
    } finally {
      await Promise.all(contexts.map((context) => context.close()));
    }
  });

async function expectNoHorizontalOverflow(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    )
    .toBeLessThanOrEqual(1);
}

async function expectPawnsCentered(pawns: Locator) {
  await expect
    .poll(() =>
      pawns.evaluate((piece) => {
        const pawn = piece.getBoundingClientRect();
        const cell = piece.closest(".board-cell")!.getBoundingClientRect();
        return Math.hypot(
          pawn.left + pawn.width / 2 - (cell.left + cell.width / 2),
          pawn.top + pawn.height / 2 - (cell.top + cell.height / 2),
        );
      }),
    )
    .toBeLessThanOrEqual(1);
}
