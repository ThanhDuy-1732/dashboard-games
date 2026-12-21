import { STORAGE_KEY } from './config.js';
export function emptySave() {
  return { best: {}, muted: false, runs: 0 };
}
export function loadSave() {
  const base = emptySave();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return base;
    base.muted = !!data.muted;
    base.runs = Number.isFinite(data.runs) ? data.runs : 0;
    if (data.best && typeof data.best === 'object') {
      for (const id of Object.keys(data.best)) {
        const b = data.best[id];
        if (!b || typeof b !== 'object') continue;
        const score = Number.isFinite(b.score) ? b.score : 0;
        const stars = Number.isFinite(b.stars) ? Math.max(0, Math.min(3, b.stars)) : 0;
        base.best[id] = { score, stars };
      }
    }
  } catch {
    /* storage blocked or corrupt: play with a fresh save */
  }
  return base;
}
export function writeSave(save) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    /* ignore quota / privacy errors */
  }
}
export function totalStars(save) {
  let n = 0;
  for (const b of Object.values(save.best)) n += b.stars || 0;
  return n;
}
export function bestFor(save, missionId) {
  return save.best[missionId] || null;
}
export function recordRun(save, missionId, score, stars) {
  const prev = save.best[missionId] || null;
  const newBest = !prev || score > prev.score;
  const best = {
    score: newBest ? score : prev.score,
    stars: Math.max(prev ? prev.stars : 0, stars),
  };
  save.best[missionId] = best;
  save.runs = (save.runs || 0) + 1;
  writeSave(save);
  return { newBest, prevBest: prev, best };
}
export function setMutedPref(save, muted) {
  save.muted = !!muted;
  writeSave(save);
}
