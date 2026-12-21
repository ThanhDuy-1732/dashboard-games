// Flight model and sortie rules for the Wren: throttle, bank-and-turn, climb, fuel, hull,
// ring gates, lantern pick-ups, squall cells, sea stacks, touchdown and the star rating.
// Pure simulation (no DOM) so the same code flies the browser, the shots and a Node check.

import { PHYS } from './config.js';
import { clamp, damp, wrapAngle, hash01 } from './util.js';

export function createFlight(world) {
  const s = world.route.start;
  return {
    x: s.x,
    y: s.y,
    z: s.z,
    heading: s.heading,
    bank: 0,
    steer: 0,
    lift: 0,
    pitchVis: 0,
    speed: PHYS.startSpeed,
    vy: 0,
    fuel: world.route.fuel,
    maxFuel: world.route.fuel,
    hull: PHYS.maxHull,
    score: 0,
    ringIndex: 0,
    ringsPassed: 0,
    lanternsGot: 0,
    state: 'flying',
    crashReason: '',
    crashKind: '',
    crashT: 0,
    rollT: 0,
    time: 0,
    stepCount: 0,
    boostOn: false,
    brakeOn: false,
    engineOut: false,
    invuln: 0,
    shake: 0,
    flash: 0,
    tooFastCool: 0,
    warnCool: 0,
    fuelStage: 0,
    missCool: 0,
    windX: 0,
    toasts: [],
    bursts: [],
    trailL: [],
    trailR: [],
    stars: 1,
    result: null,
  };
}

export function pushToast(flight, text, tone = 'gold', life = 2.4) {
  flight.toasts.push({ text, tone, age: 0, life });
  if (flight.toasts.length > 4) flight.toasts.shift();
}

function addBurst(flight, kind, x, y, z, life = 0.9, seed = 0) {
  flight.bursts.push({ kind, x, y, z, age: 0, life, seed });
  if (flight.bursts.length > 14) flight.bursts.shift();
}

function crash(flight, kind, reason, events) {
  if (flight.state !== 'flying') return;
  flight.state = 'crashed';
  flight.crashKind = kind;
  flight.crashReason = reason;
  flight.crashT = 0;
  flight.shake = 1.25;
  flight.flash = 0.7;
  addBurst(flight, kind === 'sea' || kind === 'cliff' ? 'splash' : 'hit', flight.x, Math.max(flight.y, 1), flight.z, 1.3, flight.stepCount);
  events.push({ type: 'crash', kind });
}

function finishRun(flight, world, events) {
  const ringScore = flight.ringsPassed * PHYS.ringScore;
  const lanternScore = flight.lanternsGot * PHYS.lanternScore;
  const hullBonus = flight.hull * PHYS.hullScore;
  const fuelBonus = Math.round(flight.fuel) * PHYS.fuelScore;
  const landing = PHYS.landingScore;
  const total = flight.score + landing + hullBonus + fuelBonus;
  const allRings = flight.ringsPassed === world.rings.length;
  const allLanterns = flight.lanternsGot === world.lanterns.length;
  let stars = 1;
  if (allRings) stars = 2;
  if (allRings && allLanterns && flight.hull === PHYS.maxHull) stars = 3;
  flight.score = total;
  flight.stars = stars;
  flight.state = 'finished';
  flight.result = {
    total,
    stars,
    landing,
    ringScore,
    lanternScore,
    hullBonus,
    fuelBonus,
    rings: flight.ringsPassed,
    ringsTotal: world.rings.length,
    lanterns: flight.lanternsGot,
    lanternsTotal: world.lanterns.length,
    hull: flight.hull,
    maxHull: PHYS.maxHull,
    fuelLeft: Math.round(flight.fuel),
    time: flight.time,
    allRings,
    allLanterns,
  };
  events.push({ type: 'finished', result: flight.result });
}

