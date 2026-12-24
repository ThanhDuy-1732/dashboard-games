import "fake-indexeddb/auto";
// @vitest-environment jsdom
import { afterEach, beforeAll, expect, it } from "vitest";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  act,
  within,
} from "@testing-library/react";
import { ActionPanel } from "../src/components/ActionPanel.js";
import { AssetsDialog } from "../src/components/AssetsDialog.js";
import { makeState } from "../../../packages/game-core/test/fixtures/state-factory.js";
import { projectGame } from "@nha-choi/game-core";
import { vi } from "vitest";
import { App } from "../src/App.js";
import * as lifecycle from "../src/platform-lifecycle.js";
afterEach(cleanup);
beforeAll(() => {
  // jsdom has no native modal dialog implementation; actual dialog behavior is checked in Playwright.
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = true;
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = false;
    },
  });
});
it("opens_real_offline_setup_and_validates_player_name", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /Chơi Cờ tỷ phú/ }));
  expect(
    screen.getByRole("spinbutton", { name: "Số đối thủ máy" }),
  ).toBeTruthy();
  expect(screen.getAllByRole("button", { name: /Chọn quân/ })).toHaveLength(18);
  const name = screen.getByRole("textbox", { name: "Tên của bạn" });
  fireEvent.change(name, { target: { value: "   " } });
  fireEvent.click(screen.getByRole("button", { name: "Bắt đầu ván" }));
  expect(screen.getByRole("alert").textContent).toContain("Nhập tên");
});

