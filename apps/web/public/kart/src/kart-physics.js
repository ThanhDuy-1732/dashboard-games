// Kart physics in track coordinates: throttle/brake/reverse, steering, hop -> drift -> Spark
// Charge (Fizz / Crackle / Riptide) -> mini-turbo on release, boost surges, tide-jet pads,
// driftwood ramp air, off-road drag, shortcut entry/exit, lap crossing and single-spin hits.
import { STAGE, TUNING, LAPS } from './config.js';
import { clamp, lerp, mod, sign, TAU } from './util.js';
import { beginWarp, stepView, shortcutAt, lapDelta } from './track.js';

export function createKart(def, index, isPlayer, grid) {
  return {
    def, id: def.id, index, isPlayer, place: 1,
    prog: -grid.back, dist: 0, x: grid.x, speed: 0, speedMul: 1,
    steerVis: 0, driftVisual: 0, branch: 0, branchB: 0,
    drift: { active: false, dir: 0, charge: 0, level: 0, hop: 0, time: 0, cooldown: 0 },
    boostTimer: 0, boostPower: 0, boostKind: '', riptide: false, miniTurboT: 0, lastTurboLevel: 0,
    invuln: 0, spinTimer: 0, spinCount: 0, spinAngle: 0, shield: 0,
    item: null, itemFlash: 0, itemTimer: 0, itemAge: 0,
    airTimer: 0, airMax: 0, splash: 0, offroad: false,
    finished: false, finishTime: 0, lap: 1, lapStart: 0, lapTimes: [], bestLapMs: 0, lastLapMs: 0, wrongWay: 0,
    hitLog: [], branchCount: 0, shortcuts: [],
    vis: { lean: 0, bob: 0, exhaust: 0 },
  };
}

export function chargeLevel(charge) {
  const c = TUNING.chargeLevels;
  return charge >= c[2] ? 3 : charge >= c[1] ? 2 : charge >= c[0] ? 1 : 0;
}

export function startDrift(k, dir) {
  const d = k.drift;
  d.active = true; d.dir = dir; d.charge = 0; d.level = 0; d.time = 0; d.hop = TUNING.hopTime; d.cooldown = 0;
}

export function cancelDrift(k) {
  const d = k.drift;
  d.active = false; d.dir = 0; d.charge = 0; d.level = 0; d.hop = 0; d.time = 0; d.cooldown = TUNING.hopTime;
}

/** End a drift; if it charged at least Fizz, fire the matching mini-turbo. */
export function releaseDrift(race, k) {
  const d = k.drift, lvl = d.level;
  cancelDrift(k);
  if (lvl >= 1 && k.speed > 4 && k.spinTimer <= 0) {
    applyBoost(race, k, TUNING.boostPower[lvl - 1], TUNING.boostTime[lvl - 1], 'drift');
    k.miniTurboT = TUNING.boostTime[lvl - 1];
    k.lastTurboLevel = lvl;
    race.emit('turbo', k, lvl);
  }
  return lvl;
}

/** Apply or refresh a speed surge; the strongest active surge wins, equal ones extend. */
export function applyBoost(race, k, power, time, kind) {
  const active = k.boostTimer > 0;
  if (!active || power > k.boostPower + 1e-6) {
    k.boostPower = power; k.boostTimer = time; k.boostKind = kind;
    k.riptide = kind === 'riptide';
  } else if (Math.abs(power - k.boostPower) <= 1e-6) {
    k.boostTimer = Math.max(k.boostTimer, time);
    if (kind === 'riptide') k.riptide = true;
  }
}

/** A hit spins the kart exactly once (0.7 s 360 deg), cuts speed, grants post-spin blink; a shield absorbs it. */
export function applyHit(race, k, source) {
  if (k.finished) return 'ignored';
  if (k.spinTimer > 0 || k.invuln > 0) return 'ignored';
  if (k.shield > 0) {
    k.shield = 0;
    k.hitLog.push({ t: race.time, result: 'blocked', source });
    race.emit('blocked', k, source);
    return 'blocked';
  }
  cancelDrift(k);
  k.spinTimer = TUNING.spinTime; k.spinAngle = 0.001; k.spinCount += 1;
  k.speed *= TUNING.spinSpeedCut;
  k.boostTimer = 0; k.boostPower = 0; k.riptide = false; k.boostKind = ''; k.miniTurboT = 0;
  k.airTimer = 0;
  k.hitLog.push({ t: race.time, result: 'spun', source });
  race.emit('hit', k, source);
  return 'spun';
}

function crossed(T, s, prevDist, dist, speed) {
  if (speed <= 0) return false;
  const prev = lapDelta(T, s, prevDist), now = lapDelta(T, s, dist);
  // forward crossing of s: prev just behind (negative), now at/after 0 within one step
  return prev < 0 && now >= 0 && now < 3.0 && now >= prev - 0.001;
}

