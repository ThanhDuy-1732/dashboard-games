import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "../components/Icon.js";
import { puzzleGames, type PuzzleGameId } from "./catalog.js";
import { achievements, completedLevels, dailyDate, dailyLevel, readRewards, recordReward, totalStars, type Stars } from "./rewards.js";
import shadow from "./games/shadow.html?raw";
import fold from "./games/fold.html?raw";
import tape from "./games/tape.html?raw";
import "./puzzles.css";

const documents = { shadow, fold, tape };
export function PuzzleScreen({ game, onBack }: { game: PuzzleGameId; onBack: () => void }) {
  const { title, levels } = puzzleGames[game];
  const [progress, setProgress] = useState(() => readRewards(game));
  const completed = completedLevels(progress);
  const [campaignLevel, setCampaignLevel] = useState(() => Math.min(completed + 1, levels.length));
  const [today, setToday] = useState(dailyDate);
  const [challengeDay, setChallengeDay] = useState<string>();
  const level = challengeDay ? dailyLevel(game, challengeDay) : campaignLevel;
  const [won, setWon] = useState<Stars>();
  const badges = achievements(progress);
  const [saveFailed, setSaveFailed] = useState(false);
  const [height, setHeight] = useState(740);
  const frame = useRef<HTMLIFrameElement>(null);
  const controls = useRef<HTMLElement>(null);
  // Khung cao bằng nội dung nên game bên trong không tự biết điện thoại đang xoay ngang.
  const sendCompact = () => frame.current?.contentWindow?.postMessage(
    { type: "nha-choi-compact", compact: window.matchMedia?.("(max-height: 500px) and (orientation: landscape)").matches ?? false }, "*");

  useEffect(() => {
    window.addEventListener("resize", sendCompact);
    return () => window.removeEventListener("resize", sendCompact);
  }, []);

  useLayoutEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.origin !== "null") return;
      const data: unknown = event.data;
      if (!data || typeof data !== "object" || !("type" in data)) return;
      if (data.type === "nha-choi-size" && "height" in data && typeof data.height === "number" && data.height >= 100 && data.height <= 2400) {
        setHeight(Math.ceil(data.height));
      }
      if (data.type === "nha-choi-reveal" && "top" in data && "bottom" in data && Number.isFinite(data.top) && Number.isFinite(data.bottom)) {
        const offset = frame.current!.getBoundingClientRect().top;
        const above = offset + Number(data.top) - 8;
        const below = offset + Number(data.bottom) + 8 - window.innerHeight;
        if (above < 0) window.scrollBy(0, above);
        else if (below > 0) window.scrollBy(0, below);
      }
      if (data.type === "nha-choi-retry") setWon(undefined);
      if (data.type === "nha-choi-win" && "game" in data && data.game === game &&
          "stars" in data && (data.stars === 1 || data.stars === 2 || data.stars === 3)) {
        setWon(data.stars);
        const result = recordReward(game, progress, { level, stars: data.stars, day: challengeDay });
        setProgress(result.progress);
        setSaveFailed(!result.saved);
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [progress, game, level, challengeDay]);

  useLayoutEffect(() => {
    controls.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const refresh = () => setToday(dailyDate());
    const timer = window.setInterval(refresh, 1000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  function focusControls() {
    controls.current?.scrollIntoView({ block: "start" });
    controls.current?.focus({ preventScroll: true });
  }

  function chooseLevel(next: number) {
    if (!challengeDay && next === campaignLevel) return;
    setWon(undefined);
    setChallengeDay(undefined);
    setCampaignLevel(next);
    focusControls();
  }

  function openDaily() {
    const day = dailyDate();
    setToday(day);
    if (challengeDay === day) return;
    setWon(undefined);
    setChallengeDay(day);
    focusControls();
  }

  return (
    <section className="puzzle-shell" aria-label={title}>
      <header className="puzzle-toolbar" ref={controls} tabIndex={-1}>
        <button className="button secondary puzzle-back" onClick={onBack}>
          <Icon name="back" /> Khám phá
        </button>
        <p className="puzzle-progress">{completed}/{levels.length} màn đã hoàn thành</p>
        <p className="puzzle-total-stars">★ {totalStars(progress)}/{levels.length * 3} sao</p>
        <section className="puzzle-daily" aria-label="Thử thách hằng ngày">
          <div>
            <strong>Thử thách hằng ngày</strong>
            <p>{today.split("-").reverse().join("/")} · {levels[dailyLevel(game, today) - 1]}</p>
            <p>{progress.daily[today] ? `Kỷ lục hôm nay: ${progress.daily[today]}/3 sao` : "Chưa hoàn thành hôm nay"}</p>
          </div>
          <button type="button" className="button secondary" onClick={openDaily}>
            {challengeDay === today ? "Đang chơi thử thách" : "Chơi thử thách"}
          </button>
        </section>
        <details className="puzzle-achievements">
          <summary>Thành tích ({badges.filter(badge => badge.unlocked).length}/{badges.length})</summary>
          <ul>{badges.map(badge => <li key={badge.id}>
            <strong>{badge.unlocked ? "✓ " : "○ "}{badge.title}</strong>
            <span>{badge.description} {badge.unlocked ? "Đã mở khóa" : "Chưa mở khóa"}</span>
          </li>)}</ul>
        </details>
        <nav className="puzzle-levels" aria-label="Chọn màn">
          {levels.map((name, index) => (
            <button
              key={name}
              type="button"
              aria-current={!challengeDay && index + 1 === level ? "step" : undefined}
              aria-label={`Màn ${index + 1}: ${name}${index < completed ? `, đã hoàn thành, ${progress.stars[index]} sao` : index > completed ? ", đang khóa" : ""}`}
              disabled={index > completed}
              onClick={() => chooseLevel(index + 1)}
            >
              {index + 1}{index < completed && <span className="puzzle-level-stars" aria-hidden="true">{"★".repeat(progress.stars[index]!)}</span>}
            </button>
          ))}
        </nav>
        <p className="puzzle-level-title">{challengeDay ? `Thử thách ${challengeDay.split("-").reverse().join("/")}` : `Màn ${level}`} · {levels[level - 1]}</p>
        {challengeDay && <button className="button secondary puzzle-campaign-back" onClick={() => chooseLevel(campaignLevel)}>Về hành trình</button>}
      </header>
      <iframe
        key={`${challengeDay ?? "campaign"}:${level}`}
        ref={frame}
        className="puzzle-frame"
        title={`${title}, màn ${level}`}
        sandbox="allow-scripts"
        srcDoc={documents[game].replace("__LEVEL__", String(level))}
        style={{ height }}
        onLoad={() => {
          sendCompact();
          if (game === "tape" && document.activeElement === controls.current) frame.current?.focus({ preventScroll: true });
        }}
      />
      {won && (
        <footer className="puzzle-result">
          <p role="status">{challengeDay ? "Đã hoàn thành thử thách hằng ngày!" : completed === levels.length ? `Bạn đã hoàn thành cả ${levels.length} màn!` : `Đã hoàn thành màn ${level}.`}</p>
          <p className="puzzle-earned-stars"><span aria-hidden="true">{"★".repeat(won)}{"☆".repeat(3 - won)}</span> <span>{won}/3 sao</span></p>
          {!challengeDay && level < levels.length && (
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
