// The Seed Cabinet dial: three numbered wheels — LEAF, BUD, BLOOM. Each steps 0 to 9
// and wraps; the brass handle checks the three digits against the answer it is given.
export const WHEEL_COUNT = 3;
export function createSeedDial() {
  return { wheels: [0, 0, 0], solved: false, wrongShake: 0, boltSlide: 0, spinPulse: [0, 0, 0], solvedAt: 0 };
}
export function stepWheel(dial, index, delta) {
  if (dial.solved) return { ok: false, kind: 'already-open' };
  if (index < 0 || index >= WHEEL_COUNT) return { ok: false, kind: 'bad-wheel' };
  const next = (((dial.wheels[index] + delta) % 10) + 10) % 10;
  dial.wheels[index] = next;
  dial.spinPulse[index] = 1;
  dial.wrongShake = 0;
  return { ok: true, kind: 'step', wheel: index, value: next };
}
export function setWheel(dial, index, value) {
  if (dial.solved) return { ok: false, kind: 'already-open' };
  if (index < 0 || index >= WHEEL_COUNT) return { ok: false, kind: 'bad-wheel' };
  const next = ((Math.round(value) % 10) + 10) % 10;
  dial.wheels[index] = next;
  dial.spinPulse[index] = 1;
  dial.wrongShake = 0;
  return { ok: true, kind: 'set', wheel: index, value: next };
}
export function dialMatches(dial, answer) {
  return dial.wheels[0] === answer[0] && dial.wheels[1] === answer[1] && dial.wheels[2] === answer[2];
}
export function trySeedDialHandle(dial, answer) {
  if (dial.solved) return { ok: false, kind: 'already-open' };
  if (!dialMatches(dial, answer)) {
    dial.wrongShake = 1;
    return { ok: false, kind: 'wrong', wheels: dial.wheels.slice() };
  }
  dial.solved = true;
  dial.boltSlide = 1;
  return { ok: true, kind: 'open', wheels: dial.wheels.slice() };
}
export function isSeedDialSolved(dial) { return dial.solved === true; }
export function dialDigits(dial) { return dial.wheels.join(''); }
