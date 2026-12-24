import { VIEW, CRAFT } from './config.js';
import { MISSIONS, MISSION_BY_ID } from './missions.js';
import { clamp, wrapPi, wrap360, DEG, KT } from './util.js';
import { buildWorld } from './world.js';
import { createFlight, stepFlight } from './flight.js';
import { autopilot } from './autopilot.js';
import { makeView, updateView } from './camera.js';
import './paint-craft.js';
import { drawHud, HUD_BUTTONS } from './hud.js';
import { drawTitle, drawPause, drawWin, drawLose, titleHits, pauseHits, winHits, loseHits } from './screens.js';
import { renderScene } from './render.js';
import { makeTitleThumbs } from './scenes.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { loadSave, recordRun, setMutedPref } from './storage.js';
import { attachMobile, updateMobile, isCompact, isPortrait } from './mobile.js';
const DT = 1 / 60;
const canvas = document.getElementById('game');
const stageEl = document.getElementById('stage');
const statusEl = document.getElementById('status');
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radius) {
    const r = Math.min(radius, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}
try { boot(); } catch (error) {
  document.getElementById('loading').textContent = 'Không mở được trò chơi. Hãy quay về Nhà Chơi và thử lại.';
  throw error;
}
function boot() {
  const ctx = canvas.getContext('2d');
  const audio = createAudio();
  const input = createInput(canvas);
  const save = loadSave();
  audio.setMuted(save.muted);
  let stage = { scale: 1, ox: 0, oy: 0, dpr: 1 };
  let thumbs = null;
  function resize() {
    const bounds = stageEl.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const zoom = isPortrait() && document.body.dataset.screen === 'flight' ? 2.2 : 1;
    const scale = Math.min(bounds.width * zoom / VIEW.w, bounds.height / VIEW.h);
    const w = Math.min(bounds.width, VIEW.w * scale), h = VIEW.h * scale;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    const ox = (w - VIEW.w * scale) / 2, oy = 0;
    stage = { scale, ox, oy, dpr };
    input.setStage(scale, ox, oy);
  }
  window.addEventListener('resize', resize);
  resize();
  const S = {
    mode: 'title',
    selected: 0,
    routeIndex: 0,
    mission: null,
    world: null,
    f: null,
    view: null,
    run: null,
    winT: 0,
    loseT: 0,
    starsPopped: 0,
    titleT: 0,
    demo: null,
    last: 0,
    acc: 0,
    pointer: null,
    hoverKey: '',
    assist: false,
    fast: false,
  };
  function say(msg) {
    if (statusEl) statusEl.textContent = msg;
  }
  function resetDemo() {
    const m = MISSION_BY_ID.dawn;
    const w = buildWorld(m);
    const f = createFlight(m, w);
    S.demo = { m, w, f, view: makeView(f) };
  }
  function initTitle() {
    input.reset();
    S.mode = 'title';
    S.titleT = 0;
    S.run = null;
    S.winT = 0;
    S.loseT = 0;
    S.assist = false;
    resetDemo();
    audio.setTheme('title');
    say('Bưu Điện Trên Không. Chọn màn bằng phím mũi tên hoặc 1 đến 3, nhấn Enter để bay.');
  }
  function startRoute(index) {
    input.reset();
    index = ((index % MISSIONS.length) + MISSIONS.length) % MISSIONS.length;
    const m = MISSIONS[index];
    S.selected = index;
    S.routeIndex = index;
    S.mission = m;
    S.world = buildWorld(m);
    S.f = createFlight(m, S.world);
    S.view = makeView(S.f);
    S.run = null;
    S.winT = 0;
    S.loseT = 0;
    S.starsPopped = 0;
    S.acc = 0;
    S.assist = false;
    S.f.toasts.push({
      title: `MÀN ${m.numeral} · ${m.name.toUpperCase()}`,
      sub: m.mode === 'storm' ? 'Vượt bão · mỗi vòng thêm 7 giây' : m.mode === 'night' ? `Xăng ${m.fuel}% · vòng xanh nạp thêm` : `${m.segments.length} vòng rồi hạ cánh tại ${m.runway.name}`,
      tone: 'amber',
      t: 3.8,
      max: 3.8,
    });
    S.mode = 'fly';
    audio.resume();
    audio.setTheme(m.theme);
    audio.whoosh();
    say(`Màn ${m.numeral}, ${m.name}. ${m.brief}`);
  }
  function toggleMute() {
    save.muted = !save.muted;
    setMutedPref(save, save.muted);
    audio.setMuted(save.muted);
    audio.resume();
    if (!save.muted) audio.click();
    say(save.muted ? 'Đã tắt âm thanh' : 'Đã bật âm thanh');
  }
  function pause() {
    if (S.mode !== 'fly') return;
    S.mode = 'paused';
    S.acc = 0;
    input.reset();
    audio.update(0, { flying: false, paused: true });
    audio.click();
    say('Đã tạm dừng.');
  }
  function resume() {
    if (S.mode !== 'paused') return;
    input.reset();
    S.mode = 'fly';
    S.acc = 0;
    audio.resume();
    audio.click();
    say('Tiếp tục chuyến bay.');
  }
  function mobileAction(action) {
    if (action === 'mute') toggleMute();
    else if (action === 'pause') pause();
    else if (action === 'resume') resume();
    else if (action === 'title') initTitle();
    else if (action === 'restart') startRoute(S.routeIndex);
    else if (action === 'next') startRoute(S.routeIndex + 1);
    else if (action.startsWith('route:')) startRoute(Number(action.slice(6)));
  }
  attachMobile(mobileAction, resize);
  const pauseInBackground = () => { pause(); audio.suspend(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseInBackground(); });
  window.addEventListener('blur', pauseInBackground);
  window.addEventListener('message', event => {
    if (event.source === window.parent && (event.origin === location.origin || !location.protocol.startsWith('http')) && event.data?.type === 'flight-pause') pauseInBackground();
  });
  function inside(r, x, y) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }
  function drainEvents() {
    const f = S.f;
    if (!f) return;
    for (const e of f.events) {
      switch (e.type) {
        case 'ring':
          audio.ring(e.index, e.perfect);
          break;
        case 'final-ring':
          audio.whoosh();
          break;
        case 'bounce':
          audio.bounce();
          break;
        case 'strike':
          audio.strike();
          break;
        case 'touchdown':
          audio.touchdown(e.greased);
          say(`Chạm đất ở ${S.world.runway.name} với tốc độ ${Math.round(e.speedKt)} kt.`);
          break;
        case 'won': {
          const starsN = (f.stars || []).filter(Boolean).length;
          S.run = recordRun(save, S.mission.id, f.score, starsN);
          S.mode = 'won';
          S.winT = 0;
          S.starsPopped = 0;
          audio.win();
          say(`Hoàn thành ${S.mission.name}: ${f.score} điểm, ${starsN} sao.`);
          break;
        }
        case 'lost':
          S.mode = 'lost';
          S.loseT = 0;
          audio.lose();
          say(`Chuyến bay thất bại: ${f.outcome ? f.outcome.title : 'Máy bay gặp sự cố'}.`);
          break;
        case 'engine-out':
          audio.engineOut();
          break;
        case 'low-fuel':
        case 'stall':
        case 'storm-warning':
          audio.warn();
          break;
        default:
          break;
      }
    }
    f.events.length = 0;
  }
  function checkStarPops() {
    const f = S.f;
    if (!f || !f.stars) return;
    const thresholds = [0.55, 0.81, 1.07];
    while (S.starsPopped < 3 && S.winT >= thresholds[S.starsPopped]) {
      if (f.stars[S.starsPopped]) audio.starPop(S.starsPopped);
      S.starsPopped++;
    }
  }
  function handleClicks() {
    while (input.clicks.length) {
      const c = input.clicks.shift();
      if (c.button !== 0) continue;
      const { x, y } = c;
      if (S.mode === 'title') {
        const hits = titleHits();
        if (Math.hypot(x - hits.sound.x, y - hits.sound.y) <= hits.sound.r + 6) {
          toggleMute();
          continue;
        }
        let hitCard = -1;
        for (let i = 0; i < 3; i++) if (inside(hits.cards[i], x, y)) hitCard = i;
        if (hitCard >= 0) {
          startRoute(hitCard);
        } else if (inside(hits.fly, x, y)) {
          startRoute(S.selected);
        }
      } else if (S.mode === 'fly') {
        if (Math.hypot(x - HUD_BUTTONS.mute.x, y - HUD_BUTTONS.mute.y) <= HUD_BUTTONS.mute.r + 5) {
          toggleMute();
          continue;
        }
        if (Math.hypot(x - HUD_BUTTONS.pause.x, y - HUD_BUTTONS.pause.y) <= HUD_BUTTONS.pause.r + 5) {
          pause();
          continue;
        }
      } else if (S.mode === 'paused') {
        const h = pauseHits();
        if (inside(h.resume, x, y)) {
          resume();
        } else if (inside(h.restart, x, y)) startRoute(S.routeIndex);
        else if (inside(h.quit, x, y)) initTitle();
      } else if (S.mode === 'won' && S.winT > 0.5) {
        const h = winHits(S.routeIndex);
        if (inside(h.next, x, y)) startRoute(h.nextIndex);
        else if (inside(h.again, x, y)) startRoute(S.routeIndex);
        else if (inside(h.title, x, y)) initTitle();
      } else if (S.mode === 'lost' && S.loseT > 0.4) {
        const h = loseHits();
        if (inside(h.retry, x, y)) startRoute(S.routeIndex);
        else if (inside(h.title, x, y)) initTitle();
      }
    }
  }
  function handleKeys() {
    const p = (code) => input.pressed(code);
    if (p('KeyM')) {
      toggleMute();
      return;
    }
    if (S.mode === 'title') {
      if (p('Enter')) startRoute(S.selected);
      else if (p('Digit1')) startRoute(0);
      else if (p('Digit2')) startRoute(1);
      else if (p('Digit3')) startRoute(2);
      else if (p('ArrowLeft') || p('ArrowUp') || p('KeyA') || p('KeyW')) {
        S.selected = (S.selected + 2) % 3;
        audio.resume();
        audio.hover();
      } else if (p('ArrowRight') || p('ArrowDown') || p('KeyD') || p('KeyS')) {
        S.selected = (S.selected + 1) % 3;
        audio.resume();
        audio.hover();
      }
    } else if (S.mode === 'fly') {
      if (p('KeyP') || p('Escape')) {
        pause();
      } else if (p('KeyR')) {
        startRoute(S.routeIndex);
      }
    } else if (S.mode === 'paused') {
      if (p('KeyP') || p('Escape')) {
        resume();
      } else if (p('KeyR')) startRoute(S.routeIndex);
      else if (p('KeyQ') || p('Backspace')) initTitle();
    } else if (S.mode === 'won' && S.winT > 0.55) {
      if (p('Enter') || p('Space')) startRoute((S.routeIndex + 1) % 3);
      else if (p('KeyR')) startRoute(S.routeIndex);
      else if (p('Escape')) initTitle();
    } else if (S.mode === 'lost' && S.loseT > 0.45) {
      if (p('Enter') || p('KeyR') || p('Space')) startRoute(S.routeIndex);
      else if (p('Escape')) initTitle();
    }
  }
  function updatePointer() {
    S.pointer = input.mouse.movedAt > 0 ? { x: input.mouse.x, y: input.mouse.y } : null;
    let key = '';
    if (S.pointer) {
      if (S.mode === 'title') {
        const hits = titleHits();
        for (let i = 0; i < 3; i++) {
          if (inside(hits.cards[i], S.pointer.x, S.pointer.y)) {
            key = 'card' + i;
            if (S.selected !== i) {
              S.selected = i;
              audio.hover();
            }
          }
        }
        if (inside(hits.fly, S.pointer.x, S.pointer.y)) key = 'fly';
        if (Math.hypot(S.pointer.x - hits.sound.x, S.pointer.y - hits.sound.y) <= hits.sound.r + 6) key = 'sound';
      } else if (S.mode === 'fly') {
        if (Math.hypot(S.pointer.x - HUD_BUTTONS.mute.x, S.pointer.y - HUD_BUTTONS.mute.y) <= HUD_BUTTONS.mute.r + 5) key = 'mute';
        if (Math.hypot(S.pointer.x - HUD_BUTTONS.pause.x, S.pointer.y - HUD_BUTTONS.pause.y) <= HUD_BUTTONS.pause.r + 5) key = 'pause';
      }
    }
    if (key && key !== S.hoverKey) audio.hover();
    S.hoverKey = key;
  }
  function stepDemo() {
    const d = S.demo;
    if (!d) return;
    if (d.f.phase !== 'fly') {
      resetDemo();
      return;
    }
    const ctl = autopilot(d.f, d.w, d.m, {});
    stepFlight(d.f, ctl, DT, d.w, d.m);
    d.f.events.length = 0;
    updateView(d.view, d.f, DT);
  }
  function computeWarn() {
    const f = S.f;
    if (!f || S.mode !== 'fly') return 0;
    if (f.stalled) return 0.9;
    if (f.fuel <= 0) return 0.8;
    if (f.fuel < 12) return 0.55;
    if (f.activeRing < S.world.rings.length && f.y < 14 && f.vy < -6) return 0.85;
    return 0;
  }
  function draw() {
    const c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#060a16';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.setTransform(stage.dpr * stage.scale, 0, 0, stage.dpr * stage.scale, stage.dpr * stage.ox, stage.dpr * stage.oy);
    if (S.mode === 'title') {
      const d = S.demo;
      renderScene(c, d.w, d.f, d.view, { warn: 0, storm: 0.6 });

      drawTitle(c, {
        save,
        thumbs,
        selected: S.selected,
        pointer: S.pointer,
        t: S.titleT,
        soundOn: !audio.muted,
        pulseFly: Math.sin(S.titleT * 3.2) > 0.55,
      });
      return;
    }
    const f = S.f;
    const world = S.world;
    const stormK = S.mission.mode === 'storm' ? clamp(1 - f.stormLeft / 95, 0.4, 1) : 0.55;
    const cam = renderScene(c, world, f, S.view, { warn: computeWarn(), storm: stormK });
    if (S.mode === 'fly' || S.mode === 'paused') {
      const ring = f.activeRing < world.rings.length ? world.rings[f.activeRing] : null;
      const tx = ring ? ring.x : world.runway.x;
      const tz = ring ? ring.z : world.runway.z;
      const bearing = Math.atan2(tx - f.x, tz - f.z);
      drawHud(c, world, f, S.view, cam, {
        t: S.view.time,
        soundOn: !audio.muted,
        bearing,
        pointer: S.pointer || { x: -9999, y: -9999 },
        compact: isCompact(),
        portrait: isPortrait(),
      });
      if (S.mode === 'paused') drawPause(c, { mission: S.mission, pointer: S.pointer });
    } else if (S.mode === 'won') {
      drawWin(c, { world, f, run: S.run, t: S.winT, pointer: S.pointer, routeIndex: S.routeIndex });
    } else if (S.mode === 'lost') {
      drawLose(c, { world, f, t: S.loseT, pointer: S.pointer });
    }
  }
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    updatePointer();
    handleClicks();
    handleKeys();
    if (S.mode === 'title' && !isCompact()) {
      S.titleT += dt;
      S.acc += dt;
      let guard = 0;
      while (S.acc >= DT && guard < 6) {
        stepDemo();
        S.acc -= DT;
        guard++;
      }
      if (S.acc > DT) S.acc = 0;
    } else if (S.mode === 'fly' || S.mode === 'won' || S.mode === 'lost') {
      if (S.mode === 'won') S.winT += dt;
      if (S.mode === 'lost') S.loseT += dt;
      S.acc += dt * (S.fast ? 4 : 1);
      let guard = 0;
      const maxSteps = S.fast ? 24 : 5;
      while (S.acc >= DT && guard < maxSteps) {
        if (S.mode === 'fly') {
          const ctl = S.assist ? autopilot(S.f, S.world, S.mission, {}) : input.controls(now);
          stepFlight(S.f, ctl, DT, S.world, S.mission);
          updateView(S.view, S.f, DT);
          drainEvents();
        } else {
          stepFlight(S.f, { steer: 0, pitch: 0, boost: false, brake: false }, DT, S.world, S.mission);
          S.f.events.length = 0;
          if (S.mode === 'won') {
            updateView(S.view, S.f, DT);
            checkStarPops();
          } else {
            S.view.time += DT;
          }
        }
        S.acc -= DT;
        guard++;
      }
      if (S.acc > DT) S.acc = 0;
    }
    audio.update(dt, {
      flying: S.mode === 'fly' || S.mode === 'paused' || S.mode === 'won' || S.mode === 'lost',
      paused: S.mode === 'paused',
      engineOn: S.f ? S.f.engineOn : true,
      speed: S.f ? S.f.speed : 0,
      throttle: S.f ? S.f.throttle : 'cruise',
    });
    updateMobile(S, save, thumbs, resize);
    if (stageEl.clientWidth) draw();
    input.endFrame();
  }
  thumbs = makeTitleThumbs();
  initTitle();
  document.getElementById('loading').hidden = true;
  updateMobile(S, save, thumbs, resize);
  if (!isCompact()) canvas.focus();
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
  window.__ready = true;
  window.__zephyr = {
    get mode() { return S.mode; },
    get f() { return S.f; },
    get world() { return S.world; },
    get view() { return S.view; },
    get mission() { return S.mission; },
    get save() { return save; },
    get run() { return S.run; },
    get selected() { return S.selected; },
    get routeIndex() { return S.routeIndex; },
    get winT() { return S.winT; },
    get loseT() { return S.loseT; },
    get muted() { return save.muted; },
    startRoute,
    toTitle: initTitle,
    toggleMute,
    setAssist(v) { S.assist = !!v; },
    setFast(v) { S.fast = !!v; },
    simulate(steps) {
      for (let i = 0; i < steps && S.mode === 'fly'; i++) {
        stepFlight(S.f, S.assist ? autopilot(S.f, S.world, S.mission) : input.controls(), DT, S.world, S.mission);
        updateView(S.view, S.f, DT);
        drainEvents();
      }
    },
    audio,
    VIEW,
  };
  void CRAFT;
  void wrapPi;
  void wrap360;
  void DEG;
  void KT;
}
