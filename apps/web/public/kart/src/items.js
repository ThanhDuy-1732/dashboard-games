// Items and track pickups: bubble crates that respawn and roll position-weighted items
// (Conch Horn, Kelp Tangle, Bubble Shield, Riptide Rush), conch wave cones, dropped kelp
// snares, shield absorption and the Riptide surge. Every hit resolves through applyHit so a
// kart spins at most once per hit and a shield pops instead.
import { ITEMS, ITEM_ROLLS, TUNING } from './config.js';
import { clamp, weightedPick } from './util.js';
import { lapDelta } from './track.js';
import { applyBoost, applyHit } from './kart-physics.js';

export function createItemState(track) {
  return {
    crates: track.crates.map((c) => ({ ...c, active: true, timer: 0, pop: 0 })),
    traps: [], waves: [], nextTrapId: 1,
  };
}

export function rollItem(race, place) {
  const table = place <= 2 ? ITEM_ROLLS.front : place <= 4 ? ITEM_ROLLS.mid : ITEM_ROLLS.back;
  return weightedPick(table, race.rng());
}

export function giveItem(race, kart, itemId) {
  kart.item = itemId;
  kart.itemFlash = 0.7;
  kart.itemAge = 0;
  race.emit('itemGet', kart, itemId);
}

export function useItem(race, kart) {
  if (!kart.item || kart.finished || race.phase !== 'race') return false;
  const id = kart.item;
  kart.item = null; kart.itemFlash = 0; kart.itemAge = 0;
  kart.itemTimer = 0;
  if (id === 'conch') {
    race.items.waves.push({
      owner: kart.index, prog: kart.prog, originProg: kart.prog, x: kart.x, age: 0, life: 0.95, speed: 44,
      range: TUNING.conchRange, hit: [], color: '#FF7A5C',
    });
    race.emit('conch', kart);
  } else if (id === 'kelp') {
    race.items.traps = race.items.traps.filter((t) => t.owner !== kart.index);
    race.items.traps.push({ id: race.items.nextTrapId++, owner: kart.index, prog: kart.prog - 4, x: clamp(kart.x, -0.85, 0.85), age: 0, life: TUNING.trapLife });
    race.emit('kelp', kart);
  } else if (id === 'shield') {
    kart.shield = TUNING.shieldTime;
    race.emit('shield', kart);
  } else if (id === 'riptide') {
    applyBoost(race, kart, TUNING.riptidePower, TUNING.riptideTime, 'riptide');
    race.emit('riptide', kart);
  } else {
    return false;
  }
  race.emit('itemUse', kart, id);
  return true;
}

export function updateItems(race, dt) {
  const T = race.track, U = TUNING, items = race.items, karts = race.karts;

  // bubble crates: respawn after a delay; touching one pops it and rolls an item if the slot is empty
  for (const c of items.crates) {
    if (!c.active) {
      c.timer -= dt;
      if (c.timer <= 0) { c.active = true; c.timer = 0; c.pop = 0; }
      continue;
    }
    if (c.pop > 0) c.pop = Math.max(0, c.pop - dt);
    for (const k of karts) {
      if (k.finished || k.branch !== 0) continue;
      const d = lapDelta(T, c.s, k.dist);
      if (Math.abs(d) > U.crateReach) continue;
      if (Math.abs(k.x - c.x) > U.crateHalf + 0.05) continue;
      c.active = false; c.timer = U.crateRespawn;
      const rolled = k.item ? null : rollItem(race, k.place);
      if (rolled) giveItem(race, k, rolled);
      race.emit('crate', k, { crate: c, item: rolled });
      break;
    }
  }

  // kelp snares: first rival to touch spins once; the trap is consumed on contact
  for (let i = items.traps.length - 1; i >= 0; i--) {
    const t = items.traps[i];
    t.age += dt;
    if (t.age >= t.life) { items.traps.splice(i, 1); continue; }
    let consumed = false;
    for (const k of karts) {
      if (k.index === t.owner || k.finished) continue;
      const d = lapDelta(T, t.prog, k.prog);
      if (Math.abs(d) > U.trapReach) continue;
      if (Math.abs(k.x - t.x) > U.trapHalf + 0.05) continue;
      const result = applyHit(race, k, 'kelp');
      if (result !== 'ignored') { consumed = true; break; }
    }
    if (consumed) items.traps.splice(i, 1);
  }

  // conch waves: cones that expand ahead of the caster and spin every rival they sweep
  for (let i = items.waves.length - 1; i >= 0; i--) {
    const w = items.waves[i];
    w.age += dt;
    w.prog += w.speed * dt;
    const travelled = w.prog - w.originProg;
    const halfWidth = 1.5 + travelled * U.conchSpread;
    for (const k of karts) {
      if (k.index === w.owner || k.finished || w.hit.includes(k.index)) continue;
      const d = k.prog - w.prog;
      if (d > 3.0 || d < -3.4) continue;
      const lateralMeters = Math.abs(k.x - w.x) * race.track.route.halfWidth;
      if (lateralMeters > halfWidth) continue;
      w.hit.push(k.index);
      applyHit(race, k, 'conch');
    }
    if (travelled >= w.range || w.age >= w.life) items.waves.splice(i, 1);
  }

  // passive item aging (AI uses its own timers; the player keeps items until used)
  for (const k of karts) {
    if (k.item) { k.itemAge += dt; k.itemTimer = Math.max(0, k.itemTimer - dt); }
  }
}

export function itemMeta(id) {
  return ITEMS[id] || null;
}
