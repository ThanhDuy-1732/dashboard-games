// The whole escape as state transitions: observe the clues, open the keypad lockbox for the shears, cut the vine, set the seed dial for the watering can, water the urn, take and socket the moonpetal key, and turn the Moon Gate to Full.
import { SOLUTION, TIMING } from './config.js';
import { OBSERVATIONS, TOASTS } from './story.js';
import { createKeypadState, pressKeypadKey, submitKeypadCode } from './locks/potting-keypad.js';
import { createSeedDial, stepWheel, trySeedDialHandle } from './locks/seed-dial.js';
import { createMoonGate, socketKey, setMoonPhase, stepMoonPhase, pullGateHandle, animateMoonGate } from './locks/moon-gate.js';
import { addItem, selectInventoryItem, deselectItem } from './inventory.js';
export const OBSERVATION_IDS = ['fanlight', 'frames', 'rose', 'tag', 'urnDry'];
export function createRoomState() {
  return {
    observations: { fanlight: false, frames: false, rose: false, tag: false, urnDry: false }, clueOrder: [], keypad: createKeypadState(), vineCut: false, vineCutT: 0,
    seedDial: createSeedDial(), cabinetOpenT: 0, urn: { watered: false, pourT: 0, bloomT: 0, bloomed: false, keyTaken: false }, moonGate: createMoonGate(),
    inventory: { shears: false, watering_can: false, moonpetal_key: false }, used: { shears: false, watering_can: false, moonpetal_key: false },
    selectedItem: null, hintsUsed: 0, hintRungs: [0, 0, 0, 0, 0, 0], falseTurns: 0, timeLeftMs: TIMING.totalMs, stallMs: 0, toast: null, toastTtl: 0, animT: 0, gateOpenT: 0,
  };
}
export function setToast(state, text, kind = 'info') { if (!text) return; state.toast = { text, kind }; state.toastTtl = TIMING.toastSeconds; }
export function noteProgress(state) { state.stallMs = 0; }
export function observeClue(state, id) {
  if (!OBSERVATIONS[id] || !(id in state.observations) || state.observations[id]) return { added: false, id };
  state.observations[id] = true; state.clueOrder.push(id); noteProgress(state);
  return { added: true, id, note: OBSERVATIONS[id].note };
}
export const observedCount = (state) => state.clueOrder.length;
export const journalObservations = (state) => state.clueOrder.slice().sort((a, b) => OBSERVATIONS[a].order - OBSERVATIONS[b].order);
/* lock 1: the Potting Locker keypad */
export function typeKeypadKey(state, key) {
  if (key === 'enter') return submitCurrentKeypad(state);
  const r = pressKeypadKey(state.keypad, key);
  if (r.ok) noteProgress(state);
  return { ok: r.ok, kind: r.kind, digits: r.digits ?? state.keypad.digits.join('') };
}
export function submitCurrentKeypad(state) {
  const r = submitKeypadCode(state.keypad, SOLUTION.keypadCode);
  if (r.ok) { addItem(state, 'shears'); noteProgress(state); setToast(state, TOASTS.keypadOpen, 'good'); return { ok: true, kind: 'open', event: 'keypad:open', item: 'shears' }; }
  if (r.kind === 'wrong') { state.falseTurns += 1; setToast(state, TOASTS.keypadWrong, 'bad'); return { ok: false, kind: 'wrong', event: 'keypad:wrong' }; }
  if (r.kind === 'incomplete') { setToast(state, TOASTS.keypadShort, 'info'); return { ok: false, kind: 'incomplete', event: 'keypad:incomplete' }; }
  return { ok: false, kind: r.kind, event: 'keypad:already' };
}
export function enterKeypadCode(state, code) {
  if (state.keypad.solved) return { ok: false, kind: 'already-open', event: 'keypad:already' };
  state.keypad.digits = String(code).split('').slice(0, 3);
  return submitCurrentKeypad(state);
}
export const isKeypadOpen = (state) => state.keypad.solved === true;
/* the nightshade vine and lock 2: the Seed Cabinet dial */
export function snipNightshadeVine(state) {
  if (state.vineCut) return { ok: false, kind: 'already-cut' };
  if (!state.inventory.shears || state.selectedItem !== 'shears') return { ok: false, kind: 'need-shears', event: 'vine:refuse' };
  Object.assign(state, { vineCut: true, vineCutT: 0, selectedItem: null }); state.used.shears = true;
  noteProgress(state); setToast(state, TOASTS.vineCut, 'good');
  return { ok: true, kind: 'cut', event: 'vine:cut' };
}
export function turnSeedDial(state, wheelIndex, delta) { const r = stepWheel(state.seedDial, wheelIndex, delta); if (r.ok) noteProgress(state); return r; }
export function pressSeedDialHandle(state) {
  const r = trySeedDialHandle(state.seedDial, SOLUTION.seedDial);
  if (r.ok) { addItem(state, 'watering_can'); noteProgress(state); setToast(state, TOASTS.dialOpen, 'good'); return { ok: true, kind: 'open', event: 'dial:open', item: 'watering_can' }; }
  if (r.kind === 'wrong') { state.falseTurns += 1; setToast(state, TOASTS.dialWrong, 'bad'); return { ok: false, kind: 'wrong', event: 'dial:wrong' }; }
  return { ok: false, kind: r.kind, event: 'dial:already' };
}
export const dialAnswerOf = (state) => state.seedDial.wheels.join('');
/* the moonpetal urn */
export function waterMoonpetal(state) {
  const u = state.urn;
  if (u.watered) { setToast(state, u.bloomed ? TOASTS.urnIdle : TOASTS.urnAlreadyWatered, 'info'); return { ok: false, kind: 'already-watered', event: 'urn:idle' }; }
  if (!state.inventory.watering_can) return { ok: false, kind: 'need-can', event: 'urn:need-can' };
  if (state.selectedItem !== 'watering_can') return { ok: false, kind: 'not-selected', event: 'urn:not-selected' };
  Object.assign(u, { watered: true, pourT: 0, bloomT: 0 }); state.used.watering_can = true; state.selectedItem = null;
  noteProgress(state); setToast(state, TOASTS.pourPour, 'info');
  return { ok: true, kind: 'pour', event: 'urn:pour' };
}
/** Advances the pour then the bloom; returns 'urn:bloom' on the step the flower opens. */
export function advanceUrnBloom(state, dt) {
  const u = state.urn;
  if (!u.watered || u.bloomed) return null;
  const pour = TIMING.pourMs / 1000, bloom = TIMING.bloomMs / 1000;
  let left = Math.max(0, dt);
  if (u.pourT < pour) { const used = Math.min(left, pour - u.pourT); u.pourT += used; left -= used; }
  if (left > 0 && u.pourT >= pour - 1e-9) { u.bloomT = Math.min(bloom, u.bloomT + left); if (u.bloomT >= bloom && !u.bloomed) { u.bloomed = true; return 'urn:bloom'; } }
  return null;
}
export function takeMoonpetalKey(state) {
  if (!state.urn.bloomed) { setToast(state, TOASTS.keyNotReady, 'info'); return { ok: false, kind: 'not-bloomed', event: 'key:refuse' }; }
  if (state.urn.keyTaken) return { ok: false, kind: 'already-taken' };
  state.urn.keyTaken = true; addItem(state, 'moonpetal_key'); noteProgress(state); setToast(state, TOASTS.keyTaken, 'good');
  return { ok: true, kind: 'taken', event: 'key:taken', item: 'moonpetal_key' };
}
/* lock 3: the Moon Gate */
export function socketMoonpetalKey(state) {
  if (state.selectedItem !== 'moonpetal_key' || !state.inventory.moonpetal_key) { setToast(state, TOASTS.gateNeedKeySelected, 'info'); return { ok: false, kind: 'not-selected', event: 'gate:need-key' }; }
  const r = socketKey(state.moonGate);
  if (!r.ok) return { ok: false, kind: r.kind, event: 'gate:locked' };
  state.used.moonpetal_key = true; state.selectedItem = null; noteProgress(state); setToast(state, TOASTS.gateSocketed, 'good');
  return { ok: true, kind: 'socketed', event: 'gate:socketed' };
}
export function setMoonGatePhase(state, index) {
  const r = setMoonPhase(state.moonGate, index);
  if (!r.ok) { if (r.kind === 'hollow') setToast(state, TOASTS.gateDormant, 'info'); return r; }
  noteProgress(state); return r;
}
export function stepMoonGatePhase(state, delta) {
  const r = stepMoonPhase(state.moonGate, delta);
  if (!r.ok) { if (r.kind === 'hollow') setToast(state, TOASTS.gateDormant, 'info'); return r; }
  noteProgress(state); return r;
}
export function pullGlassGateHandle(state) {
  const r = pullGateHandle(state.moonGate);
  if (r.ok) { state.gateOpenT = 0; noteProgress(state); return { ok: true, kind: 'open', event: 'gate:open' }; }
  if (r.kind === 'wrong-phase') { setToast(state, TOASTS.gateWrongPhase, 'bad'); return { ok: false, kind: 'wrong-phase', event: 'gate:wrong' }; }
  if (r.kind === 'hollow') { setToast(state, TOASTS.gateHollow, 'info'); return { ok: false, kind: 'hollow', event: 'gate:hollow' }; }
  return { ok: false, kind: r.kind, event: 'gate:locked' };
}
export const selectItem = (state, slotOrId) => selectInventoryItem(state, slotOrId);
export const dropItem = (state) => deselectItem(state);
export const starsForEscape = (state) => (state.hintsUsed > 0 ? 1 : state.falseTurns > 0 ? 2 : 3);
/** 0 keypad, 1 vine, 2 dial, 3 urn & key, 4 key found gate un-keyed, 5 ring armed. */
export function hintStageFor(state) {
  if (!state.keypad.solved) return 0; if (!state.vineCut) return 1; if (!state.seedDial.solved) return 2;
  if (!state.urn.keyTaken) return 3; if (!state.moonGate.socketed) return 4; return 5;
}
export const escapeComplete = (state) => state.moonGate.unlocked === true;
/** Decays visual pulses and advances the Moon Gate ring; called once per fixed step. */
export function advanceRoomClocks(state, dt) {
  state.animT += dt;
  if (state.toastTtl > 0) state.toastTtl = Math.max(0, state.toastTtl - dt);
  if (state.toast && state.toastTtl <= 0) state.toast = null;
  const k = state.keypad, d = state.seedDial;
  if (k.wrongShake > 0) k.wrongShake = Math.max(0, k.wrongShake - dt * 2.6);
  if (k.successGlow > 0) k.successGlow = Math.max(0, k.successGlow - dt * 1.2);
  if (k.solved) k.solvedAt += dt;
  if (d.wrongShake > 0) d.wrongShake = Math.max(0, d.wrongShake - dt * 2.4);
  if (d.boltSlide > 0) d.boltSlide = Math.max(0, d.boltSlide - dt * 0.8);
  for (let i = 0; i < 3; i += 1) if (d.spinPulse[i] > 0) d.spinPulse[i] = Math.max(0, d.spinPulse[i] - dt * 3.2);
  if (state.vineCut && state.vineCutT < 1) state.vineCutT = Math.min(1, state.vineCutT + dt * 1.8);
  if (state.seedDial.solved) state.cabinetOpenT = Math.min(1, state.cabinetOpenT + dt * 2.2);
  animateMoonGate(state.moonGate, dt);
}
