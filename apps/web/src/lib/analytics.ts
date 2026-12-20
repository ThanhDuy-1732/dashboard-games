import { useEffect, useRef } from "react";
import { isNative } from "../platform.js";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

type GameName = "monopoly" | "caro";

export function initGA() {
  const id = import.meta.env.VITE_GA_ID;
  if (!import.meta.env.PROD || !id || isNative() || window.gtag) return;
  const dataLayer = (window.dataLayer ??= []);
  window.gtag = function () {
    // gtag.js only understands the Arguments object, not a plain array.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  // Must come before "js": the Google tag configures itself on "js" and ignores
  // our later config, so it would send its own page_view with the raw URL (room code).
  window.gtag("set", {
    send_page_view: false,
    page_location: location.origin + location.pathname,
  });
  window.gtag("js", new Date());
  window.gtag("config", id, { send_page_view: false });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.append(script);
}

export function trackPageView(path: string) {
  // Replaces the real URL on every later event too: it can hold a room code (?caro=…).
  window.gtag?.("set", { page_location: location.origin + path });
  window.gtag?.("event", "page_view", { page_path: path });
}

/** Never pass player names, room codes or game ids. */
export function trackEvent(
  name: string,
  params: Record<string, string | number> = {},
) {
  window.gtag?.("event", name, params);
}

/**
 * Sends game_end once, only if this screen saw the game before it finished.
 * `id` tells games apart locally and is not sent.
 * duration_sec of a resumed game counts from when it was reopened.
 */
export function useGameEnd(
  game: GameName,
  id: string | undefined,
  result: string | null,
) {
  const started = useRef<{ id: string; at: number } | null>(null);
  useEffect(() => {
    if (id === undefined) started.current = null;
    else if (!result) {
      if (started.current?.id !== id) started.current = { id, at: Date.now() };
    } else if (started.current?.id === id) {
      trackEvent("game_end", {
        game,
        result,
        duration_sec: Math.round((Date.now() - started.current.at) / 1000),
      });
      started.current = null;
    }
  }, [game, id, result]);
}
