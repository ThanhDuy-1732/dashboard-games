import { App as CapacitorApp } from "@capacitor/app";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { isNative } from "../platform.js";
import {
  BLOCKS, CAREFUL_HITS, FAST_SECONDS, PITCH, SHIFTS, STEP, STOP_RADIUS, blockRect, createRun, distanceTo, result, stepRun, target,
} from "./game.js";
import type { Run, ShiftId } from "./game.js";
import { readBests, saveBest } from "./save.js";
import { createDeliveryScene } from "./scene.js";
import type { DeliveryScene } from "./scene.js";
import { createDeliverySound, readMuted, saveMuted } from "./sound.js";
import type { DeliverySound } from "./sound.js";
import "./delivery.css";

type Phase = "ready" | "running" | "paused" | "finished" | "unavailable";
type Control = "left" | "right" | "brake" | "boost";
const KEYS: Record<string, Control> = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowDown: "brake", KeyS: "brake", Space: "brake", ArrowUp: "boost", KeyW: "boost", ShiftLeft: "boost", ShiftRight: "boost",
};
const shiftIds = [0, 1, 2] as const satisfies readonly ShiftId[];
const newSeed = () => Math.floor(Math.random() * 0x7fffffff);

function hud(run: Run) {
  const order = run.orders[run.delivered];
  const stop = target(run);
  const away = stop ? distanceTo(run, stop) : 0;
  return {
    time: Math.ceil(run.timeLeft),
    delivered: run.delivered,
    hits: run.hits,
    carrying: run.carrying,
    task: !order ? "" : run.carrying ? `Giao ${order.shop.item} tới nhà khách` : `Lấy ${order.shop.item} ở ${order.shop.name}`,
    away: Math.round(away / 5) * 5,
    near: Boolean(stop) && away <= STOP_RADIUS + 9,
    bikeX: Math.round(run.bike.x),
    bikeZ: Math.round(run.bike.z),
    turn: Math.round(-run.bike.heading * 180 / Math.PI / 6) * 6 + 180,
    stopX: stop?.x ?? 0,
    stopZ: stop?.z ?? 0,
  };
}
type Hud = ReturnType<typeof hud>;

const Stars = ({ count }: { count: number }) => (
  <span className="delivery-stars" role="img" aria-label={`${count} trên 3 sao`}>
    {[1, 2, 3].map((star) => <span key={star} data-on={star <= count}>★</span>)}
  </span>
);

function MiniMap({ state, lit }: { state: Hud; lit: Set<number> }) {
  const size = BLOCKS * PITCH;
  return (
    <svg className="delivery-map" viewBox={`-8 -8 ${size + 16} ${size + 16}`} aria-hidden="true">
      <rect x="-8" y="-8" width={size + 16} height={size + 16} rx="8" className="delivery-map-road" />
      {Array.from({ length: BLOCKS * BLOCKS }, (_, block) => {
        const { x0, z0, x1 } = blockRect(block);
        return <rect key={block} x={x0 - 1} y={z0 - 1} width={x1 - x0 + 2} height={x1 - x0 + 2} rx="3" data-lit={lit.has(block)} className="delivery-map-block" />;
      })}
      <circle cx={state.stopX} cy={state.stopZ} r="8" className="delivery-map-stop" data-carrying={state.carrying} />
      <path d="M0 -9 L6.5 7 L0 3.5 L-6.5 7 Z" className="delivery-map-bike" transform={`translate(${state.bikeX} ${state.bikeZ}) rotate(${state.turn}) scale(1.6)`} />
    </svg>
  );
}

