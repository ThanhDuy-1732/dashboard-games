// Race state machine: builds the grid from KART_DEFS, runs the 3-2-1-GO countdown, steps every
// kart through physics, AI and items with a fixed time step, resolves harmless kart-to-kart
// contact, ranks standings by lap progress, counts laps and finishes the race when the player
// crosses the line after three laps: results, final place, stars vs par, best lap and finish time.
import { KART_DEFS, GRID_ORDER, GRID_SLOTS, LAPS, TUNING, DRIFT_LEVELS, ITEMS, PALETTE } from './config.js';
import { buildTrack } from './track.js';
import { mulberry32, clamp, mod } from './util.js';
import { createKart, stepKart } from './kart-physics.js';
import { createItemState, updateItems, useItem } from './items.js';
import { createRivals, rivalInputs } from './ai-rivals.js';
import { createFx, addPop, spawnBurst, updateFx } from './effects.js';

export function computeStars(place, totalMs, parMs) {
  if (place > 3) return 0;
  if (place > 1) return 1;
  return totalMs <= parMs ? 3 : 2;
}

export function createRace(route, opts = {}) {
  const track = buildTrack(route);
  const seed = (opts.seed ?? 0x71DE1A) >>> 0;
  const karts = GRID_ORDER.map((id, slot) => {
    const def = KART_DEFS.find((d) => d.id === id);
    const k = createKart(def, slot, !!def.isPlayer, GRID_SLOTS[slot]);
    k.dist = mod(k.prog, track.length);
    return k;
  });
  const player = karts.find((k) => k.isPlayer);
  const race = {
    track, route, seed, rng: mulberry32(seed), karts, player,
    items: createItemState(track), fx: createFx(),
    phase: 'countdown', countdown: 3.0, lastCountInt: 4, goFlash: 0, time: 0,
    endTimer: 0, cardReady: false, results: null, playerPlace: 1, totalMs: 0, bestLapMs: 0, stars: 0,
    banner: null, events: [], onEvent: null, order: karts.slice(),
    paceFactor: opts.paceFactor ?? 0.992, finishedOrder: [], playerHold: { steer: 0, throttle: 0.25, brake: 0, drift: false, item: false },
  };
  createRivals(route, karts);
  updateStandings(race);
  race.emit = (type, a, b) => emit(race, type, a, b);
  return race;
}

export function createRaceAt(route, opts) {
  const race = createRace(route, opts);
  race.phase = 'race'; race.countdown = 0;
  return race;
}

