import { useEffect, useRef } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { isNative } from "../platform.js";
import { Icon } from "../components/Icon.js";
import "./flight.css";

export function FlightScreen({ onBack }: { onBack: () => void }) {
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
    <section className="flight-screen" aria-label="Phiêu Lưu Đảo Đèn">
      <header className="flight-header">
        <button type="button" onClick={onBack}><Icon name="back" /> Nhà Chơi</button>
        <h1>Phiêu Lưu Đảo Đèn</h1>
      </header>
      <iframe ref={frame} title="Phiêu Lưu Đảo Đèn" src="/flightgame/index.html" allow="autoplay" />
    </section>
  );
}
