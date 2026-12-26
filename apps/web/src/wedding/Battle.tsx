import { useState } from "react";
import { CARDS, CATS, LATE_TURN, STOPS, cardText } from "./data.js";
import { aimOf, needsCat } from "./game.js";
import type { Run } from "./game.js";
import { CardArt, CatArt, EyeArt, PalanquinArt } from "./art.js";
import { forecast } from "./text.js";
import type { WeddingSave } from "./save.js";

export function hintFor(run: Run, seen: WeddingSave["seen"]): "mouse" | "gift" | null {
  const aimed = run.battle!.hand.filter(({ uid }) => aimOf(run.battle!, uid) !== null);
  if (!seen.mouse && aimed.some(({ id }) => !CARDS[id].gift)) return "mouse";
  if (!seen.gift && aimed.some(({ id }) => CARDS[id].gift)) return "gift";
  return null;
}
const hints = {
  mouse: "Mèo đang rình lá này. Đánh lá để cứu, hoặc để lại và mất tim.",
  gift: "Mèo rình lễ vật. Để lại thì mèo ăn no và bớt hung hăng, nhưng bạn mất lá này.",
};

export function Battle({ run, seen, news, onPlay, onEnd }: {
  run: Run;
  seen: WeddingSave["seen"];
  /** Kể lại việc vừa xảy ra. */
  news: string;
  onPlay: (uid: number, cat?: number) => void;
  onEnd: () => void;
}) {
  const fight = run.battle!;
  const [picked, setPicked] = useState<number | null>(null);
  // Lá đang chọn bỏ chọn khi sang lượt; không dựng lại cả màn vì vùng role="status" phải là một để máy đọc kịp đọc.
  const [turn, setTurn] = useState(fight.turn);
  if (turn !== fight.turn) { setTurn(fight.turn); setPicked(null); }
  const card = fight.hand.find(({ uid }) => uid === picked);
  const hint = hintFor(run, seen);
  const hinted = hint && fight.hand.find(({ uid, id }) => aimOf(fight, uid) !== null && Boolean(CARDS[id].gift) === (hint === "gift"))?.uid;
  const alive = fight.cats.flatMap(({ fury }, index) => (fury > 0 ? [index] : []));
  const next = forecast(run);
  const late = fight.turn >= LATE_TURN;
  const hunter = card ? aimOf(fight, card.uid) : null;
  const poor = card ? CARDS[card.id].cost > fight.energy : false;

  return (
    <div className="wedding-battle">
      <ul className="wedding-cats" aria-label="Mèo chặn đường">
        {fight.cats.map((cat, index) => {
          const { name } = CATS[cat.id];
          const gone = cat.fury <= 0;
          const targets = cat.aims.map((uid) => CARDS[fight.hand.find((item) => item.uid === uid)!.id].name);
          return (
            <li key={index} className="wedding-cat" data-gone={gone}>
              <CatArt id={cat.id} gone={gone} />
              <strong>{name}</strong>
              {gone ? <span>Đã bỏ đi</span> : (
                <>
                  <span className="wedding-fury" role="meter" aria-label={`Hung hăng của ${name}`} aria-valuemin={0} aria-valuemax={cat.max} aria-valuenow={cat.fury}>
                    <i style={{ width: `${(cat.fury / cat.max) * 100}%` }} /><b>{cat.fury}</b>
                  </span>
                  <span>{targets.length ? `Rình ${targets.join(", ")}` : cat.scratches ? "Sắp cào kiệu" : "Không rình được gì"}</span>
                </>
              )}
            </li>
          );
        })}
      </ul>

      <div className="wedding-middle">
        <PalanquinArt />
        <dl className="wedding-stats">
          <div><dt>Tim</dt><dd><span className="wedding-hearts" role="img" aria-label={`${run.hearts} tim`}>{"♥".repeat(run.hearts)}</span></dd></div>
          <div><dt>Sức</dt><dd>{fight.energy}</dd></div>
          {fight.shield > 0 && <div><dt>Che</dt><dd>{fight.shield}</dd></div>}
          <div data-late={late}><dt>Lượt</dt><dd>{fight.turn}</dd></div>
          <div><dt>Chặng</dt><dd>{run.stop + 1}/{STOPS.length}</dd></div>
        </dl>
        <p className="wedding-news" role="status">{news || (fight.turn === 1 ? "Mèo chặn đường. Chọn một lá để xem." : "")}</p>
      </div>

      <ul className="wedding-hand" aria-label="Bài trên tay">
        {fight.hand.map(({ uid, id }) => {
          const { name, cost, gift } = CARDS[id];
          const cat = aimOf(fight, uid);
          return (
            <li key={uid}>
              <button
                type="button"
                className="wedding-card"
                data-aimed={cat !== null}
                data-gift={Boolean(gift)}
                data-poor={cost > fight.energy}
                aria-pressed={picked === uid}
                onClick={() => setPicked(picked === uid ? null : uid)}
              >
                <span className="sr-only">{name}, {cost} sức{cat !== null && `, đang bị ${CATS[fight.cats[cat]!.id].name} rình`}</span>
                {cat !== null && <span className="wedding-aim" aria-hidden="true"><EyeArt />{CATS[fight.cats[cat]!.id].name.replace("Mèo ", "")}</span>}
                <span className="wedding-picture" aria-hidden="true"><b className="wedding-cost">{cost}</b><CardArt id={id} /></span>
                <strong aria-hidden="true">{name}</strong>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="wedding-dock">
        <div className="wedding-detail">
          {card ? (
            <>
              <p>
                <strong>{CARDS[card.id].name}</strong> {cardText(card.id)}
                {hunter !== null && (CARDS[card.id].gift ? " Để lại thì mèo ăn mất." : " Để lại thì bị vồ.")}
              </p>
              {poor ? <p className="wedding-short">Không đủ sức để đánh.</p> : (
                <div className="wedding-plays">
                  {needsCat(card.id) && alive.length > 1
                    ? alive.map((index) => <button key={index} type="button" onClick={() => onPlay(card.uid, index)}>Đánh vào {CATS[fight.cats[index]!.id].name}</button>)
                    : <button type="button" onClick={() => onPlay(card.uid)}>Đánh</button>}
                </div>
              )}
            </>
          ) : hint ? (
            <p><strong>{CARDS[fight.hand.find(({ uid }) => uid === hinted)!.id].name}:</strong> {hints[hint]}</p>
          ) : <p>Chạm một lá để xem và đánh.</p>}
        </div>
        <div className="wedding-end">
          <p data-hurt={next.hurt}><span className="wedding-soft">Nếu hết lượt: </span>{next.text}</p>
          <button type="button" className="wedding-main-button" onClick={onEnd}>Hết lượt</button>
        </div>
      </div>
    </div>
  );
}
