// Boot and the fixed-step game loop: canvas letterboxing, the screen state machine (title,
// how-to overlay, race with pause, win podium card, lose card), input routing for keyboard and
// mouse, touch controls (mobile.js), audio cues and persistence glue.
// Also exposes window.__tideline (state snapshot + debug step) for tests; no gameplay code uses it.
import '../../arcade/canvas-compat.js';
import { STAGE, STEP, LAPS, PALETTE } from './config.js';
import { clamp, mod, mulberry32, roundRect } from './util.js';
import { loadSave, saveBest, unlockRoute, setMuted, cupChampion } from './storage.js';
import { createInput, bindInput, readControls, wasPressed, consumePresses, pointerClicked, injectPress, injectRelease } from './input.js';
import { createAudio } from './audio.js';
import { ROUTES, routeById, routeIndex } from './track-data.js';
import { createRace, stepRace, raceSnapshot, updateStandings } from './race.js';
import { useItem, giveItem } from './items.js';
import { applyHit } from './kart-physics.js';
import { updateFx, spawnConfetti } from './effects.js';
import { paintWorld } from './render.js';
import { paintHud, hudRects } from './hud.js';
import { paintTitle, paintHowTo, paintPause, paintWinCard, paintLoseCard, titleButtons, pauseButtons, winButtons, loseButtons } from './screens.js';
import { autopilotInputs } from './autopilot.js';
import { background, compact } from '../../arcade/controls.js';
import { createMobile } from './mobile.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = STAGE.W; canvas.height = STAGE.H;

const app = {
  canvas, ctx, statusEl, input: createInput(), audio: createAudio(),
  save: loadSave(), screen: 'title', selected: 'shallows', race: null, pause: false,
  winCard: null, loseCard: null, animT: 0, last: 0, acc: 0, attempts: {},
};
window.__tideline = { app };

function announce(text) { if (statusEl) statusEl.textContent = text; }

function fitCanvas() {
  const w = window.innerWidth;
  let h = window.innerHeight, top = 0, scale;
  if (compact.matches && app.screen === 'race' && !app.pause) {
    // Crop the empty sides, sky and foreground so the road stays large on a phone.
    ({ top, height: h } = mobile.stage());
    scale = Math.max(Math.min(w / STAGE.W, h / STAGE.H), Math.min(w / 760, h / 660));
  } else scale = Math.min(w / STAGE.W, h / STAGE.H);
  const cw = Math.round(STAGE.W * scale), ch = Math.round(STAGE.H * scale);
  canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
  canvas.style.left = Math.round((w - cw) / 2) + 'px'; canvas.style.top = Math.round(top + (h - ch) * (ch > h ? 0.62 : 0.5)) + 'px';
  if (app.input.updateRect) app.input.updateRect();
}

function toggleMute() {
  setMuted(app.save, !app.save.muted);
  app.audio.setMute(app.save.muted);
  app.audio.playCue('ui');
  announce(app.save.muted ? 'Đã tắt tiếng' : 'Đã bật tiếng');
}

function resetToTitle() {
  app.screen = 'title'; app.race = null; app.pause = false; app.winCard = null; app.loseCard = null;
  app.audio.stopEngine(); app.audio.stopAmbience();
  announce('Chọn đường đua rồi nhấn Enter để bắt đầu.');
}

function trySelect(id) {
  if (!app.save.unlocked.includes(id)) {
    app.audio.playCue('deny');
    const idx = routeIndex(id);
    announce(`${routeById(id).name} đang khóa. Về tốp 3 ở ${ROUTES[Math.max(0, idx - 1)].name} để mở.`);
    return false;
  }
  if (app.selected !== id) { app.selected = id; app.audio.playCue('ui'); }
  return true;
}

