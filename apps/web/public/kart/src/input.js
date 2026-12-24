// Keyboard and pointer input: key-code action bindings, edge-triggered presses, letterboxed
// pointer coordinates in stage space, clickable-rect hit testing, and race control decoding
// (keyboard primary; holding either half of the screen steers that way with auto-throttle).
import { KEYS, STAGE } from './config.js';
import { clamp } from './util.js';

export function createInput() {
  const input = {
    down: new Set(), pressed: new Set(), extraPressed: new Set(),
    pointer: { x: STAGE.W / 2, y: STAGE.H / 2, down: false, downEdge: false, upEdge: false, inside: false },
    rect: { left: 0, top: 0, width: STAGE.W, height: STAGE.H },
    bound: false,
    auto: false, // touch controls: throttle is automatic and the canvas itself does not steer
  };
  return input;
}

function mapPointer(input, ev) {
  const r = input.rect;
  input.pointer.x = clamp(((ev.clientX - r.left) / (r.width || STAGE.W)) * STAGE.W, 0, STAGE.W);
  input.pointer.y = clamp(((ev.clientY - r.top) / (r.height || STAGE.H)) * STAGE.H, 0, STAGE.H);
}

/** Attach listeners to the canvas and window; returns a detach function. */
export function bindInput(input, canvas) {
  if (input.bound) return input.detach;
  input.bound = true;
  const onKeyDown = (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.target instanceof HTMLButtonElement) return;
    const code = ev.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter'].includes(code)) ev.preventDefault();
    if (!input.down.has(code)) input.pressed.add(code);
    input.down.add(code);
  };
  const onKeyUp = (ev) => { input.down.delete(ev.code); };
  const onBlur = () => { input.down.clear(); input.pointer.down = false; };
  const updateRect = () => {
    const r = canvas.getBoundingClientRect();
    input.rect = { left: r.left, top: r.top, width: r.width, height: r.height };
  };
  const onDown = (ev) => {
    updateRect(); mapPointer(input, ev);
    input.pointer.down = true; input.pointer.downEdge = true; input.pointer.inside = true;
    if (canvas.focus) { try { canvas.focus({ preventScroll: true }); } catch { /* ignore */ } }
    if (ev.button === 0) ev.preventDefault();
  };
  const onMove = (ev) => { updateRect(); mapPointer(input, ev); };
  const onUp = (ev) => {
    if (!input.pointer.down) return;
    input.pointer.down = false; input.pointer.upEdge = true;
    mapPointer(input, ev);
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  updateRect();
  input.updateRect = updateRect;
  input.detach = () => {
    window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur); canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp);
    input.bound = false;
  };
  return input.detach;
}

export function wasPressed(input, action) {
  const codes = KEYS[action];
  if (codes) for (const c of codes) if (input.pressed.has(c)) return true;
  return input.extraPressed.has(action);
}

export function isDown(input, action) {
  const codes = KEYS[action];
  if (!codes) return false;
  for (const c of codes) if (input.down.has(c)) return true;
  return false;
}

export function consumePresses(input) {
  input.pressed.clear();
  input.extraPressed.clear();
  input.pointer.downEdge = false;
  input.pointer.upEdge = false;
}

/** Point-in-rect test in stage coordinates. */
export function hitRect(rect, x, y) {
  return !!rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function pointerClicked(input, rect) {
  return input.pointer.downEdge && hitRect(rect, input.pointer.x, input.pointer.y);
}

/** Decode one frame of race controls from the keyboard and pointer. */
export function readControls(input) {
  let steer = (isDown(input, 'right') ? 1 : 0) - (isDown(input, 'left') ? 1 : 0);
  const pointerActive = input.pointer.down && !input.auto;
  const brake = isDown(input, 'down') ? 1 : 0;
  if (pointerActive && steer === 0) {
    const off = input.pointer.x - STAGE.W / 2;
    if (Math.abs(off) > 46) steer = clamp(off / 250, -1, 1);
  }
  return {
    steer,
    throttle: isDown(input, 'up') || pointerActive || (input.auto && !brake) ? 1 : 0,
    brake,
    drift: isDown(input, 'drift'),
    item: wasPressed(input, 'item'),
    pointerActive,
  };
}

/** Injected press helper for debugging and automated play. */
export function injectPress(input, code) {
  input.pressed.add(code);
  input.extraPressed.add(code);
  input.down.add(code);
}
export function injectRelease(input, code) { input.down.delete(code); }
