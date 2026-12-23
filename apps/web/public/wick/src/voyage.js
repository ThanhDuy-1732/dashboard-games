// The voyage itself: oil, days, embers, upgrades and the log. Nothing here draws.
import { EMBERS_NEEDED, OIL, SAVE_KEY, SECONDS_PER_DAY, VOYAGE_DAYS } from './config.js';
import { discoveriesOn, discoveryById } from './discoveries.js';
import { WORLDS } from './worlds.js';

export function createVoyage() {
  return {
    day: 0,
    lastDay: VOYAGE_DAYS,
    oil: OIL.start,
    tank: OIL.tank,
    embers: 0,
    log: [],
    charted: Object.fromEntries(WORLDS.filter((w) => !w.hidden).map((w) => [w.id, true])),
    echoes: {},
    upgrades: {},
    course: 'marrow',
    ship: { x: -40, y: -860, vx: 0, vy: 0, heading: 2.5 },
  };
}

export const daysLeft = (voyage) => Math.max(0, voyage.lastDay - voyage.day);
export const hasFound = (voyage, id) => voyage.log.some((entry) => entry.id === id);
/** What a world still hides. */
export const findsLeft = (voyage, worldId) => discoveriesOn(worldId).filter((find) => !hasFound(voyage, find.id));
export const canRelight = (voyage) => voyage.embers >= EMBERS_NEEDED;

/** The Wick's remaining strength, 0 to 1: it dims as the days run out. */
export const wickLife = (voyage) => (voyage.relit ? 1.25 : Math.min(1, daysLeft(voyage) / VOYAGE_DAYS) ** 0.6);

export function passTime(voyage, seconds) {
  voyage.day += seconds / SECONDS_PER_DAY;
}

export function burnOil(voyage, amount) {
  voyage.oil = Math.max(0, voyage.oil - amount);
}

export function addOil(voyage, amount) {
  voyage.oil = Math.min(voyage.tank, voyage.oil + amount);
}

/** Writes a discovery into the log and lets it change the voyage. */
export function recordDiscovery(voyage, id) {
  if (hasFound(voyage, id)) return;
  const { effect } = discoveryById[id];
  const [verb, what] = effect.split(':');
  if (verb === 'ember') voyage.embers += 1;
  if (verb === 'oil') addOil(voyage, 45);
  if (verb === 'days') voyage.lastDay += 8;
  if (verb === 'reveal') voyage.charted[what] = true;
  if (verb === 'upgrade') voyage.upgrades[what] = true;
  if (what === 'tank') {
    voyage.tank = 150;
    addOil(voyage, 50);
  }
  voyage.log.unshift({ id, day: Math.floor(voyage.day) + 1 });
}

/** The hard choice: an ember can be burned for oil instead of carried home. */
export function burnEmber(voyage) {
  if (voyage.embers < 1) return false;
  voyage.embers -= 1;
  addOil(voyage, OIL.burnedEmber);
  return true;
}

export function saveVoyage(voyage) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(voyage));
  } catch {
    // Private windows may refuse storage; the voyage then lasts this visit only.
  }
}

export function loadVoyage() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!data || !['day','lastDay','oil','tank','embers'].every(key => Number.isFinite(data[key]) && data[key] >= 0)) return null;
    if (!data.ship || !['x','y','vx','vy','heading'].every(key => Number.isFinite(data.ship[key]))) return null;
    if (!Array.isArray(data.log) || !data.log.every(item => item && discoveryById[item.id] && Number.isFinite(item.day))) return null;
    if (!data.charted || !data.echoes || !data.upgrades || !WORLDS.some(world => world.id === data.course)) return null;
    return data;
  } catch {
    return null;
  }
}

export function forgetVoyage() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing was stored.
  }
}
