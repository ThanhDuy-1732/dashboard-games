// The Potting Locker keypad: a three-digit lock. It holds only the digits typed and
// whether the code it was given opened it; the room decides what opening gives.
export const KEYPAD_LENGTH = 3;
export function createKeypadState() {
  return { digits: [], solved: false, wrongShake: 0, successGlow: 0, solvedAt: 0 };
}
export function pressKeypadKey(kp, key) {
  if (kp.solved) return { ok: false, kind: 'already-open' };
  if (key === 'clear') { kp.digits = []; kp.wrongShake = 0; return { ok: true, kind: 'clear', digits: '' }; }
  if (key === 'back') { kp.digits.pop(); kp.wrongShake = 0; return { ok: true, kind: 'back', digits: kp.digits.join('') }; }
  if (typeof key === 'string' && key.length === 1 && key >= '0' && key <= '9') {
    if (kp.digits.length >= KEYPAD_LENGTH) kp.digits = [];
    kp.digits.push(key);
    kp.wrongShake = 0;
    return { ok: true, kind: 'digit', digits: kp.digits.join('') };
  }
  return { ok: false, kind: 'unknown-key' };
}
export function submitKeypadCode(kp, expectedCode) {
  if (kp.solved) return { ok: false, kind: 'already-open' };
  const entered = kp.digits.join('');
  if (entered.length < KEYPAD_LENGTH) return { ok: false, kind: 'incomplete', entered };
  if (entered !== expectedCode) {
    kp.wrongShake = 1;
    kp.digits = [];
    return { ok: false, kind: 'wrong', entered };
  }
  kp.solved = true;
  kp.successGlow = 1;
  kp.digits = expectedCode.split('');
  return { ok: true, kind: 'open', entered, code: expectedCode };
}
export function isKeypadSolved(kp) { return kp.solved === true; }
export function keypadDisplay(kp) { return [0, 1, 2].map((i) => kp.digits[i] ?? null); }
