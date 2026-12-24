import { useEffect, useRef, useState } from "react";
import { GameArt } from "../components/GameArt.js";
import { Chart } from "./Chart.js";
import {
  currentDirection, deliveryBlock, initialVoyage, levels, orders, peakDepth, routeBlock, routeTo, stops,
  tidalCycle, tideDepth, tidePhaseIndex, tidePhases, turnsTaken,
} from "./game.js";
import { loadMarket, saveMarket } from "./save.js";
import type { Destination, LevelId, Stop, Voyage } from "./game.js";
import "./market.css";

const levelIds: LevelId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const orderWords = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám"];
const tideNames = ["Thấp", "Đang lên", "Cao", "Rất cao"];
const firstMessages = {
  1: "Chọn một đơn ở bến để bắt đầu.",
  2: "Chọn tối đa hai đơn ở bến rồi chọn đường đi.",
  3: "Chọn tối đa hai đơn ở bến. Tính cả đường về khi nước rút.",
  4: "Chọn tối đa hai đơn. Xem mực nước trước khi chèo hoặc chờ.",
  5: "Chọn tối đa hai đơn. Chừa đủ lượt để chèo về bến.",
  6: "Chọn tối đa hai đơn. Xem hướng dòng trước khi vào rạch.",
  7: "Xếp giỏ cá lên ghe và giao ngay trước khi nước rút.",
  8: "Giao giỏ cá ngay chặng đầu, rồi canh pha Đang rút để giao bao muối.",
  9: "Giao giỏ cá ngay chặng đầu. Canh nước rút cho muối và đỉnh triều cho gốm.",
  10: "Giao giỏ cá ngay chặng đầu. Canh đúng pha triều cho muối, gốm và lá.",
};
const ebbMessages = [
  "",
  "Nước đang lên. Qua sân khi chở tối đa một đơn.",
  "Nước đạt đỉnh. Ghe chở hai đơn qua sân được.",
  "Nước đang rút. Qua sân khi chở tối đa một đơn.",
];
export function MarketScreen({ onBack }: { onBack: () => void }) {
  const levelPicker = useRef<HTMLDetailsElement>(null);
  const [saved] = useState(loadMarket);
  const [level, setLevel] = useState<LevelId>(saved.level);
  const [runs, setRuns] = useState(saved.runs);
  const [saveFailed, setSaveFailed] = useState(false);
  const { voyage, message } = runs[level] ?? { voyage: initialVoyage, message: firstMessages[level] };
  const { orders: orderIds, capacity, best, turnLimit, deadline, timedOrders = [] } = levels[level];
  const orderCount = orderWords[orderIds.length] ?? String(orderIds.length);
  const stopIds: Stop[] = ["dock", ...orderIds];
  const deliveredCount = voyage.delivered.length;
  const allDelivered = deliveredCount === orderIds.length;
  const timedTide = level >= 4;
  const needsReturn = level >= 3;
  const won = allDelivered && (!needsReturn || voyage.at === "dock");
  const tide = tideDepth(voyage, level);
  const turns = turnsTaken(voyage);
  const remaining = turnLimit === undefined ? undefined : Math.max(0, turnLimit - turns);
  const deadlineMet = deadline ? voyage.delivered.includes(deadline.order) : false;
  const missedDeadline = deadline !== undefined && !deadlineMet && turns >= deadline.beforeTurn;
  const lost = missedDeadline || (remaining === 0 && !won);
  const ended = won || lost;
  const returning = needsReturn && allDelivered && !ended;
  const nextPhase = tidalCycle[tidePhaseIndex(turns + 1, level)] ?? tidalCycle[0];
  const phaseIndex = timedTide ? tidePhaseIndex(turns, level) : deliveredCount;
  const phases = timedTide ? tidalCycle : tidePhases;
  const current = level >= 6 ? currentDirection(voyage, level) : undefined;
  const maxDepth = needsReturn ? peakDepth : orderIds.length;
  const score = timedTide ? turns : voyage.strokes;
  const scoreUnit = timedTide ? "lượt" : "chặng chèo";
  const nextLevel = levelIds.find(id => id === level + 1);
  const deliverable = voyage.cargo.find(id => id === voyage.at);
  const deliveryRestriction = deliverable && deliveryBlock(deliverable, voyage, level);
  const mustDeliver = level === 1 && Boolean(deliverable);
  const position = stops[voyage.at];
  const tideName = needsReturn ? phases[phaseIndex]?.name : won ? "Đầy" : tideNames[tide];
  const bridge = routeTo("dock", "tea", level);
  const shoal = routeTo("dock", "house", level);
  const bridgeBlocked = bridge && Boolean(routeBlock(bridge, voyage, level));
  const shoalBlocked = shoal && Boolean(routeBlock(shoal, voyage, level));
  const shoalName = tide === 0 ? "Sân cạn"
    : level === 1 || tide > 1 ? "Sân ngập"
    : tideName === "Đang rút" ? "Sân nông" : "Sân mới ngập";

  useEffect(() => {
    document.getElementById("market-title")?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    setSaveFailed(!saveMarket({ level, runs }));
  }, [level, runs]);

  function update(next: Voyage, feedback: string) {
    setRuns(current => ({ ...current, [level]: { voyage: next, message: feedback } }));
  }

  function setMessage(feedback: string) {
    update(voyage, feedback);
  }

  function travel(to: Stop) {
    if (ended || to === voyage.at) return;
    if (mustDeliver) {
      setMessage("Bạn đã tới đúng bến. Bấm Giao hàng để hoàn tất chuyến.");
      return;
    }
    if (voyage.at === "dock" && !voyage.cargo.length) {
      setMessage(firstMessages[level]);
      return;
    }
    const route = routeTo(voyage.at, to, level);
    if (!route) {
      setMessage("Hãy ghé một bến nối trực tiếp với vị trí ghe.");
      return;
    }
    const blocked = routeBlock(route, voyage, level);
    if (blocked) {
      setMessage(blocked);
      return;
    }
    const next = { ...voyage, at: to, strokes: voyage.strokes + 1 };
    if (returning) {
      const feedback = to === "dock"
        ? `Đã giao đủ ${orderCount} đơn và về bến trong ${score + 1} ${scoreUnit}.`
        : "Tiếp tục chèo về Bến xuất phát.";
      update(next, feedback);
    } else if (to !== "dock" && voyage.cargo.includes(to)) {
      update(next, deliveryBlock(to, next, level)?.message ?? "Đã tới đúng bến. Bấm Giao hàng.");
    }
    else if (to === "dock") update(next, firstMessages[level]);
    else if (voyage.cargo.length) {
      const destinations = voyage.cargo.map(id => stops[id].name).join(" và ");
      update(next, `Đang chở hàng tới ${destinations}.`);
    } else update(next, "Chèo về Bến xuất phát để lấy đơn tiếp theo.");
  }

  function takeOrder(id: Destination) {
    if (ended || voyage.at !== "dock" || voyage.delivered.includes(id)) return;
    const name = orders[id].name.toLocaleLowerCase("vi");
    if (capacity > 1 && voyage.cargo.includes(id)) {
      update({ ...voyage, cargo: voyage.cargo.filter(item => item !== id) }, `Đã dỡ ${name} xuống bến.`);
      return;
    }
    if (capacity > 1 && voyage.cargo.length === capacity) {
      setMessage("Ghe đã đủ hai đơn. Bấm lại một đơn đang chở để dỡ xuống bến.");
      return;
    }
    const cargo = level === 1 ? [id] : [...voyage.cargo, id];
    update({ ...voyage, cargo }, `Đã chất ${name} lên ghe. Chọn bến trên bản đồ để chèo.`);
  }

  function deliver() {
    if (!deliverable || ended || deliveryRestriction) return;
    const delivered = [...voyage.delivered, deliverable];
    const cargo = voyage.cargo.filter(id => id !== deliverable);
    const next = { ...voyage, delivered, cargo };
    const instruction = cargo.length ? "Chèo tiếp để giao đơn còn lại." : "Về bến để lấy thêm hàng.";
    if (delivered.length === orderIds.length) {
      const feedback = timedTide
        ? "Đã giao đủ hàng. Canh con nước và chèo về Bến xuất phát để hoàn thành."
        : needsReturn
        ? "Đã giao đủ hàng. Nước đã rút, hãy chèo về Bến xuất phát để hoàn thành."
        : `Đã giao đủ ${orderCount} đơn trong ${voyage.strokes} chặng chèo.`;
      update(next, feedback);
    } else if (timedTide) {
      const window = timedOrders.find(item => item.order === deliverable);
      const confirmation = deliverable === deadline?.order ? "Đã giao giỏ cá đúng hạn."
        : window ? `Đã giao ${orders[deliverable].name.toLocaleLowerCase("vi")} ở pha ${window.phase}.` : "Đã giao hàng.";
      update(next, `${confirmation} ${instruction}`);
    } else if (needsReturn) {
      update(next, `${ebbMessages[delivered.length]} ${instruction}`);
    } else if (level === 2) {
      const water = delivered.length === 1
        ? "Sân mới ngập, chỉ qua được với tối đa một đơn."
        : delivered.length === 2
          ? "Sân đã đủ sâu cho ghe chở hai đơn."
          : "Nước lại dâng thêm một nấc.";
      update(next, `${water} ${instruction}`);
    } else if (delivered.length === 1) {
      update(next, "Nước đã dâng. Lối qua sân đã mở! Về bến để lấy đơn tiếp theo.");
    } else {
      update(next, "Nước lại dâng thêm một nấc. Về bến để lấy đơn cuối.");
    }
  }

  function waitTurn() {
    if (!timedTide || ended) return;
    update(
      { ...voyage, waits: voyage.waits + 1 },
      `Đã chờ một lượt ở ${position.name}. Mực nước hiện tại là ${nextPhase.name.toLocaleLowerCase("vi")}.`,
    );
  }

  function restart() {
    update(initialVoyage, firstMessages[level]);
  }

  function openLevel(next: LevelId) {
    setLevel(next);
    if (levelPicker.current) levelPicker.current.open = false;
    document.getElementById("market-title")?.focus({ preventScroll: true });
  }

  return (
    <div className="market-shell">
      <header className="market-top">
        <button type="button" className="market-back" onClick={onBack}>‹ Nhà Chơi</button>
        <button type="button" className="market-reset" onClick={restart}><span aria-hidden="true">↻</span> Chơi lại</button>
      </header>
      <div className="market-title game-banner game-banner-title">
        <GameArt game="market" />
        <div>
          <h1 id="market-title" tabIndex={-1}>Chợ Nổi Cuối Ngày</h1>
          <p>Canh con nước và chèo ghe giao hàng.</p>
        </div>
      </div>
      <div className="market-layout">
        <div className="market-scene">
          <div className="market-scene-heading">
            <h2 id="market-chart-title">Bản đồ đường ghe</h2>
            <details className="market-level-picker" ref={levelPicker}>
              <summary aria-label={`Chọn màn chơi, màn hiện tại ${level}`}>Màn {level} · {levels[level].title}</summary>
              <div className="market-levels" role="group" aria-label="Chọn màn chơi">
                {levelIds.map(id => (
                  <button key={id} type="button" aria-pressed={level === id} onClick={() => openLevel(id)}>
                    <span>Màn {id}</span> {levels[id].title}
                  </button>
                ))}
              </div>
            </details>
          </div>
          <section className="market-board" aria-labelledby="market-chart-title">
            <div className="market-board-header">
              <div>
                <span className="market-caption">Mực nước</span>
                <strong>{tideName}</strong>
              </div>
              <div className="market-water" role="meter" aria-label="Mực nước" aria-valuemin={0} aria-valuemax={maxDepth} aria-valuenow={tide} aria-valuetext={tideName}>
                {Array.from({ length: maxDepth + 1 }, (_, depth) => <i key={depth} data-full={depth <= tide} />)}
              </div>
              {remaining === undefined
                ? <div className="market-distance"><strong>{score}</strong> {scoreUnit}</div>
                : <div className="market-distance market-budget" data-low={remaining <= 2}>Còn <strong>{remaining}/{turnLimit}</strong> lượt</div>}
            </div>
            <div className="market-chart">
              <Chart voyage={voyage} level={level} />
              <span className="market-landmark market-bridge" data-blocked={bridgeBlocked}>Cầu thấp</span>
              <span className="market-landmark market-shoal" data-blocked={shoalBlocked}>{shoalName}</span>
              {stopIds.map(id => {
                const { x, y, name } = stops[id];
                const route = routeTo(voyage.at, id, level);
                const current = id === voyage.at;
                const reachable = route && !routeBlock(route, voyage, level) && !ended && !mustDeliver && (voyage.at !== "dock" || voyage.cargo.length > 0);
                return (
                  <button
                    key={id}
                    className="market-stop"
                    type="button"
                    style={{ left: `${x / 7.6}%`, top: `${y / 5}%` }}
                    aria-label={current ? `${name} (vị trí ghe)` : name}
                    aria-current={current ? "location" : undefined}
                    disabled={lost}
                    data-stop={id}
                    data-urgent={id === deadline?.order && !deadlineMet}
                    data-reachable={Boolean(reachable)}
                    onClick={() => travel(id)}
                  >
                    <span className="market-pin" aria-hidden="true">{id !== "dock" && voyage.delivered.includes(id) ? "✓" : ""}</span>
                    <span className="market-stop-name">{name}</span>
                  </button>
                );
              })}
              <span className="market-boat" style={{ left: `${position.x / 7.6}%`, top: `${position.y / 5}%` }} aria-hidden="true"><GameArt game="market" /></span>
            </div>
            {current && (
              <div className="market-current">
                <span>Rạch một chiều</span>
                <strong aria-live="polite">
                  {stops[current.from].name} <span aria-hidden="true">→</span><span className="sr-only">đến</span> {stops[current.to].name}
                </strong>
              </div>
            )}
            {timedTide && (
              <div className="market-wait">
                <span>Lượt kế tiếp <strong>{nextPhase.name}</strong></span>
                <button type="button" onClick={waitTurn} disabled={ended}>Chờ một lượt</button>
              </div>
            )}
            <p className="market-mission">{level === 10
            ? `Giao cá trước khi nước rút lần đầu. Xem pha giao muối, gốm và lá trên bảng đơn. Bạn có ${turnLimit} lượt chèo hoặc chờ để giao đủ ${orderCount} đơn rồi về Bến xuất phát.`
            : level === 9
            ? `Giao cá trước khi nước rút lần đầu, giao muối khi Đang rút và giao gốm ở Đỉnh triều. Bạn có ${turnLimit} lượt để giao đủ ${orderCount} đơn rồi về Bến xuất phát.`
            : timedOrders.length > 0
            ? `Giao cá trước khi nước rút lần đầu và giao muối đúng pha Đang rút. Bạn có ${turnLimit} lượt để giao đủ ${orderCount} đơn rồi về Bến xuất phát.`
            : deadline
            ? `Giao giỏ cá trước khi nước rút lần đầu. Bạn có ${turnLimit} lượt chèo hoặc chờ để giao đủ ${orderCount} đơn rồi về Bến xuất phát.`
            : turnLimit !== undefined
            ? `Giao ${orderCount} đơn và về Bến xuất phát trong ${turnLimit} lượt. Mỗi chặng chèo hoặc lần chờ tốn một lượt và làm nước đổi.`
            : timedTide
            ? "Giao bốn đơn rồi về Bến xuất phát. Mực nước đổi sau mỗi chặng chèo hoặc lượt chờ."
            : needsReturn
            ? "Giao bốn đơn rồi về Bến xuất phát. Mực nước đổi sau mỗi đơn đã giao."
            : `Giao đủ ${orderCount} đơn khi nước lên. Mỗi chuyến giao làm nước dâng một nấc.`}</p>
            <div className="market-legend">
              <span><i /> Đường ghe</span>
              <span><i /> Lối bị chặn</span>
              <span>Khi nước lên, cầu chỉ cho ghe trống hoặc hàng thấp qua.</span>
              {level === 2 && <span>Sân mới ngập cho ghe chở tối đa một đơn. Từ nấc 2, ghe chở hai đơn qua được.</span>}
              {needsReturn && <span>Ghe chở hai đơn chỉ qua sân ở đỉnh triều. Khi nước thấp, sân cạn.</span>}
              {current && <span>Rạch hướng về Bến Bánh khi nước lên và ở đỉnh triều, rồi đảo chiều khi nước rút.</span>}
            </div>
            {needsReturn && (
              <div className="market-tide-plan">
                <h2>{timedTide ? "Chu kỳ thủy triều" : "Thủy triều theo số đơn đã giao"}</h2>
                <ol data-cycle={timedTide}>
                  {phases.map((phase, index) => (
                    <li key={phase.name} aria-current={index === phaseIndex ? "step" : undefined}>
                      {!timedTide && <strong>{index} đơn</strong>}
                      <span>{phase.name}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        </div>

        <aside className="market-side" aria-label="Giao hàng">
          <section className="market-manifest" aria-labelledby="market-manifest-title">
            <div className="market-manifest-header">
              <h2 id="market-manifest-title">Đơn giao hàng</h2>
              <strong>{deliveredCount}/{orderIds.length}</strong>
            </div>
            {deadline && (
              <div className="market-deadline" data-met={deadlineMet}>
                <strong>{deadlineMet ? "Đã giao giỏ cá đúng hạn" : "Giỏ cá giao trước khi nước rút"}</strong>
                {!deadlineMet && <span>Giao ở Bến Cá trước lượt {deadline.beforeTurn}.</span>}
              </div>
            )}
            {timedOrders.map(({ order, phase }) => {
              const name = orders[order].name;
              const delivered = voyage.delivered.includes(order);
              return (
                <div key={order} className="market-deadline" data-window="true" data-met={delivered}>
                  <strong>{delivered ? `Đã giao ${name.toLocaleLowerCase("vi")} đúng pha` : `${name} chỉ giao ở pha ${phase}`}</strong>
                  {!delivered && <span>Giao ở {stops[order].name}. Có thể chờ tại bến.</span>}
                </div>
              );
            })}
            <div className="market-orders">
              {orderIds.map(id => {
                const order = orders[id];
                const done = voyage.delivered.includes(id);
                const loaded = voyage.cargo.includes(id);
                return (
                  <button
                    type="button"
                    className="market-order"
                    key={id}
                    disabled={ended || done || voyage.at !== "dock"}
                    aria-pressed={loaded}
                    aria-label={done ? `${order.name}, đã giao` : `Chọn ${order.name.toLocaleLowerCase("vi")}`}
                    onClick={() => takeOrder(id)}
                  >
                    <span className="market-cargo-icon" aria-hidden="true">{order.icon}</span>
                    <span><strong>{order.name}</strong><small>{stops[id].name}{order.tall ? " · Hàng cao" : ""}</small></span>
                    <span className="market-order-mark" aria-hidden="true">{done ? "Đã giao" : loaded ? "Trên ghe" : "Chờ xếp"}</span>
                  </button>
                );
              })}
            </div>
          </section>
          <div className="market-voyage">
            {capacity > 1 && (
              <div className="market-capacity">
                <span>Hàng trên ghe</span>
                <strong>{voyage.cargo.length}/{capacity} đơn</strong>
              </div>
            )}
            <div className="market-feedback" data-won={won} data-returning={returning} data-lost={lost}>
              {won && <h3>Hoàn thành buổi chợ!</h3>}
              {lost && <h3>{missedDeadline ? "Trễ hạn giao cá" : "Hết lượt"}</h3>}
              {returning && <h3>Quay về Bến xuất phát</h3>}
              <p role="status">{missedDeadline
                ? "Nước đã bắt đầu rút. Ván sau, hãy ghé Bến Cá ngay chặng đầu."
                : lost
                ? allDelivered ? "Đã giao đủ hàng, nhưng ghe vẫn chưa về Bến xuất phát." : "Đã hết lượt trước khi giao đủ hàng và về bến."
                : message}</p>
              {saveFailed && <p>Trình duyệt chưa lưu được ván này trên thiết bị.</p>}
              {won && score === best && <p>{timedTide ? "Bạn đã hoàn thành với số lượt ít nhất." : "Bạn đã đi tuyến ngắn nhất."}</p>}
              {won && score !== best && <p>{timedTide ? `Bạn có thể hoàn thành trong ${best} lượt.` : `Tuyến ngắn nhất chỉ cần ${best} chặng chèo.`}</p>}
            </div>
            {deliverable && !ended && (
              <>
                {deliveryRestriction && <p className="market-delivery-note" id="market-delivery-note">Chờ pha {deliveryRestriction.phase} để giao hàng.</p>}
                <button
                  type="button"
                  className="market-action"
                  disabled={Boolean(deliveryRestriction)}
                  aria-describedby={deliveryRestriction ? "market-delivery-note" : undefined}
                  onClick={deliver}
                >Giao hàng</button>
              </>
            )}
            {won && nextLevel && <button type="button" className="market-action" onClick={() => openLevel(nextLevel)}>Chơi màn {nextLevel}</button>}
            {ended && <button type="button" className="market-action" data-secondary={won && Boolean(nextLevel)} onClick={restart}>Chơi lại màn này</button>}
          </div>
        </aside>
      </div>
    </div>
  );
}