it("shows_the_location_photo_and_real_purchase_action", async () => {
  const { Game } = await import("../src/screens/Game.js");
  const { makeState } =
    await import("../../../packages/game-core/test/fixtures/state-factory.js");
  const { projectGame } = await import("@nha-choi/game-core");
  const state = makeState();
  state.phase = "awaiting-purchase";
  state.purchase = 6;
  const actions: unknown[] = [];
  render(
    <Game
      view={projectGame(state, "p1")}
      pending={false}
      onAction={(action) => actions.push(action)}
      onLeave={() => {}}
    />,
  );
  expect(
    screen.getByRole("img", { name: "Đồi chè, Thái Nguyên" }),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Mua đất · 100" }));
  expect(actions).toEqual([{ type: "buy-property" }]);
  expect(screen.getAllByText("Tranh minh họa Nhà Chơi")).toHaveLength(1);
});

it.each([
  { dice: [1, 2], next: /Kết thúc lượt/, absent: /Gieo xúc xắc|Gieo thêm lượt đôi/ },
  { dice: [3, 3], next: /Gieo thêm lượt đôi/, absent: /Kết thúc lượt|Gieo xúc xắc/ },
])("preserves turn actions after buying and closing dialogs ($dice)", async ({ dice, next, absent }) => {
  const { Game } = await import("../src/screens/Game.js");
  const { applyAction } = await import("@nha-choi/game-core");
  const { randomTape } =
    await import("../../../packages/game-core/test/fixtures/random-tape.js");
  let state = makeState();
  state.turn.number = 6;
  const send = vi.fn((action: Parameters<typeof applyAction>[2]) => {
    const result = applyAction(state, "p1", action, randomTape(dice));
    if (!result.ok) throw new Error(result.code);
    state = result.state;
    game.rerender(renderGame());
  });
  const renderGame = () => (
    <Game view={projectGame(state, "p1")} pending={false} onAction={send} onLeave={() => {}} />
  );
  const game = render(renderGame());
  fireEvent.click(screen.getByRole("button", { name: "Gieo xúc xắc" }));
  fireEvent.click(screen.getByRole("button", { name: /Mua đất/ }));
  for (const name of ["Tài sản", "Giao dịch"]) {
    fireEvent.click(screen.getByRole("button", { name, exact: true }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Đóng" }));
    expect(screen.getByRole("button", { name: next })).toBeTruthy();
    expect(screen.queryByRole("button", { name: absent })).toBeNull();
    expect(screen.getByText("Lượt 6")).toBeTruthy();
  }
  expect(send.mock.calls.map(([action]) => action.type)).toEqual(["roll", "buy-property"]);
});
it("asks_before_replacing_an_unfinished_saved_game", async () => {
  const { createSaveStore } = await import("../src/storage/save.js");
  const { makeSavedGame } = await import("../src/storage/save-schema.js");
  const { makeState } =
    await import("../../../packages/game-core/test/fixtures/state-factory.js");
  const store = createSaveStore();
  await store.claim();
  await store.replace(makeSavedGame(makeState(), "p1"));
  await store.release();
  render(<App />);
  await screen.findByRole("button", { name: "Tiếp tục ván" });
  fireEvent.click(screen.getByRole("button", { name: "Chơi Cờ tỷ phú" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Tên của bạn" }), {
    target: { value: "Tên mới" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Bắt đầu ván", exact: true }),
  );
  await screen.findByRole("dialog", { name: "Thay thế ván đã lưu?" });
  fireEvent.click(screen.getByRole("button", { name: "Giữ ván đã lưu" }));
  expect((await store.load()).save?.gameId).toBe("game-1");
  await store.remove();
});

it("asks_before_liquidating_every_building_in_a_color_group", () => {
  const state = makeState();
  for (const id of [1, 3]) {
    state.board[id]!.owner = "p1";
    state.board[id]!.buildings = 5;
  }
  state.bank.hotels = 10;
  state.bank.houses = 0;
  const send = vi.fn();
  render(
    <AssetsDialog
      view={projectGame(state, "p1")}
      onAction={send}
      onClose={() => {}}
      pending={false}
    />,
  );
  fireEvent.click(
    screen.getAllByRole("button", { name: "Bán công trình", exact: true })[0]!,
  );
  expect(send).not.toHaveBeenCalled();
  expect(
    screen.getByRole("heading", { name: "Thanh lý toàn bộ nhóm màu?" }),
  ).toBeTruthy();
  expect(screen.getByText(/250/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Hủy thanh lý" }));
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getAllByRole("button", { name: "Bán công trình", exact: true })[0]!,
  );
  fireEvent.click(screen.getByRole("button", { name: "Xác nhận thanh lý" }));
  expect(send).toHaveBeenCalledWith({ type: "sell-building", spaceId: 1 });
});

it("submits_the_selected_building_auction_street", () => {
  const state = makeState();
  for (const id of [1, 3]) state.board[id]!.owner = "p1";
  for (const id of [6, 8, 9]) state.board[id]!.owner = "p2";
  state.phase = "auction";
  state.auction = {
    kind: "house",
    spaceId: 1,
    bid: 0,
    bidder: null,
    participants: ["p1", "p2"],
    targets: { p1: 1, p2: 6 },
  };
  const send = vi.fn();
  render(
    <ActionPanel
      view={projectGame(state, "p2")}
      onAction={send}
      pending={false}
      onAssets={() => {}}
      onTrade={() => {}}
    />,
  );
  fireEvent.change(screen.getByLabelText("Xây công trình tại đây nếu thắng"), {
    target: { value: "9" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Trả giá", exact: true }));
  expect(send).toHaveBeenCalledWith({ type: "bid", amount: 1, spaceId: 9 });
});

it("shows the bid minimum, explains the leading state and displays the winning price", async () => {
  const { Game } = await import("../src/screens/Game.js");
  const { applyAction } = await import("@nha-choi/game-core");
  const { randomTape } =
    await import("../../../packages/game-core/test/fixtures/random-tape.js");
  let state = makeState();
  state.phase = "auction";
  state.auction = {
    kind: "property",
    spaceId: 6,
    bid: 1,
    bidder: "p2",
    participants: ["p1", "p2"],
  };
  function dispatch(actor: string, action: Parameters<typeof applyAction>[2]) {
    const result = applyAction(state, actor, action, randomTape([]));
    if (!result.ok) throw new Error(result.code);
    state = result.state;
    game.rerender(renderGame());
  }
  const renderGame = () => (
    <Game
      view={projectGame(state, "p1")}
      pending={false}
      onAction={(action) => dispatch("p1", action)}
      onLeave={() => {}}
    />
  );
  const game = render(renderGame());
  expect(screen.getByRole("spinbutton", { name: "Giá bạn trả (tối thiểu 2)" })
    .getAttribute("min")).toBe("2");
  fireEvent.click(screen.getByRole("button", { name: "Trả giá", exact: true }));
  expect(screen.getByText(/Phiên tự kết thúc/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Trả giá", exact: true })).toBeNull();
  dispatch("p2", { type: "pass-auction" });
  const log = screen.getByRole("list", { name: "Nhật ký ván chơi" });
  expect(within(log).getByText(/thắng đấu giá .* với giá 2/)).toBeTruthy();
  expect(screen.getByRole("button", { name: /Kết thúc lượt/ })).toBeTruthy();
});
it("setup_defaults_to_the_small_board_on_phones_and_avoids_the_host_token_on_invites", async () => {
  const { Setup } = await import("../src/screens/Setup.js");
  const matchMedia = window.matchMedia;
  window.matchMedia = (() => ({ matches: true })) as unknown as typeof matchMedia;
  try {
    const { unmount } = render(<Setup onStart={() => {}} onBack={() => {}} />);
    expect((screen.getByLabelText("Số ô trên bàn cờ") as HTMLSelectElement).value).toBe("24");
    unmount();
    history.replaceState(null, "", "/?room=ABC123");
    const { container } = render(<Setup onStart={() => {}} onBack={() => {}} />);
    const buttons = [...container.querySelectorAll(".token-button")];
    expect(buttons.findIndex((button) => button.getAttribute("aria-pressed") === "true")).toBeGreaterThan(0);
  } finally {
    history.replaceState(null, "", "/");
    window.matchMedia = matchMedia;
  }
});
it("explains_unconfigured_native_online_before_creating_a_room", async () => {
  const { Capacitor } = await import("@capacitor/core");
  const { Setup } = await import("../src/screens/Setup.js");
  const platform = vi.spyOn(Capacitor, "getPlatform").mockReturnValue("ios");
  try {
    render(<Setup onStart={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /^Chơi online/ }));
    expect(
      (
        screen.getByRole("button", {
          name: "Tạo phòng",
          exact: true,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(
      screen.getByText(/Online chưa khả dụng trong bản ứng dụng này/),
    ).toBeTruthy();
  } finally {
    platform.mockRestore();
  }
});
it("reads_the_complete_bundled_rulebook_inside_the_app_without_opening_an_external_window", () => {
  render(<App />);
  fireEvent.click(
    screen.getAllByRole("button", { name: "Luật chơi", exact: true })[0]!,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Đọc bộ luật đầy đủ", exact: true }),
  );
  expect(
    screen.getByRole("region", { name: "Bộ luật đầy đủ" }).textContent,
  ).toContain("TP. Hồ Chí Minh");
  expect(screen.queryByRole("link", { name: "Đọc bộ luật đầy đủ" })).toBeNull();
});

it("keeps_the_native_back_listener_registered_across_navigation", () => {
  const attach = vi
    .spyOn(lifecycle, "attachAndroidBack")
    .mockReturnValue(() => {});
  try {
    render(<App />);
    const back = attach.mock.calls[0]![0];
    fireEvent.click(
      screen.getByRole("button", { name: "Chơi Cờ tỷ phú", exact: true }),
    );
    expect(attach).toHaveBeenCalledTimes(1);
    let handled = false;
    act(() => {
      handled = back();
    });
    expect(handled).toBe(true);
    expect(
      screen.getByRole("button", { name: "Chơi Cờ tỷ phú", exact: true }),
    ).toBeTruthy();
    expect(attach).toHaveBeenCalledTimes(1);
  } finally {
    attach.mockRestore();
  }
});

it("shows a visible own piece location and wallet credit after crossing start", async () => {
  const { Game } = await import("../src/screens/Game.js");
  const { applyAction } = await import("@nha-choi/game-core");
  const { randomTape } =
    await import("../../../packages/game-core/test/fixtures/random-tape.js");
  const state = makeState();
  state.players[0]!.position = 37;
  const screenFor = (s: typeof state) => (
    <Game
      view={projectGame(s, "p1")}
      pending={false}
      onAction={() => {}}
      onLeave={() => {}}
    />
  );
  const game = render(screenFor(state));
  expect(
    screen.getByRole("button", { name: /Bạn đang ở Lâm Đồng/ }),
  ).toBeTruthy();
  const result = applyAction(state, "p1", { type: "roll" }, randomTape([1, 2]));
  if (!result.ok) throw new Error(result.code);
  game.rerender(screenFor(result.state));
  expect(
    screen.getByRole("button", { name: /Bạn đang ở Xuất phát/ }),
  ).toBeTruthy();
  expect(screen.getByText("+200")).toBeTruthy();
  const second = projectGame(result.state, "p1");
  second.players[0]!.cash = 1600;
  game.rerender(
    <Game
      view={{ ...second, revision: second.revision + 1 }}
      pending={false}
      onAction={() => {}}
      onLeave={() => {}}
    />,
  );
  expect(screen.getByText("−100")).toBeTruthy();
});

it("moves along consecutive tiles across the start and keeps card jumps separate", async () => {
  const { movementPath } = await import("../src/components/Board.js");
  expect(
    movementPath(38, 1, [
      { id: 1, type: "roll", text: "", amount: 3 },
      { id: 2, type: "land", text: "", spaceId: 1 },
    ]),
  ).toEqual([38, 39, 0, 1]);
  expect(
    movementPath(4, 10, [
      { id: 1, type: "roll", text: "", amount: 6 },
      { id: 2, type: "jail", text: "", spaceId: 10 },
    ]),
  ).toEqual([4, 10]);
});
