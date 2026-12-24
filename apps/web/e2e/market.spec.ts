import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function chooseLevel(page: Page, name: string, touch = false) {
  const picker = page.getByLabel(/^Chọn màn chơi, màn hiện tại/);
  if (touch) {
    await picker.tap();
    await button(page, name).tap();
  } else {
    await picker.click();
    await button(page, name).click();
  }
}

const water = (page: Page) => page.getByRole("meter", { name: "Mực nước" });
const status = (page: Page) => page.locator("#market-main").getByRole("status");
const marketEntry = (page: Page) =>
  button(page, "Chơi Chợ Nổi Cuối Ngày");

async function start(page: Page) {
  await page.goto("/");
  await marketEntry(page).click();
  await expect(page.getByRole("heading", { name: "Chợ Nổi Cuối Ngày" })).toBeFocused();
}

test("delivery raises the river, unlocks the shortcut and allows a five-leg win", async ({ page }) => {
  await start(page);
  await button(page, "Chọn bó sen").click();
  await button(page, "Nhà Bà Sáu").click();
  await expect(status(page)).toContainText("Sân còn cạn");
  await expect(water(page)).toHaveAttribute("aria-valuenow", "0");

  await button(page, "Chọn lồng tre").focus();
  await page.keyboard.press("Enter");
  await button(page, "Quán Trà").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "0");
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "1");
  await expect(page.getByText("Sân ngập", { exact: true })).toBeVisible();

  await button(page, "Bến xuất phát").click();
  await button(page, "Chọn bó sen").click();
  await button(page, "Nhà Bà Sáu").click();
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "2");

  await button(page, "Bến xuất phát").click();
  await button(page, "Chọn giỏ trái cây").click();
  await button(page, "Vườn Dừa").click();
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "3");
  await expect(status(page)).toHaveText("Đã giao đủ ba đơn trong 5 chặng chèo.");
  await expect(page.getByText("Bạn đã đi tuyến ngắn nhất.")).toBeVisible();

  await button(page, "Chơi màn 2").click();
  await expect(water(page)).toHaveAttribute("aria-valuemax", "4");
  await chooseLevel(page, "Màn 1 Nước bắt đầu lên");
  await button(page, "Chơi lại màn này").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "0");
  await expect(button(page, "Chọn lồng tre")).toBeEnabled();
  await button(page, "‹ Nhà Chơi").click();
  await expect(marketEntry(page)).toBeVisible();
});

test("leaving and reloading keep the level and the current run", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);
  await chooseLevel(page, "Màn 2 Hai đơn một ghe");
  await button(page, "Chọn lồng tre").click();
  await button(page, "Chọn bó sen").click();
  await button(page, "Quán Trà").click();
  // Trang dài hơn màn hình, nhưng nút giao hàng luôn nằm trong tầm tay.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(button(page, "Giao hàng")).toBeInViewport({ ratio: 1 });
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "1");
  await button(page, "‹ Nhà Chơi").click();
  await page.reload();
  await marketEntry(page).click();
  await expect(page.getByLabel("Chọn màn chơi, màn hiện tại 2")).toBeVisible();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "1");
  await expect(page.getByText("1/2 đơn", { exact: true })).toBeVisible();
});

test("two paired trips can finish level two in five legs", async ({ page }) => {
  await start(page);
  await chooseLevel(page, "Màn 2 Hai đơn một ghe");
  await button(page, "Chọn lồng tre").click();
  await button(page, "Chọn bó sen").click();
  await button(page, "Chọn giỏ trái cây").click();
  await expect(status(page)).toContainText("Ghe đã đủ hai đơn");
  await expect(button(page, "Chọn giỏ trái cây")).toHaveAttribute("aria-pressed", "false");
  await button(page, "Chọn bó sen").click();
  await expect(page.getByText("1/2 đơn", { exact: true })).toBeVisible();
  await button(page, "Chọn bó sen").click();
  await expect(page.getByText("2/2 đơn", { exact: true })).toBeVisible();

  await button(page, "Quán Trà").click();
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "1");
  await expect(button(page, "Chọn bó sen")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Nhà Bà Sáu").click();
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "2");
  await button(page, "Bến xuất phát").click();

  await button(page, "Chọn giỏ trái cây").click();
  await button(page, "Chọn rổ bánh").click();
  await button(page, "Vườn Dừa").click();
  await button(page, "Giao hàng").click();
  await button(page, "Bến Bánh").click();
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "4");
  await expect(status(page)).toHaveText("Đã giao đủ bốn đơn trong 5 chặng chèo.");
  await button(page, "Chơi màn 3").click();
  await expect(water(page)).toHaveAttribute("aria-valuemax", "2");
});

