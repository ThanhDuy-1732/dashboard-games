// The day's book: every catch with its weight and price, the logbook of species, the purse and the shop.
import { RODS, LINES, LURES, equip } from './gear.js';

export function catchValue(sp, kg) {
  return Math.max(1, Math.round(kg * sp.pricePerKg + 2));
}

export function recordCatch(state, fish) {
  const kg = Math.round(fish.kg * 100) / 100;
  const prior = state.log[fish.sp.id];
  const rec = {
    sp: fish.sp, kg, value: catchValue(fish.sp, kg), hour: state.hour,
    isNew: !prior, isRecord: !!prior && kg > prior.best,
  };
  state.log[fish.sp.id] = { count: (prior?.count ?? 0) + 1, best: Math.max(prior?.best ?? 0, kg) };
  state.today.push(rec);
  return rec;
}

export function dayTotals(today) {
  const best = today.reduce((b, r) => (!b || r.kg > b.kg ? r : b), null);
  return {
    count: today.length,
    kg: today.reduce((s, r) => s + r.kg, 0),
    value: today.reduce((s, r) => s + r.value, 0),
    best,
  };
}

// Sells the day's creel at the harbour: the takings go into the purse.
export function settleDay(state) {
  if (state.settled) return;
  state.coins += dayTotals(state.today).value;
  state.settled = true;
}

export const SHOP_ITEMS = [RODS[1], RODS[2], LINES[1], LINES[2], LURES[1], LURES[2]];

export function buyItem(state, item) {
  if (state.gear.owned.has(item.id) || state.coins < item.price) return false;
  state.coins -= item.price;
  state.gear.owned.add(item.id);
  equip(state, item);
  return true;
}
