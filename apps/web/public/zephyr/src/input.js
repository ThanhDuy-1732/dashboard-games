import { clamp } from './util.js';
import { touch, clearTouch, isCompact } from './mobile.js';
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const clicks = [];
  const keyHandlers = [];
  const mouse = { x: 640, y: 400, down: false, right: false, movedAt: -9999 };
  let stage = { scale: 1, ox: 0, oy: 0 };
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    const cx = e.clientX - r.left;
    const cy = e.clientY - r.top;
    return { x: (cx - stage.ox) / stage.scale, y: (cy - stage.oy) / stage.scale };
  }
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLButtonElement && ['Space', 'Enter'].includes(e.code)) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    pressed.add(e.code);
    for (const fn of keyHandlers) fn(e.code, e);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });
  function reset() {
    keys.clear(); pressed.clear(); clicks.length = 0;
    mouse.down = false; mouse.right = false; mouse.movedAt = -9999;
    clearTouch();
  }
  window.addEventListener('blur', reset);
  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.movedAt = performance.now();
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toLogical(e);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.movedAt = performance.now();
    if (e.button === 0) mouse.down = true;
    if (e.button === 2) mouse.right = true;
    clicks.push({ x: p.x, y: p.y, button: e.button });
    e.preventDefault();
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
    if (e.button === 2) mouse.right = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return {
    reset,
    keys,
    mouse,
    clicks,
    onKey(fn) {
      keyHandlers.push(fn);
    },
    pressed(code) {
      return pressed.has(code);
    },
    anyPressed(...codes) {
      return codes.some((c) => pressed.has(c));
    },
    endFrame() {
      pressed.clear();
      clicks.length = 0;
    },
    setStage(scale, ox, oy) {
      stage = { scale, ox, oy };
    },
    pointerFresh(now = performance.now()) {
      return !isCompact() && now - mouse.movedAt < 4000;
    },
    controls(now = performance.now()) {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      const up = keys.has('ArrowUp') || keys.has('KeyW');
      const down = keys.has('ArrowDown') || keys.has('KeyS');
      let steer = (right ? 1 : 0) - (left ? 1 : 0);
      let pitch = (up ? 1 : 0) - (down ? 1 : 0);
      if (steer === 0 && this.pointerFresh(now)) {
        const m = (mouse.x - 640) / 290;
        steer = Math.abs(m) < 0.07 ? 0 : clamp(m, -1, 1);
      }
      if (pitch === 0 && this.pointerFresh(now)) {
        const m = (452 - mouse.y) / 220;
        pitch = Math.abs(m) < 0.07 ? 0 : clamp(m, -1, 1);
      }
      const boost = keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight') || (!isCompact() && mouse.down) || touch.boost;
      const brake = keys.has('KeyZ') || keys.has('KeyX') || (!isCompact() && mouse.right) || touch.brake;
      return { steer: steer || touch.steer, pitch: clamp(pitch || touch.lift, -1, 1), boost: boost && !brake, brake };
    },
  };
}