function startRace(routeId) {
  if (!app.save.unlocked.includes(routeId)) { app.audio.playCue('deny'); return; }
  app.selected = routeId;
  const route = routeById(routeId);
  const attempt = app.attempts[routeId] || 0;
  app.attempts[routeId] = attempt + 1;
  const seed = (0x71DE1A + route.cup * 1009 + attempt * 61) >>> 0;
  app.race = createRace(route, { seed });
  app.race.onEvent = handleRaceEvent;
  app.screen = 'race'; app.pause = false; app.winCard = null; app.loseCard = null; app.acc = 0; app.itemHeld = false;
  app.audio.unlock();
  app.audio.setMute(app.save.muted);
  app.audio.startEngine();
  app.audio.startAmbience(route.theme);
  announce(`Đua ở ${route.name}, ba vòng.`);
}

function handleRaceEvent(type, a, b) {
  const au = app.audio;
  switch (type) {
    case 'count': au.playCue('count'); break;
    case 'go': au.playCue('go'); announce('Chạy!'); break;
    case 'chargeLevel': au.playCue('drift' + b); break;
    case 'turbo': au.playCue('turbo'); break;
    case 'pad': au.playCue('pad'); break;
    case 'ramp': au.playCue('ui'); break;
    case 'splash': au.playCue('splash'); break;
    case 'crate': au.playCue('crate'); break;
    case 'itemGet': au.playCue('item'); break;
    case 'conch': au.playCue('conch'); break;
    case 'kelp': au.playCue('kelp'); break;
    case 'shield': au.playCue('shield'); break;
    case 'riptide': au.playCue('riptide'); break;
    case 'hit': au.playCue('hit'); break;
    case 'blocked': au.playCue('blocked'); break;
    case 'branchEnter': if (a.isPlayer) au.playCue('ui'); break;
    case 'lap': if (a.isPlayer && b <= LAPS) au.playCue(b === 3 ? 'final' : 'lap'); break;
    case 'finish': if (a.isPlayer) au.playCue('ui'); break;
    default: break;
  }
}

function chooseTip(race) {
  const p = race.player;
  if (p.shortcuts.length === 0) return 'Giữ nút trượt khi vào cua để tích lực,\nthả ra ở đoạn thẳng để tăng tốc.\nTìm biển vàng để đi lối tắt!';
  if (p.drift.level < 2 && p.spinCount === 0) return 'Trượt lâu hơn trước khi thả để tăng\ntốc mạnh hơn, và chạy qua các mũi\ntên xanh trên mặt đường.';
  if (p.spinCount > 0) return 'Đối thủ có thể thả bẫy tảo và thổi\ntù và. Hãy né bẫy, nhặt bong bóng\nđể có khiên đỡ đòn.';
  return 'Chạy qua mọi mũi tên xanh và trượt\nở khúc cua cuối. Chỉ cần một vòng\nthật mượt là lên bục!';
}

function finishRaceUI() {
  const race = app.race;
  if (!race) return;
  const route = race.route;
  const place = race.playerPlace;
  const totalMs = race.totalMs, bestLapMs = race.bestLapMs, stars = race.stars;
  const improved = saveBest(app.save, route.id, { stars, bestTotalMs: totalMs, bestLapMs });
  const newBest = improved;
  let champion = false;
  const idx = routeIndex(route.id);
  const nextRoute = ROUTES[idx + 1] || null;
  if (place <= 3) {
    if (nextRoute) unlockRoute(app.save, nextRoute.id);
    champion = cupChampion(app.save);
  }
  app.audio.stopEngine(); app.audio.stopAmbience();
  app.audio.playCue(place <= 3 ? 'fanfare' : 'lose');
  if (place <= 3) {
    app.winCard = {
      place, stars, totalMs, bestLapMs, parMs: route.parMs, routeName: route.name, routeId: route.id,
      newBest, champion, podium: race.podium, hasNext: !!nextRoute && app.save.unlocked.includes(nextRoute.id),
      nextId: nextRoute ? nextRoute.id : null, age: 0,
    };
    app.screen = 'win';
    spawnConfetti(race.fx, mulberry32(0xC0FFEE + idx * 31), 120);
    announce(`Về đích hạng ${place} ở ${route.name}, ${stars} sao.`);
  } else {
    app.loseCard = {
      place, totalMs, bestLapMs, parMs: route.parMs, routeName: route.name, routeId: route.id,
      tip: chooseTip(race), age: 0,
    };
    app.screen = 'lose';
    announce(`Về đích hạng ${place} ở ${route.name}. Thử lại nhé!`);
  }
}

