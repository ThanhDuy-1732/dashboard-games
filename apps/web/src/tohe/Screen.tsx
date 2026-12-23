import { App as CapacitorApp } from "@capacitor/app";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { isNative } from "../platform.js";
import { createCpu, think } from "./ai.js";
import type { Cpu, Level } from "./ai.js";
import { STAGES, createPainter, drawPortrait } from "./draw.js";
import type { Painter, StageId } from "./draw.js";
import { IDLE, MAX_DOUGH, READS, STEP, createMatch, stepMatch } from "./game.js";
import type { Input, Match, Read, Side } from "./game.js";
import { FIGHTERS, fighter } from "./roster.js";
import type { FighterId } from "./roster.js";
import { TOWER_FLOORS, readMuted, readTower, saveMuted, saveTower } from "./save.js";
import { createToheSound } from "./sound.js";
import type { ToheSound } from "./sound.js";
import "./tohe.css";

type Phase = "ready" | "running" | "paused" | "finished" | "unavailable";
type Mode = "cpu" | "tower" | "training" | "duo";
type Control = "left" | "right" | "up" | "guard" | "light" | "heavy" | "skill";
interface Press { side: Side; control: Control }

const WASD: Record<string, Control> = { KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "guard", KeyF: "light", KeyG: "heavy", KeyH: "skill" };
const ARROWS: Record<string, Control> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "guard", KeyJ: "light", KeyK: "heavy", KeyL: "skill" };
const MODES: Record<Mode, string> = { cpu: "Đấu máy", tower: "Leo tháp", training: "Phòng tập", duo: "Hai người" };
const LEVELS = ["Dễ", "Vừa", "Khó"] as const;
const DUMMIES = ["đứng yên", "luôn đỡ", "tự đánh"] as const;
const READ_HINTS: Record<Read, string> = {
  parry: "bấm Đỡ ngay trước khi trúng đòn", whiff: "đánh lúc đối thủ vừa đánh hụt", block: "đỡ xong thì đánh trả ngay",
  air: "đánh khi đối thủ đang nhảy tới", steal: "đánh lúc đối thủ đang lấy đà", crush: "đánh liên tục vào thế đỡ",
};
const readIds = Object.keys(READS) as Read[];
const newSeed = () => Math.floor(Math.random() * 0x7fffffff);

/** Năm đấu sĩ còn lại rồi tới bản sao của chính mình. */
const towerFoe = (mine: FighterId, floor: number): FighterId => FIGHTERS.filter(({ id }) => id !== mine)[floor]?.id ?? mine;
const towerLevel = (floor: number) => Math.min(2, Math.floor(floor / 2)) as Level;

function hud(match: Match) {
  return {
    clock: Math.ceil(match.clock / 60),
    round: match.round,
    sides: match.fighters.map((f) => ({
      hp: Math.ceil(100 * f.hp / f.def.hp), guard: Math.round(f.guard / 4) * 4, dough: f.dough, wins: match.wins[f.side], state: f.state, combo: match.fighters[f.side === 0 ? 1 : 0].combo,
    })),
  };
}

function Portrait({ id }: { id: FighterId }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (canvas.current) drawPortrait(canvas.current, id); }, [id]);
  return <canvas ref={canvas} width={168} height={168} aria-hidden="true" />;
}

function Picker({ legend, name, value, onPick, tower }: { legend: string; name: string; value: FighterId; onPick: (id: FighterId) => void; tower?: Record<FighterId, number> }) {
  return (
    <fieldset className="tohe-picker">
      <legend>{legend}: <b>{fighter(value).name}</b> <span>{fighter(value).style}</span></legend>
      {FIGHTERS.map(({ id, name: label }) => (
        <label key={id}>
          <input type="radio" name={name} checked={value === id} onChange={() => onPick(id)} />
          <Portrait id={id} />
          <span>{label}</span>
          {tower && <small>{tower[id]}/{TOWER_FLOORS} tầng</small>}
        </label>
      ))}
    </fieldset>
  );
}

