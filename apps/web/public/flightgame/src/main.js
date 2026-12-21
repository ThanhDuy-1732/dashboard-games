// Lanternwing — boot, state machine, main loop, input routing, storage and accessibility.
// Screens: title -> flight -> pause | win | lose. Physics runs on a fixed 1/60 s step.

import { VIEW, ROUTES, THEMES, PHYS } from './config.js';
import { input, attachInput, flightControls, keyPressed, hotUnderPointer, consumeClick, endFrameInput } from './input.js';
import * as snd from './audio.js';
import { attachMobile, clearTouch, updateMobile } from './mobile.js';
import { buildWorld } from './world.js';
import { createFlight, stepFlight, autoControls, pushToast } from './flight.js';
import { drawFlightScene, drawHud } from './render.js';
import { drawTitle, drawPause, drawWinCard, drawLoseCard } from './screens.js';
import { buildThumbs, buildShowcase, resetWorldState } from './scenes.js';

const STORE_KEY = 'lanternwing.v1';
const STEP = 1 / 60;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const app = {
  screen: 'title',
  routeIndex: 0,
  world: null,
  flight: null,
  acc: 0,
  t: 0,
  overlayT: 0,
  frozenT: 0,
  autopilot: false,
  winInfo: null,
  playedStars: 0,
  muted: false,
  bests: {},
  thumbs: [],
  showcase: null,
  worlds: [],
  lastHover: null,
};

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function fitCanvas() {
  const stage = document.getElementById('stage');
  const bounds = stage.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(0.65, bounds.width / VIEW.w * 2));
  canvas.width = Math.round(VIEW.w * dpr);
  canvas.height = Math.round(VIEW.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const zoom = matchMedia("(orientation: portrait) and (max-width: 700px)").matches && app.screen === "flight" ? 1.38 : 1;
  const s = Math.min(bounds.width * zoom / VIEW.w, bounds.height / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * s)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * s)}px`;
}

function loadStore() {
  const data = { bests: {}, muted: false };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        data.bests = p.bests && typeof p.bests === 'object' ? p.bests : {};
        data.muted = !!p.muted;
      }
    }
  } catch {
    // Storage can be unavailable in privacy modes; the game still plays.
  }
  return data;
}

function saveStore() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ bests: app.bests, muted: app.muted }));
  } catch {
    // ignore
  }
}

function initAudioOnce() {
  snd.initAudio();
  snd.setMuted(app.muted);
}

function defaultRouteIndex() {
  for (let i = 0; i < ROUTES.length; i++) {
    const b = app.bests[ROUTES[i].id];
    if (!b || !b.stars) return i;
  }
  return 0;
}

function toggleMute() {
  app.muted = !app.muted;
  snd.setMuted(app.muted);
  saveStore();
  announce(app.muted ? 'Đã tắt âm thanh' : 'Đã bật âm thanh');
}

function startRoute(ri) {
  const idx = Math.max(0, Math.min(ROUTES.length - 1, ri | 0));
  const world = app.worlds[idx];
  resetWorldState(world);
  app.routeIndex = idx;
  app.world = world;
  app.flight = createFlight(world);
  app.screen = 'flight';
  app.acc = 0;
  app.autopilot = false;
  app.winInfo = null;
  snd.playPad();
  announce(`Chuyến bay ${world.route.numeral}: ${world.route.name}. ${world.route.brief}`);
}

function pauseGame() {
  if (app.screen !== 'flight') return;
  app.screen = 'pause';
  input.keys.clear();
  input.pressed.clear();
  clearTouch();
  snd.updateEngine(0, false, false, false);
  snd.playClick();
  announce('Đã tạm dừng. Nhấn P hoặc Esc để tiếp tục, R để bay lại, Q để chọn màn.');
}

function resumeGame() {
  if (app.screen !== 'pause') return;
  app.screen = 'flight';
  app.acc = 0;
  snd.playClick();
  announce('Tiếp tục chuyến bay');
}

function toTitle() {
  app.screen = 'title';
  app.world = null;
  app.flight = null;
  app.winInfo = null;
  app.autopilot = false;
  snd.playClick();
  announce('Chọn màn. Nhấn Enter để bay, 1, 2 hoặc 3 để chọn màn.');
}

function enterWin(result) {
  if (app.screen === 'win') return;
  const route = app.world.route;
  const prev = app.bests[route.id];
  const isNewBest = !prev || result.total > (prev.score || 0);
  const merged = {
    score: Math.max(result.total, prev?.score || 0),
    stars: Math.max(result.stars, prev?.stars || 0),
    rings: Math.max(result.rings, prev?.rings || 0),
    lanterns: Math.max(result.lanterns, prev?.lanterns || 0),
  };
  app.bests = { ...app.bests, [route.id]: merged };
  saveStore();
  app.winInfo = { result, isNewBest, hasNext: app.routeIndex < ROUTES.length - 1 };
  app.screen = 'win';
  app.overlayT = 0;
  app.playedStars = 0;
  app.frozenT = app.t;
  snd.updateEngine(0, false, false, false);
  snd.playWin();
  announce(`Hoàn thành ${route.name}: ${result.total} điểm, ${result.stars}/3 sao.`);
}

function enterLose() {
  if (app.screen === 'lose') return;
  app.screen = 'lose';
  app.overlayT = 0;
  app.frozenT = app.t;
  snd.updateEngine(0, false, false, false);
  snd.playLose();
  announce(`Thất bại: ${app.flight.crashReason}. Nhấn R để thử lại.`);
}

function handleEvents(evs) {
  if (!evs || !evs.length) return;
  const f = app.flight;
  for (const e of evs) {
    switch (e.type) {
      case 'ring':
        pushToast(f, `VÒNG ${e.index + 1} · +${e.points} · +${e.fuel} xăng`, 'gold');
        snd.playRing(e.index);
        announce(`Qua vòng ${e.index + 1}, thêm ${e.points} điểm và ${e.fuel} xăng.`);
        break;
      case 'lantern':
        pushToast(f, `ĐÈN +${e.points}`, 'gold', 1.7);
        snd.playLantern(e.got - 1);
        break;
      case 'ringmiss':
        pushToast(f, 'BỎ LỠ VÒNG · QUAY LẠI', 'coral', 2.2);
        snd.playWarn();
        break;
      case 'spire':
        pushToast(f, 'VA ĐÁ! THÂN −1', 'coral', 2.1);
        snd.playHit();
        announce(`Va cột đá. Thân máy bay ${f.hull}/${PHYS.maxHull}.`);
        break;
      case 'squall':
        pushToast(f, 'GIÔNG! THÂN −1', 'coral', 2.1);
        snd.playHit();
        announce(`Gặp giông. Thân máy bay ${f.hull}/${PHYS.maxHull}.`);
        break;
      case 'toofast':
        pushToast(f, 'QUÁ NHANH · GIẢM TỐC VÀ QUAY LẠI', 'coral', 2.8);
        snd.playToofast();
        announce('Quá nhanh để đáp. Giảm tốc rồi vòng lại.');
        break;
      case 'land':
        pushToast(f, 'HẠ CÁNH · +1000', 'gold', 2.0);
        snd.playLand();
        announce('Đã chạm đường băng.');
        break;
      case 'lowfuel':
        pushToast(f, f.fuelStage >= 2 ? 'SẮP HẾT XĂNG · XUYÊN VÒNG' : 'ÍT XĂNG · XUYÊN VÒNG SÁNG', 'coral', 2.4);
        snd.playWarn();
        announce('Ít nhiên liệu. Xuyên vòng vàng để nạp thêm.');
        break;
      case 'engineout':
        pushToast(f, 'HẾT XĂNG · ĐỘNG CƠ TẮT', 'coral', 3.0);
        snd.playWarn();
        announce('Động cơ tắt. Máy bay đang lượn xuống.');
        break;
      case 'pullup':
        snd.playWarn();
        break;
      case 'crash':
        if (e.kind === 'sea' || e.kind === 'cliff') snd.playSplash();
        else snd.playHit();
        announce(`Tai nạn: ${f.crashReason}.`);
        break;
      default:
        break;
    }
  }
}

function handleAction(id) {
  if (id === 'mute') {
    toggleMute();
    return;
  }
  if (id !== 'resume' && id !== 'pause') snd.playClick();
  if (app.screen === 'title') {
    if (id === 'play') startRoute(defaultRouteIndex());
    else if (id.startsWith('route:')) startRoute(Number(id.split(':')[1]));
    return;
  }
  if (app.screen === 'pause') {
    if (id === 'resume') resumeGame();
    else if (id === 'restart') startRoute(app.routeIndex);
    else if (id === 'title') toTitle();
    return;
  }
  if (app.screen === 'win') {
    if (id === 'win-next') {
      if (app.routeIndex < ROUTES.length - 1) startRoute(app.routeIndex + 1);
      else toTitle();
    } else if (id === 'win-again') startRoute(app.routeIndex);
    else if (id === 'win-title') toTitle();
    return;
  }
  if (app.screen === 'lose') {
    if (id === 'lose-retry') startRoute(app.routeIndex);
    else if (id === 'lose-title') toTitle();
    return;
  }
  if (app.screen === 'flight') {
    if (id === 'pause') pauseGame();
  }
}

function handleInput() {
  const click = consumeClick();
  if (click) handleAction(click);
  if (app.screen === 'title') {
    if (keyPressed('Enter', 'NumpadEnter', 'Space')) startRoute(defaultRouteIndex());
    else if (keyPressed('Digit1', 'Numpad1')) startRoute(0);
    else if (keyPressed('Digit2', 'Numpad2')) startRoute(1);
    else if (keyPressed('Digit3', 'Numpad3')) startRoute(2);
    else if (keyPressed('KeyM')) toggleMute();
  } else if (app.screen === 'flight') {
    if (keyPressed('KeyP', 'Escape')) pauseGame();
    else if (keyPressed('KeyM')) toggleMute();
    else if (keyPressed('KeyR')) startRoute(app.routeIndex);
  } else if (app.screen === 'pause') {
    if (keyPressed('KeyP', 'Escape', 'Enter', 'NumpadEnter')) resumeGame();
    else if (keyPressed('KeyR')) startRoute(app.routeIndex);
    else if (keyPressed('KeyQ')) toTitle();
    else if (keyPressed('KeyM')) toggleMute();
  } else if (app.screen === 'win') {
    if (keyPressed('Enter', 'NumpadEnter')) handleAction('win-next');
    else if (keyPressed('KeyR')) startRoute(app.routeIndex);
    else if (keyPressed('Escape')) toTitle();
    else if (keyPressed('KeyM')) toggleMute();
  } else if (app.screen === 'lose') {
    if (keyPressed('KeyR', 'Enter', 'NumpadEnter', 'Space')) startRoute(app.routeIndex);
    else if (keyPressed('Escape')) toTitle();
    else if (keyPressed('KeyM')) toggleMute();
  }
}

function update(dt) {
  if (app.screen === 'title' || app.screen === 'flight') app.t += dt;

  if (app.screen === 'flight') {
    const flight = app.flight;
    const world = app.world;
    app.acc += dt;
    let steps = 0;
    while (app.acc >= STEP && steps < 6 && app.screen === 'flight') {
      const controls = app.autopilot ? autoControls(flight, world) : flightControls();
      const evs = stepFlight(flight, world, controls, STEP, []);
      handleEvents(evs);
      app.acc -= STEP;
      steps++;
      if (flight.state === 'finished') {
        enterWin(flight.result);
        break;
      }
    }
    if (steps >= 6) app.acc = 0;
    if (app.screen === 'flight' && flight.state === 'crashed' && flight.crashT > 0.8) enterLose();
    if (app.screen === 'flight') {
      const active = flight.state === 'flying' || flight.state === 'rollout';
      snd.updateEngine(flight.speed / 150, flight.boostOn, active, flight.lift > 0.1);
    }
  } else if (app.screen === 'win' || app.screen === 'lose') {
    app.overlayT += dt;
    if (app.screen === 'win' && app.winInfo) {
      const stars = app.winInfo.result.stars;
      while (app.playedStars < stars && app.overlayT >= 0.3 + app.playedStars * 0.22) {
        snd.playStar(app.playedStars);
        app.playedStars++;
      }
    }
  } else {
    snd.updateEngine(0.2, false, false, false);
  }
}

function render() {
  const hover = hotUnderPointer();
  const hoverId = hover ? hover.id : null;
  if (hoverId && hoverId !== app.lastHover) snd.playHover();
  app.lastHover = hoverId;

  const ui = {
    hots: [],
    hoverId,
    muted: app.muted,
    thumbs: app.thumbs,
    showcaseWorld: app.showcase.world,
    showcaseFlight: app.showcase.flight,
    bests: app.bests,
    nextRoute: defaultRouteIndex(),
    compact: matchMedia("(pointer: coarse), (max-width: 700px)").matches,
    portrait: matchMedia("(orientation: portrait) and (max-width: 700px)").matches,
  };
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#080a20';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  if (app.screen === 'title') {
    drawTitle(ctx, app.t, ui);
  } else if (app.screen === 'flight') {
    const cam = drawFlightScene(ctx, app.flight, app.world, app.t, {});
    drawHud(ctx, app.flight, app.world, app.t, { ...ui, cam });
  } else if (app.screen === 'pause') {
    const cam = drawFlightScene(ctx, app.flight, app.world, app.t, {});
    drawHud(ctx, app.flight, app.world, app.t, { ...ui, cam });
    const f = app.flight;
    const w = app.world;
    let objectiveText;
    if (f.ringIndex < w.rings.length) {
      const r = w.rings[f.ringIndex];
      objectiveText = `Vòng ${f.ringIndex + 1}/${w.rings.length} · ${Math.round(Math.hypot(r.x - f.x, r.y - f.y, r.z - f.z))} m`;
    } else {
      objectiveText = `Đường băng ${w.runway.name} · ${Math.round(Math.max(0, w.runway.z0 - f.z))} m`;
    }
    drawPause(ctx, app.t, { ...ui, route: w.route, world: w, objectiveText });
  } else if (app.screen === 'win') {
    const f = app.flight;
    const w = app.world;
    const cam = drawFlightScene(ctx, f, w, app.frozenT, {});
    drawHud(ctx, f, w, app.frozenT, { ...ui, cam });
    drawWinCard(ctx, app.overlayT, {
      ...ui,
      route: w.route,
      world: w,
      flight: f,
      result: app.winInfo.result,
      isNewBest: app.winInfo.isNewBest,
      hasNext: app.winInfo.hasNext,
      overlayT: app.overlayT,
    });
  } else if (app.screen === 'lose') {
    const f = app.flight;
    const w = app.world;
    const cam = drawFlightScene(ctx, f, w, app.frozenT, {});
    drawHud(ctx, f, w, app.frozenT, { ...ui, cam });
    drawLoseCard(ctx, app.overlayT, { ...ui, route: w.route, world: w, flight: f, overlayT: app.overlayT });
  }
  input.hots = ui.hots;
}

let last = 0;
function frame(now) {
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.1);
  last = now;
  handleInput();
  update(dt);
  updateMobile(app, fitCanvas);
  if (document.getElementById('stage').clientWidth) render();
  endFrameInput();
  requestAnimationFrame(frame);
}

function exposeDebug() {
  window.__lanternwing = {
    state() {
      const f = app.flight;
      return {
        screen: app.screen,
        route: app.routeIndex,
        t: app.t,
        overlayT: app.overlayT,
        muted: app.muted,
        autopilot: app.autopilot,
        bests: app.bests,
        world: app.world
          ? { rings: app.world.rings.length, lanterns: app.world.lanterns.length, runway: app.world.runway, name: app.world.route.name }
          : null,
        flight: f
          ? {
              x: f.x, y: f.y, z: f.z, heading: f.heading, bank: f.bank, speed: f.speed, vy: f.vy,
              fuel: f.fuel, hull: f.hull, score: f.score, ringIndex: f.ringIndex, ringsPassed: f.ringsPassed,
              lanternsGot: f.lanternsGot, state: f.state, crashReason: f.crashReason, crashKind: f.crashKind,
              boostOn: f.boostOn, brakeOn: f.brakeOn, engineOut: f.engineOut, result: f.result, stars: f.stars,
              toasts: f.toasts.map((t) => t.text), rollT: f.rollT,
            }
          : null,
      };
    },
    start(ri) { startRoute(ri ?? 0); },
    pause() { pauseGame(); },
    resume() { resumeGame(); },
    restart() { startRoute(app.routeIndex); },
    toTitle() { toTitle(); },
    setAutopilot(on) { app.autopilot = !!on; },
    setTime(t) { app.t = t; },
    // Test helper: advance the real flight model synchronously (autopilot or held keys).
    simulate(maxSteps = 60) {
      const f = app.flight;
      const w = app.world;
      if (!f || !w || app.screen !== 'flight') return false;
      for (let i = 0; i < maxSteps; i++) {
        if (app.screen !== 'flight') break;
        const controls = app.autopilot ? autoControls(f, w) : flightControls();
        const evs = stepFlight(f, w, controls, STEP, []);
        handleEvents(evs);
        if (f.state === 'finished') { enterWin(f.result); break; }
        if (f.state === 'crashed' && f.crashT > 0.8) enterLose();
        if (f.state === 'crashed') break;
      }
      return true;
    },
  };
}

async function boot() {
  app.worlds = [buildWorld(0), buildWorld(1), buildWorld(2)];
  const store = loadStore();
  app.bests = store.bests;
  app.muted = store.muted;
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  app.thumbs = buildThumbs();
  app.showcase = buildShowcase();
  attachInput(canvas);
  attachMobile(handleAction, fitCanvas);
  document.getElementById('loading').hidden = true;
  document.body.dataset.screen = app.screen;
  updateMobile(app, fitCanvas);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
  window.addEventListener('blur', pauseGame);
  window.addEventListener('message', event => {
    if (event.source === window.parent && (event.origin === location.origin || !location.protocol.startsWith('http')) && event.data?.type === 'flight-pause') pauseGame();
  });
  if (!matchMedia('(pointer: coarse), (max-width: 700px)').matches) canvas.focus();
  snd.setMuted(app.muted);
  window.addEventListener('pointerdown', initAudioOnce);
  window.addEventListener('keydown', initAudioOnce);
  exposeDebug();
  announce('Phiêu Lưu Đảo Đèn. Nhấn Enter để bay, 1, 2 hoặc 3 để chọn màn.');
  requestAnimationFrame((now) => {
    last = now;
    requestAnimationFrame(frame);
  });
}

window.__lanternwingBootError = null;
boot().catch((err) => {
  window.__lanternwingBootError = String(err && err.stack ? err.stack : err);
  document.getElementById('loading').textContent = 'Không mở được trò chơi. Hãy quay về Nhà Chơi và thử lại.';
  throw err;
});
void THEMES;
