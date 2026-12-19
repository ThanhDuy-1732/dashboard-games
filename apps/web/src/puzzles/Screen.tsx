import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "../components/Icon.js";
import { puzzleGames, type PuzzleGameId } from "./catalog.js";
import shadow from "./games/shadow.html?raw";
import fold from "./games/fold.html?raw";
import tape from "./games/tape.html?raw";
import "./puzzles.css";

const documents = { shadow, fold, tape };
const progressKey = (game: PuzzleGameId) => `nha-choi:puzzle-progress:v1:${game}`;

function readProgress(game: PuzzleGameId) {
  const total = puzzleGames[game].levels.length;
  try {
    const completed = Number(localStorage.getItem(progressKey(game)));
    if (Number.isInteger(completed) && completed >= 0 && completed <= total) return completed;
  } catch {
    // The game is still playable when the browser disables local storage.
  }
  return 0;
}

export function PuzzleScreen({ game, onBack }: { game: PuzzleGameId; onBack: () => void }) {
  const { title, levels } = puzzleGames[game];
  const [completed, setCompleted] = useState(() => readProgress(game));
  const [level, setLevel] = useState(() => Math.min(completed + 1, levels.length));
  const [won, setWon] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [height, setHeight] = useState(740);
  const frame = useRef<HTMLIFrameElement>(null);
  const controls = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.origin !== "null") return;
      const data: unknown = event.data;
      if (!data || typeof data !== "object" || !("type" in data)) return;
      if (data.type === "nha-choi-size" && "height" in data && typeof data.height === "number" && data.height >= 100 && data.height <= 2400) {
        setHeight(Math.ceil(data.height));
      }
      if (data.type === "nha-choi-retry") setWon(false);
      if (data.type === "nha-choi-win" && "game" in data && data.game === game) {
        setWon(true);
        const best = Math.max(completed, level, readProgress(game));
        setCompleted(best);
        try {
          localStorage.setItem(progressKey(game), String(best));
          setSaveFailed(false);
        } catch {
          setSaveFailed(true);
        }
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [completed, game, level]);

  useLayoutEffect(() => {
    controls.current?.focus({ preventScroll: true });
  }, []);

  function chooseLevel(next: number) {
    if (next === level) return;
    setWon(false);
    setLevel(next);
    controls.current?.scrollIntoView({ block: "start" });
    controls.current?.focus({ preventScroll: true });
  }

  return (
    <section className="puzzle-shell" aria-label={title}>
      <header className="puzzle-toolbar" ref={controls} tabIndex={-1}>
        <button className="button secondary puzzle-back" onClick={onBack}>
          <Icon name="back" /> Khám phá
        </button>
        <p className="puzzle-progress">{completed}/{levels.length} màn đã hoàn thành</p>
        <nav className="puzzle-levels" aria-label="Chọn màn">
          {levels.map((name, index) => (
            <button
              key={name}
              type="button"
              aria-current={index + 1 === level ? "step" : undefined}
              aria-label={`Màn ${index + 1}: ${name}${index < completed ? ", đã hoàn thành" : index > completed ? ", đang khóa" : ""}`}
              disabled={index > completed}
              onClick={() => chooseLevel(index + 1)}
            >
              {index + 1}{index < completed && <span aria-hidden="true"> ✓</span>}
            </button>
          ))}
        </nav>
        <p className="puzzle-level-title">Màn {level} · {levels[level - 1]}</p>
      </header>
      <iframe
        key={level}
        ref={frame}
        className="puzzle-frame"
        title={`${title}, màn ${level}`}
        sandbox="allow-scripts"
        srcDoc={documents[game].replace("__LEVEL__", String(level))}
        style={{ height }}
        onLoad={() => {
          if (game === "tape" && document.activeElement === controls.current) frame.current?.focus({ preventScroll: true });
        }}
      />
      {won && (
        <footer className="puzzle-result">
          <p role="status">{completed === levels.length ? `Bạn đã hoàn thành cả ${levels.length} màn!` : `Đã hoàn thành màn ${level}.`}</p>
          {level < levels.length && (
            <button className="button primary" onClick={() => chooseLevel(level + 1)}>
              Màn tiếp theo <Icon name="arrow" />
            </button>
          )}
        </footer>
      )}
      {saveFailed && <p className="puzzle-save-error" role="status">Trình duyệt chưa lưu được tiến độ trên thiết bị này.</p>}
    </section>
  );
}
