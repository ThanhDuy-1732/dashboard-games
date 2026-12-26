import { CARDS, CATS } from "./data.js";
import { endTurn } from "./game.js";
import type { GameEvent, Run } from "./game.js";

/** Kể lại các việc vừa xảy ra; `before` là chuyến trước khi xảy ra, để còn tra được tên lá. */
export function tell(before: Run, events: GameEvent[]): string {
  const { cats } = before.battle!;
  const cat = (index: number) => CATS[cats[index]!.id].name;
  const card = (uid: number) => CARDS[before.battle!.hand.find((item) => item.uid === uid)!.id].name;
  const lost = events.reduce((sum, event) => sum + (event.kind === "hurt" ? event.n : 0), 0);
  const lines = lost ? [`Mất ${lost} tim.`] : [];
  cats.forEach((_, index) => {
    const own = events.filter((event) => "cat" in event && event.cat === index);
    const cards = (kind: "snatch" | "eat") => own.flatMap((event) => (event.kind === kind ? [card(event.uid)] : [])).join(", ");
    const scared = own.reduce((sum, event) => sum + (event.kind === "scare" ? event.n : 0), 0);
    if (cards("snatch")) lines.push(`${cat(index)} vồ ${cards("snatch")}.`);
    if (cards("eat")) lines.push(`${cat(index)} ăn ${cards("eat")}.`);
    if (own.some(({ kind }) => kind === "scratch")) lines.push(`${cat(index)} cào kiệu.`);
    if (own.some(({ kind }) => kind === "leave")) lines.push(`${cat(index)} bỏ đi.`);
    else if (scared) lines.push(`${cat(index)} bớt ${scared} hung hăng.`);
  });
  if (events.some(({ kind }) => kind === "late")) lines.push("Lỡ giờ lành.");
  return lines.join(" ");
}

/** Điều sẽ xảy ra nếu bấm Hết lượt ngay bây giờ. */
export function forecast(run: Run): { text: string; hurt: boolean } {
  const { run: after, events } = endTurn(run)!;
  const text = tell(run, events);
  if (after.phase === "lost") return { text: `${text} Kiệu sẽ hết tim!`, hurt: true };
  return { text: text || "Lượt này an toàn.", hurt: events.some(({ kind }) => kind === "hurt") };
}
