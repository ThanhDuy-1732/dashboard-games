import { App as CapacitorApp } from "@capacitor/app";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { isNative } from "../platform.js";
import { createControls } from "./controls.js";
import type { Button } from "./controls.js";
import { createMatch, stepMatch, winner } from "./game.js";
import { CUP, FRIENDLY, MAX_LIGHTS, STEP, teamOf } from "./pitch.js";
import type { Match } from "./pitch.js";
import { readSave, recordResult } from "./save.js";
import type { Index, Mode } from "./save.js";
import { createFootballScene } from "./scene.js";
import type { FootballScene } from "./scene.js";
import { createFootballSound, readMuted, saveMuted } from "./sound.js";
import type { FootballSound } from "./sound.js";
import "./football.css";

type Phase = "ready" | "running" | "paused" | "finished" | "unavailable";
const KEYS: Record<string, Button> = { KeyJ: "pass", KeyK: "shoot", ShiftLeft: "sprint", ShiftRight: "sprint" };
/** Hướng trên màn hình đổi sang trục sân: lên là tiến về khung thành đối phương. */
const MOVES: Record<string, readonly [number, number]> = {
  ArrowUp: [1, 0], KeyW: [1, 0], ArrowDown: [-1, 0], KeyS: [-1, 0],
  ArrowLeft: [0, -1], KeyA: [0, -1], ArrowRight: [0, 1], KeyD: [0, 1],
};
const STICK = 56;
const NOTES = ["Mới làm quen, đối thủ chạy chậm.", "Cân sức cân tài.", "Hai người áp sát, thủ môn chắc tay."];
const STYLES = ["Lùi sâu, chờ phản công.", "Chuyền ngắn liên tục.", "Áp sát ngay từ sân đối phương."];
/** Nhắc người chưa thắng trận nào; mỗi câu hiện một lần. */
const TIPS: { when(match: Match): boolean; text: string; key: string }[] = [
  { when: ({ ball, active }) => ball.owner === active, text: "Bấm Chuyền khi đồng đội thoáng. Mỗi đường chuyền dài thắp một đèn.", key: "J" },
  { when: ({ ball, active }) => ball.owner === active && ball.x > 6, text: "Giữ nút Sút để lấy đà, thả ra để sút.", key: "K" },
  {
    when: ({ ball, active, players }) => ball.owner !== null && ball.owner > 5 && Math.hypot(players[active]!.x - ball.x, players[active]!.z - ball.z) < 4,
    text: "Chạy sát đối thủ rồi bấm Cướp bóng.", key: "K",
  },
];
const TIP_SECONDS = 4;
const IDLE = { x: 0, z: 0, sprint: false, pass: false, shoot: false };
const newSeed = () => Math.floor(Math.random() * 0x7fffffff);

function hud(match: Match) {
  const { ball, golden, lights, phase, score } = match;
  return {
    time: Math.ceil(match.timeLeft),
    golden: golden !== null,
    home: score[0],
    away: score[1],
    ours: ball.owner !== null && teamOf(ball.owner) === 0,
    side: teamOf(ball.owner ?? ball.lastTouch),
    lights: lights[teamOf(ball.owner ?? ball.lastTouch)],
    phase,
  };
}

