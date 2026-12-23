import { useEffect, useRef, useState } from "react";
import { App as CapacitorApp } from "@capacitor/app";
import { isNative } from "../platform.js";
import { Icon } from "../components/Icon.js";
import { GameLoading } from "../components/GameLoading.js";
import { embeddedGames, type EmbeddedGame } from "./catalog.js";
import "./flight.css";

export function FlightScreen({ onBack, game = "flight" }: { onBack: () => void; game?: EmbeddedGame }) {
  const { title, path } = embeddedGames[game];
  const frame = useRef<HTMLIFrameElement>(null);
  const native = isNative();
  const [html, setHtml] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (native) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15_000);
    let active = true;
    // Fetch as a resource so even a previous service worker cannot replace an iframe navigation with the app shell.
    void fetch(`/${path}/index.html`, { signal: controller.signal, cache: "no-cache" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Game unavailable");
        const source = new DOMParser().parseFromString(await response.text(), "text/html");
        if (source.title !== title || !source.querySelector('canvas') || !source.querySelector('script[type="module"][src="./src/main.js"]')) {
          throw new Error("Unexpected game document");
        }
        const base = source.createElement("base");
        base.href = `/${path}/`;
        source.head.prepend(base);
        if (active) setHtml("<!doctype html>" + source.documentElement.outerHTML);
      })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [path, title, native, attempt]);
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
  const retry = () => {
    setHtml(null);
    setLoaded(false);
    setFailed(false);
    setAttempt((value) => value + 1);
  };
  return (
    <section className="flight-screen" aria-label={title}>
      <header className="flight-header">
        <button type="button" onClick={onBack}><Icon name="back" /> Nhà Chơi</button>
        <h1>{title}</h1>
      </header>
      {failed ? (
        <div className="flight-loading" role="alert">
          <p>Không tải được trò chơi. Hãy kết nối mạng và thử lại.</p>
          <button type="button" onClick={retry}>Thử lại</button>
        </div>
      ) : (
        <div className="flight-frame">
          {(native || html !== null) && <iframe key={attempt} ref={frame} title={title} src={native ? `/${path}/index.html` : undefined} srcDoc={html ?? undefined} allow="autoplay" onLoad={() => {
            const doc = frame.current?.contentDocument;
            if (doc?.URL === "about:blank") return;
            setLoaded(true);
            if (doc && (doc.title !== title || !doc.querySelector("canvas"))) setFailed(true);
          }} />}
          {!loaded && <GameLoading title={title} inline />}
        </div>
      )}
    </section>
  );
}
