// Guarded persistence in localStorage under `tideline.save.v1`: per-route best stars/times,
// unlocked routes and the mute flag. Every read validates shape and falls back to defaults;
// every write is wrapped so private browsing or quota errors never break the game.
import { SAVE_KEY } from './config.js';

const DEFAULT_UNLOCKED = ['shallows'];

function defaults() {
  return { best: {}, unlocked: DEFAULT_UNLOCKED.slice(), muted: false };
}

function normalise(raw) {
  const out = defaults();
  if (!raw || typeof raw !== 'object') return out;
  if (raw.unlocked && Array.isArray(raw.unlocked)) {
    for (const id of raw.unlocked) if (typeof id === 'string' && !out.unlocked.includes(id)) out.unlocked.push(id);
  }
  if (raw.best && typeof raw.best === 'object') {
    for (const id of Object.keys(raw.best)) {
      const b = raw.best[id];
      if (!b || typeof b !== 'object') continue;
      const stars = Number(b.stars), total = Number(b.bestTotalMs), lap = Number(b.bestLapMs);
      if (!Number.isFinite(stars) || stars < 0 || stars > 3) continue;
      out.best[id] = {
        stars: Math.round(stars),
        bestTotalMs: Number.isFinite(total) && total > 0 ? total : 0,
        bestLapMs: Number.isFinite(lap) && lap > 0 ? lap : 0,
      };
    }
  }
  out.muted = raw.muted === true;
  return out;
}

export function loadSave() {
  try {
    const text = window.localStorage.getItem(SAVE_KEY);
    if (!text) return defaults();
    return normalise(JSON.parse(text));
  } catch {
    return defaults();
  }
}

export function writeSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({
      best: save.best, unlocked: save.unlocked, muted: save.muted === true,
    }));
    return true;
  } catch {
    return false;
  }
}

export function isUnlocked(save, routeId) {
  return save.unlocked.includes(routeId);
}

export function unlockRoute(save, routeId) {
  if (routeId && !save.unlocked.includes(routeId)) {
    save.unlocked.push(routeId);
    writeSave(save);
    return true;
  }
  return false;
}

/** Stars rule: ★ finish 1st-3rd, ★★ finish 1st, ★★★ finish 1st within par. */
export function starsFor(place, totalMs, parMs) {
  if (place > 3) return 0;
  if (place > 1) return 1;
  return totalMs <= parMs ? 3 : 2;
}

/** Best only improves: more stars first, then lower total time. Returns true when it improved. */
export function saveBest(save, routeId, entry) {
  const prev = save.best[routeId];
  const better = !prev
    || entry.stars > prev.stars
    || (entry.stars === prev.stars && entry.bestTotalMs > 0 && (prev.bestTotalMs === 0 || entry.bestTotalMs < prev.bestTotalMs));
  if (better) {
    save.best[routeId] = {
      stars: entry.stars,
      bestTotalMs: entry.bestTotalMs || 0,
      bestLapMs: Math.min(entry.bestLapMs || 0, prev && prev.bestLapMs ? prev.bestLapMs : Infinity) || (entry.bestLapMs || 0),
    };
    writeSave(save);
    return true;
  }
  if (entry.bestLapMs && entry.bestLapMs > 0 && (!prev.bestLapMs || entry.bestLapMs < prev.bestLapMs)) {
    prev.bestLapMs = entry.bestLapMs;
    writeSave(save);
  }
  return false;
}

export function setMuted(save, muted) {
  save.muted = muted === true;
  writeSave(save);
}

export function cupChampion(save) {
  return ['shallows', 'kelp', 'ember'].every((id) => save.best[id] && save.best[id].stars >= 1);
}