export function FootballScreen({ onBack }: { onBack: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const match = useRef<Match>(createMatch(FRIENDLY[0], 1));
  const [controls] = useState(createControls);
  const moves = useRef(new Set<string>());
  const thumb = useRef<{ id: number; x: number; y: number } | null>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const mode = useRef<Phase>("ready");
  const [level, setLevel] = useState<Index>(0);
  const [state, setState] = useState(() => hud(match.current));
  const [modeChoice, setModeChoice] = useState<Mode>("friendly");
  const fixture = useRef<{ mode: Mode; index: Index }>({ mode: "friendly", index: 0 });
  const [save, setSave] = useState(readSave);
  const saved = useRef(save);
  const [saveFailed, setSaveFailed] = useState(false);
  const tips = useRef<typeof TIPS>([]);
  const [tip, setTip] = useState("");
  const tipUntil = useRef(0);
  const [muted, setMuted] = useState(readMuted);
  const quiet = useRef(muted);
  const sound = useRef<FootballSound | null>(null);
  const [message, setMessage] = useState("Thiết bị này cần hỗ trợ WebGL 2 để hiển thị sân bóng.");

  const letGo = useCallback(() => {
    moves.current.clear();
    thumb.current = null;
    stage.current?.style.removeProperty("--knob");
    stage.current?.style.removeProperty("--base");
    controls.clear();
    // Bị ngắt giữa lúc lấy đà thì bỏ cú sút, đừng coi như người chơi đã thả nút.
    match.current.charge = null;
  }, [controls]);

  const changePhase = useCallback((next: Phase) => {
    mode.current = next;
    if (next === "running") sound.current ??= createFootballSound(quiet.current);
    sound.current?.setMode(next === "running" ? "running" : next === "finished" ? "ending" : "silent");
    letGo();
    setPhase(next);
  }, [letGo]);

  function start() {
    const { wins, cupStage, cups } = saved.current;
    const index = modeChoice === "cup" ? cupStage : level;
    fixture.current = { mode: modeChoice, index };
    tips.current = cups + cupStage + wins[0] + wins[1] + wins[2] === 0 ? [...TIPS] : [];
    match.current = createMatch((modeChoice === "cup" ? CUP : FRIENDLY)[index], newSeed());
    setTip("");
    tipUntil.current = 0;
    setState(hud(match.current));
    changePhase("running");
  }

  const toggleSound = useCallback(() => {
    const next = !quiet.current;
    quiet.current = next;
    saveMuted(next);
    sound.current?.setMuted(next);
    setMuted(next);
  }, []);

  useEffect(() => () => {
    sound.current?.dispose();
    sound.current = null;
  }, []);

  useEffect(() => {
    if (phase === "running") stage.current?.focus({ preventScroll: true });
    else primary.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    let scene: FootballScene;
    try {
      scene = createFootballScene(surface);
    } catch {
      changePhase("unavailable");
      return;
    }
    let frame = 0;
    let previous: number | undefined;
    let owed = 0;
    let clock = 0;
    let shown = "";
    let drawn: Match | undefined;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function finish() {
      const { mode: kind, index } = fixture.current;
      const outcome = recordResult(saved.current, kind, index, winner(match.current) === 0);
      saved.current = outcome.save;
      setSave(outcome.save);
      setSaveFailed(!outcome.saved);
      changePhase("finished");
    }

    function remind(game: Match) {
      if (clock < tipUntil.current) return;
      const found = game.phase === "play" ? tips.current.findIndex(({ when }) => when(game)) : -1;
      if (found < 0) { if (tipUntil.current) { tipUntil.current = 0; setTip(""); } return; }
      const [{ text, key }] = tips.current.splice(found, 1) as [typeof TIPS[number]];
      tipUntil.current = clock + TIP_SECONDS;
      setTip(window.matchMedia("(pointer: coarse)").matches ? text : `${text} (Phím ${key})`);
    }

    function animate(now: number) {
      frame = requestAnimationFrame(animate);
      const passed = previous === undefined ? 0 : Math.min((now - previous) / 1000, 0.1);
      previous = now;
      const playing = mode.current === "running";
      // Khi tạm dừng thì giữ nguyên khung hình cuối để đỡ tốn pin.
      if (!playing && drawn === match.current) return;
      const game = match.current;
      clock += passed;
      if (playing) {
        owed += passed;
        let moving = false;
        while (owed >= STEP) {
          // Khi chờ giao bóng thì chưa đọc nút, để lần chạm nhanh lúc đó còn nguyên khi vào trận.
          const input = game.phase === "kickoff" && game.phaseTime < 1 - STEP ? IDLE : controls.read();
          moving = Math.hypot(input.x, input.z) > 0.05;
          stepMatch(game, input);
          owed -= STEP;
          const node = stage.current;
          if (node && owed < STEP) {
            // Những số đổi liên tục ghi thẳng vào DOM để React không phải vẽ lại mỗi khung hình.
            const me = game.players[game.active]!;
            node.dataset.activeX = me.x.toFixed(1);
            node.dataset.moving = String(moving);
            node.dataset.kicks = String(game.counts.kick);
            node.style.setProperty("--charge", String(game.charge ?? 0));
            node.style.setProperty("--stamina", me.stamina.toFixed(2));
          }
        }
        const next = hud(game);
        const key = JSON.stringify(next);
        if (key !== shown) {
          shown = key;
          setState(next);
        }
        remind(game);
        sound.current?.update(game);
        if (game.phase === "over") finish();
      }
      scene.render(game, clock, motion.matches);
      drawn = playing ? undefined : game;
    }

    const pause = () => { if (mode.current === "running") changePhase("paused"); };
    const steer = () => {
      let x = 0, z = 0;
      for (const code of moves.current) { x += MOVES[code]![0]; z += MOVES[code]![1]; }
      controls.stick(x, z);
    };
    function keydown(event: KeyboardEvent) {
      // Trên macOS, phím thả ra khi đang giữ Cmd không báo keyup.
      if (event.key === "Meta") letGo();
      if (mode.current !== "running" || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.code === "Escape" || event.code === "KeyP") {
        event.preventDefault();
        pause();
        return;
      }
      if (event.code === "KeyM") {
        if (!event.repeat) toggleSound();
        return;
      }
      const button = KEYS[event.code];
      if (!button && !MOVES[event.code]) return;
      event.preventDefault();
      if (button) { if (!event.repeat) controls.press(event.code, button); }
      else if (!moves.current.has(event.code)) { moves.current.add(event.code); steer(); }
    }
    function keyup(event: KeyboardEvent) {
      controls.release(event.code);
      if (moves.current.delete(event.code)) steer();
    }
    const visibility = () => { if (document.hidden) pause(); };
    function contextLost(event: Event) {
      event.preventDefault();
      cancelAnimationFrame(frame);
      setMessage("Kết nối đồ họa đã bị gián đoạn. Hãy mở lại game để chơi tiếp.");
      changePhase("unavailable");
    }
    frame = requestAnimationFrame(animate);
    document.addEventListener("keydown", keydown);
    document.addEventListener("keyup", keyup);
    window.addEventListener("blur", letGo);
    document.addEventListener("visibilitychange", visibility);
    surface.addEventListener("webglcontextlost", contextLost);
    const native = isNative()
      ? CapacitorApp.addListener("appStateChange", ({ isActive }) => { if (!isActive) pause(); }).catch(() => undefined)
      : undefined;
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", letGo);
      document.removeEventListener("visibilitychange", visibility);
      surface.removeEventListener("webglcontextlost", contextLost);
      void native?.then((listener) => listener?.remove()).catch(() => undefined);
      scene.dispose();
    };
  }, [changePhase, controls, letGo, toggleSound]);

  const hold = (button: Button) => {
    const release = (event: ReactPointerEvent) => controls.release(`pointer-${event.pointerId}`);
    return {
      type: "button" as const,
      tabIndex: -1,
      "data-hud": button,
      onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        controls.press(`pointer-${event.pointerId}`, button);
        // Pointer có thể đã nhả trước khi kịp giữ; khi đó trình duyệt báo lỗi và không cần giữ nữa.
        try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* đã nhả */ }
      },
      onPointerUp: release, onLostPointerCapture: release,
      onPointerCancel: (event: ReactPointerEvent) => { release(event); if (button === "shoot") match.current.charge = null; },
      onContextMenu: (event: { preventDefault(): void }) => event.preventDefault(),
    };
  };

  /** Cần ảo nổi: chạm ở đâu thì tâm cần nằm ở đó. */
  const dropThumb = (event: ReactPointerEvent) => {
    if (thumb.current?.id !== event.pointerId) return;
    thumb.current = null;
    stage.current?.style.removeProperty("--knob");
    stage.current?.style.removeProperty("--base");
    controls.stick(0, 0);
  };
  const stick = {
    onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => {
      if (thumb.current) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      const area = event.currentTarget.getBoundingClientRect();
      thumb.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      stage.current?.style.setProperty("--base", `${event.clientX - area.left}px ${event.clientY - area.top}px`);
    },
    onPointerMove: (event: ReactPointerEvent) => {
      const from = thumb.current;
      if (from?.id !== event.pointerId) return;
      const dx = (event.clientX - from.x) / STICK, dy = (event.clientY - from.y) / STICK;
      const scale = 1 / Math.max(1, Math.hypot(dx, dy));
      stage.current?.style.setProperty("--knob", `${dx * scale * STICK}px ${dy * scale * STICK}px`);
      controls.stick(-dy, dx);
    },
    onPointerUp: dropThumb, onPointerCancel: dropThumb, onLostPointerCapture: dropThumb,
    onContextMenu: (event: { preventDefault(): void }) => event.preventDefault(),
  };

  const playing = phase === "running" || phase === "paused";
  const rival = match.current.rival;
  const won = winner(match.current) === 0;
  const played = fixture.current;
  const champion = won && played.mode === "cup" && played.index === 2;
  const title = champion ? "Vô địch Cúp Phố Đèn!" : won ? "Bạn thắng!" : `${rival.name} thắng`;
  const again = champion ? "Đá cúp mới" : won && played.mode === "cup" ? `Trận tiếp: ${CUP[save.cupStage].name}` : "Đá lại";

  return (
    <section
      className="football-stage" aria-label="Sân Bóng Đèn Lồng" ref={stage} tabIndex={-1}
      data-phase={phase} data-match={state.phase} data-score={`${state.home}-${state.away}`} data-lights={state.lights}
    >
      <canvas className="football-canvas" ref={canvas} aria-hidden="true" />
      {playing && (
        <div className="football-hud" inert={phase === "paused"}>
          <div className="football-board" data-hud="score">
            <div className="football-score">
              <span>Bạn</span>
              <strong aria-label={`Tỉ số ${state.home} – ${state.away}`}>{state.home} – {state.away}</strong>
              <span>{rival.name}</span>
            </div>
            <div className="football-info">
              <span className="football-lights" data-side={state.side} role="img" aria-label={`${state.side === 0 ? "Đội bạn" : rival.name} có ${state.lights} đèn`}>
                {Array.from({ length: MAX_LIGHTS }, (_, index) => <i key={index} data-on={index < state.lights} />)}
              </span>
              <b aria-label="Thời gian còn lại">{state.golden ? "Bàn thắng vàng" : `${Math.floor(state.time / 60)}:${String(state.time % 60).padStart(2, "0")}`}</b>
            </div>
            <span className="football-stamina" aria-hidden="true" />
          </div>
          <button type="button" className="football-pause" data-hud="pause" aria-label="Tạm dừng" onClick={() => changePhase("paused")}><span /></button>
          <button type="button" className="football-sound" data-hud="sound" aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"} onClick={toggleSound}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
              <path d={muted ? "M15.5 9.5l5 5M20.5 9.5l-5 5" : "M15 9a4.2 4.2 0 0 1 0 6M17.5 6.5a7.8 7.8 0 0 1 0 11"} />
            </svg>
          </button>
          {tip && state.phase !== "goal" && <p className="football-hint" data-hud="hint" role="status">{tip}</p>}
          {state.phase === "goal" && <p className="football-shout" role="status">{match.current.ball.x > 0 ? "Vàooo!" : "Thủng lưới"}</p>}
          <div className="football-stick" data-hud="stick" {...stick}><span className="football-base"><i /></span></div>
          <div className="football-buttons">
            <button {...hold("sprint")}>Tăng tốc</button>
            <button {...hold("pass")}>{state.ours ? "Chuyền" : "Đổi người"}</button>
            <button {...hold("shoot")} className="football-shoot">{state.ours ? "Sút" : "Cướp bóng"}</button>
          </div>
          <span className="football-power" aria-hidden="true" />
        </div>
      )}
      {phase !== "running" && (
        <div className="football-overlay">
          <div className="football-panel">
            {phase === "ready" && (
              <>
                <h1>Sân Bóng Đèn Lồng</h1>
                <p>Chuyền bóng để thắp đèn lồng. Càng nhiều đèn, cú sút càng hiểm. Mất bóng thì đèn tắt.</p>
                <fieldset className="football-modes">
                  <legend>Chế độ chơi</legend>
                  {([["friendly", "Giao hữu"], ["cup", "Cúp Phố Đèn"]] as const).map(([id, name]) => (
                    <label key={id}><input type="radio" name="football-mode" checked={modeChoice === id} onChange={() => setModeChoice(id)} />{name}</label>
                  ))}
                </fieldset>
                {modeChoice === "friendly" ? (
                  <fieldset className="football-levels">
                    <legend>Chọn đối thủ</legend>
                    {FRIENDLY.map(({ id, name }, index) => (
                      <label key={id}>
                        <input type="radio" name="football-level" checked={level === index} onChange={() => setLevel(index as Index)} />
                        <span><b>{name}</b><small>{NOTES[index]}{save.wins[index]! > 0 && ` Đã thắng ${save.wins[index]} trận.`}</small></span>
                      </label>
                    ))}
                  </fieldset>
                ) : (
                  <>
                    <ol className="football-cup">
                      {CUP.map(({ id, name }, index) => (
                        <li key={id} data-now={index === save.cupStage}>
                          <span><b>{name}</b><small>{STYLES[index]}</small></span>
                          <em>{index < save.cupStage ? "Đã thắng" : index === save.cupStage ? "Trận này" : ""}</em>
                        </li>
                      ))}
                    </ol>
                    <p className="football-help">Thua thì đá lại đúng trận đó.{save.cups > 0 && ` Bạn đã vô địch ${save.cups} lần.`}</p>
                  </>
                )}
                <button type="button" className="football-action" ref={primary} onClick={start}>Vào trận</button>
                <p className="football-help football-help-keys"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> để chạy, <kbd>J</kbd> chuyền hoặc đổi người, giữ <kbd>K</kbd> để sút hoặc bấm để cướp bóng, <kbd>Shift</kbd> tăng tốc, <kbd>M</kbd> tắt tiếng.</p>
                <p className="football-help football-help-touch">Kéo ở nửa trái màn hình để chạy và ngắm. Giữ nút Sút lâu hơn để sút mạnh hơn.</p>
              </>
            )}
            {phase === "paused" && (
              <>
                <h1>Tạm nghỉ</h1>
                <p>Bạn {state.home} – {state.away} {rival.name}.</p>
                <button type="button" className="football-action" ref={primary} onClick={() => changePhase("running")}>Tiếp tục</button>
                <button type="button" className="football-link" onClick={() => changePhase("ready")}>Bỏ trận này</button>
              </>
            )}
            {phase === "finished" && (
              <>
                <h1>{title}</h1>
                <p className="football-result">{state.home} – {state.away}</p>
                <p>{won ? "Cả phố reo hò dưới ánh đèn." : "Thử chuyền thêm vài đường để thắp đèn trước khi sút."}</p>
                <button type="button" className="football-action" ref={primary} onClick={start}>{again}</button>
                {saveFailed && <p role="status">Trình duyệt chưa lưu được kết quả trên thiết bị này.</p>}
                <button type="button" className="football-link" onClick={() => changePhase("ready")}>Đổi trận khác</button>
              </>
            )}
            {phase === "unavailable" && (<><h1>Không mở được cảnh 3D</h1><p>{message}</p></>)}
            {phase !== "unavailable" && <button type="button" className="football-link" onClick={toggleSound}>Âm thanh: {muted ? "đang tắt" : "đang bật"}</button>}
            <button type="button" className="football-link" onClick={onBack}>Về Nhà Chơi</button>
          </div>
        </div>
      )}
    </section>
  );
}
