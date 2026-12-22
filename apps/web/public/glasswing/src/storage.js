// Guarded browser storage: one best escape record and the sound preference.
// Never called from screenshot staging; a browser with storage off just plays on.
export const BEST_KEY = 'glasswing.best';
export const MUTED_KEY = 'glasswing.muted';
export function readBestEscape() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object') return null;
    const remainingMs = Number(d.remainingMs);
    const stars = Number(d.stars);
    const hints = Number(d.hints);
    const falseTurns = Number(d.falseTurns);
    if (![remainingMs, stars, hints, falseTurns].every(Number.isFinite)) return null;
    if (remainingMs < 0 || stars < 0 || stars > 3 || hints < 0 || falseTurns < 0) return null;
    return { remainingMs: Math.round(remainingMs), stars: Math.round(stars), hints: Math.round(hints), falseTurns: Math.round(falseTurns) };
  } catch { return null; }
}
export function isBetterEscape(candidate, best) {
  if (!best) return true;
  if (candidate.remainingMs !== best.remainingMs) return candidate.remainingMs > best.remainingMs;
  return candidate.stars > best.stars;
}
export function writeBestEscape(record) {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify({
      remainingMs: Math.round(record.remainingMs), stars: record.stars, hints: record.hints, falseTurns: record.falseTurns,
    }));
    return true;
  } catch { return false; }
}
export function readMuted() {
  try { return window.localStorage.getItem(MUTED_KEY) === '1'; } catch { return false; }
}
export function writeMuted(muted) {
  try { window.localStorage.setItem(MUTED_KEY, muted ? '1' : '0'); return true; } catch { return false; }
}
