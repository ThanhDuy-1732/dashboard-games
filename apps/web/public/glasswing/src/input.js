// Pointer and keyboard plumbing: maps client coordinates onto the 1280x800 logical stage
// (the canvas is letterboxed), forwards wheel and context-menu events, and cleans up on blur.
import { ROOM } from './config.js';
export function pointerToRoom(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * (ROOM.width / Math.max(1, rect.width)),
    y: (clientY - rect.top) * (ROOM.height / Math.max(1, rect.height)),
  };
}
export function attachInput(canvas, h) {
  const move = (e) => { const p = pointerToRoom(canvas, e.clientX, e.clientY); h.onMove(p.x, p.y); };
  const down = (e) => {
    const p = pointerToRoom(canvas, e.clientX, e.clientY);
    if (e.button === 2) { h.onContext(p.x, p.y); return; }
    if (e.button === 0) h.onDown(p.x, p.y, e.button);
  };
  const leave = () => h.onMove(-1, -1);
  const wheel = (e) => { e.preventDefault(); const p = pointerToRoom(canvas, e.clientX, e.clientY); h.onWheel(p.x, p.y, e.deltaY); };
  const menu = (e) => { e.preventDefault(); h.onContext(); };
  const key = (e) => h.onKey(e.key, e.code, e);
  const blur = () => h.onBlur();
  const vis = () => { if (h.onVisibility) h.onVisibility(document.hidden); };
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('contextmenu', menu);
  window.addEventListener('keydown', key);
  window.addEventListener('blur', blur);
  document.addEventListener('visibilitychange', vis);
  return {
    detach() {
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('contextmenu', menu);
      window.removeEventListener('keydown', key);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', vis);
    },
  };
}
