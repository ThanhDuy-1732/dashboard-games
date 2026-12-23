// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "../src/App.js";
import { CaroScreen } from "../src/caro/Screen.js";
import { initGA, trackEvent, trackPageView } from "../src/lib/analytics.js";
import { createSaveStore } from "../src/storage/save.js";
import { makeSavedGame } from "../src/storage/save-schema.js";
import { makeState } from "../../../packages/game-core/test/fixtures/state-factory.js";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllEnvs();
  delete window.gtag;
  delete window.dataLayer;
  document.head.innerHTML = "";
  history.replaceState(null, "", "/");
});

const sent = (gtag: ReturnType<typeof vi.fn>, name: string) =>
  gtag.mock.calls.filter((c) => c[0] === "event" && c[1] === name).map((c) => c[2]);

it("stays off outside production or without an ID", () => {
  vi.stubEnv("VITE_GA_ID", "G-TEST");
  initGA();
  vi.stubEnv("PROD", true);
  vi.stubEnv("VITE_GA_ID", "");
  initGA();
  trackPageView("/");
  trackEvent("game_start");
  expect(window.gtag).toBeUndefined();
  expect(window.dataLayer).toBeUndefined();
  expect(document.head.querySelector("script")).toBeNull();
});

it("loads gtag once and hides the room code in the URL", () => {
  vi.stubEnv("PROD", true);
  vi.stubEnv("VITE_GA_ID", "G-TEST");
  history.replaceState(null, "", "/?caro=ABC234");
  initGA();
  initGA();
  trackPageView("/caro");
  expect(
    [...document.head.querySelectorAll("script")].map((s) => s.src),
  ).toEqual(["https://www.googletagmanager.com/gtag/js?id=G-TEST"]);
  const queue = window.dataLayer!.map((args) => [...(args as IArguments)]);
  // "set" has to precede "js", or Google's tag sends its own page_view with the raw URL.
  expect(queue[0]).toEqual([
    "set",
    { send_page_view: false, page_location: `${location.origin}/` },
  ]);
  expect(queue[1]![0]).toBe("js");
  expect(queue[2]).toEqual(["config", "G-TEST", { send_page_view: false }]);
  expect(queue[3]).toEqual([
    "set",
    { page_location: `${location.origin}/caro` },
  ]);
  expect(JSON.stringify(queue)).not.toContain("ABC234");
});

it("sends one page_view per screen, including the first", () => {
  const gtag = (window.gtag = vi.fn());
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Chơi Cờ Caro" }));
  fireEvent.click(screen.getByRole("button", { name: "Về trang chủ" }));
  expect(sent(gtag, "page_view")).toEqual([
    { page_path: "/" },
    { page_path: "/caro" },
    { page_path: "/" },
  ]);
});

it("tracks a Caro game from start to finish, but not a reopened result", () => {
  const gtag = (window.gtag = vi.fn());
  const caro = (
    <CaroScreen
      startSaved={false}
      onHome={() => {}}
      onRules={() => {}}
      onInGame={() => {}}
    />
  );
  const first = render(caro);
  fireEvent.click(screen.getByRole("button", { name: /Hai người cùng máy/ }));
  for (const cell of ["A1", "A3", "B1", "B3", "C1", "C3", "D1", "D3", "E1"]) {
    fireEvent.click(screen.getByRole("button", { name: `${cell} trống` }));
    fireEvent.click(screen.getByRole("button", { name: `Đánh ô ${cell}` }));
  }
  const ended = [
    { game: "caro", result: "local_win", duration_sec: expect.any(Number) },
  ];
  expect(sent(gtag, "game_start")).toEqual([{ game: "caro", mode: "friend" }]);
  expect(sent(gtag, "game_end")).toEqual(ended);
  first.unmount();
  render(caro);
  fireEvent.click(screen.getByRole("button", { name: /Xem kết quả Caro/ }));
  expect(sent(gtag, "game_end")).toEqual(ended);
});

it("ends a resumed Monopoly game without counting it as a new start", async () => {
  const gtag = (window.gtag = vi.fn());
  const state = makeState();
  // The bot cannot pay, so it goes bankrupt as soon as the game reopens.
  state.players[1]!.cash = 0;
  state.phase = "debt";
  state.debt = { payer: "p2", payee: "bank", amount: 50 };
  const store = createSaveStore();
  await store.claim();
  await store.save(makeSavedGame(state, "p1"));
  await store.release();
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: "Tiếp tục ván" }));
  await screen.findByText("Ván đấu kết thúc");
  // The result is on screen before React runs the effect that sends game_end.
  await waitFor(() => expect(sent(gtag, "game_end")).toEqual([
    { game: "monopoly", result: "win", duration_sec: expect.any(Number) },
  ]));
  expect(sent(gtag, "game_start")).toEqual([]);
});
