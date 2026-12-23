// Boot and the one loop. The game moves between the title, the move list, the fight, the pause
// menu and the result; the fight advances in fixed 1/60 s steps (several in a slow frame, none in
// a fast one). Menus take the keyboard (up/down, Enter) and the mouse (hover, click).
//
// ?shot=fight|zone|moves|over (&seed=N) stages that scene instead of running, paints it and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createInput } from './input.js';
import { createCpu, thinkCpu } from './ai.js';
import { createMatch, stepMatch } from './match.js';
import { VOLTA, MORRAH } from './roster.js';
import { createRenderer } from './render/renderer.js';
import { MENUS, buttonRects, drawMatchOver, drawMoveList, drawPause, drawTitle } from './render/screens.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { createMobile } from './mobile.js';
import { background } from '../../arcade/controls.js';

const MAX_FRAME = 0.25;
const UP_KEYS = ['ArrowUp', 'KeyW', 'ArrowLeft', 'KeyA'];
const DOWN_KEYS = ['ArrowDown', 'KeyS', 'ArrowRight', 'KeyD'];
const CONFIRM_KEYS = ['Enter', 'Space', 'KeyF', 'Comma'];

const params = new URLSearchParams(window.location.search);
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function paintScreen(screen, match, selected, frame) {
  if (screen === 'title') {
    renderer.begin();
    drawTitle(renderer.ctx, frame, selected);
    renderer.end();
  } else if (screen === 'moves') {
    renderer.begin();
    drawMoveList(renderer.ctx, frame, selected);
    renderer.end();
  } else {
    renderer.drawFight(match);
    renderer.overlay();
    if (screen === 'pause') drawPause(renderer.ctx, selected);
    if (screen === 'over') drawMatchOver(renderer.ctx, match, selected);
    renderer.end();
  }
}

function runShot(name, seed) {
  const scene = stageShot(name, seed);
  let painted = 0;
  function paint() {
    // Keep repainting the still scene: a resize clears the canvas.
    paintScreen(scene.screen, scene.match, -1, 120);
    painted += 1;
    if (painted >= 3) window.__shotReady = true;
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  const random = createRandom(Date.now() >>> 0);
  let screen = 'title';
  let selected = 0;
  let match = null;
  let mode = 'versus';
  let cpu = null;
  let frame = 0;
  let accumulator = 0;
  let last = performance.now();

  const announce = (message) => {
    status.textContent = message;
  };

  function startMatch(nextMode) {
    input.reset();
    audio.unlock();
    mode = nextMode;
    match = createMatch(VOLTA, MORRAH, mode);
    cpu = mode === 'cpu' ? createCpu(1, random, 0.55) : null;
    input.clearBuffers();
    screen = 'fight';
    selected = 0;
    announce(`Hiệp 1. Volta đấu Morrah${mode === 'cpu' ? ', máy' : ''}.`);
  }

  function goTo(next) {
    input.reset();
    screen = next;
    selected = 0;
  }

  function choose(id) {
    if (id === 'versus' || id === 'cpu') startMatch(id);
    else if (id === 'moves') goTo('moves');
    else if (id === 'back' || id === 'menu') goTo('title');
    else if (id === 'resume') goTo('fight');
    else if (id === 'rematch') startMatch(mode);
  }

  const mobile = createMobile(choose, () => goTo('pause'), renderer.fit, audio.unlock);
  background(() => { if (screen === 'fight') goTo('pause'); mobile.clear(); });
  function handleMenus() {
    const presses = input.takePresses();
    const clicks = input.takeClicks();
    const menu = MENUS[screen];
    if (screen === 'fight') {
      if (presses.includes('Escape') || presses.includes('KeyP')) goTo('pause');
      return;
    }
    if (!menu) return;
    const rects = buttonRects(screen);
    const pointer = input.pointer();
    rects.forEach((r, i) => {
      if (pointer.x >= r.x && pointer.x <= r.x + r.w && pointer.y >= r.y && pointer.y <= r.y + r.h) selected = i;
    });
    for (const click of clicks) {
      const hit = rects.find((r) => click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y && click.y <= r.y + r.h);
      if (hit) {
        choose(hit.id);
        return;
      }
    }
    for (const key of presses) {
      if (UP_KEYS.includes(key)) selected = (selected + menu.length - 1) % menu.length;
      else if (DOWN_KEYS.includes(key)) selected = (selected + 1) % menu.length;
      else if (CONFIRM_KEYS.includes(key)) {
        choose(menu[selected].id);
        return;
      } else if (key === 'Escape') {
        if (screen === 'pause') goTo('fight');
        else if (screen === 'moves') goTo('title');
      }
    }
  }

  function stepFight() {
    const commands = input.readCommands();
    const both = cpu ? [commands[0], thinkCpu(cpu, match)] : commands;
    if (match.hitstop === 0) input.ageBuffers();
    const events = stepMatch(match, both);
    audio.play(events);
    for (const event of events) {
      if (event.type === 'roundEnd') announce(event.winner < 0 ? 'Hiệp hòa.' : `${match.fighters[event.winner].def.name} thắng hiệp.`);
      if (event.type === 'matchEnd') {
        announce(`${match.fighters[event.winner].def.name} thắng trận.`);
        screen = 'over';
        selected = 0;
      }
    }
  }

  function loop(now) {
    accumulator += Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    handleMenus();
    while (accumulator >= STEP) {
      accumulator -= STEP;
      frame += 1;
      if (screen === 'fight') stepFight();
      else if (screen === 'over') stepMatch(match, [{ dx: 0, up: false, buffer: { light: 0, heavy: 0, special: 0 } }, { dx: 0, up: false, buffer: { light: 0, heavy: 0, special: 0 } }]);
    }
    mobile.update(screen, match, mode);
    if (canvas.clientWidth) paintScreen(screen, match, selected, frame);
    requestAnimationFrame(loop);
  }
  window.__spark = { get screen() { return screen; }, get match() { return match; }, get mode() { return mode; } };
  if (!matchMedia("(pointer: coarse), (max-width: 700px)").matches) canvas.focus();
  requestAnimationFrame(loop);
}

const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;
if (shot) runShot(shot, seed);
else runGame();
