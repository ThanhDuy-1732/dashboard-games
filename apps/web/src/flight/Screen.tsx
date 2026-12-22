import { useEffect, useRef } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { isNative } from "../platform.js";
import { Icon } from "../components/Icon.js";
import "./flight.css";

const games = {
  flight: { title: "Phiêu Lưu Đảo Đèn", path: "flightgame" },
  zephyr: { title: "Bưu Điện Trên Không", path: "zephyr" },
  spark: { title: "Võ Đài Bến Đèn", path: "spark" },
  gloam: { title: "Vịnh Câu Cá", path: "gloam" },
  glasswing: { title: "Bí Ẩn Nhà Kính", path: "glasswing" },
  wick: { title: "Hành Trình Cứu Sao", path: "wick" },
};
export type EmbeddedGame = keyof typeof games;

export function FlightScreen({ onBack, game = "flight" }: { onBack: () => void; game?: EmbeddedGame }) {
  const { title, path } = games[game];
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const pause = () => frame.current?.contentWindow?.postMessage({ type: "flight-pause" }, location.protocol.startsWith("http") ? location.origin : "*");
    const visibility = () => { if (document.hidden) pause(); };
    document.addEventListener("visibilitychange", visibility);
    const native = isNative() ? CapacitorApp.addListener("appStateChange", ({ isActive }) => { if (!isActive) pause(); }) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      void native?.then((listener) => listener.remove()).catch(() => {});
    };
  }, []);
  return (
    <section className="flight-screen" aria-label={title}>
      <header className="flight-header">
        <button type="button" onClick={onBack}><Icon name="back" /> Nhà Chơi</button>
        <h1>{title}</h1>
      </header>
      <iframe ref={frame} title={title} src={`/${path}/index.html`} allow="autoplay" />
    </section>
  );
}
