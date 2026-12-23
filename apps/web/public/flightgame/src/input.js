// Keyboard + pointer input. Logical stage coordinates are always 1280 x 800; the canvas is
// letterboxed in the window and pointer positions are mapped back into stage space.

import { VIEW } from './config.js';
import { inRect } from './util.js';
import { touch, clearTouch } from './mobile.js';

export const input = {
  keys: new Set(),
  pressed: new Set(),
  pointer: { x: -1, y: -1, down: false, clicked: false },
  hots: [],
  hoverId: null,
  onClick: null,
};

export function attachInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLButtonElement && ['Space', 'Enter'].includes(e.code)) return;
    const tag = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(tag)) e.preventDefault();
    if (!e.repeat) input.pressed.add(tag);
    input.keys.add(tag);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => { input.keys.clear(); input.pressed.clear(); clearTouch(); });

  const toLogical = (ev) => {
    const r = canvas.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return { x: -1, y: -1 };
    return { x: ((ev.clientX - r.left) / r.width) * VIEW.w, y: ((ev.clientY - r.top) / r.height) * VIEW.h };
  };
  canvas.addEventListener('pointermove', (ev) => {
    const p = toLogical(ev);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
  });
  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    const p = toLogical(ev);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
    input.pointer.down = true;
    input.pointer.clicked = true;
    canvas.setPointerCapture?.(ev.pointerId);
  });
  canvas.addEventListener('pointerup', () => {
    input.pointer.down = false;
  });
  canvas.addEventListener('pointerleave', () => {
    input.pointer.x = -1;
    input.pointer.y = -1;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
}

export function keyDown(...codes) {
  for (const c of codes) if (input.keys.has(c)) return true;
  return false;
}

export function keyPressed(...codes) {
  for (const c of codes) if (input.pressed.has(c)) return true;
  return false;
}

// Controls fed into the flight model while flying.
export function flightControls() {
  const steer = (keyDown('ArrowRight', 'KeyD') ? 1 : 0) - (keyDown('ArrowLeft', 'KeyA') ? 1 : 0);
  const lift = (keyDown('ArrowUp', 'KeyW') ? 1 : 0) - (keyDown('ArrowDown', 'KeyS') ? 1 : 0);
  const boost = keyDown('Space', 'ShiftLeft', 'ShiftRight');
  const brake = keyDown('KeyZ', 'KeyX');
  return { steer: steer || touch.steer, lift: lift || touch.lift, boost: boost || touch.boost, brake: brake || touch.brake };
}

// Which registered hot rect is under the pointer (for hover) / clicked this frame.
export function hotUnderPointer() {
  const px = input.pointer.x;
  const py = input.pointer.y;
  let hit = null;
  for (const h of input.hots) {
    if (h.disabled) continue;
    if (inRect(px, py, h)) hit = h;
  }
  return hit;
}

export function consumeClick() {
  if (!input.pointer.clicked) return null;
  input.pointer.clicked = false;
  const hit = hotUnderPointer();
  return hit ? hit.id : null;
}

export function endFrameInput() {
  input.pressed.clear();
  input.pointer.clicked = false;
}
