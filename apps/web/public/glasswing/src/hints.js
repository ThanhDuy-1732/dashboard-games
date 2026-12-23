// The hint lantern: it sleeps until the room has stalled for 45 seconds, then wakes.
// Asking it gives the current stage's nudge, then a clearer thought, then the answer.
import { TIMING } from './config.js';
import { HINT_LADDER, HINT_TITLES, TOASTS } from './story.js';
import { hintStageFor, setToast, noteProgress } from './puzzle-chain.js';
import { clamp } from './util.js';
export const STALL_SECONDS = TIMING.stallMs / 1000;
export function updateHintStall(state, dt) {
  state.stallMs = Math.min(TIMING.stallMs * 2, state.stallMs + dt * 1000);
  return state.stallMs;
}
export function isLanternAwake(state) { return state.stallMs >= TIMING.stallMs - 0.5; }
export function stallFraction(state) { return clamp(state.stallMs / TIMING.stallMs, 0, 1); }
/** What the lantern would say right now: { stage, rung, text, title, ready }. */
export function peekHint(state) {
  const stage = hintStageFor(state);
  const rung = clamp(state.hintRungs[stage] ?? 0, 0, 2);
  return { stage, rung, title: HINT_TITLES[rung], text: HINT_LADDER[stage][rung], ready: true };
}
/** Takes a hint if the lantern is awake; returns { ok, text, title, stage, rung }. */
export function takeHint(state) {
  if (!isLanternAwake(state)) {
    setToast(state, TOASTS.hintAsleep, 'info');
    return { ok: false, kind: 'asleep' };
  }
  const stage = hintStageFor(state);
  const rung = clamp(state.hintRungs[stage] ?? 0, 0, 2);
  const text = HINT_LADDER[stage][rung];
  const title = HINT_TITLES[rung];
  state.hintRungs[stage] = Math.min(2, rung + 1);
  state.hintsUsed += 1;
  noteProgress(state);
  return { ok: true, stage, rung, title, text };
}
export function hintCount(state) { return state.hintsUsed; }
