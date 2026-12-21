// Keyboard and mouse, read once a frame. Held keys stay true; taps are handed over once.

const HELD = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right', KeyE: 'use', KeyF: 'sail',
};

export function createInput(surface) {
  const held = {};
  const mouse = { x: 0, y: 0, down: false, steering: false, wheel: 0, plot: null, tapped: false };
  let taps = new Set();

  window.addEventListener('keydown', (event) => {
    // Menus keep their own keys: Tab moves between buttons, Space presses one.
    if (event.target?.tagName === 'BUTTON') return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) taps.add(event.code);
    const name = HELD[event.code];
    if (name) held[name] = true;
    if (name === 'left' || name === 'right') mouse.steering = false;
  });
  window.addEventListener('keyup', (event) => {
    if (HELD[event.code]) held[HELD[event.code]] = false;
  });
  window.addEventListener('blur', () => {
    for (const name of Object.keys(held)) held[name] = false;
    mouse.down = false;
  });
  surface.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') return;
    event.preventDefault();
    mouse.plot = { x: event.clientX, y: event.clientY };
    mouse.tapped = true;
    mouse.steering = false;
  });
  surface.addEventListener('mousemove', (event) => {
    if (Math.hypot(event.clientX - mouse.x, event.clientY - mouse.y) > 2) mouse.steering = true;
    mouse.x = event.clientX;
    mouse.y = event.clientY;
  });
  surface.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      mouse.down = true;
      mouse.tapped = true;
    }
    if (event.button === 2) mouse.plot = { x: event.clientX, y: event.clientY };
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  surface.addEventListener('contextmenu', (event) => event.preventDefault());
  surface.addEventListener('wheel', (event) => {
    event.preventDefault();
    mouse.wheel += event.deltaY;
  }, { passive: false });

  /** The taps since last frame, then a clean slate. */
  function takeTaps() {
    const now = { keys: taps, plot: mouse.plot, wheel: mouse.wheel, click: mouse.tapped };
    taps = new Set();
    mouse.plot = null;
    mouse.wheel = 0;
    mouse.tapped = false;
    return now;
  }

  return { held, mouse, takeTaps, reset() { for (const name of Object.keys(held)) held[name] = false; mouse.down = false; mouse.plot = null; mouse.tapped = false; taps.clear(); } };
}