export function emit(race, type, a, b) {
  const fx = race.fx;
  race.events.push({ type, t: race.time });
  if (race.events.length > 48) race.events.shift();
  switch (type) {
    case 'hit': {
      const k = a;
      addPop(fx, { text: 'QUAY VÒNG!', prog: k.prog, x: k.x, color: PALETTE.lemon, big: true });
      spawnBurst(fx, 'ring', k.prog, k.x, PALETTE.lemon, 10, 0.55);
      if (k.isPlayer) fx.shake = Math.max(fx.shake, 0.7); else fx.shake = Math.max(fx.shake, 0.2);
      break;
    }
    case 'blocked': {
      const k = a;
      addPop(fx, { text: 'ĐỠ ĐƯỢC!', prog: k.prog, x: k.x, color: '#8FE9FF', big: true });
      spawnBurst(fx, 'ring', k.prog, k.x, '#8FE9FF', 8, 0.5);
      break;
    }
    case 'turbo': {
      const k = a, lvl = b;
      const lv = DRIFT_LEVELS[lvl];
      addPop(fx, { text: `${lv.name.toUpperCase()}!`, prog: k.prog, x: k.x, color: lv.color, big: lvl === 3, size: lvl === 1 ? 24 : 0 });
      spawnBurst(fx, 'ring', k.prog, k.x, lv.color, 8, 0.42);
      break;
    }
    case 'pad': {
      addPop(fx, { text: 'TĂNG TỐC!', prog: a.prog, x: a.x, color: '#6BF2E2', big: true });
      spawnBurst(fx, 'ring', a.prog, a.x, '#6BF2E2', 9, 0.5);
      break;
    }
    case 'ramp': spawnBurst(fx, 'puff', a.prog, a.x, PALETTE.cream, 8, 0.5); break;
    case 'land': spawnBurst(fx, 'splash', a.prog, a.x, PALETTE.cream, 9, 0.5); if (a.isPlayer) fx.shake = Math.max(fx.shake, 0.25); break;
    case 'splash': addPop(fx, { text: 'TÕM!', prog: a.prog, x: a.x, color: '#BFF3E4', big: true }); spawnBurst(fx, 'splash', a.prog, a.x, '#BFF3E4', 10, 0.6); break;
    case 'crate': {
      const k = a, item = b && b.item;
      spawnBurst(fx, 'bubbles', k.prog, k.x, '#8FE9FF', 10, 0.55);
      if (item) { addPop(fx, { text: `+ ${ITEMS[item].name.toUpperCase()}`, prog: k.prog, x: k.x, color: ITEMS[item].color, size: 22 }); }
      break;
    }
    case 'conch': addPop(fx, { text: 'TÙ VÀ!', prog: a.prog, x: a.x, color: '#FF8A5C', big: true }); spawnBurst(fx, 'ring', a.prog, a.x, '#FF8A5C', 9, 0.5); break;
    case 'kelp': addPop(fx, { text: 'BẪY TẢO', prog: a.prog, x: a.x, color: '#7FE08A', size: 22 }); break;
    case 'shield': addPop(fx, { text: 'KHIÊN!', prog: a.prog, x: a.x, color: '#8FE9FF', big: true }); spawnBurst(fx, 'ring', a.prog, a.x, '#8FE9FF', 9, 0.5); break;
    case 'riptide': addPop(fx, { text: 'SÓNG CUỐN!', prog: a.prog, x: a.x, color: '#FFD257', big: true }); spawnBurst(fx, 'ring', a.prog, a.x, '#FFD257', 10, 0.55); fx.flash = Math.max(fx.flash, 0.22); fx.flashColor = '#FFE9A8'; break;
    case 'branchEnter': {
      const br = b;
      addPop(fx, { text: br.name.toUpperCase(), sub: 'LỐI TẮT!', prog: a.prog, x: a.x, color: '#FFD257', big: true });
      break;
    }
    case 'lap': {
      const k = a, lapNo = b;
      if (k.isPlayer) {
        if (lapNo === 2) race.banner = { text: 'VÒNG 2', sub: 'Bám sát làn trong nhé', age: 0, life: 1.5 };
        else if (lapNo === 3) race.banner = { text: 'VÒNG CUỐI', sub: 'Dốc hết sức nào!', age: 0, life: 1.8 };
      }
      break;
    }
    case 'finish': {
      const k = a;
      if (!race.finishedOrder.includes(k.id)) race.finishedOrder.push(k.id);
      if (k.isPlayer && race.phase === 'race') finishRace(race);
      break;
    }
    default: break;
  }
  if (race.onEvent) race.onEvent(type, a, b);
}

export function updateStandings(race) {
  const sorted = race.karts.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.prog - a.prog;
  });
  for (let i = 0; i < sorted.length; i++) sorted[i].place = i + 1;
  race.order = sorted;
}

function resolveContacts(race) {
  const ks = race.karts;
  for (let i = 0; i < ks.length; i++) {
    for (let j = i + 1; j < ks.length; j++) {
      const a = ks[i], b = ks[j];
      if (a.finished || b.finished) continue;
      if (Math.abs(a.prog - b.prog) > 2.3) continue;
      if (a.branch !== b.branch) continue;
      const dx = a.x - b.x;
      if (Math.abs(dx) >= 0.27) continue;
      const push = (0.27 - Math.abs(dx)) * 0.5 * Math.sign(dx || (a.index - b.index));
      const lim = a.branch > 0 ? 0.95 : TUNING.offroadClamp;
      a.x = clamp(a.x + push, -lim, lim);
      b.x = clamp(b.x - push, -lim, lim);
      a.speed *= 0.996; b.speed *= 0.996;
    }
  }
}

