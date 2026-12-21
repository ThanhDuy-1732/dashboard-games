// Keyboard and mouse. Each player's held directions become a command every frame, and each attack
// press is buffered for a few frames so a button pressed just before a move ends still comes out.
// Mouse clicks are turned into stage coordinates for the menu buttons.
import { INPUT_BUFFER, KEYS, VIEW } from './config.js';
import { ACTIONS } from './fighter.js';

export function createInput(canvas) {
  const held = new Set();
  const commands = [0, 1].map(() => ({ dx: 0, up: false, buffer: { light: 0, heavy: 0, special: 0 } }));
  const maps = [KEYS.p1, KEYS.p2];
  const pressed = [];
  const clicks = [];
  let pointer = { x: -1, y: -1 };

  window.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLButtonElement && ['Enter','Space'].includes(event.code)) return;
    if (event.code.startsWith('Arrow') || event.code === 'Space' || event.code === 'Slash') event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    pressed.push(event.code);
    maps.forEach((map, side) => {
      for (const action of ACTIONS) if (map[action] === event.code) commands[side].buffer[action] = INPUT_BUFFER;
    });
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  function reset() { held.clear(); pressed.length = 0; clicks.length = 0; for (const command of commands) for (const action of ACTIONS) command.buffer[action] = 0; }
  window.addEventListener('blur', reset);

  function toStage(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const offsetX = (rect.width - VIEW.width * scale) / 2;
    const offsetY = (rect.height - VIEW.height * scale) / 2;
    return { x: (event.clientX - rect.left - offsetX) / scale, y: (event.clientY - rect.top - offsetY) / scale };
  }
  canvas.addEventListener('pointerdown', (event) => clicks.push(toStage(event)));
  canvas.addEventListener('pointermove', (event) => {
    pointer = toStage(event);
  });

  return {
    reset,
    /** This frame's command for each side; buffered presses count down one frame. */
    readCommands() {
      maps.forEach((map, side) => {
        const command = commands[side];
        const left = held.has(map.left);
        const right = held.has(map.right);
        command.dx = left === right ? 0 : left ? -1 : 1;
        command.up = held.has(map.up);
      });
      return commands;
    },
    /** Count down buffered presses; called once per simulated frame, never during hit-stop. */
    ageBuffers() {
      for (const command of commands) for (const action of ACTIONS) if (command.buffer[action] > 0) command.buffer[action] -= 1;
    },
    clearBuffers() {
      for (const command of commands) for (const action of ACTIONS) command.buffer[action] = 0;
    },
    /** Keys pressed and clicks made since the last call, for menus. */
    takePresses() {
      return pressed.splice(0, pressed.length);
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    pointer: () => pointer,
  };
}