function raceStepOnce(ctrl) {
  const race = app.race;
  if (!race || race.cardReady) return false;
  stepRace(race, ctrl, STEP);
  if (race.cardReady && app.screen === 'race') { finishRaceUI(); return false; }
  return true;
}

function debugStep(seconds, opts = {}) {
  if (app.screen !== 'race' || !app.race || app.pause) return;
  const n = Math.max(0, Math.round(seconds / STEP));
  for (let i = 0; i < n; i++) {
    if (app.screen !== 'race') break;
    const race = app.race;
    let ctrl;
    if (opts.ctrl) {
      const c = opts.ctrl;
      ctrl = { steer: c.steer || 0, throttle: c.throttle || 0, brake: c.brake || 0, drift: !!c.drift, item: !!c.item };
    } else if (opts.bot === false) {
      ctrl = readControls(app.input);
    } else {
      ctrl = autopilotInputs(race, race.player, { driftLong: true, ...(opts.bot || {}) });
    }
    if (!raceStepOnce(ctrl)) break;
    if (app.screen === 'race') app.animT += STEP;
  }
}
app.step = debugStep;

// Test-only helpers behind window.__tideline; gameplay never calls these.
function debugTeleport(prog, x = 0, speed = 15, id = 'kettle') {
  const race = app.race;
  if (!race) return false;
  const k = race.karts.find((q) => q.id === id);
  if (!k) return false;
  const L = race.track.length;
  k.prog = prog; k.dist = mod(prog, L); k.x = x; k.speed = speed;
  k.finished = false; k.spinTimer = 0; k.spinAngle = 0; k.invuln = 0; k.airTimer = 0; k.branch = 0; k.branchB = 0; k.warp = null;
  k.drift = { active: false, dir: 0, charge: 0, level: 0, hop: 0, time: 0, cooldown: 0 }; k.driftVisual = 0;
  k.boostTimer = 0; k.boostPower = 0; k.boostKind = ''; k.riptide = false; k.splash = 0; k.item = null; k.shield = 0;
  k.lap = clamp(Math.floor(prog / L) + 1, 1, LAPS);
  updateStandings(race);
  return true;
}
function debugGive(id) {
  if (!app.race || app.screen !== 'race') return false;
  giveItem(app.race, app.race.player, id);
  return true;
}
function debugHit(source = 'test') {
  if (!app.race || app.screen !== 'race') return 'none';
  return applyHit(app.race, app.race.player, source);
}

function pauseRace() {
  if (app.screen !== 'race' || app.pause || app.race.phase === 'finished') return;
  app.pause = true; app.audio.playCue('pause'); app.audio.stopEngine(); announce('Đã tạm dừng.');
}
function resumeRace() {
  app.pause = false; app.audio.unlock(); app.audio.startEngine(); app.audio.playCue('pause'); announce('Tiếp tục đua.');
}
const mobile = createMobile(app, {
  race: startRace, resume: resumeRace, mute: toggleMute, title: resetToTitle,
}, fitCanvas);