export function stepKart(race, k, ctrl, dt) {
  const T = race.track, U = TUNING;
  const racing = race.phase === 'race' || race.phase === 'finished';
  // timers
  if (k.invuln > 0) k.invuln = Math.max(0, k.invuln - dt);
  if (k.shield > 0) k.shield = Math.max(0, k.shield - dt);
  if (k.itemFlash > 0) k.itemFlash = Math.max(0, k.itemFlash - dt);
  if (k.splash > 0) k.splash = Math.max(0, k.splash - dt);
  if (k.miniTurboT > 0) k.miniTurboT = Math.max(0, k.miniTurboT - dt);
  if (k.drift.cooldown > 0 && !k.drift.active) k.drift.cooldown = Math.max(0, k.drift.cooldown - dt);
  if (k.boostTimer > 0) {
    k.boostTimer -= dt;
    if (k.boostTimer <= 0) { k.boostTimer = 0; k.boostPower = 0; k.boostKind = ''; k.riptide = false; }
  }
  if (k.spinTimer > 0) {
    k.spinTimer = Math.max(0, k.spinTimer - dt);
    k.spinAngle = TAU * (1 - k.spinTimer / U.spinTime);
    if (k.spinTimer === 0) { k.spinAngle = 0; k.invuln = Math.max(k.invuln, U.invulnTime); }
  }
  if (k.airTimer > 0) {
    k.airTimer = Math.max(0, k.airTimer - dt);
    if (k.airTimer === 0) race.emit('land', k);
  }
  if (!racing || race.phase === 'countdown') { k.speed = 0; return; }

  let steer = clamp(ctrl.steer, -1, 1);
  if (k.spinTimer > 0) steer = 0;
  k.steerVis = lerp(k.steerVis, steer, 1 - Math.exp(-dt * 12));
  const boostOn = k.boostTimer > 0;

  // ---- drift state machine -------------------------------------------------------------
  const driftHeld = !!ctrl.drift && k.spinTimer <= 0 && k.splash <= 0 && !(ctrl.brake > 0 && k.speed < 2);
  if (!k.drift.active) {
    if (driftHeld && Math.abs(steer) > 0.25 && k.speed > U.driftMinSpeed && k.drift.cooldown <= 0) {
      startDrift(k, sign(steer));
      race.emit('hop', k);
    }
  } else {
    const d = k.drift;
    d.hop = Math.max(0, d.hop - dt);
    if (!driftHeld || k.speed < U.driftMinSpeed || k.spinTimer > 0 || k.splash > 0 || k.airTimer > 0.05) {
      if (driftHeld && k.speed < U.driftMinSpeed && k.spinTimer <= 0) cancelDrift(k);
      else releaseDrift(race, k);
    } else {
      d.time += dt;
      const prevLevel = d.level;
      // charge builds only while not already surging, so a boost cannot be chained forever
      if (k.boostTimer <= 0) d.charge = Math.min(U.chargeLevels[2] + 0.75, d.charge + dt);
      d.level = chargeLevel(d.charge);
      if (d.level > prevLevel) race.emit('chargeLevel', k, d.level);
    }
  }
  k.driftVisual = lerp(k.driftVisual, k.drift.active ? k.drift.dir * (0.55 + 0.45 * clamp(k.drift.charge / 1.4, 0, 1)) : 0, 1 - Math.exp(-dt * 9));

  // ---- lateral movement ------------------------------------------------------------------
  if (k.airTimer <= 0 && k.spinTimer <= 0) {
    let lateral;
    if (k.drift.active) {
      // holding the drift adds sideways slide in its direction; steering into it tightens, counter-steering eases it
      lateral = k.drift.dir * 0.9 + steer * U.steerRate * 0.88;
    } else {
      lateral = steer * U.steerRate;
    }
    if (k.splash > 0) lateral *= 0.35;
    const scale = clamp(k.speed / U.baseTop, 0.22, 1.12);
    k.x += lateral * dt * scale;
  }

  // ---- longitudinal speed ---------------------------------------------------------------
  let targetMax = U.baseTop * (k.speedMul || 1) * (1 + (boostOn ? k.boostPower : 0));
  const offroad = k.branch === 0 && Math.abs(k.x) > 1.0;
  k.offroad = offroad;
  const riptideOn = k.riptide && boostOn;
  if (offroad && !riptideOn) targetMax *= U.offroadCap;
  if (k.drift.active) targetMax *= U.driftSpeedKeep;
  if (k.spinTimer > 0) targetMax *= 0.5;
  if (k.splash > 0) targetMax *= 0.55;

  if (k.spinTimer > 0) {
    k.speed = Math.max(0, k.speed - 7.5 * dt);
  } else if (ctrl.throttle > 0) {
    const accel = U.accel * (boostOn ? 1.5 : 1);
    if (k.speed < targetMax) {
      const gap = targetMax - k.speed;
      k.speed = Math.min(targetMax, k.speed + accel * dt * (0.35 + 0.65 * clamp(gap / 5, 0, 1)));
    }
  } else if (ctrl.brake > 0) {
    if (k.speed > 0.5) k.speed = Math.max(0, k.speed - U.brake * dt);
    else k.speed = Math.max(-U.reverseTop, k.speed - U.accel * 0.55 * dt);
  } else {
    const drag = U.coastDrag + (offroad && !riptideOn ? 8 : 0);
    k.speed = k.speed > 0 ? Math.max(0, k.speed - drag * dt) : Math.min(0, k.speed + drag * dt);
  }
  if (k.speed > targetMax) k.speed = Math.max(targetMax, k.speed - (offroad && !riptideOn ? 24 : 11) * dt);

  // lateral clamp: narrow shortcut ribbons pin the kart inside; off-road clamps at 1.35
  const limit = k.branch > 0 ? 0.95 : U.offroadClamp;
  k.x = clamp(k.x, -limit, limit);

  // ---- advance along the strip ----------------------------------------------------------
  const prevDist = k.dist, prevProg = k.prog;
  if (k.warp && (k.warp.left -= dt / 0.6) <= 0) k.warp = null;
  if (k.branch > 0) {
    const br = T.branches[k.branch - 1];
    k.branchB += k.speed * dt;
    k.dist = mod(br.sStart + (k.branchB / br.length) * (br.sEnd - br.sStart), T.length);
    k.prog += k.speed * dt * br.ratio;
    if (k.branchB >= br.length) {
      const settle = beginWarp(T, k);
      k.branch = 0; k.branchB = 0; k.dist = mod(br.sEnd, T.length);
      settle();
    }
  } else {
    const ds = k.speed * dt;
    k.prog += ds;
    k.dist = mod(k.dist + ds, T.length);
    if (k.spinTimer <= 0) {
      const br = shortcutAt(T, k.dist, k.x, k.speed);
      if (br) {
        const settle = beginWarp(T, k);
        k.branch = br.index; k.branchB = 0; k.branchCount += 1;
        settle();
        k.shortcuts.push({ id: br.id, lap: k.lap });
        if (br.air > 0) { k.airTimer = br.air; k.airMax = br.air; }
        race.emit('branchEnter', k, br);
      }
    }
  }

  if (k.isPlayer) stepView(T, k, STAGE.CAM_BACK, dt);

  // ---- world objects on the main strip (skipped while on a shortcut) --------------------
  if (k.branch === 0 && k.speed > 0) {
    for (const ramp of T.ramps) {
      if (!crossed(T, ramp.s, prevDist, k.dist, k.speed)) continue;
      if (Math.abs(k.x - ramp.x) > ramp.half) continue;
      if (ramp.gap) {
        if (k.speed < U.gapMinSpeed) {
          k.speed *= 0.6; k.splash = 0.65;
          race.emit('splash', k);
        }
      } else if (k.speed >= U.rampMinSpeed && k.airTimer <= 0) {
        k.airTimer = U.rampAir; k.airMax = U.rampAir;
        race.emit('ramp', k, ramp);
      }
    }
    for (const pad of T.pads) {
      if (pad.branch !== 0) continue;
      if (!crossed(T, pad.s, prevDist, k.dist, k.speed)) continue;
      if (Math.abs(k.x - pad.x) > pad.half) continue;
      applyBoost(race, k, U.padPower, U.padTime, 'pad');
      race.emit('pad', k, pad);
    }
  } else if (k.branch > 0) {
    for (const pad of T.pads) {
      if (pad.branch !== k.branch) continue;
      const prevB = k.branchB - k.speed * dt;
      if (prevB < pad.s && k.branchB >= pad.s && Math.abs(k.x - pad.x) <= pad.half + 0.2) {
        applyBoost(race, k, U.padPower, U.padTime, 'pad');
        race.emit('pad', k, pad);
      }
    }
  }

  // ---- lap crossing, timer and finish ----------------------------------------------------
  const prevLap = Math.floor(prevProg / T.length), nowLap = Math.floor(k.prog / T.length);
  if (nowLap > prevLap && nowLap >= 1 && nowLap <= LAPS && !k.finished) {
    const lapMs = Math.max(0, (race.time - k.lapStart) * 1000);
    k.lapTimes.push(lapMs);
    k.lastLapMs = lapMs;
    if (!k.bestLapMs || lapMs < k.bestLapMs) k.bestLapMs = lapMs;
    k.lapStart = race.time;
    k.lap = clamp(nowLap + 1, 1, LAPS);
    race.emit('lap', k, nowLap + 1);
  }
  if (!k.finished && k.prog >= LAPS * T.length) {
    k.finished = true; k.finishTime = race.time; k.speed = Math.max(k.speed, 6);
    race.emit('finish', k);
  }
  if (k.speed < -2.5 && !k.finished) k.wrongWay = Math.min(1.5, k.wrongWay + dt); else k.wrongWay = Math.max(0, k.wrongWay - dt * 2);
  k.vis.lean = lerp(k.vis.lean, k.steerVis, 1 - Math.exp(-dt * 8));
}
