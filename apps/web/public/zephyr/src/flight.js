import { CRAFT, PHYS, SCORE } from './config.js';
import { DEG, KT, clamp, damp, wrapPi, TAU, lerp } from './util.js';
export function createFlight(mission, world) {
  return {
    missionId: mission.id, phase: 'fly', t: 0, time: 0,
    x: world.start.x, z: world.start.z, y: world.start.y, hdg: world.start.hdg, pitch: 0, roll: 0, speed: world.start.speed, vy: 0,
    throttle: 'cruise', fuel: mission.fuel, hull: 3, activeRing: 0, ringsHit: 0, perfects: 0, bounced: false, landed: false, stalled: false, engineOn: true,
    score: 0, stormLeft: mission.stormClock || 0, windX: 0, windZ: 0, events: [], toasts: [],
    shake: 0, strikeCd: 0, bounceCd: 0, passFlash: null, warnedLowFuel: false, warnedStorm: false,
    breakdown: null, outcome: null, tip: mission.tip, trailL: [], trailR: [],
    lastInput: { steer: 0, pitch: 0, boost: false, brake: false },
  };
}
function pushToast(f, title, sub, tone = 'amber', dur = 2.1) {
  f.toasts.push({ title, sub, tone, t: dur, max: dur });
  if (f.toasts.length > 3) f.toasts.shift();
}
const emit = (f, ev) => { f.events.push(ev); };
const CRASH_COPY = {
  dawn: ['Rơi xuống thung lũng', 'Máy bay rơi xuống đồng cỏ.'],
  ember: ['Va vào đáy hẻm núi', 'Máy bay hạ quá thấp trong hẻm núi.'],
  aurora: ['Rơi xuống vịnh', 'Máy bay rơi xuống vùng nước băng giá.'],
};
function lose(f, kind, title, detail) {
  if (f.phase === 'lost' || f.phase === 'won' || f.phase === 'rollout') return;
  f.phase = 'lost'; f.outcome = { kind, title, detail }; f.shake = 1; emit(f, { type: 'lost', kind });
}
function crashGround(f, mission) {
  if (f.stalled) return lose(f, 'stall', 'Mất lực nâng', 'Dưới 58 kt, máy bay mất lực nâng. Hạ mũi để tăng tốc.');
  const [title, detail] = CRASH_COPY[mission.theme];
  return lose(f, 'crash', title, detail + (f.fuel <= 0.01 ? ' Bình xăng đã cạn.' : ''));
}
function finishWin(f, mission) {
  if (f.phase === 'won') return;
  const hullBonus = f.hull * SCORE.hullPip, fuelBonus = Math.round(f.fuel * SCORE.fuelPerPct);
  const stormBonus = mission.mode === 'storm' ? Math.round(Math.max(0, f.stormLeft) * SCORE.stormPerSecond) : 0;
  f.landing = f.landing || { total: 0, greased: false, sink: 0, speedKt: 0, across: 0 };
  f.breakdown = {
    rings: f.ringsHit, ringPts: f.ringsHit * SCORE.ring, perfects: f.perfects, perfectPts: f.perfects * SCORE.perfect,
    landingPts: f.landing.total, greased: f.landing.greased, hull: f.hull, hullBonus, fuel: f.fuel, fuelBonus, stormBonus, stormLeft: f.stormLeft,
  };
  f.score += hullBonus + fuelBonus + stormBonus;
  f.stars = [true, f.hull === 3 && !f.bounced, f.score >= mission.aceScore];
  f.phase = 'won';
  emit(f, { type: 'won' });
}
export function starsForRun(f, mission) { return [true, f.hull === 3 && !f.bounced, f.score >= mission.aceScore]; }
export function stepFlight(f, input, dt, world, mission) {
  for (const tt of f.toasts) tt.t -= dt;
  while (f.toasts.length && f.toasts[0].t <= 0) f.toasts.shift();
  f.shake = Math.max(0, f.shake - dt * 2.6);
  if (f.passFlash) { f.passFlash.t += dt; if (f.passFlash.t > 1.1) f.passFlash = null; }
  if (f.phase === 'rollout' || f.phase === 'won') { stepRollout(f, dt, world, mission); return; }
  if (f.phase === 'lost') {
    f.t += dt;
    if (f.y > 0.4) { f.vy -= 14 * dt; f.y = Math.max(0.4, f.y + f.vy * dt); }
    f.roll += dt * 1.4; f.speed *= Math.exp(-1.8 * dt);
    f.x += Math.sin(f.hdg) * f.speed * dt; f.z += Math.cos(f.hdg) * f.speed * dt;
    return;
  }
  const prev = { x: f.x, y: f.y, z: f.z };
  const steer = clamp(input.steer || 0, -1, 1), pitchIn = clamp(input.pitch || 0, -1, 1);
  const boost = !!input.boost && f.engineOn, brake = !!input.brake;
  f.lastInput = { steer, pitch: pitchIn, boost, brake };
  f.t += dt; f.time += dt;
  f.strikeCd = Math.max(0, f.strikeCd - dt); f.bounceCd = Math.max(0, f.bounceCd - dt);
  const wAmp = mission.wind * (0.7 + 0.3 * Math.sin(f.t * 0.31 + 0.7) + 0.16 * Math.sin(f.t * 0.87));
  const wAng = mission.windDir * DEG + 0.2 * Math.sin(f.t * 0.17);
  f.windX = Math.sin(wAng) * wAmp; f.windZ = Math.cos(wAng) * wAmp;
  const bankTarget = steer * CRAFT.maxBank;
  f.roll = damp(f.roll, bankTarget, Math.abs(steer) > 0.05 ? CRAFT.bankRate : CRAFT.levelRate, dt);
  f.stalled = f.speed < CRAFT.stallSpeed;
  let pitchTarget = pitchIn * CRAFT.maxPitch, pitchRate = Math.abs(pitchIn) > 0.05 ? CRAFT.pitchRate : CRAFT.levelPitchRate;
  if (f.stalled) { pitchTarget = -0.34; pitchRate = 3.4; }
  f.pitch = damp(f.pitch, pitchTarget, pitchRate, dt);
  const speedFactor = clamp(CRAFT.cruise / Math.max(f.speed, 20), CRAFT.turnSpeedLo, CRAFT.turnSpeedHi);
  f.hdg = wrap360Rad(f.hdg + (f.roll / CRAFT.maxBank) * CRAFT.turnRateAtCruise * speedFactor * dt);
  let target = boost ? CRAFT.boost : brake ? CRAFT.brake : CRAFT.cruise, rate = boost ? CRAFT.boostResponse : 0.92;
  if (brake) rate = 1.25;
  if (!f.engineOn) { target = CRAFT.glide; rate = CRAFT.idleResponse; }
  let acc = (target - f.speed) * rate - 9.81 * Math.sin(f.pitch) * CRAFT.gravityOnSpeed - Math.abs(f.roll / CRAFT.maxBank) * PHYS.bankDrag;
  if (brake && f.speed > target) acc -= 4.4;
  if (boost && f.speed > target) acc = Math.min(acc, 0);
  f.speed = clamp(f.speed + acc * dt, 22, CRAFT.maxSpeed);
  const bankFrac = Math.abs(f.roll) / CRAFT.maxBank;
  f.vy = f.speed * Math.sin(f.pitch) * CRAFT.climbEfficiency - Math.pow(bankFrac, 1.6) * CRAFT.bankSink * clamp(f.speed / CRAFT.cruise, 0.55, 1.3);
  if (f.stalled) f.vy = Math.min(f.vy, -11);
  if (f.fuel > 0) {
    const burn = boost ? CRAFT.fuelBoost : brake ? CRAFT.fuelBrake : CRAFT.fuelCruise;
    f.fuel = Math.max(0, f.fuel - (burn + 0.1 * bankFrac) * dt);
    if (f.fuel <= 0) {
      f.engineOn = false; pushToast(f, 'ĐỘNG CƠ TẮT', 'Hết xăng, lượn xuống đường băng', 'coral', 3.2); emit(f, { type: 'engine-out' });
    } else if (f.fuel < 20 && !f.warnedLowFuel) {
      f.warnedLowFuel = true; pushToast(f, 'ÍT XĂNG', 'Xuyên vòng tiếp theo để nạp xăng', 'coral', 2.4); emit(f, { type: 'low-fuel' });
    }
  }
  f.throttle = !f.engineOn ? 'glide' : boost ? 'boost' : brake ? 'brake' : 'cruise';
  f.x += (Math.sin(f.hdg) * f.speed + f.windX * PHYS.windResponse) * dt;
  f.z += (Math.cos(f.hdg) * f.speed + f.windZ * PHYS.windResponse) * dt;
  f.y += f.vy * dt;
  recordTrails(f);
  if (mission.mode === 'storm') {
    f.stormLeft -= dt;
    if (f.stormLeft < 12 && !f.warnedStorm) {
      f.warnedStorm = true; pushToast(f, 'BÃO ĐANG ĐẾN', 'Vòng tiếp theo cho thêm thời gian', 'coral', 2.2); emit(f, { type: 'storm-warning' });
    }
    if (f.stormLeft <= 0) {
      f.stormLeft = 0;
      lose(f, 'storm', 'Bão đã đuổi kịp', 'Cơn bão đã đuổi kịp. Mỗi vòng sáng cho thêm 7 giây.');
      return;
    }
  }
  if (f.stalled) {
    if (!f.stallWarned) { f.stallWarned = true; pushToast(f, 'MẤT LỰC NÂNG', 'Hạ mũi, giữ tốc độ trên 58 kt', 'coral', 2.0); emit(f, { type: 'stall' }); }
  } else f.stallWarned = false;
  const ring = f.activeRing < world.rings.length ? world.rings[f.activeRing] : null;
  if (ring) {
    const s0 = (prev.x - ring.x) * ring.nx + (prev.z - ring.z) * ring.nz, s1 = (f.x - ring.x) * ring.nx + (f.z - ring.z) * ring.nz;
    if (s0 < 0 && s1 >= 0) {
      const k = -s0 / (s1 - s0), ix = lerp(prev.x, f.x, k), iy = lerp(prev.y, f.y, k), iz = lerp(prev.z, f.z, k);
      const radial = Math.sqrt((ix - ring.x) ** 2 + (iy - ring.y) ** 2 + (iz - ring.z) ** 2);
      if (radial <= ring.r * 1.06) collectRing(f, ring, radial, world, mission);
    }
  }
  if (f.strikeCd <= 0) {
    for (const o of world.obstacles) {
      if (f.y > o.h + 1.5) continue;
      const dx = f.x - o.x, dz = f.z - o.z, rr = o.r + CRAFT.strikeClearance;
      if (dx * dx + dz * dz < rr * rr) {
        f.hull -= 1; f.strikeCd = 1.5; f.speed *= 0.66;
        f.roll += dx * Math.cos(f.hdg) - dz * Math.sin(f.hdg) > 0 ? 0.22 : -0.22;
        f.shake = 1; emit(f, { type: 'strike' });
        if (f.hull <= 0) { lose(f, 'struck', 'Va chạm với đá', 'Ba lần va đá làm máy bay hỏng. Hãy tránh xa cột đá.'); return; }
        pushToast(f, 'VA ĐÁ', `Thân -1 · còn ${f.hull}`, 'coral', 2.2);
        break;
      }
    }
  }
  const rw = world.runway, dxr = f.x - rw.x, dzr = f.z - rw.z;
  const along = dxr * rw.dirX + dzr * rw.dirZ, across = dxr * rw.rightX + dzr * rw.rightZ;
  const onStrip = along >= 0 && along <= rw.length && Math.abs(across) <= rw.width / 2 + 1.5;
  if (f.y <= 1.05 && f.bounceCd <= 0) {
    if (onStrip) {
      const off = Math.abs(wrapPi(f.hdg - rw.hdg)), speedKt = f.speed * KT, sink = -f.vy, maxKt = mission.landing.maxKt;
      if (sink > CRAFT.landMaxSink) {
        lose(f, 'hard', 'Hạ cánh quá mạnh', `Tốc độ rơi ${sink.toFixed(1)} m/s vượt giới hạn ${CRAFT.landMaxSink} m/s. Hãy hạ nhẹ hơn.`);
        return;
      }
      if (speedKt > maxKt + 0.5) {
        f.bounced = true; f.speed *= 0.8; f.y = CRAFT.bounceAlt; f.vy = 3.4; f.pitch = 0.15; f.bounceCd = 0.85; f.shake = 0.7;
        emit(f, { type: 'bounce', speedKt });
        pushToast(f, 'QUÁ NHANH', `${Math.round(speedKt)} kt · giữ Z để giảm dưới ${maxKt} kt`, 'coral', 2.8);
        return;
      }
      if (off > CRAFT.landMaxHeading) {
        lose(f, 'skid', 'Hạ cánh lệch hướng', `Máy bay lệch ${Math.round(off / DEG).toFixed(0)}°. Hãy căn giữa đường băng.`);
        return;
      }
      touchdown(f, world, mission, { along, across, speedKt, sink });
      return;
    }
    crashGround(f, mission);
    return;
  }
  if (f.y <= 0.35) crashGround(f, mission);
}
function wrap360Rad(a) { a = a % TAU; return a < 0 ? a + TAU : a; }
function recordTrails(f) {
  const rx = Math.cos(f.hdg) * 3.7, rz = -Math.sin(f.hdg) * 3.7, lift = 0.9 + Math.sin(f.roll) * 2.2;
  const tx = Math.sin(f.hdg) * 0.6, tz = Math.cos(f.hdg) * 0.6;
  f.trailL.push({ x: f.x - rx + tx, y: f.y + lift, z: f.z - rz + tz });
  f.trailR.push({ x: f.x + rx + tx, y: f.y - lift, z: f.z + rz + tz });
  if (f.trailL.length > 18) f.trailL.shift();
  if (f.trailR.length > 18) f.trailR.shift();
}
function collectRing(f, ring, radial, world, mission) {
  const perfect = radial <= ring.r * CRAFT.perfectFrac, pts = SCORE.ring + (perfect ? SCORE.perfect : 0);
  f.score += pts; f.ringsHit += 1; if (perfect) f.perfects += 1;
  f.fuel = Math.min(100, f.fuel + mission.ringRefuel);
  f.activeRing += 1;
  f.passFlash = { x: ring.x, y: ring.y, z: ring.z, t: 0, perfect, r: ring.r };
  f.shake = Math.max(f.shake, perfect ? 0.25 : 0.15);
  emit(f, { type: 'ring', perfect, index: ring.i, pts });
  let sub = perfect ? `CHÍNH XÁC +${pts}` : `+${pts}`;
  if (mission.mode === 'storm') {
    f.stormLeft = Math.min(130, f.stormLeft + mission.stormPerRing); f.warnedStorm = false; sub += ` · +${mission.stormPerRing}s`;
    emit(f, { type: 'storm-ring' });
  }
  pushToast(f, `VÒNG ${ring.i + 1}/${world.rings.length}`, sub, perfect ? 'gold' : 'amber', 1.9);
  if (f.activeRing >= world.rings.length) {
    emit(f, { type: 'final-ring' });
    pushToast(f, 'ĐƯỜNG BĂNG PHÍA TRƯỚC', `Hạ nhẹ tại ${world.runway.name}`, 'mint', 3.0);
  }
}
function touchdown(f, world, mission, info) {
  const rw = world.runway, centered = 1 - clamp(Math.abs(info.across) / (rw.width / 2), 0, 1);
  const gentle = 1 - clamp(info.sink / CRAFT.landMaxSink, 0, 1);
  const greased = info.sink <= CRAFT.landSmoothSink && info.speedKt <= CRAFT.landSmoothSpeedKt && Math.abs(info.across) <= rw.width * 0.26;
  const total = SCORE.landBase + (greased ? SCORE.landGreased : 0) + Math.round(centered * 40 + gentle * 60);
  f.score += total;
  f.landing = { total, base: SCORE.landBase, greased, sink: info.sink, speedKt: info.speedKt, across: info.across, along: info.along };
  f.landed = true; f.phase = 'rollout'; f.rolloutT = 0; f.y = CRAFT.touchdownAlt; f.vy = 0; f.pitch = 0.02; f.roll = 0; f.hdg = rw.hdg; f.shake = 0.55;
  emit(f, { type: 'touchdown', greased, speedKt: info.speedKt, sink: info.sink });
  pushToast(f, 'CHẠM ĐẤT', `${Math.round(info.speedKt)} kt · ${info.sink.toFixed(1)} m/s rơi${greased ? ' · ÊM ÁI' : ''}`, 'mint', 2.4);
}
function stepRollout(f, dt, world, mission) {
  const rw = world.runway;
  f.rolloutT += dt; f.t += dt; f.roll = damp(f.roll, 0, 9, dt); f.pitch = damp(f.pitch, 0.025, 5, dt); f.vy = 0; f.y = CRAFT.touchdownAlt; f.throttle = 'brake';
  if (f.phase === 'rollout') {
    f.hdg = damp(f.hdg, rw.hdg, 7, dt);
    f.speed = Math.max(0, f.speed - (CRAFT.rolloutDecel + f.speed * 0.03) * dt);
    f.x += rw.dirX * f.speed * dt; f.z += rw.dirZ * f.speed * dt;
    if (f.rolloutT >= CRAFT.rolloutTime || f.speed < 7) finishWin(f, mission);
  } else {
    f.speed = Math.max(0, f.speed - (CRAFT.rolloutDecel + f.speed * 0.03) * dt);
    f.x += rw.dirX * f.speed * dt; f.z += rw.dirZ * f.speed * dt;
  }
}
export function tipForLoss(outcome, mission) {
  switch (outcome.kind) {
    case 'hard': return 'Nâng mũi nhẹ, giảm tốc độ rơi xuống dưới 6 m/s trước khi chạm đất.';
    case 'skid': return 'Căn thẳng đường băng và giữ cánh ngang trước khi chạm đất.';
    case 'struck': return 'Hãy giữ khoảng cách với các cột đá khi xuyên vòng.';
    case 'storm': return 'Giữ Space để tăng tốc đoạn thẳng. Mỗi vòng cho thêm 7 giây.';
    case 'stall': return 'Nếu tốc độ dưới 58 kt, hạ mũi để đổi độ cao lấy tốc độ.';
    default: return mission.tip;
  }
}