function stepRollout(flight, world, controls, dt, events) {
  const rw = world.runway;
  flight.rollT += dt;
  const brake = !!(controls && controls.brake);
  const decel = brake ? 25 : 18;
  flight.speed = Math.max(0, flight.speed - decel * dt);
  flight.heading = damp(flight.heading, 0, 3.2, dt);
  flight.x = damp(flight.x, rw.x, 2.6, dt);
  flight.bank = damp(flight.bank, 0, 6, dt);
  flight.lift = 0;
  flight.vy = 0;
  flight.y = rw.y;
  flight.z += Math.cos(flight.heading) * flight.speed * dt;
  if (flight.speed > 18 && flight.stepCount % 4 === 0) {
    addBurst(flight, 'dust', rw.x + (hash01(flight.stepCount, 3) - 0.5) * 5, rw.y + 0.4, flight.z - 2, 0.6, flight.stepCount);
  }
  if ((flight.rollT >= 1.45 && flight.speed <= 42) || flight.rollT >= 2.4) {
    finishRun(flight, world, events);
  }
}

// Advance one fixed step. Returns the list of gameplay events that happened this step.
export function stepFlight(flight, world, controls, dt, events = []) {
  flight.time += dt;
  flight.stepCount++;
  flight.invuln = Math.max(0, flight.invuln - dt);
  flight.shake = Math.max(0, flight.shake - dt * 1.9);
  flight.flash = Math.max(0, flight.flash - dt * 2.2);
  flight.tooFastCool = Math.max(0, flight.tooFastCool - dt);
  flight.warnCool = Math.max(0, flight.warnCool - dt);
  flight.missCool = Math.max(0, flight.missCool - dt);

  // Toasts and burst effects age in every state so the frame after a crash still animates.
  for (const t of flight.toasts) t.age += dt;
  flight.toasts = flight.toasts.filter((t) => t.age < t.life);
  for (const b of flight.bursts) b.age += dt;
  flight.bursts = flight.bursts.filter((b) => b.age < b.life);

  if (flight.state === 'crashed') {
    flight.crashT += dt;
    if (flight.crashKind === 'sea') {
      flight.y = Math.max(0, flight.y - 2.6 * dt);
      flight.speed = Math.max(0, flight.speed - 40 * dt);
    }
    flight.vy = 0;
    return events;
  }
  if (flight.state === 'rollout') {
    stepRollout(flight, world, controls, dt, events);
    sampleTrail(flight);
    return events;
  }
  if (flight.state === 'finished') return events;

  const steerIn = clamp(Number(controls.steer) || 0, -1, 1);
  const liftIn = clamp(Number(controls.lift) || 0, -1, 1);
  const boost = !!controls.boost && flight.fuel > 0 && !flight.engineOut;
  const brake = !!controls.brake && !boost && !flight.engineOut;
  flight.boostOn = boost;
  flight.brakeOn = brake;
  flight.steer = steerIn;
  flight.lift = liftIn;

  // Engine dies when the tank runs dry: the Wren glides down, it cannot climb.
  if (flight.fuel <= 0 && !flight.engineOut) {
    flight.engineOut = true;
    events.push({ type: 'engineout' });
  }

  // Bank, turn and speed.
  flight.bank = damp(flight.bank, steerIn * PHYS.bankMax, PHYS.bankRate, dt);
  let target;
  if (flight.engineOut) target = PHYS.glideSpeed;
  else if (boost) target = PHYS.boostSpeed;
  else if (brake) target = PHYS.brakeSpeed;
  else target = PHYS.cruiseSpeed;
  target -= Math.max(0, liftIn) * 11;
  target += Math.max(0, -liftIn) * 12;
  const accel = flight.engineOut ? 3 : boost ? PHYS.accelBoost : brake ? PHYS.accelBrake : PHYS.accelCruise;
  flight.speed += clamp(target - flight.speed, -accel * dt, accel * dt);

  const speedFactor = clamp(flight.speed / 98, 0.55, 1.32);
  flight.heading = wrapAngle(flight.heading + flight.bank * PHYS.turnRate * speedFactor * dt);

  // Climb and sink. A hard bank bleeds lift, so turning always costs altitude.
  const liftFactor = clamp(flight.speed / 98, 0.6, 1.2);
  let targetVy = liftIn * PHYS.climbGain * liftFactor - Math.abs(flight.bank) * PHYS.bankSink * 0.55;
  if (flight.engineOut) targetVy = Math.min(targetVy, -11);
  flight.vy = damp(flight.vy, targetVy, PHYS.pitchDamp, dt);
  flight.pitchVis = damp(flight.pitchVis, liftIn, 6, dt);

  // Wind gust drifts the aircraft sideways.
  let windX = 0;
  if (world.route.gust) {
    const g = world.route.gust;
    windX = Math.sin(flight.z * g.freq + g.phase) * g.amp;
  }
  flight.windX = windX;

  const prevZ = flight.z;
  flight.x += (Math.sin(flight.heading) * flight.speed + windX) * dt;
  flight.y += flight.vy * dt;
  flight.z += Math.cos(flight.heading) * flight.speed * dt;
  if (flight.z < -60) flight.z = -60;

  // Ceiling: thin air pushes the nose down.
  if (flight.y > PHYS.ceiling) {
    flight.y = PHYS.ceiling;
    flight.vy = Math.min(flight.vy, 0);
    if (flight.warnCool <= 0) {
      pushToast(flight, 'QUÁ CAO · HẠ XUỐNG', 'coral', 1.8);
      flight.warnCool = 2.2;
    }
  }

  // Fuel burn: boost and climbing drink it faster; rings top it back up.
  const burn = PHYS.fuelCruise + (boost ? PHYS.fuelBoost : 0) + Math.max(0, liftIn) * PHYS.fuelClimb;
  flight.fuel = Math.max(0, flight.fuel - burn * dt);
  if (!flight.engineOut) {
    if (flight.fuelStage === 0 && flight.fuel <= 26) {
      flight.fuelStage = 1;
      events.push({ type: 'lowfuel' });
    } else if (flight.fuelStage === 1 && flight.fuel <= 10) {
      flight.fuelStage = 2;
      events.push({ type: 'lowfuel' });
    }
  }

  // Low-altitude warning (not over the home plateau approach).
  const overHome = Math.abs(flight.x - world.runway.x) < 140 && flight.z > world.runway.z0 - 60;
  if (!overHome && flight.y < 10 && flight.vy < 0 && flight.warnCool <= 0) {
    pushToast(flight, 'KÉO LÊN · SÁT MẶT BIỂN', 'coral', 1.4);
    events.push({ type: 'pullup' });
    flight.warnCool = 1.6;
  }

  // ---- Rings: pass through the active gate in the right direction. ----
  const active = world.rings[flight.ringIndex];
  if (active && prevZ < active.z && flight.z >= active.z && Math.cos(flight.heading) > 0.25) {
    const off = Math.hypot(flight.x - active.x, flight.y - active.y);
    if (off <= active.r) {
      active.passed = true;
      flight.ringIndex++;
      flight.ringsPassed++;
      flight.score += PHYS.ringScore;
      flight.fuel = Math.min(flight.maxFuel, flight.fuel + PHYS.ringFuel);
      addBurst(flight, 'ring', active.x, active.y, active.z, 0.85, 100 + active.index);
      events.push({ type: 'ring', index: active.index, points: PHYS.ringScore, fuel: PHYS.ringFuel, rings: flight.ringsPassed });
    } else if (flight.missCool <= 0) {
      flight.missCool = 3.0;
      events.push({ type: 'ringmiss', index: active.index });
    }
  }

  // ---- Lanterns: glowing pick-ups strung between the waypoints. ----
  for (const l of world.lanterns) {
    if (l.taken) continue;
    const dx = flight.x - l.x;
    const dy = flight.y - l.y;
    const dz = flight.z - l.z;
    if (Math.abs(dz) < 14 && dx * dx + dy * dy + dz * dz < PHYS.lanternRadius * PHYS.lanternRadius) {
      l.taken = true;
      flight.lanternsGot++;
      flight.score += PHYS.lanternScore;
      addBurst(flight, 'lantern', l.x, l.y, l.z, 0.7, 200 + l.index);
      events.push({ type: 'lantern', index: l.index, points: PHYS.lanternScore, got: flight.lanternsGot });
    }
  }

  // ---- Touchdown, bounce or crash on the home airstrip. ----
  const rw = world.runway;
  const onStrip = Math.abs(flight.x - rw.x) <= rw.w / 2 + 3.2 && flight.z >= rw.z0 - 2 && flight.z <= rw.z1;
  if (flight.y <= rw.y + 0.45 && onStrip) {
    if (flight.tooFastCool <= 0) {
      if (flight.speed > PHYS.landingMaxSpeed) {
        flight.tooFastCool = 1.8;
        flight.y = rw.y + 5.0;
        flight.vy = 3.4;
        flight.shake = 0.5;
        addBurst(flight, 'dust', flight.x, rw.y + 0.3, flight.z, 0.7, flight.stepCount);
        events.push({ type: 'toofast', speed: flight.speed });
      } else if (flight.vy < -PHYS.landingMaxSink) {
        crash(flight, 'runway', 'Hạ quá dốc xuống đường băng', events);
      } else {
        flight.state = 'rollout';
        flight.y = rw.y;
        flight.vy = 0;
        flight.rollT = 0;
        flight.lift = 0;
        addBurst(flight, 'dust', flight.x, rw.y + 0.3, flight.z, 0.8, flight.stepCount);
        events.push({ type: 'land', speed: flight.speed, sink: flight.vy });
      }
    }
  }

  // ---- Terrain and sea. ----
  if (flight.state === 'flying') {
    // Home island cliff: below the plateau top and inside the grassy plateau footprint.
    // The runway corridor itself is judged by the touchdown rules above, not as a cliff.
    const hx = (flight.x - world.home.x) / (world.home.rx * 0.74);
    const hz = (flight.z - world.home.z) / (world.home.rz * 0.74);
    const inCorridor = Math.abs(flight.x - rw.x) <= rw.w / 2 + 3.2 && flight.z >= rw.z0 - 6 && flight.z <= rw.z1 + 6;
    if (!inCorridor && hx * hx + hz * hz < 1 && flight.y < world.home.h - 0.5) {
      crash(flight, 'cliff', 'Va vào vách đá ở đảo đích', events);
    }
    // Scenic islands: their dome surface.
    for (const isl of world.islands) {
      const dx = (flight.x - isl.x) / isl.rx;
      const dz = (flight.z - isl.z) / isl.rz;
      const d2 = dx * dx + dz * dz;
      if (d2 < 1) {
        const surf = isl.h * Math.pow(1 - Math.sqrt(d2), 1.05);
        if (flight.y < surf + 0.8) {
          crash(flight, 'ridge', 'Va vào sườn đảo', events);
          break;
        }
      }
    }
    // Sea.
    if (flight.state === 'flying' && flight.y <= 0.35) {
      crash(flight, 'sea', flight.engineOut ? 'Hết nhiên liệu và rơi xuống biển' : 'Rơi xuống biển, hãy giữ độ cao', events);
    }
  }

  // ---- Sea stacks and beacon islets. ----
  if (flight.state === 'flying' && flight.invuln <= 0) {
    for (const sp of world.spires) {
      const d = Math.hypot(flight.x - sp.x, flight.z - sp.z);
      if (d < sp.r * 0.92 + 1.4 && flight.y < sp.h + 2) {
        flight.hull--;
        flight.invuln = 1.5;
        flight.shake = 1.1;
        flight.flash = 0.5;
        flight.speed *= 0.7;
        addBurst(flight, 'hit', flight.x, flight.y, flight.z, 0.8, flight.stepCount);
        events.push({ type: 'spire', hull: flight.hull });
        // Nudge the nose away from the rock face.
        const desired = Math.atan2(flight.x - sp.x, flight.z - sp.z);
        flight.heading = wrapAngle(flight.heading + clamp(wrapAngle(desired - flight.heading), -0.4, 0.4) * 0.55);
        if (flight.hull <= 0) crash(flight, 'spire', 'Va vào cột đá biển', events);
        break;
      }
    }
  }

  // ---- Squall cells. ----
  if (flight.state === 'flying' && flight.invuln <= 0) {
    for (const q of world.squalls) {
      const d = Math.hypot(flight.x - q.x, flight.y - q.y, flight.z - q.z);
      if (d < q.r + 2.4) {
        flight.hull--;
        flight.invuln = 1.5;
        flight.shake = 1.25;
        flight.flash = 0.55;
        flight.speed *= 0.76;
        addBurst(flight, 'hit', flight.x, flight.y, flight.z, 0.8, flight.stepCount);
        events.push({ type: 'squall', hull: flight.hull });
        if (flight.hull <= 0) crash(flight, 'squall', 'Máy bay hỏng trong giông bão', events);
        break;
      }
    }
  }

  sampleTrail(flight);
  return events;
}