function Choice<T extends string | number>({ legend, name, options, value, onPick }: { legend: string; name: string; options: readonly (readonly [T, string])[]; value: T; onPick: (value: T) => void }) {
  return (
    <fieldset className="tohe-choice">
      <legend>{legend}</legend>
      {options.map(([id, label]) => (
        <label key={id}><input type="radio" name={name} checked={value === id} onChange={() => onPick(id)} /><span>{label}</span></label>
      ))}
    </fieldset>
  );
}

export function ToheScreen({ onBack }: { onBack: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stageElement = useRef<HTMLElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const [hasKeyboard] = useState(() => window.matchMedia?.("(any-pointer: fine)").matches ?? true);

  const [phase, setPhase] = useState<Phase>("ready");
  const current = useRef<Phase>("ready");
  const [mode, setMode] = useState<Mode>("cpu");
  const [mine, setMine] = useState<FighterId>("ga");
  const [foe, setFoe] = useState<FighterId>("trau");
  const [level, setLevel] = useState<Level>(0);
  const [stage, setStage] = useState<StageId>(0);
  const [tower, setTower] = useState(readTower);
  const [saveFailed, setSaveFailed] = useState(false);

  /** Tầng đang leo dở, cần khi leo lại từ đầu sau khi đã lên đỉnh. */
  const [climb, setClimb] = useState<number | null>(null);
  const floor = climb ?? (tower[mine] >= TOWER_FLOORS ? 0 : tower[mine]);
  const [playedFloor, setPlayedFloor] = useState(0);
  const rival = mode === "tower" ? towerFoe(mine, floor) : foe;
  const scenery = (mode === "tower" ? floor % 3 : stage) as StageId;
  // Khi trận đã bắt đầu thì giữ nguyên sân và đối thủ dù tiến độ tháp đổi.
  const [card, setCard] = useState({ mode, mine, rival, scenery });
  const shown = phase === "ready" ? { mode, mine, rival, scenery } : card;

  const match = useRef<Match>(createMatch([fighter(mine), fighter(rival)]));
  const cpu = useRef<Cpu>(createCpu(0, 1));
  const dummy = useRef(0);
  const [dummyMode, setDummyMode] = useState(0);
  const held = useRef(new Map<string, Press>());
  const tapped = useRef<Press[]>([]);
  const [state, setState] = useState(() => hud(match.current));
  const [callout, setCallout] = useState<{ key: number; side: Side | null; title: string; note?: string } | null>(null);

  const [muted, setMuted] = useState(readMuted);
  const quiet = useRef(muted);
  const sound = useRef<ToheSound | null>(null);

  const changePhase = useCallback((next: Phase) => {
    current.current = next;
    if (next === "running") sound.current ??= createToheSound(quiet.current);
    sound.current?.setPlaying(next === "running");
    held.current.clear();
    tapped.current = [];
    setPhase(next);
  }, []);

  function start() {
    const training = mode === "training";
    match.current = createMatch([fighter(mine), fighter(rival)], { training });
    cpu.current = createCpu(mode === "tower" ? towerLevel(floor) : training ? 0 : level, newSeed());
    setPlayedFloor(floor);
    setCard({ mode, mine, rival, scenery });
    setState(hud(match.current));
    setCallout(null);
    changePhase("running");
  }

  const toggleSound = useCallback(() => {
    const next = !quiet.current;
    quiet.current = next;
    saveMuted(next);
    sound.current?.setMuted(next);
    setMuted(next);
  }, []);
  function cycleDummy() {
    dummy.current = (dummy.current + 1) % DUMMIES.length;
    setDummyMode(dummy.current);
  }

  useEffect(() => () => {
    sound.current?.dispose();
    sound.current = null;
  }, []);
  useEffect(() => {
    if (phase === "running") stageElement.current?.focus({ preventScroll: true });
    else primary.current?.focus({ preventScroll: true });
  }, [phase]);
  useEffect(() => {
    if (phase === "ready") match.current = createMatch([fighter(mine), fighter(rival)]);
  }, [mine, phase, rival]);
  useEffect(() => {
    if (!callout) return;
    const timer = window.setTimeout(() => setCallout(null), 1300);
    return () => window.clearTimeout(timer);
  }, [callout]);

  const activeMode = shown.mode;
  const activeScenery = shown.scenery;
  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    let painter: Painter;
    try {
      painter = createPainter(surface, activeScenery);
    } catch {
      changePhase("unavailable");
      return;
    }
    let frame = 0;
    let previous: number | undefined;
    let owed = 0;
    let clock = 0;
    let shownHud = "";
    let drawn: Match | undefined;
    let calls = 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function inputFor(side: Side): Input {
      const on = new Set([...held.current.values(), ...tapped.current].filter((press) => press.side === side).map(({ control }) => control));
      return { move: (Number(on.has("right")) - Number(on.has("left"))) as Input["move"], up: on.has("up"), guard: on.has("guard"), light: on.has("light"), heavy: on.has("heavy"), skill: on.has("skill") };
    }
    function rivalInput(): Input {
      if (activeMode === "duo") return inputFor(1);
      if (activeMode === "training" && dummy.current < 2) return { ...IDLE, guard: dummy.current === 1 };
      return think(cpu.current, match.current, 1);
    }
    function announce() {
      for (const event of match.current.events) {
        const call = event.kind === "read" ? { side: event.side, title: READS[event.read], note: "Bắt bài! +1 cục bột" }
          : event.kind === "super" ? { side: event.side, title: match.current.fighters[event.side].def.moves.super.name, note: "Tuyệt chiêu" }
          : event.kind === "round" ? { side: null, title: activeMode === "training" ? "Phòng tập" : `Hiệp ${match.current.round}` }
          : event.kind === "fight" ? { side: null, title: "Đấu!" }
          : event.kind === "ko" ? { side: null, title: event.winner === null ? "Hiệp hòa" : match.current.clock <= 0 ? "Hết giờ!" : "Hạ gục!" } : null;
        if (call) setCallout({ key: calls += 1, ...call });
      }
    }

    function animate(now: number) {
      frame = requestAnimationFrame(animate);
      const passed = previous === undefined ? 0 : Math.min((now - previous) / 1000, 0.1);
      previous = now;
      const playing = current.current === "running";
      // Khi không đấu thì giữ nguyên khung hình cuối để đỡ tốn pin.
      if (!playing && drawn === match.current) return;
      clock += passed;
      if (playing) {
        owed += passed;
        while (owed >= STEP && match.current.phase !== "done") {
          stepMatch(match.current, [inputFor(0), rivalInput()]);
          // Chạm nhanh hơn một khung hình vẫn được tính đúng một lần.
          tapped.current = [];
          painter.step(match.current);
          sound.current?.update(match.current);
          announce();
          owed -= STEP;
        }
        const next = hud(match.current);
        const key = JSON.stringify(next);
        if (key !== shownHud) { shownHud = key; setState(next); }
        if (match.current.phase === "done") changePhase("finished");
      }
      painter.render(match.current, clock, motion.matches);
      drawn = playing ? undefined : match.current;
    }

    const pause = () => { if (current.current === "running") changePhase("paused"); };
    function keydown(event: KeyboardEvent) {
      if (current.current !== "running" || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.code === "Escape" || event.code === "KeyP") { event.preventDefault(); pause(); return; }
      if (event.code === "KeyM") { if (!event.repeat) toggleSound(); return; }
      const second = ARROWS[event.code];
      const control = WASD[event.code] ?? second;
      if (!control) return;
      event.preventDefault();
      if (event.repeat) return;
      const press: Press = { side: second && activeMode === "duo" ? 1 : 0, control };
      held.current.set(event.code, press);
      tapped.current.push(press);
    }
    const keyup = (event: KeyboardEvent) => { held.current.delete(event.code); };
    const blur = () => held.current.clear();
    const visibility = () => { if (document.hidden) pause(); };
    const observer = new ResizeObserver(() => { painter.resize(); drawn = undefined; });
    observer.observe(surface);
    frame = requestAnimationFrame(animate);
    document.addEventListener("keydown", keydown);
    document.addEventListener("keyup", keyup);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    const native = isNative()
      ? CapacitorApp.addListener("appStateChange", ({ isActive }) => { if (!isActive) pause(); }).catch(() => undefined)
      : undefined;
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("keydown", keydown);
      document.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
      void native?.then((listener) => listener?.remove()).catch(() => undefined);
    };
  }, [activeMode, activeScenery, changePhase, toggleSound]);

  const won = phase === "finished" && match.current.winner === 0;
  useEffect(() => {
    if (phase !== "finished" || card.mode !== "tower" || match.current.winner !== 0) return;
    setClimb((playedFloor + 1) % TOWER_FLOORS);
    // Đã lên đỉnh rồi thì giữ nguyên kỷ lục.
    if (tower[card.mine] > playedFloor) return;
    const next = { ...tower, [card.mine]: playedFloor + 1 };
    setTower(next);
    setSaveFailed(!saveTower(next));
  }, [card, phase, playedFloor, tower]);

  /** Trượt ngón giữa các nút trong cùng một cụm vẫn đổi được nút. */
  function pad(event: ReactPointerEvent<HTMLDivElement>) {
    const id = `pointer-${event.pointerId}`;
    if (event.type === "pointerup" || event.type === "pointercancel" || event.type === "lostpointercapture") { held.current.delete(id); return; }
    if (event.type === "pointerdown") { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); }
    else if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const button = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-control]");
    if (!button || !event.currentTarget.contains(button)) return;
    const control = button.dataset.control as Control;
    if (held.current.get(id)?.control === control) return;
    held.current.set(id, { side: 0, control });
    tapped.current.push({ side: 0, control });
  }
  const padEvents = { onPointerDown: pad, onPointerMove: pad, onPointerUp: pad, onPointerCancel: pad, onLostPointerCapture: pad, onContextMenu: (event: { preventDefault(): void }) => event.preventDefault() };
  const key = (control: Control, label: string, sign?: string) => <button type="button" tabIndex={-1} data-control={control} aria-label={label}>{sign ?? label}</button>;

  const playing = phase === "running" || phase === "paused";
  const names = [fighter(shown.mine).name, fighter(shown.rival).name] as const;
  const done = match.current.reads[0];
  const total = readIds.reduce((sum, id) => sum + done[id], 0);
  const toppled = won && card.mode === "tower" && playedFloor + 1 >= TOWER_FLOORS;
  const keysHelp = mode === "duo"
    ? <>Bên trái: <kbd>A</kbd> <kbd>D</kbd> đi, <kbd>W</kbd> nhảy, <kbd>S</kbd> đỡ, <kbd>F</kbd> <kbd>G</kbd> <kbd>H</kbd> đánh. Bên phải: phím mũi tên và <kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd>.</>
    : <><kbd>A</kbd> <kbd>D</kbd> đi, <kbd>W</kbd> nhảy, <kbd>S</kbd> đỡ, <kbd>F</kbd> Nhẹ, <kbd>G</kbd> Mạnh, <kbd>H</kbd> Chiêu. Cũng dùng được phím mũi tên và <kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd>.</>;

  return (
    <section className="tohe-stage" aria-label="Võ Đài Tò He" ref={stageElement} tabIndex={-1} data-phase={phase} data-mode={shown.mode} data-round={state.round} data-hp={state.sides.map(({ hp }) => hp).join(" ")} data-state={state.sides[0]!.state}>
      <canvas className="tohe-canvas" ref={canvas} aria-hidden="true" />
      {playing && (
        <>
          <div className="tohe-hud">
            {state.sides.map((side, index) => (
              <div className="tohe-side" key={index} data-side={index}>
                <div className="tohe-name"><strong>{names[index]}</strong><span className="tohe-wins" aria-label={`Thắng ${side.wins} hiệp`}>{[0, 1].map((round) => <i key={round} data-on={round < side.wins} />)}</span></div>
                <div className="tohe-bar" role="meter" aria-label={`Sức của ${names[index]}`} aria-valuenow={side.hp} aria-valuemin={0} aria-valuemax={100} data-low={side.hp <= 25}><i style={{ width: `${side.hp}%` }} /><b style={{ width: `${side.hp}%` }} /></div>
                <div className="tohe-guard" aria-hidden="true"><b style={{ width: `${side.guard}%` }} /></div>
                <div className="tohe-dough" aria-label={`${side.dough} trên ${MAX_DOUGH} cục bột`} data-full={side.dough === MAX_DOUGH}>
                  {[0, 1, 2].map((dough) => <i key={dough} data-on={dough < side.dough} />)}
                  {side.dough === MAX_DOUGH && <span>Tuyệt chiêu!</span>}
                </div>
                {side.combo > 1 && <span className="tohe-combo">{side.combo} đòn liền</span>}
              </div>
            ))}
            <strong className="tohe-clock" aria-label="Thời gian còn lại" data-low={state.clock <= 10}>{shown.mode === "training" ? "∞" : state.clock}</strong>
          </div>
          <div className="tohe-tools">
            <button type="button" aria-label="Tạm dừng" onClick={() => changePhase("paused")}><span className="tohe-pause" /></button>
            <button type="button" aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"} onClick={toggleSound}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" /><path d={muted ? "M15.5 9.5l5 5M20.5 9.5l-5 5" : "M15 9a4.2 4.2 0 0 1 0 6M17.5 6.5a7.8 7.8 0 0 1 0 11"} /></svg>
            </button>
          </div>
          {shown.mode === "training" && (
            <div className="tohe-lesson">
              <button type="button" onClick={cycleDummy}>Đối thủ {DUMMIES[dummyMode]}</button>
              <ul>{readIds.map((id) => <li key={id} data-done={done[id] > 0} title={READ_HINTS[id]}>{READS[id]}</li>)}</ul>
            </div>
          )}
          <div className="tohe-callout" role="status" data-side={callout?.side ?? "both"}>
            {callout && <div key={callout.key}><strong>{callout.title}</strong>{callout.note && <span>{callout.note}</span>}</div>}
          </div>
          <div className="tohe-pad tohe-walk" {...padEvents}>{key("up", "Nhảy", "▲")}{key("left", "Sang trái", "◀")}{key("right", "Sang phải", "▶")}</div>
          <div className="tohe-pad tohe-strike" data-full={state.sides[0]!.dough === MAX_DOUGH} {...padEvents}>{key("light", "Nhẹ")}{key("heavy", "Mạnh")}{key("guard", "Đỡ")}{key("skill", "Chiêu")}</div>
        </>
      )}
      {phase !== "running" && (
        <div className="tohe-overlay">
          <div className="tohe-panel" data-wide={phase === "ready"}>
            {phase === "ready" && (
              <>
                <h1>Võ Đài Tò He</h1>
                <p>Đọc ý đối thủ rồi đánh đúng lúc. Mỗi pha bắt bài cho một cục bột, đủ ba cục thì nút Chiêu thành tuyệt chiêu.</p>
                <Choice legend="Chế độ" name="tohe-mode" value={mode} onPick={setMode} options={(Object.keys(MODES) as Mode[]).filter((id) => id !== "duo" || hasKeyboard).map((id) => [id, MODES[id]] as const)} />
                <Picker legend={mode === "duo" ? "Bên trái" : "Bạn"} name="tohe-mine" value={mine} onPick={(id) => { setMine(id); setClimb(null); }} {...(mode === "tower" ? { tower } : {})} />
                {mode === "tower"
                  ? <p className="tohe-floor"><b>Tầng {floor + 1}/{TOWER_FLOORS}</b> gặp {rival === mine ? "bản sao của chính bạn" : fighter(rival).name}, máy mức {LEVELS[towerLevel(floor)]}. {tower[mine] >= TOWER_FLOORS && "Bạn đã lên đỉnh, có thể leo lại từ đầu."}</p>
                  : <Picker legend={mode === "duo" ? "Bên phải" : "Đối thủ"} name="tohe-foe" value={foe} onPick={setFoe} />}
                {mode !== "tower" && (
                  <div className="tohe-row">
                    {mode === "cpu" && <Choice legend="Độ khó" name="tohe-level" value={level} onPick={setLevel} options={LEVELS.map((label, index) => [index as Level, label] as const)} />}
                    <Choice legend="Sân" name="tohe-place" value={stage} onPick={setStage} options={STAGES.map((label, index) => [index as StageId, label] as const)} />
                  </div>
                )}
                <button type="button" className="tohe-action" ref={primary} onClick={start}>{mode === "training" ? "Vào tập" : "Vào đấu"}</button>
                <p className="tohe-help tohe-help-keys">{keysHelp}</p>
                <p className="tohe-help tohe-help-touch">Giữ Đỡ để chặn đòn, bấm Đỡ sát lúc trúng để gạt. Đánh trúng rồi bấm tiếp Mạnh, Chiêu để nối đòn.</p>
              </>
            )}
            {phase === "paused" && (
              <>
                <h1>Tạm nghỉ</h1>
                <dl className="tohe-reads">{readIds.map((id) => <div key={id}><dt>{READS[id]}</dt><dd>{READ_HINTS[id]}</dd></div>)}</dl>
                <button type="button" className="tohe-action" ref={primary} onClick={() => changePhase("running")}>Tiếp tục</button>
                <button type="button" className="tohe-link" onClick={() => changePhase("ready")}>Bỏ trận, chọn lại</button>
              </>
            )}
            {phase === "finished" && (
              <>
                <h1>{match.current.winner === null ? "Bất phân thắng bại" : toppled ? "Lên tới đỉnh tháp!" : card.mode === "duo" ? `${names[match.current.winner]} thắng!` : won ? "Bạn thắng!" : "Bạn thua rồi"}</h1>
                <p>Tỉ số hiệp {match.current.wins.join(" – ")}. {card.mode === "duo" ? `Số lần bắt bài: ${total} và ${readIds.reduce((sum, id) => sum + match.current.reads[1][id], 0)}.` : `Bạn bắt bài ${total} lần.`}</p>
                {total > 0 && card.mode !== "duo" && <ul className="tohe-tally">{readIds.filter((id) => done[id]).map((id) => <li key={id}>{READS[id]} <b>×{done[id]}</b></li>)}</ul>}
                {total === 0 && card.mode !== "duo" && <p className="tohe-help">Mẹo: {READS.whiff.toLocaleLowerCase("vi")} dễ nhất. Đứng ngoài tầm, chờ đối thủ đánh hụt rồi bước vào đánh Mạnh.</p>}
                {saveFailed && <p role="status">Trình duyệt chưa lưu được tiến độ trên thiết bị này.</p>}
                <button type="button" className="tohe-action" ref={primary} onClick={start}>{won && card.mode === "tower" ? toppled ? "Leo lại từ đầu" : `Lên tầng ${playedFloor + 2}` : "Đấu lại"}</button>
                <button type="button" className="tohe-link" onClick={() => changePhase("ready")}>Chọn lại đấu sĩ</button>
              </>
            )}
            {phase === "unavailable" && (<><h1>Không mở được võ đài</h1><p>Trình duyệt này không hỗ trợ Canvas 2D.</p></>)}
            <div className="tohe-links">
              <button type="button" className="tohe-link" onClick={toggleSound}>Âm thanh: {muted ? "đang tắt" : "đang bật"}</button>
              <button type="button" className="tohe-link" onClick={onBack}>Về Nhà Chơi</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
