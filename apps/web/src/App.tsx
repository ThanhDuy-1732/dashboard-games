import rulebook from "../../../docs/rules/classic-v1.md?raw";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { LobbyView } from "@nha-choi/protocol";
import {
  connectOnlineRoom,
  resumeOnlineRoom,
  hasOnlineRoom,
  ONLINE_URL,
  roomError,
} from "./session/online.js";
import type { OnlineSession } from "./session/online.js";
import { Lobby } from "./screens/Lobby.js";
import type { BoardSize, GameAction, PlayerConfig, Token } from "@nha-choi/game-core";
import {
  attachPlatformLifecycle,
  attachAndroidBack,
} from "./platform-lifecycle.js";
import { getPlatform } from "./platform.js";
import { trackEvent, trackPageView, useGameEnd } from "./lib/analytics.js";
import { PwaStatus } from "./components/PwaStatus.js";
import { CaroRules, CaroScreen, caroInviteCode } from "./caro/Screen.js";
import { readCaroSave } from "./caro/save.js";
import { FlowerScreen, FlowerRules } from "./flower/Screen.js";
import type { FlowerScreenHandle } from "./flower/Screen.js";
import { KilnRules, KilnScreen } from "./kiln/Screen.js";
import { Home } from "./screens/Home.js";
import { Setup } from "./screens/Setup.js";
import { Game } from "./screens/Game.js";
import { Results } from "./screens/Results.js";
import { Icon } from "./components/Icon.js";
import { Dialog } from "./components/Dialog.js";
import { GameLoading } from "./components/GameLoading.js";
import { createOfflineSession } from "./session/offline.js";
import type { OfflineSession } from "./session/offline.js";
import { useGameSession } from "./session/useGameSession.js";
import { useOfflineSave, saveErrorMessage } from "./storage/useOfflineSave.js";
import { SaveError } from "./storage/save.js";
import type { SavedGame } from "./storage/save-schema.js";
import { startTelemetry, trackGame, trackScreen } from "./telemetry.js";
import { isPuzzleGame, puzzleGames, type PuzzleGameId } from "./puzzles/catalog.js";
const ERROR_TEXT: Record<string, string> = {
  STORAGE_UNAVAILABLE:
    "Máy chủ chưa xác nhận lưu được hành động. Hãy đợi đồng bộ lại trước khi tiếp tục.",
  NOT_AUTHORIZED: "Hành động này không thuộc lượt hoặc quyền của bạn.",
  INSUFFICIENT_FUNDS: "Bạn chưa đủ tiền để thực hiện hành động này.",
  STALE_REVISION:
    "Bàn chơi vừa thay đổi. Hãy kiểm tra trạng thái mới rồi thử lại.",
  INVALID_ACTION:
    "Hành động không còn hợp lệ. Hãy kiểm tra tiền, tài sản và lượt hiện tại.",
  PAUSED: "Ván đang tạm dừng. Hãy đợi kết nối hoặc thử mở lại ván đã lưu.",
};
import { embeddedGames, isEmbeddedGame } from "./flight/catalog.js";
import type { EmbeddedGame } from "./flight/catalog.js";
const FlightScreen = lazy(async () => ({ default: (await import("./flight/Screen.js")).FlightScreen }));
const DinoScreen = lazy(async () => ({ default: (await import("./dino/Screen.js")).DinoScreen }));
const DeliveryScreen = lazy(async () => ({ default: (await import("./delivery/Screen.js")).DeliveryScreen }));
const FootballScreen = lazy(async () => ({ default: (await import("./football/Screen.js")).FootballScreen }));
const ToheScreen = lazy(async () => ({ default: (await import("./tohe/Screen.js")).ToheScreen }));
const WeddingScreen = lazy(async () => ({ default: (await import("./wedding/Screen.js")).WeddingScreen }));
const MarketScreen = lazy(async () => ({ default: (await import("./market/Screen.js")).MarketScreen }));
const PuzzleScreen = lazy(async () => ({ default: (await import("./puzzles/Screen.js")).PuzzleScreen }));
type Destination = "home" | "setup" | "caro" | "kiln" | "dino" | EmbeddedGame | "flower" | "market" | "delivery" | "football" | "tohe" | "wedding" | PuzzleGameId;

