import { createRoomState, OBSERVATION_IDS } from './puzzle-chain.js';
import { TIMING } from './config.js';

export const PROGRESS_KEY = 'glasswing.progress.v1';
const kinds = ['keypad', 'dial', 'moon-gate'];
const number = (x, max) => Number.isFinite(x) && x >= 0 && x <= max;
const digits = (x, length, check) => Array.isArray(x) && x.length === length && x.every(check);
const flags = (value, shape) => value && Object.keys(shape).every(key => typeof value[key] === 'boolean');
export function decodeProgress(raw) {
  try {
    const { state: s, zoom } = JSON.parse(raw);
    const d = createRoomState();
    if (!s || !flags(s.observations, d.observations) || !flags(s.inventory, d.inventory) || !flags(s.used, d.used)
      || !Array.isArray(s.clueOrder) || new Set(s.clueOrder).size !== s.clueOrder.length
      || !s.clueOrder.every(id => OBSERVATION_IDS.includes(id) && s.observations[id])
      || !OBSERVATION_IDS.every(id => s.observations[id] === s.clueOrder.includes(id))
      || !s.keypad || typeof s.keypad.solved !== 'boolean' || !Array.isArray(s.keypad.digits) || s.keypad.digits.length > 3 || !s.keypad.digits.every(x => typeof x === 'string' && /^[0-9]$/.test(x))
      || typeof s.vineCut !== 'boolean' || !s.seedDial || typeof s.seedDial.solved !== 'boolean' || !digits(s.seedDial.wheels, 3, x => Number.isInteger(x) && number(x, 9))
      || !s.urn || !flags(s.urn, { watered: false, bloomed: false, keyTaken: false }) || !number(s.urn.pourT, TIMING.pourMs / 1000) || !number(s.urn.bloomT, TIMING.bloomMs / 1000)
      || !s.moonGate || !flags(s.moonGate, { socketed: false, unlocked: false }) || !Number.isInteger(s.moonGate.phase) || !number(s.moonGate.phase, 7)
      || (s.selectedItem !== null && (!Object.hasOwn(d.inventory, s.selectedItem) || !s.inventory[s.selectedItem] || s.used[s.selectedItem]))
      || !number(s.timeLeftMs, TIMING.totalMs) || !number(s.stallMs, Number.MAX_SAFE_INTEGER)
      || !Number.isSafeInteger(s.hintsUsed) || s.hintsUsed < 0 || !Number.isSafeInteger(s.falseTurns) || s.falseTurns < 0
      || !digits(s.hintRungs, 6, x => Number.isInteger(x) && number(x, 3))) return null;
    for (const key of ['observations', 'inventory', 'used']) for (const id of Object.keys(d[key])) d[key][id] = s[key][id];
    for (const key of ['clueOrder','vineCut','selectedItem','timeLeftMs','stallMs','hintsUsed','falseTurns','hintRungs']) d[key] = s[key];
    Object.assign(d.keypad, { solved: s.keypad.solved, digits: s.keypad.digits });
    Object.assign(d.seedDial, { solved: s.seedDial.solved, wheels: s.seedDial.wheels });
    Object.assign(d.urn, { watered: s.urn.watered, bloomed: s.urn.bloomed, keyTaken: s.urn.keyTaken, pourT: s.urn.pourT, bloomT: s.urn.bloomT });
    Object.assign(d.moonGate, { socketed: s.moonGate.socketed, unlocked: s.moonGate.unlocked, phase: s.moonGate.phase });
    d.vineCutT = Number(d.vineCut); d.cabinetOpenT = Number(d.seedDial.solved);
    return { state: d, zoom: kinds.includes(zoom) ? zoom : null };
  } catch { return null; }
}
export function readProgress() { try { return decodeProgress(localStorage.getItem(PROGRESS_KEY)); } catch { return null; } }
export function saveProgress(state, zoom) {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify({ state, zoom })); return true; } catch { return false; }
}
export function clearProgress() { try { localStorage.removeItem(PROGRESS_KEY); } catch { /* storage unavailable */ } }
