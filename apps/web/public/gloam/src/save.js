import { createState, fillBay } from './state.js';
import { SPECIES } from './species.js';
import { RODS, LINES, LURES } from './gear.js';
import { DAY_END_HOUR, DAY_START_HOUR } from './config.js';

const KEY = 'nhachoi.gloamwater.v1';
const validInt = (value, fallback) => Number.isSafeInteger(value) && value >= 0 ? value : fallback;
const finite = (value, fallback) => Number.isFinite(value) && value >= 0 ? value : fallback;

export function saveProgress(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      day: state.day, hour: state.hour, coins: state.coins, settled: state.settled, muted: state.muted,
      gear: { rod: state.gear.rod, line: state.gear.line, lure: state.gear.lure, owned: [...state.gear.owned] },
      log: state.log,
      today: state.today.map(({ sp, ...record }) => ({ ...record, species: sp.id })),
    }));
  } catch { /* A restricted storage context can still play this session. */ }
}
export function loadProgress(seed) {
  const state = createState(seed);
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved || typeof saved !== 'object') return state;
    state.day = Math.max(1, validInt(saved.day, 1));
    state.hour = Math.max(DAY_START_HOUR, Math.min(DAY_END_HOUR, finite(saved.hour, DAY_START_HOUR + 1)));
    state.coins = validInt(saved.coins, 20);
    state.settled = saved.settled === true;
    state.muted = saved.muted === true;
    const known = new Set([...RODS, ...LINES, ...LURES].map(item => item.id));
    if (Array.isArray(saved.gear?.owned)) for (const id of saved.gear.owned) if (known.has(id)) state.gear.owned.add(id);
    for (const [key, items] of [['rod', RODS], ['line', LINES], ['lure', LURES]]) {
      const id = saved.gear?.[key];
      if (state.gear.owned.has(id) && items.some(item => item.id === id)) state.gear[key] = id;
    }
    for (const sp of SPECIES) {
      const entry = saved.log?.[sp.id];
      if (entry && validInt(entry.count, 0) > 0) state.log[sp.id] = { count: entry.count, best: finite(entry.best, 0) };
    }
    if (Array.isArray(saved.today)) for (const record of saved.today) {
      const sp = SPECIES.find(item => item.id === record?.species);
      if (sp && Number.isFinite(record.kg) && record.kg > 0 && Number.isSafeInteger(record.value) && record.value >= 0) state.today.push({ ...record, sp });
    }
    fillBay(state);
    state.restored = true;
  } catch { /* Corrupt or unavailable storage falls back to a fresh bay. */ }
  return state;
}