export function finishRace(race) {
  race.phase = 'finished'; race.endTimer = 0; race.goFlash = 0;
  const finished = race.karts.filter((k) => k.finished).sort((a, b) => a.finishTime - b.finishTime);
  const rest = race.karts.filter((k) => !k.finished).sort((a, b) => b.prog - a.prog);
  const order = finished.concat(rest);
  order.forEach((k, i) => { k.place = i + 1; });
  race.order = order;
  race.results = order.map((k) => ({
    index: k.index, id: k.id, kart: k.def.kart, driver: k.def.driver, place: k.place, isPlayer: k.isPlayer,
    timeMs: k.finished ? Math.round(k.finishTime * 1000) : null, color: k.def.body,
  }));
  race.playerPlace = race.player.place;
  race.totalMs = Math.round(race.player.finishTime * 1000);
  race.bestLapMs = Math.round(race.player.bestLapMs);
  race.stars = computeStars(race.playerPlace, race.totalMs, race.route.parMs);
  race.podium = race.results.slice(0, 3);
}

export function stepRace(race, playerControls, dt) {
  const fx = race.fx;
  if (race.phase === 'countdown') {
    race.countdown -= dt;
    const ci = Math.ceil(race.countdown);
    if (race.countdown > 0 && ci !== race.lastCountInt) { race.lastCountInt = ci; race.emit('count', ci); }
    if (race.countdown <= 0) { race.countdown = 0; race.phase = 'race'; race.goFlash = 0.95; race.emit('go'); }
    updateFx(fx, dt);
    return;
  }
  if (race.phase === 'finished') {
    race.endTimer += dt;
    for (const k of race.karts) {
      if (k.isPlayer) continue;
      stepKart(race, k, rivalInputs(race, k), dt);
    }
    stepKart(race, race.player, race.playerHold, dt);
    updateItems(race, dt);
    updateFx(fx, dt);
    if (race.endTimer >= TUNING.finishCoast) race.cardReady = true;
    return;
  }
  race.time += dt;
  if (race.goFlash > 0) race.goFlash = Math.max(0, race.goFlash - dt);
  if (race.banner) { race.banner.age += dt; if (race.banner.age >= race.banner.life) race.banner = null; }
  for (const k of race.karts) {
    const ctrl = k.isPlayer ? (playerControls || race.playerHold) : rivalInputs(race, k);
    k.ctrl = ctrl;
    if (k.isPlayer && ctrl.item && k.item) useItem(race, k);
    stepKart(race, k, ctrl, dt);
    if (race.phase !== 'race') break;
  }
  if (race.phase === 'race') {
    resolveContacts(race);
    updateItems(race, dt);
    updateStandings(race);
  }
  updateFx(fx, dt);
}

/** Debug snapshot of the race for tests and the debug hook (no gameplay code reads it). */
export function raceSnapshot(race) {
  const p = race.player;
  return {
    phase: race.phase, time: race.time, countdown: race.countdown, goFlash: race.goFlash,
    cardReady: race.cardReady, playerPlace: race.playerPlace, stars: race.stars, totalMs: race.totalMs,
    bestLapMs: race.bestLapMs, lap: clamp(Math.floor(p.prog / race.track.length) + 1, 1, LAPS),
    lapRaw: Math.floor(p.prog / race.track.length) + 1, prog: p.prog, dist: p.dist, x: p.x, speed: p.speed,
    kmh: Math.round(Math.abs(p.speed) * TUNING.kmh), drift: { active: p.drift.active, level: p.drift.level, charge: p.drift.charge, dir: p.drift.dir },
    boostTimer: p.boostTimer, boostPower: p.boostPower, boostKind: p.boostKind, item: p.item, shield: p.shield,
    spinTimer: p.spinTimer, spinCount: p.spinCount, invuln: p.invuln, airTimer: p.airTimer, offroad: p.offroad,
    branch: p.branch, shortcuts: p.shortcuts.slice(), hitLog: p.hitLog.slice(), spash: p.splash,
    rivals: race.karts.filter((k) => !k.isPlayer).map((k) => ({
      id: k.id, place: k.place, prog: k.prog, x: k.x, speed: k.speed, spinTimer: k.spinTimer, spinCount: k.spinCount,
      item: k.item, drift: k.drift.active, driftLevel: k.drift.level, boostTimer: k.boostTimer, lap: Math.floor(k.prog / race.track.length) + 1,
    })),
    order: race.order.map((k) => k.id),
    results: race.results, banner: race.banner ? race.banner.text : null,
    traps: race.items.traps.length, waves: race.items.waves.length, cratesActive: race.items.crates.filter((c) => c.active).length,
  };
}
