// Keyboard and mouse, read in the game's own 1280x800 coordinates. Space and the left button are one "primary" action.
export function createInput(canvas, toLogical) {
  const s = { keys: new Set(), pressed: new Set(), mouse: { x: 640, y: 400 }, mouseDown: false, mousePressed: false, rightPressed: false, viaMouse: false };
  const track = (e) => Object.assign(s.mouse, toLogical(e.clientX, e.clientY));
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLButtonElement && ['Enter','Space'].includes(e.code)) return;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (!s.keys.has(e.code)) s.pressed.add(e.code);
    s.keys.add(e.code);
    if (e.code === 'Space') s.viaMouse = false;
  });
  addEventListener('keyup', (e) => s.keys.delete(e.code));
  canvas.addEventListener('mousemove', track);
  canvas.addEventListener('mousedown', (e) => {
    track(e);
    if (e.button === 0) { s.mouseDown = true; s.mousePressed = true; s.viaMouse = true; }
    if (e.button === 2) s.rightPressed = true;
  });
  addEventListener('mouseup', (e) => { if (e.button === 0) s.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('blur', () => { s.keys.clear(); s.mouseDown = false; });
  return {
    reset() { s.keys.clear(); s.pressed.clear(); s.mouseDown = false; s.mousePressed = false; s.rightPressed = false; },
    s,
    held: (code) => s.keys.has(code),
    was: (code) => s.pressed.has(code),
    primaryDown: () => s.mouseDown || s.keys.has('Space'),
    primaryPressed: () => s.mousePressed || s.pressed.has('Space'),
    consumeClick() { s.mousePressed = false; },
    endFrame() { s.pressed.clear(); s.mousePressed = false; s.rightPressed = false; },
  };
}
