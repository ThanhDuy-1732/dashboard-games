import { useEffect, useRef, useState } from "react";
import { Dialog } from "../components/Dialog.js";
import { cryptoRandom } from "../random.js";
import { Battle, hintFor } from "./Battle.js";
import { CARDS, CARD_IDS, DAYS, STOPS, cardText } from "./data.js";
import type { CardId } from "./data.js";
import { endTurn, newRun, pickReward, playCard } from "./game.js";
import type { Day, Run, Step } from "./game.js";
import { CardArt, CatArt, PalanquinArt } from "./art.js";
import { loadWedding, readMuted, recordWin, saveMuted, saveWedding } from "./save.js";
import { createWeddingSound } from "./sound.js";
import type { WeddingSound } from "./sound.js";
import { tell } from "./text.js";
import "./wedding.css";

/** Bấm trong khoảng này sau khi đổi màn hay hết lượt là nhịp hai của bấm đúp, rơi vào nút mới hiện ra. */
const DOUBLE_TAP_MS = 400;
const days = [0, 1, 2] as const;
const dayNotes = ["Mèo thong thả, kiệu có 5 tim.", "Mèo hung hăng hơn một chút.", "Mèo hung hăng nhất, kiệu chỉ có 4 tim."];

export function WeddingScreen({ onBack }: { onBack: () => void }) {
  const [save, setSave] = useState(loadWedding);
  /** Chuyến đang mở trên màn hình; null là màn chọn ngày. */
  const [run, setRun] = useState<Run | null>(null);
  const [day, setDay] = useState<Day>(save.run?.day ?? save.dayUnlocked);
  const [news, setNews] = useState("");
  const [asking, setAsking] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [muted, setMuted] = useState(readMuted);
  const sound = useRef<WeddingSound | null>(null);
  const latest = useRef(run);
  const changedAt = useRef(-Infinity);
  const stage = useRef<HTMLElement>(null);

  useEffect(() => () => { sound.current?.dispose(); sound.current = null; }, []);
  useEffect(() => { setSaveFailed(!saveWedding(save)); }, [save]);

  // Nút vừa bấm có thể biến mất. Đưa bàn phím tới chỗ tiếp theo thay vì rơi về đầu trang.
  const phase = run?.phase ?? "menu";
  useEffect(() => {
    if (document.activeElement && document.activeElement !== document.body) return;
    stage.current?.querySelector<HTMLElement>(phase === "battle" ? ".wedding-card, .wedding-main-button" : "h1")?.focus({ preventScroll: true });
  }, [run, phase]);

  function show(next: Run) {
    if (next.phase !== latest.current?.phase || next.turns !== latest.current.turns) changedAt.current = performance.now();
    latest.current = next;
    setRun(next);
    const over = next.phase === "won" || next.phase === "lost";
    setSave((current) => {
      const kept = { ...current, run: over ? null : next };
      return next.phase === "won" ? recordWin(kept, next) : kept;
    });
  }
  /** `from` là chuyến lúc nút được vẽ: bấm vào nút đã cũ thì bỏ qua. */
  function apply(from: Run, step: Step | null) {
    if (!step || from !== latest.current) return;
    sound.current ??= createWeddingSound(muted);
    sound.current?.play(step);
    setNews(tell(from, step.events));
    show(step.run);
  }
  function endNow(from: Run) {
    const hint = hintFor(from, save.seen);
    apply(from, endTurn(from));
    if (hint) setSave((current) => ({ ...current, seen: { ...current.seen, [hint]: true } }));
  }
  function choose(from: Run, id: CardId | null) {
    const next = pickReward(from, id);
    if (!next || from !== latest.current) return;
    setNews(id ? `${CARDS[id].name} nhập đoàn.` : "");
    show(next);
  }
  function toggleSound() {
    setMuted(!muted);
    saveMuted(!muted);
    sound.current?.setMuted(!muted);
  }
  function start() {
    setAsking(false);
    setNews("");
    show(newRun(cryptoRandom.int(1, 2 ** 31), day, save.wins));
  }
  function toMenu() {
    changedAt.current = performance.now();
    latest.current = null;
    setRun(null);
  }
  const unlocked = run?.phase === "won" ? CARD_IDS.filter((id) => CARDS[id].unlock === save.wins).map((id) => CARDS[id].name) : [];

  return (
    <section
      className="wedding-stage" ref={stage} aria-label="Đám Cưới Chuột"
      data-phase={phase} data-stop={run ? run.stop + 1 : undefined} data-turn={run?.battle?.turn}
      onClickCapture={(event) => { if (performance.now() - changedAt.current < DOUBLE_TAP_MS) { event.preventDefault(); event.stopPropagation(); } }}
    >
      <header className="wedding-top">
        <button type="button" onClick={onBack}><span aria-hidden="true">‹ </span>Về Nhà Chơi</button>
        {saveFailed && <span className="wedding-short">Không lưu được trên thiết bị này.</span>}
        <button type="button" onClick={toggleSound}>Âm thanh: {muted ? "đang tắt" : "đang bật"}</button>
      </header>

      {!run && (
        <div className="wedding-panel">
          <div className="wedding-scene"><CatArt id="muop" /><PalanquinArt /><CatArt id="mun" /></div>
          <h1 tabIndex={-1}>Đám Cưới Chuột</h1>
          <p>Đưa kiệu hoa qua bảy chặng có mèo chặn đường. Đánh lá đang bị rình để cứu, hoặc cống lễ cho mèo no.</p>
          <fieldset className="wedding-days">
            <legend>Chọn ngày rước dâu</legend>
            {days.map((id) => (
              <label key={id} data-locked={id > save.dayUnlocked}>
                <input type="radio" name="wedding-day" checked={day === id} disabled={id > save.dayUnlocked} onChange={() => setDay(id)} />
                <span><strong>{DAYS[id]!.name}</strong>{id > save.dayUnlocked ? `Thắng ${DAYS[id - 1]!.name} để mở.` : dayNotes[id]}</span>
              </label>
            ))}
          </fieldset>
          <div className="wedding-actions">
            {save.run && <button type="button" className="wedding-main-button" onClick={() => { setNews(""); show(save.run!); }}>Đi tiếp chuyến dở</button>}
            <button type="button" className={save.run ? undefined : "wedding-main-button"} onClick={() => (save.run ? setAsking(true) : start())}>Lên đường</button>
          </div>
          <p className="wedding-soft">
            {save.run && `Chuyến dở: ${DAYS[save.run.day]!.name}, chặng ${save.run.stop + 1}/${STOPS.length}. `}
            {save.wins > 0 && `Đã rước dâu thành công ${save.wins} lần.`}
          </p>
        </div>
      )}

      {run?.phase === "battle" && (
        <Battle key={run.stop} run={run} seen={save.seen} news={news} onPlay={(uid, cat) => apply(run, playCard(run, uid, cat))} onEnd={() => endNow(run)} />
      )}

      {run?.phase === "reward" && (
        <div className="wedding-panel">
          <h1 tabIndex={-1}>Qua chặng {run.stop + 1}!</h1>
          <p role="status">{news} Kiệu còn {run.hearts} tim. Chọn một lá nhập đoàn.</p>
          <ul className="wedding-offers">
            {run.offers.map((id) => (
              <li key={id}>
                <button type="button" data-gift={Boolean(CARDS[id].gift)} onClick={() => choose(run, id)}>
                  <CardArt id={id} />
                  <span><strong>{CARDS[id].name}</strong><b>{CARDS[id].cost} sức{CARDS[id].gift ? " · lễ vật" : ""}</b>{cardText(id)}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => choose(run, null)}>Bỏ qua</button>
          <details>
            <summary>Xem bộ bài ({run.deck.length} lá)</summary>
            <ul className="wedding-deck">
              {CARD_IDS.filter((id) => run.deck.some((card) => card.id === id)).map((id) => (
                <li key={id}><strong>{CARDS[id].name} ×{run.deck.filter((card) => card.id === id).length}</strong> {cardText(id)}</li>
              ))}
            </ul>
          </details>
        </div>
      )}

      {(run?.phase === "won" || run?.phase === "lost") && (
        <div className="wedding-panel">
          <div className="wedding-scene">{run.phase === "won" ? <><CardArt id="codau" /><PalanquinArt /></> : <><CatArt id="gia" /><PalanquinArt /></>}</div>
          <h1 tabIndex={-1}>{run.phase === "won" ? "Rước dâu thành công!" : "Kiệu hết tim"}</h1>
          <p role="status">
            {run.phase === "won"
              ? `Qua đủ ${STOPS.length} chặng trong ${run.turns} lượt, còn ${run.hearts} tim.`
              : `${news} Đoàn dừng ở chặng ${run.stop + 1}/${STOPS.length} sau ${run.turns} lượt.`}
          </p>
          {unlocked.length > 0 && <p><strong>Mở lá mới:</strong> {unlocked.join(", ")}.</p>}
          <div className="wedding-actions">
            <button type="button" className="wedding-main-button" onClick={toMenu}>Chuyến mới</button>
            <button type="button" onClick={onBack}>Về Nhà Chơi</button>
          </div>
        </div>
      )}

      {asking && (
        <Dialog title="Bỏ chuyến dở?" onClose={() => setAsking(false)}>
          <h2>Bỏ chuyến dở?</h2>
          <p>Chuyến đang đi sẽ mất và không lấy lại được.</p>
          <div className="wedding-actions">
            <button type="button" className="wedding-main-button" onClick={() => setAsking(false)}>Giữ lại</button>
            <button type="button" onClick={start}>Bỏ, đi chuyến mới</button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