export function App() {
  const [page, setPage] = useState<Destination | "game">(() =>
    caroInviteCode() ? "caro" : "home",
  );
  const [resumeCaro, setResumeCaro] = useState(false);
  const [caroInGame, setCaroInGame] = useState(false);
  const [flowerInGame, setFlowerInGame] = useState(false);
  const flowerScreen = useRef<FlowerScreenHandle>(null);
  const [kilnInGame, setKilnInGame] = useState(false);
  const [dinoInGame, setDinoInGame] = useState(false);
  const [session, setSession] = useState<OfflineSession | OnlineSession | null>(
    null,
  );
  const update = useGameSession(session);
  const online = session && "selfId" in session ? session : null;
  const offline = session && "snapshot" in session ? session : null;
  const persistence = useOfflineSave(offline);
  const [lobby, setLobby] = useState<LobbyView | null>(null);
  const joiningOnline = useRef<AbortController | null>(null);
  useEffect(() => {
    setLobby(null);
    if (online) return online.subscribeLobby(setLobby);
  }, [online]);
  const inLobby = Boolean(online && lobby && !lobby.started && !lobby.closed);
  const screenPath =
    page === "home"
      ? "/"
      : page === "setup"
        ? "/monopoly"
        : page === "game"
          ? online && !lobby
            ? null
            : inLobby
              ? "/monopoly/room"
              : "/monopoly/play"
          : page === "caro"
            ? null // CaroScreen reports its own menu and room.
            : `/${page}`;
  useEffect(() => {
    if (screenPath) trackPageView(screenPath);
  }, [screenPath]);
  const wasInLobby = useRef(false);
  useEffect(() => {
    if (wasInLobby.current && online && lobby?.started)
      trackEvent("game_start", { game: "monopoly", mode: "friend" });
    wasInLobby.current = inLobby;
  }, [online, lobby?.started, inLobby]);
  const view = update?.view;
  useGameEnd(
    "monopoly",
    view?.gameId,
    view && (view.phase === "finished" || (online && lobby?.closed))
      ? !view.winner
        ? "interrupted"
        : view.winner === view.viewerId
          ? "win"
          : "lose"
      : null,
  );
  async function joinOnline(input?: {
    name: string;
    token: Token;
    code?: string;
    boardSize?: BoardSize;
  }) {
    if (operation.current) return;
    operation.current = true;
    const controller = new AbortController();
    joiningOnline.current = controller;
    setPending(true);
    setError("");
    try {
      if (input && !ONLINE_URL)
        throw new Error(
          "Bản mobile này chưa cấu hình máy chủ HTTPS. Bạn vẫn có thể chơi với máy khi offline.",
        );
      const created = await (input
        ? connectOnlineRoom(
            { serverUrl: ONLINE_URL!, ...input },
            controller.signal,
          )
        : resumeOnlineRoom(controller.signal));
      setSession(created);
      setPage("game");
      if (input)
        trackEvent(input.code ? "room_join" : "room_create", {
          game: "monopoly",
        });
    } catch (reason) {
      if (!controller.signal.aborted)
        setError(
          reason instanceof Error ? reason.message : "Không kết nối được phòng.",
        );
    } finally {
      joiningOnline.current = null;
      operation.current = false;
      setPending(false);
    }
  }
  const operation = useRef(false);
  const [newGame, setNewGame] = useState<{
    human: PlayerConfig;
    botCount: number;
    boardSize: BoardSize;
  } | null>(null);
  const [rules, setRules] = useState(false);
  const [fullRules, setFullRules] = useState(false);
  const [leave, setLeave] = useState<Destination | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!session) return;
    return attachPlatformLifecycle(session, {
      onActive: offline
        ? async (active) => {
            if (!active) {
              await offline.setActive(false);
              await persistence.write(offline);
              await persistence.store.release();
            } else await persistence.retry();
          }
        : undefined,
      onError: (reason) =>
        setError(
          offline
            ? saveErrorMessage(reason)
            : "Phiên chơi đang tạm dừng. Hãy kết nối lại phòng.",
        ),
    });
  }, [session]);
  const backAction = useRef<() => boolean>(() => false);
  backAction.current = () => {
    if (page === "home" && !session) return false;
    navigate("home");
    return true;
  };
  useEffect(
    () =>
      attachAndroidBack(
        () => backAction.current(),
        () =>
          setError(
            "Chưa xử lý được nút quay lại. Hãy dùng điều hướng trong ứng dụng.",
          ),
      ),
    [],
  );

  useEffect(() => {
    if (page !== "dino" && page !== "delivery" && page !== "football" && page !== "tohe" && page !== "wedding" && !isEmbeddedGame(page) && page !== "market" && !isPuzzleGame(page)) document.getElementById("main")?.focus({ preventScroll: true });
    document.documentElement.scrollTop = 0;
  }, [page]);
  const navigate = (next: Destination) => {
    if (joiningOnline.current) joiningOnline.current.abort();
    else if (operation.current) return;
    if (session) {
      setLeave(next);
      return;
    }
    if (page === "caro" && next !== "caro") {
      const url = new URL(location.href);
      url.searchParams.delete("caro");
      history.replaceState(history.state, "", url);
    }
    setPage(next);
    setError("");
  };
  function openCurrentGame() {
    if (page === "caro" || page === "kiln") return;
    if (page === "flower") { flowerScreen.current?.openCurrentGame(); return; }
    if (session) setPage("game");
    else if (page === "home" && flowerScreen.current?.openCurrentGame()) navigate("flower");
    else navigate("setup");
  }
  function openCaro(resume = false) {
    setResumeCaro(resume);
    navigate("caro");
  }
  async function start(
    human: PlayerConfig,
    botCount: number,
    boardSize: BoardSize = 40,
    saved?: SavedGame,
    replace = false,
  ) {
    if (operation.current) return;
    operation.current = true;
    setPending(true);
    let created: OfflineSession | undefined;
    try {
      if (!saved && !replace) {
        try {
          const previous = await persistence.store.load();
          if (previous.save?.state.phase !== "finished" && previous.save) {
            setNewGame({ human, botCount, boardSize });
            return;
          }
          replace = Boolean(previous.save);
        } catch (reason) {
          if (
            reason instanceof SaveError &&
            ["INCOMPATIBLE", "CORRUPT"].includes(reason.code)
          ) {
            setNewGame({ human, botCount, boardSize });
            setError(saveErrorMessage(reason));
            return;
          }
          throw reason;
        }
      }
      if (!(await persistence.store.claim())) throw new SaveError("LEASE_LOST");
      created = createOfflineSession({ human, botCount, boardSize }, saved);
      created.pause("Đang chuẩn bị bản lưu.");
      await persistence.write(created, replace);
      if (!saved) trackGame("ty-phu", created.snapshot().gameId, "game_started", "bot");
      created.resume();
      setSession(created);
      if (!saved) trackEvent("game_start", { game: "monopoly", mode: "bot" });
      setNewGame(null);
      setPage("game");
      setError("");
      persistence.dismissNotice();
    } catch (reason) {
      await created?.close();
      await persistence.store.release().catch(() => {});
      setError(saveErrorMessage(reason));
    } finally {
      operation.current = false;
      setPending(false);
    }
  }
  async function resume() {
    if (operation.current) return;
    try {
      if (!(await persistence.store.claim())) throw new SaveError("LEASE_LOST");
      const result = await persistence.store.load();
      if (!result.save) {
        setError("Không còn ván đã lưu trên thiết bị này.");
        await persistence.store.release();
        return;
      }
      const save = result.save;
      await start(
        save.state.players.find((p) => p.id === save.humanId)!,
        save.state.players.length - 1,
        undefined,
        save,
      );
    } catch (reason) {
      await persistence.store.release().catch(() => {});
      setError(saveErrorMessage(reason));
    }
  }
  async function exit(next: Destination, discard = false) {
    if (!session || operation.current) return;
    operation.current = true;
    setPending(true);
    setError("");
    try {
      if (offline) {
        offline.pause(
          discard ? "Đang xóa bản lưu." : "Đang lưu ván trước khi rời.",
        );
        if (discard) await persistence.discard(offline);
        else await persistence.write(offline);
      }
      if (online) await online.leaveRoom(discard);
      await session.close();
      setSession(null);
      setPage(next);
      setLeave(null);
      if (offline) await persistence.store.release();
    } catch (reason) {
      if (offline && discard) offline.resume();
      setError(
        online && reason instanceof Error
          ? reason.message
          : saveErrorMessage(reason),
      );
    } finally {
      operation.current = false;
      setPending(false);
    }
  }
  async function send(action: GameAction) {
    if (
      !session ||
      !update?.view ||
      pending ||
      update.connection !== "connected"
    )
      return;
    setPending(true);
    setError("");
    try {
      const reply = await session.send({
        protocolVersion: 1,
        gameId: update.view.gameId,
        commandId: crypto.randomUUID(),
        expectedRevision: update.view.revision,
        action,
      });
      if (!reply.ok)
        setError(
          ERROR_TEXT[reply.code] ??
            "Không thể thực hiện. Hãy kiểm tra trạng thái ván rồi thử lại.",
        );
    } catch {
      setError(
        "Chưa nhận được xác nhận. Hãy đợi đồng bộ lại và kiểm tra bàn chơi trước khi thử tiếp.",
      );
    } finally {
      setPending(false);
    }
  }
  const finished =
    update?.view?.phase === "finished" || Boolean(online && lobby?.closed);
  const puzzle = isPuzzleGame(page) ? page : null;
  const telemetryScreen = isEmbeddedGame(page) || page === "flower" || page === "market" || page === "delivery" || page === "football" || page === "tohe" || page === "wedding" || isPuzzleGame(page) ? "game" : page === "game" ? finished ? "results" : online && !lobby?.started ? "lobby" : "game" : page;
  useEffect(() => trackScreen(telemetryScreen), [telemetryScreen]);
  useEffect(startTelemetry, []);
  const hubStyle = page === "dino" || page === "delivery" || page === "football" || page === "tohe" || page === "wedding" || isEmbeddedGame(page) || page === "market" || puzzle ? { display: "none" } : undefined;
  return (
    <>
      <div className="app-shell" style={hubStyle}>
        <aside className="sidebar">
          <a
            className="brand"
            href="#home"
            onClick={(event) => {
              event.preventDefault();
              navigate("home");
            }}
          >
            <span className="brand-mark">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span>
              nhà chơi<span className="brand-dot">.</span>
            </span>
          </a>
          <div className="sidebar-caption">Góc nhỏ, cuộc vui lớn</div>
          <nav className="main-nav" aria-label="Điều hướng chính">
            <button
              aria-label="Khám phá"
              className={`nav-item ${page === "home" ? "active" : ""}`}
              onClick={() => navigate("home")}
            >
              <Icon name="grid" />
              <span>Khám phá</span>
            </button>
            <button
              aria-label="Vào bàn chơi"
              className={`nav-item ${page !== "home" ? "active" : ""}`}
              onClick={openCurrentGame}
            >
              <Icon name="dice" />
              <span>Vào bàn chơi</span>
            </button>
            <button
              className="nav-item"
              aria-label="Luật chơi"
              onClick={() => setRules(true)}
            >
              <Icon name="book" />
              <span>Luật chơi</span>
            </button>
          </nav>
          {page !== "home" && <div className="sidebar-game">
            <span className="sidebar-label">Trò chơi của nhà</span>
            <button onClick={() => navigate("setup")}>
              <span className="mini-game">♜</span>
              <span>
                Cờ tỷ phú<small>Luật truyền thống</small>
              </span>
              <span className="tiny-arrow">↗</span>
            </button>
            <button
              onClick={() => openCaro()}
              aria-current={page === "caro" ? "page" : undefined}
            >
              <span className="mini-game caro-mini">×</span>
              <span>
                Cờ Caro<small>Hai người</small>
              </span>
              <span className="tiny-arrow">↗</span>
            </button>
            <button
              onClick={() => navigate("flower")}
              aria-current={page === "flower" ? "page" : undefined}
            >
              <span className="mini-game flower-mini">✿</span>
              <span>Vườn Hoa<small>Ghép 3 hoa · Offline</small></span>
              <span className="tiny-arrow">↗</span>
            </button>
            <button
              onClick={() => navigate("kiln")}
              aria-current={page === "kiln" ? "page" : undefined}
            >
              <span className="mini-game kiln-nav-icon" aria-hidden="true"><span className="kiln-vase" /></span>
              <span>Lò Gốm<small>Xếp khối · Offline</small></span>
              <span className="tiny-arrow" aria-hidden="true">↗</span>
            </button>
            <button
              onClick={() => navigate("dino")}
              aria-current={page === "dino" ? "page" : undefined}
            >
              <span className="mini-game dino-nav-icon" aria-hidden="true">🦖</span>
              <span>Thằn Lằn Núi Lửa<small>Chạy 3D · Offline</small></span>
              <span className="tiny-arrow" aria-hidden="true">↗</span>
            </button>
            <button onClick={() => navigate("delivery")} aria-current={page === "delivery" ? "page" : undefined}>
              <span className="mini-game" aria-hidden="true">🛵</span>
              <span>Giao Hàng Phố Đèn<small>Lái xe 3D · Offline</small></span>
              <span className="tiny-arrow" aria-hidden="true">↗</span>
            </button>
            <button onClick={() => navigate("football")} aria-current={page === "football" ? "page" : undefined}>
              <span className="mini-game" aria-hidden="true">⚽</span>
              <span>Sân Bóng Đèn Lồng<small>Bóng đá 3D · Offline</small></span>
              <span className="tiny-arrow" aria-hidden="true">↗</span>
            </button>
            <button onClick={() => navigate("tohe")} aria-current={page === "tohe" ? "page" : undefined}>
              <span className="mini-game" aria-hidden="true">🐓</span>
              <span>Võ Đài Tò He<small>Đối kháng · Offline</small></span>
              <span className="tiny-arrow" aria-hidden="true">↗</span>
            </button>
            <button onClick={() => navigate("wedding")} aria-current={page === "wedding" ? "page" : undefined}>
              <span className="mini-game" aria-hidden="true">🐭</span>
              <span>Đám Cưới Chuột<small>Xây bộ bài · Offline</small></span>
              <span className="tiny-arrow" aria-hidden="true">↗</span>
            </button>
            <button onClick={() => navigate("flight")} aria-current={page === "flight" ? "page" : undefined}>
              <span className="mini-game" aria-hidden="true">✈</span>
              <span>Phiêu Lưu Đảo Đèn<small>Bay khám phá · Offline</small></span>
              <span className="tiny-arrow" aria-hidden="true">↗</span>
            </button>
            <button onClick={() => navigate("zephyr")} aria-current={page === "zephyr" ? "page" : undefined}>
              <span className="mini-game" aria-hidden="true">✉</span>
              <span>Bưu Điện Trên Không<small>Bay khám phá · Offline</small></span>
              <span className="tiny-arrow" aria-hidden="true">↗</span>
            </button>
          </div>}
          <div className="sidebar-bottom">
            <div className="little-dice">⚄</div>
            <p>
              Chơi một ván.
              <br />
              Gần nhau thêm chút.
            </p>
          </div>
        </aside>
        <div className="workspace">
          <header className="topbar">
            <div className="mobile-brand">
              nhà chơi<span>.</span>
            </div>
            <div className="breadcrumb">
              Nhà Chơi <span>/</span>
              <strong>
                {page === "home"
                  ? "Khám phá"
                  : page === "caro"
                    ? "Cờ Caro"
                    : page === "flower"
                      ? "Vườn Hoa"
                      : page === "kiln"
                      ? "Lò Gốm"
                      : page === "setup"
                        ? "Chọn chế độ"
                        : finished
                          ? "Kết quả"
                          : "Bàn chơi"}
              </strong>
            </div>
            <div className="header-tools">
              {offline && (
                <span className="save-indicator">
                  {persistence.error
                    ? "Chưa lưu"
                    : persistence.saved?.revision === update?.view?.revision
                      ? "Đã lưu"
                      : "Đang lưu…"}
                </span>
              )}
              <span className="platform-select">
                <Icon name="globe" />{" "}
                {getPlatform() === "web"
                  ? "Web"
                  : getPlatform() === "ios"
                    ? "iOS"
                    : "Android"}
              </span>
              <span className="guest-avatar">
                {update?.view?.players.find(
                  (p) => p.id === update.view!.viewerId,
                )?.name[0] ?? "K"}
              </span>
            </div>
          </header>
          <main id="main" tabIndex={-1}>
            <PwaStatus inGame={Boolean(session) || caroInGame || flowerInGame || kilnInGame || dinoInGame || page === "delivery" || page === "football" || page === "tohe" || page === "wedding" || isEmbeddedGame(page) || page === "market" || Boolean(puzzle)} />
            {persistence.notice && (
              <div className="app-error">
                {persistence.notice}
                <button
                  aria-label="Đóng thông báo bản lưu"
                  onClick={persistence.dismissNotice}
                >
                  <Icon name="close" />
                </button>
              </div>
            )}
            {persistence.error && (
              <div className="app-error" role="alert">
                <span>{persistence.error}</span>
                <button
                  className="text-button"
                  onClick={() => void persistence.retry()}
                >
                  Thử lưu lại
                </button>
              </div>
            )}
            {error && (
              <div className="app-error" role="alert">
                {error}
                <button
                  aria-label="Đóng thông báo"
                  onClick={() => setError("")}
                >
                  <Icon name="close" />
                </button>
              </div>
            )}
            {update &&
              update.connection !== "connected" &&
              !persistence.error && (
                <p className="app-error" role="alert">
                  {update.reason ?? "Ván đang tạm dừng."}
                  {online && update.canEndInterrupted && (
                    <button
                      className="button secondary"
                      onClick={() => {
                        void online
                          .endInterrupted()
                          .then((reply) => {
                            if (!reply.ok) setError(roomError(reply.code));
                          })
                          .catch(() =>
                            setError("Chưa gửi được yêu cầu kết thúc."),
                          );
                      }}
                    >
                      Kết thúc ván không người thắng
                    </button>
                  )}
                </p>
              )}
            {page === "caro" && (
              <CaroScreen
                startSaved={resumeCaro}
                onHome={() => navigate("home")}
                onRules={() => setRules(true)}
                onInGame={setCaroInGame}
              />
            )}
            {page === "home" && (
              <Home
                onFlower={() => navigate("flower")}
                onKiln={() => navigate("kiln")}
                onDino={() => navigate("dino")}
                onFlight={() => navigate("flight")}
                onZephyr={() => navigate("zephyr")}
                onRestored={navigate}
                onMarket={() => navigate("market")}
                onDelivery={() => navigate("delivery")}
                onFootball={() => navigate("football")}
                onTohe={() => navigate("tohe")}
                onWedding={() => navigate("wedding")}
                onPuzzle={navigate}
                onCaro={() => openCaro()}
                onResumeCaro={readCaroSave() ? () => openCaro(true) : undefined}
                onPlay={() => navigate("setup")}
                saved={persistence.saved}
                onResume={() => void resume()}
                busy={pending}
              />
            )}
            <div hidden={page !== "flower"}>
              <FlowerScreen
                ref={flowerScreen}
                active={page === "flower"}
                onHome={() => navigate("home")}
                onRules={() => setRules(true)}
                onInGame={setFlowerInGame}
              />
            </div>
            <div hidden={page !== "kiln"}>
              <KilnScreen
                active={page === "kiln"}
                onHome={() => navigate("home")}
                onRules={() => setRules(true)}
                onInGame={setKilnInGame}
              />
            </div>
            {page === "setup" && (
              <Setup
                onOnline={(input) => void joinOnline(input)}
                onCancelOnline={() => joiningOnline.current?.abort()}
                onResumeOnline={
                  hasOnlineRoom() ? () => void joinOnline() : undefined
                }
                onStart={start}
                onBack={() => navigate("home")}
                busy={pending}
              />
            )}
            {page === "game" &&
              (online && lobby && !lobby.started && !lobby.closed ? (
                <Lobby
                  room={lobby}
                  session={online}
                  connected={update?.connection === "connected"}
                  onLeave={() => setLeave("home")}
                />
              ) : !update?.view ? (
                <p className="empty-message">Đang chuẩn bị bàn chơi…</p>
              ) : finished ? (
                <Results
                  view={update.view}
                  onHome={() => navigate("home")}
                  onAgain={() => navigate("setup")}
                />
              ) : (
                <Game
                  view={update.view}
                  pending={pending || update.connection !== "connected"}
                  onAction={send}
                  onLeave={() => setLeave("home")}
                />
              ))}
          </main>
          <footer className="workspace-footer">
            <span>Nhà Chơi — Cùng nhau, thêm vui.</span>
            {page !== "caro" && page !== "flower" && page !== "kiln" && (
              <span>Tiền trong game, không có giá trị quy đổi</span>
            )}
          </footer>
        </div>
      </div>
      <nav className="mobile-nav" aria-label="Điều hướng điện thoại" style={hubStyle}>
        <button onClick={() => navigate("home")}>
          <Icon name="grid" />
          Khám phá
        </button>
        <button onClick={openCurrentGame}>
          <Icon name="dice" />
          Vào bàn chơi
        </button>
        <button onClick={() => setRules(true)}>
          <Icon name="book" />
          Luật chơi
        </button>
      </nav>
      {(isEmbeddedGame(page)) && (
        <main id="flight-main">
          <Suspense fallback={<GameLoading title={embeddedGames[page].title} />}>
            <FlightScreen key={page} game={page} onBack={() => navigate("home")} />
          </Suspense>
        </main>
      )}
      {page === "dino" && (
        <main id="dino-main">
          <Suspense fallback={<GameLoading title="Thằn Lằn Núi Lửa" />}>
            <DinoScreen onBack={() => navigate("home")} onInGameChange={setDinoInGame} />
          </Suspense>
        </main>
      )}
      {page === "delivery" && (
        <main id="delivery-main">
          <Suspense fallback={<GameLoading title="Giao Hàng Phố Đèn" />}>
            <DeliveryScreen onBack={() => navigate("home")} />
          </Suspense>
        </main>
      )}
      {page === "football" && (
        <main id="football-main">
          <Suspense fallback={<GameLoading title="Sân Bóng Đèn Lồng" />}>
            <FootballScreen onBack={() => navigate("home")} />
          </Suspense>
        </main>
      )}
      {page === "tohe" && (
        <main id="tohe-main">
          <Suspense fallback={<GameLoading title="Võ Đài Tò He" />}>
            <ToheScreen onBack={() => navigate("home")} />
          </Suspense>
        </main>
      )}
      {page === "wedding" && (
        <main id="wedding-main">
          <Suspense fallback={<GameLoading title="Đám Cưới Chuột" />}>
            <WeddingScreen onBack={() => navigate("home")} />
          </Suspense>
        </main>
      )}
      {page === "market" && (
        <main id="market-main">
          <Suspense fallback={<GameLoading title="Chợ Nổi Cuối Ngày" />}>
            <MarketScreen onBack={() => navigate("home")} />
          </Suspense>
        </main>
      )}
      {puzzle && (
        <main className="puzzle-main">
          <Suspense fallback={<GameLoading title={puzzleGames[puzzle].title} />}>
            <PuzzleScreen key={puzzle} game={puzzle} onBack={() => navigate("home")} />
          </Suspense>
        </main>
      )}
      {rules && page === "caro" && (
        <Dialog title="Luật chơi Cờ Caro" onClose={() => setRules(false)}>
          <h2>Luật chơi Cờ Caro</h2>
          <CaroRules />
          <button
            className="button primary full"
            onClick={() => setRules(false)}
          >
            Mình hiểu rồi
          </button>
        </Dialog>
      )}
      {rules && page === "flower" && (
        <Dialog title="Luật chơi Vườn Hoa" onClose={() => setRules(false)}>
          <h2>Đổi chỗ, ghép ba hoa</h2>
          <FlowerRules />
          <button className="button primary full" onClick={() => setRules(false)}>Mình hiểu rồi</button>
        </Dialog>
      )}
      {rules && page === "kiln" && (
        <Dialog title="Luật chơi Lò Gốm" onClose={() => setRules(false)}>
          <h2>Canh lửa, lấy gốm</h2>
          <KilnRules />
          <button className="button primary full" onClick={() => setRules(false)}>Mình hiểu rồi</button>
        </Dialog>
      )}
      {rules && page !== "caro" && page !== "flower" && page !== "kiln" && (
        <Dialog title="Luật chơi Cờ tỷ phú" onClose={() => setRules(false)}>
          <h2>Một vòng luật chơi</h2>
          <p className="dialog-lead">
            Người cuối cùng chưa phá sản sẽ chiến thắng.
          </p>
          <ol className="rules-list">
            <li>
              Gieo hai xúc xắc và đi theo chiều tiến. Qua Xuất phát nhận 200.
            </li>
            <li>
              Mua đất chưa có chủ hoặc mở đấu giá nếu từ chối mua. Trả tiền thuê
              khi dừng ở tài sản người khác.
            </li>
            <li>
              Sở hữu đủ nhóm màu để xây đều. Ngân hàng có 32 nhà và 12 khách
              sạn.
            </li>
            <li>
              Có thể giao dịch, thế chấp và bán công trình để trả nợ. Đỗ xe miễn
              phí không có thưởng.
            </li>
            <li>
              Ba lần đôi liên tiếp vào tù. Có thể ra tù bằng 50, thẻ hoặc tung
              đôi.
            </li>
          </ol>
          <button
            className="button secondary full"
            aria-expanded={fullRules}
            onClick={() => setFullRules(!fullRules)}
          >
            {fullRules ? "Thu gọn bộ luật" : "Đọc bộ luật đầy đủ"}
          </button>
          {fullRules && (
            <pre
              className="full-rulebook"
              role="region"
              aria-label="Bộ luật đầy đủ"
              tabIndex={0}
            >
              {rulebook}
            </pre>
          )}
          <button
            className="button primary full"
            onClick={() => setRules(false)}
          >
            Mình hiểu rồi
          </button>
        </Dialog>
      )}
      {leave && (
        <Dialog title="Rời ván đang chơi?" onClose={() => setLeave(null)}>
          <h2>Rời ván đang chơi?</h2>
          <p className="dialog-lead">
            {online
              ? lobby?.started
                ? `${lobby.closed ? "" : "Rời phòng sẽ tạm dừng ván. "}Nếu chọn không lưu, bạn sẽ mất lối quay lại từ tab này. Ván chỉ bị xóa ngay khi tất cả người chơi chọn không lưu.`
                : "Bạn sẽ rời ghế trong phòng chờ."
              : "Bạn có thể lưu để chơi tiếp. Thoát không lưu sẽ xóa ván này khỏi thiết bị."}
          </p>
          <button
            className="button primary full"
            disabled={pending}
            onClick={() => void exit(leave)}
          >
            {online && !lobby?.started ? "Rời phòng" : "Lưu và rời ván"}
          </button>
          {error && (
            <p className="dialog-lead" role="alert">
              {error}
            </p>
          )}
          {(offline || lobby?.started) && (
            <button
              className="button secondary full"
              disabled={pending}
              onClick={() => void exit(leave, true)}
            >
              Thoát không lưu
            </button>
          )}
          <button
            className="text-button full"
            disabled={pending}
            onClick={() => setLeave(null)}
          >
            Tiếp tục chơi
          </button>
        </Dialog>
      )}
      {newGame && (
        <Dialog title="Thay thế ván đã lưu?" onClose={() => setNewGame(null)}>
          <h2>Thay thế ván đã lưu?</h2>
          <p className="dialog-lead">
            Bắt đầu ván mới sẽ thay thế ván đang được lưu trên thiết bị này. Bản
            lưu cũ được giữ cho tới khi ghi ván mới thành công.
          </p>
          <button
            className="button primary full"
            disabled={pending}
            onClick={() =>
              void start(newGame.human, newGame.botCount, newGame.boardSize, undefined, true)
            }
          >
            Bắt đầu ván mới
          </button>
          <button
            className="text-button full"
            disabled={pending}
            onClick={() => setNewGame(null)}
          >
            Giữ ván đã lưu
          </button>
        </Dialog>
      )}
    </>
  );
}