export function DeliveryScreen({ onBack }: { onBack: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const run = useRef<Run>(createRun(0, 1));
  const held = useRef(new Map<string, Control>());
  const [phase, setPhase] = useState<Phase>("ready");
  const mode = useRef<Phase>("ready");
  const [bests, setBests] = useState(readBests);
  const records = useRef(bests);
  const [shift, setShift] = useState<ShiftId>(() => shiftIds.find((id) => bests[id]!.stars === 0) ?? 0);
  const [state, setState] = useState(() => hud(run.current));
  const [saveFailed, setSaveFailed] = useState(false);
  const [message, setMessage] = useState("Thiết bị này cần hỗ trợ WebGL 2 để hiển thị khu phố.");

  const [muted, setMuted] = useState(readMuted);
  const quiet = useRef(muted);
  const sound = useRef<DeliverySound | null>(null);

  const changePhase = useCallback((next: Phase) => {
    mode.current = next;
    if (next === "running") sound.current ??= createDeliverySound(quiet.current);
    sound.current?.setMode(next === "running" ? "running" : next === "finished" ? "ending" : "silent");
    held.current.clear();
    setPhase(next);
  }, []);

  function start(next: ShiftId = shift) {
    run.current = createRun(next, newSeed());
    setShift(next);
    setState(hud(run.current));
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
    if (run.current.shift !== shift) run.current = createRun(shift, 1);
    let scene: DeliveryScene;
    try {
      scene = createDeliveryScene(surface, shift);
    } catch {
      changePhase("unavailable");
      return;
    }
    let frame = 0;
    let previous: number | undefined;
    let owed = 0;
    let clock = 0;
    let shown = "";
    let drawn: Run | undefined;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function finish() {
      const { score, stars } = result(run.current);
      if (stars > 0) {
        const outcome = saveBest(records.current, run.current.shift, score, stars);
        records.current = outcome.bests;
        setBests(outcome.bests);
        setSaveFailed(!outcome.saved);
      }
      changePhase("finished");
    }

    function animate(now: number) {
      frame = requestAnimationFrame(animate);
      const passed = previous === undefined ? 0 : Math.min((now - previous) / 1000, 0.1);
      previous = now;
      const playing = mode.current === "running";
      // Khi tạm dừng thì giữ nguyên khung hình cuối để đỡ tốn pin.
      if (!playing && drawn === run.current) return;
      clock += passed;
      if (playing) {
        const on = new Set(held.current.values());
        const input = { steer: Number(on.has("right")) - Number(on.has("left")), brake: on.has("brake"), boost: on.has("boost") };
        owed += passed;
        while (owed >= STEP) {
          stepRun(run.current, input);
          owed -= STEP;
        }
        sound.current?.update(run.current, input.boost);
        const next = hud(run.current);
        const key = JSON.stringify(next);
        if (key !== shown) {
          shown = key;
          setState(next);
        }
        if (run.current.status !== "running") finish();
      }
      scene.render(run.current, clock, motion.matches);
      drawn = playing ? undefined : run.current;
    }

    const pause = () => { if (mode.current === "running") changePhase("paused"); };
    function keydown(event: KeyboardEvent) {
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
      const control = KEYS[event.code];
      if (!control || (event.code === "Space" && event.target instanceof HTMLButtonElement)) return;
      event.preventDefault();
      held.current.set(event.code, control);
    }
    const keyup = (event: KeyboardEvent) => { held.current.delete(event.code); };
    const blur = () => held.current.clear();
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
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    surface.addEventListener("webglcontextlost", contextLost);
    const native = isNative()
      ? CapacitorApp.addListener("appStateChange", ({ isActive }) => { if (!isActive) pause(); }).catch(() => undefined)
      : undefined;
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
      surface.removeEventListener("webglcontextlost", contextLost);
      void native?.then((listener) => listener?.remove()).catch(() => undefined);
      scene.dispose();
    };
  }, [changePhase, shift, toggleSound]);

  const hold = (control: Control) => {
    const release = (event: ReactPointerEvent) => { held.current.delete(`pointer-${event.pointerId}`); };
    return {
      type: "button" as const,
      tabIndex: -1,
      onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        held.current.set(`pointer-${event.pointerId}`, control);
      },
      onPointerUp: release, onPointerCancel: release, onLostPointerCapture: release,
      onContextMenu: (event: { preventDefault(): void }) => event.preventDefault(),
    };
  };

  const playing = phase === "running" || phase === "paused";
  const orders = run.current.orders;
  const lit = new Set(orders.slice(0, state.delivered).map(({ home }) => home.block));
  const ending = phase === "finished" ? result(run.current) : null;
  const nextShift = shiftIds[shift + 1];
  const back = <button type="button" className="delivery-link" onClick={onBack}>Về Nhà Chơi</button>;

  return (
    <section
      className="delivery-stage" aria-label="Giao Hàng Phố Đèn" ref={stage} tabIndex={-1}
      data-phase={phase} data-shift={shift} data-delivered={state.delivered} data-carrying={state.carrying}
    >
      <canvas className="delivery-canvas" ref={canvas} aria-hidden="true" />
      {playing && (
        <>
          <div className="delivery-hud">
            <div className="delivery-card delivery-clock" data-low={state.time <= 15}>
              <strong aria-label="Thời gian còn lại">{Math.floor(state.time / 60)}:{String(state.time % 60).padStart(2, "0")}</strong>
              <span>Đơn {Math.min(state.delivered + 1, orders.length)}/{orders.length}</span>
              <span>Va chạm {state.hits}</span>
            </div>
            <MiniMap state={state} lit={lit} />
          </div>
          <div className="delivery-task delivery-card" data-carrying={state.carrying}>
            <strong role="status">{state.task}</strong>
            <span>{state.near ? `Giữ phanh để dừng ${state.carrying ? "giao" : "lấy"} hàng` : `Còn ${state.away} m`}</span>
          </div>
          <button type="button" className="delivery-pause delivery-card" aria-label="Tạm dừng" onClick={() => changePhase("paused")}><span /></button>
          <button type="button" className="delivery-sound delivery-card" aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"} onClick={toggleSound}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
              <path d={muted ? "M15.5 9.5l5 5M20.5 9.5l-5 5" : "M15 9a4.2 4.2 0 0 1 0 6M17.5 6.5a7.8 7.8 0 0 1 0 11"} />
            </svg>
          </button>
          <div className="delivery-pad delivery-steer">
            <button {...hold("left")} aria-label="Rẽ trái">◀</button>
            <button {...hold("right")} aria-label="Rẽ phải">▶</button>
          </div>
          <div className="delivery-pad delivery-pedals">
            <button {...hold("boost")}>Tăng tốc</button>
            <button {...hold("brake")} className="delivery-brake">Phanh</button>
          </div>
        </>
      )}
      {phase !== "running" && (
        <div className="delivery-overlay">
          <div className="delivery-panel">
            {phase === "ready" && (
              <>
                <h1>Giao Hàng Phố Đèn</h1>
                <p>Lấy hàng ở quán, giao tới nhà khách trước khi hết giờ. Mỗi đơn giao xong, đèn lồng của khu nhà đó sẽ sáng lên.</p>
                <fieldset className="delivery-shifts">
                  <legend>Chọn ca giao hàng</legend>
                  {shiftIds.map((id) => {
                    const locked = id > 0 && bests[id - 1]!.stars === 0;
                    return (
                      <label key={id} data-locked={locked}>
                        <input type="radio" name="delivery-shift" checked={shift === id} disabled={locked} onChange={() => setShift(id)} />
                        <span>
                          <b>{SHIFTS[id].title}</b>
                          <small>{locked ? `Hoàn thành “${SHIFTS[id - 1]!.title}” để mở` : `${SHIFTS[id].orders} đơn. ${SHIFTS[id].note}`}</small>
                        </span>
                        {!locked && <Stars count={bests[id]!.stars} />}
                      </label>
                    );
                  })}
                </fieldset>
                <button type="button" className="delivery-action" ref={primary} onClick={() => start()}>Bắt đầu ca</button>
                <p className="delivery-help delivery-help-keys">Xe tự chạy. <kbd>←</kbd> <kbd>→</kbd> để lái, <kbd>Space</kbd> phanh, giữ thêm để lùi, <kbd>↑</kbd> tăng tốc, <kbd>M</kbd> tắt tiếng.</p>
                <p className="delivery-help delivery-help-touch">Xe tự chạy. Giữ ◀ ▶ để lái, giữ Phanh để dừng, giữ thêm để lùi.</p>
              </>
            )}
            {phase === "paused" && (
              <>
                <h1>Tạm nghỉ</h1>
                <p>{state.task}. Còn {state.time} giây.</p>
                <button type="button" className="delivery-action" ref={primary} onClick={() => changePhase("running")}>Tiếp tục</button>
                <button type="button" className="delivery-link" onClick={() => changePhase("ready")}>Đổi ca</button>
              </>
            )}
            {ending && (
              <>
                <h1>{ending.stars > 0 ? "Phố đã lên đèn!" : "Hết giờ mất rồi"}</h1>
                <Stars count={ending.stars} />
                <p>{ending.stars > 0
                  ? `Giao đủ ${orders.length} đơn, còn ${Math.floor(run.current.timeLeft)} giây, va chạm ${state.hits} lần.`
                  : `Bạn giao được ${state.delivered}/${orders.length} đơn. Thử giữ tăng tốc ở những đoạn đường thẳng.`}</p>
                {ending.stars > 0 && <p><b className="delivery-score">{ending.score} điểm</b> Kỷ lục {bests[shift]!.score}</p>}
                {ending.stars > 0 && ending.stars < 3 && (
                  <p className="delivery-help">
                    {[!ending.fast && `Còn ít nhất ${FAST_SECONDS} giây`, !ending.careful && `va chạm tối đa ${CAREFUL_HITS} lần`].filter(Boolean).join(" và ").replace(/^./, (first) => first.toLocaleUpperCase("vi"))} để thêm sao.
                  </p>
                )}
                {saveFailed && <p role="status">Trình duyệt chưa lưu được kỷ lục trên thiết bị này.</p>}
                {ending.stars > 0 && nextShift !== undefined
                  ? <button type="button" className="delivery-action" ref={primary} onClick={() => start(nextShift)}>Ca tiếp: {SHIFTS[nextShift].title}</button>
                  : <button type="button" className="delivery-action" ref={primary} onClick={() => start()}>Chơi lại</button>}
                {ending.stars > 0 && nextShift !== undefined && <button type="button" className="delivery-link" onClick={() => start()}>Chơi lại ca này</button>}
                <button type="button" className="delivery-link" onClick={() => changePhase("ready")}>Đổi ca</button>
              </>
            )}
            {phase === "unavailable" && (<><h1>Không mở được cảnh 3D</h1><p>{message}</p></>)}
            {phase !== "unavailable" && <button type="button" className="delivery-link" onClick={toggleSound}>Âm thanh: {muted ? "đang tắt" : "đang bật"}</button>}
            {back}
          </div>
        </div>
      )}
    </section>
  );
}
