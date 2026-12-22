// The Moon Gate: a crescent key socket, an eight-phase moon ring and a pull handle.
// The ring sleeps until the key is seated; the handle only yields at the full moon.
export const MOON_PHASES = [
  { key: 'new', name: 'Trăng non', short: 'TRĂNG NON', kind: 'new', waning: false },
  { key: 'waxing-crescent', name: 'Trăng khuyết đầu', short: 'KHUYẾT ĐẦU', kind: 'crescent', waning: false },
  { key: 'first-quarter', name: 'Thượng huyền', short: 'THƯỢNG HUYỀN', kind: 'quarter', waning: false },
  { key: 'waxing-gibbous', name: 'Trăng gần tròn', short: 'GẦN TRÒN', kind: 'gibbous', waning: false },
  { key: 'full', name: 'Trăng tròn', short: 'TRĂNG TRÒN', kind: 'full', waning: false },
  { key: 'waning-gibbous', name: 'Trăng khuyết dần', short: 'KHUYẾT DẦN', kind: 'gibbous', waning: true },
  { key: 'last-quarter', name: 'Hạ huyền', short: 'HẠ HUYỀN', kind: 'quarter', waning: true },
  { key: 'waning-crescent', name: 'Trăng tàn', short: 'TRĂNG TÀN', kind: 'crescent', waning: true },
];
export const FULL_MOON_INDEX = 4;
export const PHASE_COUNT = 8;
export function createMoonGate() {
  return { socketed: false, phase: 0, unlocked: false, ringAngle: 0, wrongShiver: 0, keySlide: 0, socketPulse: 0, handlePull: 0 };
}
export function phaseTargetAngle(phase) { return -(phase * Math.PI * 2) / PHASE_COUNT; }
export function socketKey(gate) {
  if (gate.unlocked) return { ok: false, kind: 'already-open' };
  if (gate.socketed) return { ok: false, kind: 'already-socketed' };
  gate.socketed = true;
  gate.keySlide = 1;
  gate.socketPulse = 1;
  return { ok: true, kind: 'socketed' };
}
export function setMoonPhase(gate, index) {
  if (gate.unlocked) return { ok: false, kind: 'already-open' };
  if (!gate.socketed) return { ok: false, kind: 'hollow' };
  const next = ((Math.round(index) % PHASE_COUNT) + PHASE_COUNT) % PHASE_COUNT;
  if (next === gate.phase) return { ok: true, kind: 'same', phase: next };
  gate.phase = next;
  return { ok: true, kind: 'phase', phase: next };
}
export function stepMoonPhase(gate, delta) {
  if (gate.unlocked) return { ok: false, kind: 'already-open' };
  if (!gate.socketed) return { ok: false, kind: 'hollow' };
  gate.phase = (((gate.phase + delta) % PHASE_COUNT) + PHASE_COUNT) % PHASE_COUNT;
  return { ok: true, kind: 'phase', phase: gate.phase };
}
export function pullGateHandle(gate) {
  if (gate.unlocked) return { ok: false, kind: 'already-open' };
  if (!gate.socketed) return { ok: false, kind: 'hollow' };
  if (gate.phase !== FULL_MOON_INDEX) {
    gate.wrongShiver = 1;
    return { ok: false, kind: 'wrong-phase', phase: gate.phase };
  }
  gate.unlocked = true;
  gate.handlePull = 1;
  return { ok: true, kind: 'open', phase: gate.phase };
}
export function isGateUnlocked(gate) { return gate.unlocked === true; }
export function currentPhase(gate) { return MOON_PHASES[gate.phase]; }
/** Eases the drawn ring toward the active medallion's angle; call once per fixed step. */
export function animateMoonGate(gate, dt) {
  const target = phaseTargetAngle(gate.phase);
  const diff = target - gate.ringAngle;
  if (Math.abs(diff) < 0.002) gate.ringAngle = target;
  else gate.ringAngle += diff * Math.min(1, dt * 12);
  if (gate.keySlide > 0) gate.keySlide = Math.max(0, gate.keySlide - dt * 2.4);
  if (gate.socketPulse > 0) gate.socketPulse = Math.max(0, gate.socketPulse - dt * 1.4);
  if (gate.wrongShiver > 0) gate.wrongShiver = Math.max(0, gate.wrongShiver - dt * 2.2);
}