// ---------------------------------------------------------------- per-screen input handling
function handleTitleInput() {
  const inp = app.input;
  const btns = titleButtons();
  if (wasPressed(inp, 'mute')) toggleMute();
  if (wasPressed(inp, 'help')) { app.screen = 'howto'; app.audio.playCue('ui'); announce('Cách chơi.'); return; }
  if (wasPressed(inp, 'left') || wasPressed(inp, 'right')) {
    const dir = wasPressed(inp, 'right') ? 1 : -1;
    let i = routeIndex(app.selected);
    for (let n = 0; n < ROUTES.length; n++) {
      i = (i + dir + ROUTES.length) % ROUTES.length;
      if (app.save.unlocked.includes(ROUTES[i].id)) { app.selected = ROUTES[i].id; app.audio.playCue('ui'); break; }
    }
  }
  if (wasPressed(inp, 'route1')) trySelect('shallows');
  if (wasPressed(inp, 'route2')) trySelect('kelp');
  if (wasPressed(inp, 'route3')) trySelect('ember');
  if (pointerClicked(inp, btns.mute)) toggleMute();
  if (pointerClicked(inp, btns.howto)) { app.screen = 'howto'; app.audio.unlock(); app.audio.playCue('ui'); return; }
  for (let i = 0; i < ROUTES.length; i++) {
    if (pointerClicked(inp, btns.cards[i])) { app.audio.unlock(); trySelect(ROUTES[i].id); }
  }
  const confirm = wasPressed(inp, 'confirm') || inp.pressed.has('Space');
  if (confirm || pointerClicked(inp, btns.start)) { app.audio.unlock(); startRace(app.selected); return; }
  if (confirm && !app.save.unlocked.includes(app.selected)) app.audio.playCue('deny');
}

function handleHowToInput() {
  const inp = app.input;
  const close = wasPressed(inp, 'help') || wasPressed(inp, 'confirm') || inp.pressed.has('Escape') || inp.pointer.downEdge;
  if (close) { app.screen = 'title'; app.audio.playCue('ui'); announce('Chọn đường đua rồi nhấn Enter.'); }
}

function handlePauseInput() {
  const inp = app.input;
  const b = pauseButtons();
  if (wasPressed(inp, 'pause') || wasPressed(inp, 'confirm') || pointerClicked(inp, b.resume)) {
    resumeRace(); return;
  }
  if (wasPressed(inp, 'restart') || pointerClicked(inp, b.restart)) { startRace(app.selected); return; }
  if (inp.pressed.has('KeyQ') || pointerClicked(inp, b.routes)) { resetToTitle(); return; }
  if (wasPressed(inp, 'mute') || pointerClicked(inp, b.sound)) toggleMute();
}

function handleRaceInput() {
  const inp = app.input;
  if (wasPressed(inp, 'mute')) toggleMute();
  if (app.race.phase !== 'finished') {
    if (wasPressed(inp, 'pause')) { pauseRace(); return; }
    if (wasPressed(inp, 'restart')) { startRace(app.selected); return; }
  }
  const rects = hudRects();
  if (pointerClicked(inp, rects.pause) && app.race.phase !== 'finished') { pauseRace(); return; }
  if (pointerClicked(inp, rects.mute)) toggleMute();
  if (pointerClicked(inp, rects.item) && app.race.phase === 'race' && app.race.player.item) {
    useItem(app.race, app.race.player);
  }
}

function handleCardInput(isWin) {
  const inp = app.input;
  const card = isWin ? app.winCard : app.loseCard;
  const buttons = isWin ? winButtons(card) : loseButtons();
  if (wasPressed(inp, 'mute')) toggleMute();
  let action = null;
  if (isWin) {
    if (wasPressed(inp, 'confirm') && card.hasNext) action = 'next';
    else if (inp.pressed.has('KeyN') && card.hasNext) action = 'next';
    else if (wasPressed(inp, 'restart')) action = 'retry';
    else if (inp.pressed.has('KeyQ') || inp.pressed.has('Escape')) action = 'routes';
  } else {
    if (wasPressed(inp, 'confirm') || wasPressed(inp, 'restart')) action = 'retry';
    else if (inp.pressed.has('KeyQ') || inp.pressed.has('Escape')) action = 'routes';
  }
  for (const b of buttons) if (pointerClicked(inp, b)) action = b.id;
  if (!action) return;
  app.audio.unlock();
  if (action === 'next' && card.nextId) { app.audio.playCue('select'); startRace(card.nextId); }
  else if (action === 'retry') { app.audio.playCue('select'); startRace(card.routeId); }
  else if (action === 'routes') { app.audio.playCue('ui'); resetToTitle(); }
}