test("level three rises to a peak, recedes and counts the leg back to the dock", async ({ page }) => {
  await start(page);
  await chooseLevel(page, "Màn 3 Nước rút, về bến");
  await expect(water(page)).toHaveAttribute("aria-valuenow", "0");
  await button(page, "Chọn giỏ trái cây").click();
  await button(page, "Chọn rổ bánh").click();
  await button(page, "Chọn bó sen").click();
  await expect(status(page)).toContainText("Ghe đã đủ hai đơn");
  await button(page, "Vườn Dừa").click();
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "1");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang lên");
  await button(page, "Bến Bánh").click();
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "2");
  await button(page, "Vườn Dừa").click();
  await button(page, "Bến xuất phát").click();

  await button(page, "Chọn lồng tre").click();
  await button(page, "Chọn bó sen").click();
  await button(page, "Nhà Bà Sáu").click();
  await expect(button(page, "Nhà Bà Sáu (vị trí ghe)")).toBeVisible();
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "1");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
  await button(page, "Quán Trà").click();
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuenow", "0");
  await expect(page.getByRole("heading", { name: "Quay về Bến xuất phát" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hoàn thành buổi chợ!" })).toBeHidden();
  await button(page, "Bến xuất phát").click();
  await expect(status(page)).toHaveText("Đã giao đủ bốn đơn và về bến trong 7 chặng chèo.");
  await expect(page.getByText("Bạn đã đi tuyến ngắn nhất.")).toBeVisible();
  await button(page, "Chơi màn 4").click();
  await expect(button(page, "Chờ một lượt")).toBeEnabled();
  await chooseLevel(page, "Màn 3 Nước rút, về bến");
  await button(page, "Chơi lại màn này").click();
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Thấp");
  await expect(button(page, "Chọn lồng tre")).toBeEnabled();
});

test("level four checks the departure tide and counts both waiting and rowing toward the win", async ({ page }) => {
  await start(page);
  await chooseLevel(page, "Màn 4 Canh con nước");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang lên");
  await button(page, "Chọn lồng tre").click();
  await button(page, "Chọn bó sen").click();
  await button(page, "Chọn rổ bánh").click();
  await expect(status(page)).toContainText("Ghe đã đủ hai đơn");
  await button(page, "Quán Trà").click();
  await expect(status(page)).toContainText("Lồng tre quá cao để qua cầu");
  await button(page, "Nhà Bà Sáu").click();
  await expect(status(page)).toContainText("Ghe chở hai đơn chỉ qua sân ở đỉnh triều");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang lên");

  await button(page, "Chờ một lượt").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Bến xuất phát (vị trí ghe)")).toBeVisible();
  await expect(page.getByText("2/2 đơn", { exact: true })).toBeVisible();
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đỉnh triều");
  await button(page, "Nhà Bà Sáu").click();
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
  await button(page, "Giao hàng").click();
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
  await button(page, "Quán Trà").click();
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Thấp");
  await button(page, "Giao hàng").click();
  await button(page, "Bến xuất phát").click();
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang lên");

  await button(page, "Chọn giỏ trái cây").click();
  await button(page, "Chọn rổ bánh").click();
  await button(page, "Vườn Dừa").click();
  await button(page, "Giao hàng").click();
  await button(page, "Bến Bánh").click();
  await button(page, "Giao hàng").click();
  await expect(page.getByRole("heading", { name: "Quay về Bến xuất phát" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hoàn thành buổi chợ!" })).toBeHidden();
  await button(page, "Vườn Dừa").click();
  await button(page, "Bến xuất phát").click();
  await expect(status(page)).toHaveText("Đã giao đủ bốn đơn và về bến trong 8 lượt.");
  await expect(button(page, "Chờ một lượt")).toBeDisabled();
  await button(page, "Chơi màn 5").click();
  await expect(page.getByText("Còn 9/9 lượt", { exact: true })).toBeVisible();
  await chooseLevel(page, "Màn 4 Canh con nước");
  await button(page, "Chơi lại màn này").click();
  await expect(button(page, "Chờ một lượt")).toBeEnabled();
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang lên");
  await expect(page.getByText("0 lượt", { exact: true })).toBeVisible();
});

async function deliverLevelFiveOrders(page: Page) {
  const click = (name: string) => button(page, name).click();
  await start(page);
  await chooseLevel(page, "Màn 5 Về bến đúng lượt");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
  await click("Chọn lồng tre");
  await click("Chọn bó sen");
  await click("Chọn rổ bánh");
  await expect(status(page)).toContainText("Ghe đã đủ hai đơn");
  await click("Quán Trà");
  await expect(status(page)).toContainText("Lồng tre quá cao");
  await expect(page.getByText("Còn 9/9 lượt", { exact: true })).toBeVisible();
  await click("Chờ một lượt");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Thấp");
  await expect(page.getByText("Còn 8/9 lượt", { exact: true })).toBeVisible();
  await click("Quán Trà");
  await click("Giao hàng");
  await expect(page.getByText("Còn 7/9 lượt", { exact: true })).toBeVisible();
  await click("Nhà Bà Sáu");
  await click("Giao hàng");
  await click("Bến xuất phát");
  await click("Chọn giỏ trái cây");
  await click("Chọn rổ bánh");
  await click("Vườn Dừa");
  await click("Giao hàng");
  await click("Bến Bánh");
  await click("Giao hàng");
  await expect(page.getByRole("heading", { name: "Quay về Bến xuất phát" })).toBeVisible();
  await expect(page.getByText("Còn 3/9 lượt", { exact: true })).toBeVisible();
}

test("level five wins by returning on the last allowed turn", async ({ page }) => {
  await deliverLevelFiveOrders(page);
  await button(page, "Vườn Dừa").click();
  await button(page, "Chờ một lượt").click();
  await expect(page.getByText("Còn 1/9 lượt", { exact: true })).toBeVisible();
  await button(page, "Bến xuất phát").click();
  await expect(status(page)).toHaveText("Đã giao đủ bốn đơn và về bến trong 9 lượt.");
  await expect(page.getByRole("heading", { name: "Hoàn thành buổi chợ!" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hết lượt" })).toBeHidden();
  await button(page, "Chơi màn 6").click();
  await expect(page.getByText("Còn 8/8 lượt", { exact: true })).toBeVisible();
});

test("level five ends at zero away from the dock and can be restarted", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await deliverLevelFiveOrders(page);
  await button(page, "Vườn Dừa").click();
  await button(page, "Chờ một lượt").click();
  await button(page, "Chờ một lượt").click();
  await expect(page.getByText("Còn 0/9 lượt", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hết lượt" })).toBeVisible();
  await expect(status(page)).toContainText("ghe vẫn chưa về Bến xuất phát");
  await expect(button(page, "Bến xuất phát")).toBeDisabled();
  await expect(button(page, "Chờ một lượt")).toBeDisabled();
  await button(page, "Chơi lại màn này").click();
  await expect(page.getByText("Còn 9/9 lượt", { exact: true })).toBeVisible();
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
  await expect(button(page, "Chờ một lượt")).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test("level six can use the current in both directions and return within eight turns", async ({ page }) => {
  const click = (name: string) => button(page, name).click();
  const current = page.locator(".market-current strong");
  await start(page);
  await chooseLevel(page, "Màn 6 Rạch đổi dòng");
  await expect(page.getByText("Còn 8/8 lượt", { exact: true })).toBeVisible();
  await click("Chọn lồng tre");
  await click("Chọn bó sen");
  await click("Nhà Bà Sáu");
  await click("Giao hàng");
  await click("Quán Trà");
  await click("Giao hàng");
  await click("Bến xuất phát");
  await click("Chọn giỏ trái cây");
  await click("Chọn rổ bánh");
  await click("Vườn Dừa");
  await click("Giao hàng");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đỉnh triều");
  await expect(current).toHaveText(/Vườn Dừa .* Bến Bánh/);
  await click("Bến Bánh");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
  await expect(current).toHaveText(/Bến Bánh .* Vườn Dừa/);
  await click("Giao hàng");
  await click("Vườn Dừa");
  await click("Bến xuất phát");
  await expect(status(page)).toHaveText("Đã giao đủ bốn đơn và về bến trong 7 lượt.");
  await expect(page.getByText("Bạn đã hoàn thành với số lượt ít nhất.")).toBeVisible();
  await click("Chơi màn 7");
  await expect(page.getByText("Còn 10/10 lượt", { exact: true })).toBeVisible();
});

test("level seven delivers the fish before the first ebb and returns with all five orders", async ({ page }) => {
  const click = (name: string) => button(page, name).click();
  await start(page);
  await chooseLevel(page, "Màn 7 Giao cá trước triều rút");
  await click("Chọn giỏ cá");
  await click("Chọn lồng tre");
  await click("Bến Cá");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đỉnh triều");
  await click("Giao hàng");
  await expect(page.getByText("Đã giao giỏ cá đúng hạn", { exact: true })).toBeVisible();
  await click("Quán Trà");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
  await click("Giao hàng");
  await click("Bến xuất phát");

  await click("Chọn bó sen");
  await click("Chọn giỏ trái cây");
  await click("Vườn Dừa");
  await click("Giao hàng");
  await click("Bến xuất phát");
  await click("Chọn rổ bánh");
  await click("Nhà Bà Sáu");
  await click("Giao hàng");
  await click("Bến Bánh");
  await click("Giao hàng");
  await expect(page.getByRole("heading", { name: "Quay về Bến xuất phát" })).toBeVisible();
  await expect(page.locator(".market-current strong")).toHaveText(/Bến Bánh .* Vườn Dừa/);
  await click("Vườn Dừa");
  await click("Bến xuất phát");
  await expect(status(page)).toHaveText("Đã giao đủ năm đơn và về bến trong 9 lượt.");
  await expect(page.getByText("Bạn đã hoàn thành với số lượt ít nhất.")).toBeVisible();
  await click("Chơi màn 8");
  await expect(page.getByText("Còn 13/13 lượt", { exact: true })).toBeVisible();
});

test("level eight delivers both timed orders and returns with all six within the limit", async ({ page }) => {
  const click = (name: string) => button(page, name).click();
  await start(page);
  await chooseLevel(page, "Màn 8 Canh triều giao muối");
  await click("Chọn giỏ cá");
  await click("Chọn lồng tre");
  await click("Bến Cá");
  await click("Giao hàng");
  await expect(page.getByText("Đã giao giỏ cá đúng hạn", { exact: true })).toBeVisible();
  await click("Quán Trà");
  await click("Giao hàng");
  await click("Bến xuất phát");

  await click("Chọn giỏ trái cây");
  await click("Chọn rổ bánh");
  await click("Vườn Dừa");
  await click("Giao hàng");
  await expect(page.locator(".market-current strong")).toHaveText(/Vườn Dừa .* Bến Bánh/);
  await click("Bến Bánh");
  await click("Giao hàng");
  await click("Nhà Bà Sáu");
  await click("Bến xuất phát");

  await click("Chọn bao muối");
  await click("Chọn bó sen");
  await click("Quán Trà");
  await click("Nhà Bà Sáu");
  await click("Giao hàng");
  await click("Bến Muối");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
  await click("Giao hàng");
  await expect(page.getByText("Đã giao bao muối đúng pha", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Quay về Bến xuất phát" })).toBeVisible();
  await click("Quán Trà");
  await click("Bến xuất phát");
  await expect(status(page)).toHaveText("Đã giao đủ sáu đơn và về bến trong 12 lượt.");
  await expect(page.getByText("Bạn đã hoàn thành với số lượt ít nhất.")).toBeVisible();
  await click("Chơi màn 9");
  await expect(page.getByText("Còn 15/15 lượt", { exact: true })).toBeVisible();
});

test("level nine meets all three delivery windows and returns with seven orders within the limit", async ({ page }) => {
  const click = (name: string) => button(page, name).click();
  await start(page);
  await chooseLevel(page, "Màn 9 Giao gốm ở đỉnh triều");
  await click("Chọn giỏ cá");
  await click("Chọn lồng tre");
  await click("Bến Cá");
  await click("Giao hàng");
  await expect(page.getByText("Đã giao giỏ cá đúng hạn", { exact: true })).toBeVisible();
  await click("Quán Trà");
  await click("Giao hàng");
  await click("Bến xuất phát");

  await click("Chọn giỏ trái cây");
  await click("Chọn rổ bánh");
  await click("Vườn Dừa");
  await click("Giao hàng");
  await expect(page.locator(".market-current strong")).toHaveText(/Vườn Dừa .* Bến Bánh/);
  await click("Bến Bánh");
  await click("Giao hàng");
  await click("Nhà Bà Sáu");
  await click("Bến xuất phát");

  await click("Chọn bao muối");
  await click("Chọn bó sen");
  await click("Quán Trà");
  await click("Nhà Bà Sáu");
  await click("Giao hàng");
  await click("Bến Muối");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
  await click("Giao hàng");
  await expect(page.getByText("Đã giao bao muối đúng pha", { exact: true })).toBeVisible();
  await click("Quán Trà");
  await click("Bến xuất phát");

  await click("Chọn vò gốm");
  await click("Bến Gốm");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đỉnh triều");
  await click("Giao hàng");
  await expect(page.getByText("Đã giao vò gốm đúng pha", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Quay về Bến xuất phát" })).toBeVisible();
  await click("Bến xuất phát");
  await expect(status(page)).toHaveText("Đã giao đủ bảy đơn và về bến trong 14 lượt.");
  await expect(page.getByText("Bạn đã hoàn thành với số lượt ít nhất.")).toBeVisible();
  await click("Chơi màn 10");
  await expect(page.getByText("Còn 19/19 lượt", { exact: true })).toBeVisible();
});

test("level ten meets all four delivery conditions and returns with eight orders within the limit", async ({ page }) => {
  const click = (name: string) => button(page, name).click();
  await start(page);
  await chooseLevel(page, "Màn 10 Giao lá lúc nước thấp");
  await click("Chọn giỏ cá");
  await click("Chọn bó lá");
  await click("Bến Cá");
  await click("Giao hàng");
  await expect(page.getByText("Đã giao giỏ cá đúng hạn", { exact: true })).toBeVisible();
  await click("Chờ một lượt");
  await click("Bến Lá");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Thấp");
  await click("Giao hàng");
  await expect(page.getByText("Đã giao bó lá đúng pha", { exact: true })).toBeVisible();
  await click("Bến Cá");
  await click("Bến xuất phát");

  await click("Chọn lồng tre");
  await click("Chọn bó sen");
  await click("Nhà Bà Sáu");
  await click("Giao hàng");
  await click("Quán Trà");
  await click("Giao hàng");
  await click("Bến xuất phát");

  await click("Chọn vò gốm");
  await click("Chọn giỏ trái cây");
  await click("Bến Gốm");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đỉnh triều");
  await click("Giao hàng");
  await expect(page.getByText("Đã giao vò gốm đúng pha", { exact: true })).toBeVisible();
  await click("Vườn Dừa");
  await click("Giao hàng");
  await click("Bến xuất phát");

  await click("Chọn bao muối");
  await click("Chọn rổ bánh");
  await click("Chờ một lượt");
  await click("Quán Trà");
  await click("Bến Muối");
  await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
  await click("Giao hàng");
  await expect(page.getByText("Đã giao bao muối đúng pha", { exact: true })).toBeVisible();
  await click("Nhà Bà Sáu");
  await click("Bến Bánh");
  await click("Giao hàng");
  await expect(page.getByRole("heading", { name: "Quay về Bến xuất phát" })).toBeVisible();
  await expect(page.locator(".market-current strong")).toHaveText(/Vườn Dừa .* Bến Bánh/);
  await click("Nhà Bà Sáu");
  await click("Bến xuất phát");
  await expect(status(page)).toHaveText("Đã giao đủ tám đơn và về bến trong 18 lượt.");
  await expect(page.getByText("Bạn đã hoàn thành với số lượt ít nhất.")).toBeVisible();
});

test.describe("touch", () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 780 } });

  test("tall cargo can take a detour after the water rises", async ({ page }) => {
    await start(page);
    await expect(page.locator("#market-main")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await button(page, "Chọn giỏ trái cây").tap();
    await button(page, "Vườn Dừa").tap();
    await button(page, "Giao hàng").tap();
    await button(page, "Bến xuất phát").tap();

    await button(page, "Chọn lồng tre").tap();
    await button(page, "Quán Trà").tap();
    await expect(status(page)).toContainText("Lồng tre quá cao để qua cầu");
    await expect(button(page, "Bến xuất phát (vị trí ghe)")).toBeVisible();
    await button(page, "Nhà Bà Sáu").tap();
    await button(page, "Quán Trà").tap();
    await button(page, "Giao hàng").tap();
    await expect(water(page)).toHaveAttribute("aria-valuenow", "2");

    await button(page, "Bến xuất phát").tap();
    await button(page, "Chọn bó sen").tap();
    await button(page, "Nhà Bà Sáu").tap();
    await button(page, "Giao hàng").tap();
    await expect(status(page)).toHaveText("Đã giao đủ ba đơn trong 6 chặng chèo.");
  });

  test("a loaded boat must wait for deeper water to cross the flooded yard", async ({ page }) => {
    await start(page);
    await chooseLevel(page, "Màn 2 Hai đơn một ghe", true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await button(page, "Chọn giỏ trái cây").tap();
    await button(page, "Vườn Dừa").tap();
    await button(page, "Giao hàng").tap();
    await button(page, "Bến xuất phát").tap();
    await button(page, "Chọn lồng tre").tap();
    await button(page, "Chọn bó sen").tap();
    await button(page, "Nhà Bà Sáu").tap();
    await expect(status(page)).toContainText("Ghe chỉ qua được khi chở tối đa một đơn");
    await button(page, "Quán Trà").tap();
    await expect(status(page)).toContainText("Lồng tre quá cao để qua cầu");
    await button(page, "Vườn Dừa").tap();
    await button(page, "Bến Bánh").tap();
    await button(page, "Nhà Bà Sáu").tap();
    await button(page, "Giao hàng").tap();
    await expect(water(page)).toHaveAttribute("aria-valuenow", "2");

    await button(page, "Bến xuất phát").tap();
    await button(page, "Chọn rổ bánh").tap();
    await button(page, "Nhà Bà Sáu").tap();
    await expect(button(page, "Nhà Bà Sáu (vị trí ghe)")).toBeVisible();
    await button(page, "Quán Trà").tap();
    await button(page, "Giao hàng").tap();
    await button(page, "Nhà Bà Sáu").tap();
    await button(page, "Bến Bánh").tap();
    await button(page, "Giao hàng").tap();
    await expect(status(page)).toHaveText("Đã giao đủ bốn đơn trong 10 chặng chèo.");
  });

  test("the last delivery can dry out the shortcut and force a detour home", async ({ page }) => {
    await start(page);
    await chooseLevel(page, "Màn 3 Nước rút, về bến", true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await button(page, "Chọn giỏ trái cây").tap();
    await button(page, "Chọn rổ bánh").tap();
    await button(page, "Vườn Dừa").tap();
    await button(page, "Giao hàng").tap();
    await button(page, "Bến Bánh").tap();
    await button(page, "Giao hàng").tap();
    await button(page, "Vườn Dừa").tap();
    await button(page, "Bến xuất phát").tap();

    await button(page, "Chọn lồng tre").tap();
    await button(page, "Chọn bó sen").tap();
    await button(page, "Nhà Bà Sáu").tap();
    await button(page, "Quán Trà").tap();
    await button(page, "Giao hàng").tap();
    await button(page, "Nhà Bà Sáu").tap();
    await button(page, "Giao hàng").tap();
    await expect(page.getByText("Sân cạn", { exact: true })).toBeVisible();
    await button(page, "Bến xuất phát").tap();
    await expect(status(page)).toContainText("Sân cạn trở lại");
    await expect(button(page, "Nhà Bà Sáu (vị trí ghe)")).toBeVisible();
    await button(page, "Quán Trà").tap();
    await button(page, "Bến xuất phát").tap();
    await expect(status(page)).toHaveText("Đã giao đủ bốn đơn và về bến trong 9 chặng chèo.");
  });

  test("waiting away from the dock reopens a dried shortcut", async ({ page }) => {
    await start(page);
    await chooseLevel(page, "Màn 4 Canh con nước", true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await button(page, "Chọn bó sen").tap();
    await button(page, "Nhà Bà Sáu").tap();
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đỉnh triều");
    await button(page, "Chờ một lượt").tap();
    await expect(button(page, "Chọn bó sen")).toHaveAttribute("aria-pressed", "true");
    await expect(button(page, "Nhà Bà Sáu (vị trí ghe)")).toBeVisible();
    await button(page, "Giao hàng").tap();
    await button(page, "Chờ một lượt").tap();
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Thấp");
    await button(page, "Bến xuất phát").tap();
    await expect(status(page)).toContainText("Sân đang cạn");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Thấp");
    await button(page, "Chờ một lượt").tap();
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang lên");
    await button(page, "Bến xuất phát").tap();
    await expect(button(page, "Bến xuất phát (vị trí ghe)")).toBeVisible();
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đỉnh triều");
  });

  test("level six blocks the upstream direction and waiting reverses it", async ({ page }) => {
    const tap = (name: string) => button(page, name).tap();
    const current = page.locator(".market-current strong");
    await start(page);
    await chooseLevel(page, "Màn 6 Rạch đổi dòng", true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await tap("Chọn giỏ trái cây");
    await tap("Chọn rổ bánh");
    await tap("Vườn Dừa");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
    await tap("Bến Bánh");
    await expect(status(page)).toContainText("Rạch chỉ đi từ Bến Bánh đến Vườn Dừa");
    await expect(page.getByText("Còn 7/8 lượt", { exact: true })).toBeVisible();
    await tap("Chờ một lượt");
    await expect(current).toHaveText(/Bến Bánh .* Vườn Dừa/);
    await tap("Chờ một lượt");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang lên");
    await expect(current).toHaveText(/Vườn Dừa .* Bến Bánh/);
    await tap("Bến Bánh");
    await expect(button(page, "Bến Bánh (vị trí ghe)")).toBeVisible();
    await tap("Vườn Dừa");
    await expect(status(page)).toContainText("Rạch chỉ đi từ Vườn Dừa đến Bến Bánh");
    await tap("Chờ một lượt");
    await tap("Vườn Dừa");
    await expect(button(page, "Vườn Dừa (vị trí ghe)")).toBeVisible();
  });

  test("arriving at the fish pier as the tide starts to ebb misses the deadline", async ({ page }) => {
    const tap = (name: string) => button(page, name).tap();
    await start(page);
    await chooseLevel(page, "Màn 7 Giao cá trước triều rút", true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await expect(page.getByText("Giao ở Bến Cá trước lượt 2.", { exact: true })).toBeVisible();
    await tap("Chọn giỏ cá");
    await tap("Chờ một lượt");
    await tap("Bến Cá");
    await expect(button(page, "Bến Cá (vị trí ghe)")).toBeVisible();
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
    await expect(page.getByRole("heading", { name: "Trễ hạn giao cá" })).toBeVisible();
    await expect(page.getByText("Còn 8/10 lượt", { exact: true })).toBeVisible();
    await expect(button(page, "Giao hàng")).toBeHidden();
    await expect(button(page, "Chờ một lượt")).toBeDisabled();
    await tap("Chơi lại màn này");
    await expect(page.getByText("Còn 10/10 lượt", { exact: true })).toBeVisible();
    await tap("Chọn giỏ cá");
    await tap("Bến Cá");
    await tap("Giao hàng");
    await expect(page.getByText("Đã giao giỏ cá đúng hạn", { exact: true })).toBeVisible();
  });

  test("salt waits for the ebb even when the rising tide has the same water depth", async ({ page }) => {
    const tap = (name: string) => button(page, name).tap();
    await start(page);
    await chooseLevel(page, "Màn 8 Canh triều giao muối", true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await tap("Chờ một lượt");
    await tap("Chờ một lượt");
    await expect(page.getByRole("heading", { name: "Trễ hạn giao cá" })).toBeVisible();
    await tap("Chơi lại màn này");
    await tap("Chọn giỏ cá");
    await tap("Chọn bao muối");
    await tap("Bến Cá");
    await tap("Giao hàng");
    await tap("Quán Trà");
    await tap("Bến Muối");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Thấp");
    await expect(button(page, "Giao hàng")).toBeDisabled();
    await tap("Chờ một lượt");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang lên");
    await expect(water(page)).toHaveAttribute("aria-valuenow", "1");
    await expect(button(page, "Giao hàng")).toBeDisabled();
    await tap("Chờ một lượt");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đỉnh triều");
    await expect(button(page, "Giao hàng")).toBeDisabled();
    await tap("Chờ một lượt");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
    await expect(water(page)).toHaveAttribute("aria-valuenow", "1");
    await tap("Giao hàng");
    await expect(page.getByText("Đã giao bao muối đúng pha", { exact: true })).toBeVisible();
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
    await expect(page.getByText("Còn 7/13 lượt", { exact: true })).toBeVisible();
  });

  test("pottery can be delivered only at the peak and waiting at the pier changes eligibility", async ({ page }) => {
    const tap = (name: string) => button(page, name).tap();
    await start(page);
    await chooseLevel(page, "Màn 9 Giao gốm ở đỉnh triều", true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await tap("Chọn giỏ cá");
    await tap("Chọn vò gốm");
    await tap("Bến Cá");
    await tap("Giao hàng");
    await tap("Bến xuất phát");
    await tap("Bến Gốm");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Thấp");
    await expect(button(page, "Giao hàng")).toBeDisabled();
    await tap("Chờ một lượt");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang lên");
    await expect(button(page, "Giao hàng")).toBeDisabled();
    await tap("Chờ một lượt");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đỉnh triều");
    await expect(button(page, "Giao hàng")).toBeEnabled();
    await tap("Chờ một lượt");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
    await expect(button(page, "Giao hàng")).toBeDisabled();
    for (let turn = 0; turn < 3; turn++) await tap("Chờ một lượt");
    await tap("Giao hàng");
    await expect(page.getByText("Đã giao vò gốm đúng pha", { exact: true })).toBeVisible();
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đỉnh triều");
    await expect(page.getByText("Còn 6/15 lượt", { exact: true })).toBeVisible();
  });

  test("leaves can be delivered only at low tide and can wait for the next window", async ({ page }) => {
    const tap = (name: string) => button(page, name).tap();
    await start(page);
    await chooseLevel(page, "Màn 10 Giao lá lúc nước thấp", true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await tap("Chọn giỏ cá");
    await tap("Chọn bó lá");
    await tap("Bến Cá");
    await tap("Giao hàng");
    await tap("Bến Lá");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Đang rút");
    await expect(button(page, "Giao hàng")).toBeDisabled();
    await tap("Chờ một lượt");
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Thấp");
    await expect(button(page, "Giao hàng")).toBeEnabled();
    for (const phase of ["Đang lên", "Đỉnh triều", "Đang rút"]) {
      await tap("Chờ một lượt");
      await expect(water(page)).toHaveAttribute("aria-valuetext", phase);
      await expect(button(page, "Giao hàng")).toBeDisabled();
    }
    await tap("Chờ một lượt");
    await tap("Giao hàng");
    await expect(page.getByText("Đã giao bó lá đúng pha", { exact: true })).toBeVisible();
    await expect(water(page)).toHaveAttribute("aria-valuetext", "Thấp");
    await expect(page.getByText("Còn 12/19 lượt", { exact: true })).toBeVisible();
  });
});