// Keep a short ribbon of past wingtip positions for the contrails.
function sampleTrail(flight) {
  if (flight.stepCount % 2 !== 0) return;
  const sinH = Math.sin(flight.heading);
  const cosH = Math.cos(flight.heading);
  const span = 6.4;
  const y = flight.y + 0.6;
  flight.trailL.push({ x: flight.x - cosH * span, y, z: flight.z + sinH * span });
  flight.trailR.push({ x: flight.x + cosH * span, y, z: flight.z - sinH * span });
  if (flight.trailL.length > 26) flight.trailL.shift();
  if (flight.trailR.length > 26) flight.trailR.shift();
  // Trails always belong to the aircraft: once it is gone they break off cleanly.
  if (flight.state === 'crashed') {
    flight.trailL.length = 0;
    flight.trailR.length = 0;
  }
}

// A tidy pursuit autopilot used by the screenshot scenes, e2e checks and the attract mode.
// It only produces the same control inputs a player gives: steer, climb/dive, boost, airbrake.
export function autoControls(flight, world, options = {}) {
  const rw = world.runway;
  const rings = world.rings;
  const onFinal = flight.ringIndex >= rings.length;
  let steer = 0;
  let lift = 0;
  let brake = false;
  let boost = false;

  if (flight.state === 'rollout') {
    return { steer: 0, lift: 0, boost: false, brake: flight.speed > 26 };
  }

  let tx, ty, tz;
  if (!onFinal) {
    const r = rings[flight.ringIndex];
    tx = r.x;
    ty = r.y;
    tz = r.z;
  } else {
    tx = rw.x;
    const dist = Math.max(0, rw.z0 - flight.z);
    tz = rw.z0 + 30;
    ty = rw.y + 0.25 + Math.max(0, dist) * 0.082;
  }
  const dx = tx - flight.x;
  const dz = tz - flight.z;
  const bearing = Math.atan2(dx, dz);
  // When the target is behind, turn the short way round.
  let diff = wrapAngle(bearing - flight.heading);
  if (world.route.gust) {
    // Crab against the crosswind so it does not drift the Wren off the centreline.
    const g = world.route.gust;
    const wind = Math.sin((flight.z + 20) * g.freq + g.phase) * g.amp;
    diff -= Math.asin(clamp(wind / Math.max(30, flight.speed), -0.5, 0.5));
  }
  if (onFinal) diff -= clamp((flight.x - rw.x) * 0.022, -0.32, 0.32);
  steer = clamp(diff * 2.6, -1, 1);

  if (onFinal) {
    // Deadbeat glide straight to the threshold: vertical speed proportional to (height above strip / distance left).
    brake = true;
    const vh = Math.max(8, Math.cos(flight.heading) * flight.speed);
    const floor = rw.y + 0.38;
    let wantVy;
    if (flight.z < rw.z0 - 25) {
      const dist = rw.z0 - 25 - flight.z;
      wantVy = clamp(-((flight.y - floor) * vh) / Math.max(dist + 55, 60), -13, 3);
      // Hold a little extra height until lined up with the centreline.
      if (Math.abs(diff) > 0.12) wantVy = Math.max(wantVy, -1.5);
    } else {
      wantVy = clamp((floor - flight.y) * 0.9, -9, 3.5);
    }
    lift = clamp((wantVy - flight.vy) * 0.34, -1, 1);
    if (options.boostFinal) boost = flight.z < rw.z0 - 500;
  } else {
    const ey = ty - flight.y;
    const wantVy = clamp(ey * 0.62, -14, 13);
    lift = clamp((wantVy - flight.vy) * 0.24 + clamp(ey, -6, 6) * 0.03, -1, 1);
    boost = !!options.boost;
  }
  return { steer, lift, boost, brake };
}