// ---------------------------------------------------------------- rendering
function render() {
  const t = app.animT;
  ctx.clearRect(0, 0, STAGE.W, STAGE.H);
  if (app.screen === 'title' || app.screen === 'howto') {
    paintTitle(ctx, app.save, app.selected, t, { champion: cupChampion(app.save) });
    if (app.screen === 'howto') paintHowTo(ctx, t);
    return;
  }
  if (app.race && (app.screen === 'race' || app.screen === 'win' || app.screen === 'lose')) {
    paintWorld(ctx, app.race, t);
    paintHud(ctx, app.race, t, app.save.muted, compact.matches);
    if (app.screen === 'race' && app.pause) paintPause(ctx, app.race, t, app.save.muted);
    if (app.screen === 'win') {
      paintConfettiLayer(app.race);
      paintWinCard(ctx, app.winCard, t);
    }
    if (app.screen === 'lose') paintLoseCard(ctx, app.loseCard, t);
  }
}

function paintConfettiLayer(race) {
  // confetti shares the race fx list; drawn above the dimmed world, under the card
  ctx.save();
  for (const c of race.fx.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    roundRect(ctx, -c.w / 2, -c.h / 2, c.w, c.h, 3);
    ctx.fillStyle = c.color; ctx.fill(); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function frame(now) {
  const dt = clamp((now - app.last) / 1000, 0, 0.1);
  app.last = now;
  app.animT += dt;
  if (app.screen === 'race') {
    if (app.pause) {
      handlePauseInput();
    } else {
      handleRaceInput();
      if (!app.pause && app.screen === 'race') {
        const pending = readControls(app.input);
        // A short frame may run no step: hold the press until one does.
        pending.item = app.itemHeld = app.itemHeld || pending.item;
        app.acc += dt;
        let steps = 0;
        while (app.acc >= STEP && steps < 6 && app.screen === 'race' && !app.pause) {
          const c = steps === 0 ? pending : readControls(app.input);
          app.itemHeld = false;
          if (!raceStepOnce(c)) break;
          app.acc -= STEP; steps++;
        }
        if (app.acc > STEP * 6) app.acc = 0;
        if (app.screen === 'race' && app.race && !app.pause) {
          const p = app.race.player;
          app.audio.updateEngine(Math.abs(p.speed), p.boostTimer > 0, p.drift.active);
        }
      }
    }
  } else if (app.screen === 'title') {
    handleTitleInput();
  } else if (app.screen === 'howto') {
    handleHowToInput();
  } else if (app.screen === 'win' || app.screen === 'lose') {
    handleCardInput(app.screen === 'win');
    if (app.race) updateFx(app.race.fx, dt);
    if (app.winCard) app.winCard.age += dt;
    if (app.loseCard) app.loseCard.age += dt;
  }
  consumePresses(app.input);
  mobile.update();
  render();
  requestAnimationFrame(frame);
}

function boot() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  app.selected = 'shallows';
  app.last = performance.now();
  bindInput(app.input, canvas);
  background(() => { pauseRace(); app.audio.suspend(); });
  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, app.audio.unlock);
  if (!compact.matches) canvas.focus({ preventScroll: true });
  app.save = loadSave();
  app.audio.setMute(app.save.muted);
  resetToTitle();
  window.__tideline = {
    app,
    state() {
      const base = { screen: app.screen, selected: app.selected, muted: app.save.muted, pause: app.pause, save: JSON.parse(JSON.stringify(app.save)) };
      if (app.race && (app.screen === 'race' || app.screen === 'win' || app.screen === 'lose' || app.pause)) {
        base.race = raceSnapshot(app.race);
        base.race.route = app.race.route.id;
        base.race.paused = app.pause;
      }
      if (app.winCard) base.winCard = { ...app.winCard, podium: app.winCard.podium.map((p) => ({ ...p })) };
      if (app.loseCard) base.loseCard = { ...app.loseCard };
      return base;
    },
    step: debugStep,
    teleport: debugTeleport,
    giveItem: debugGive,
    hitPlayer: debugHit,
    press(code) { injectPress(app.input, code); },
    release(code) { injectRelease(app.input, code); },
    selectRoute(id) { return trySelect(id); },
  };
  requestAnimationFrame(frame);
}

boot();
