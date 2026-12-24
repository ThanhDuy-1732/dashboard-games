import '../../arcade/canvas-compat.js';
// Gloamwater: boots the canvas, runs the loop and turns input into the day's play: row, cast, strike, fight, land, sell.
import { W, H, SECONDS_PER_HOUR, DAY_END_HOUR, BOAT_MIN_X, BOAT_MAX_X } from './config.js';
import { createState, startDay } from './state.js';
import { createInput } from './input.js';
import { renderScene } from './render/scene.js';
import { startCharge, tickCharge, releaseCast, updateLure, retrieve } from './cast.js';
import { startFight, updateFight, endFight } from './fight.js';
import { updateFishes, flee } from './fish.js';
import { recordCatch, settleDay, buyItem, SHOP_ITEMS } from './ledger.js';
import { LURES } from './gear.js';
import { rodTip } from './rig.js';
import { surfaceY } from './spots.js';
import { splash, ripple, bubbles, pop, toast, shake, updateEffects } from './effects.js';
import { unlockAudio, suspendAudio, toggleMute, sfx } from './audio.js';
import { applyShot } from './shots.js';
import { clamp } from './random.js';
import { loadProgress, saveProgress } from './save.js';
import { createMobile } from './mobile.js';
import { background, compact } from '../../arcade/controls.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const view = { scale: 1, ox: 0, oy: 0, dpr: 1 };

const seed = Number(params.get("seed")) || (Date.now() % 1e9);
const state = params.has("shot") ? createState(seed) : loadProgress(seed);
if (state.muted) toggleMute();
const input = createInput(canvas, (cx, cy) => { const rect = canvas.getBoundingClientRect(); return { x: (cx - rect.left - view.ox) / view.scale, y: (cy - rect.top - view.oy) / view.scale }; });
state.mouse = input.s.mouse;

function resize() {
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth || innerWidth, height = canvas.clientHeight || innerHeight;
  canvas.width = Math.round(width * view.dpr);
  canvas.height = Math.round(height * view.dpr);
  // Điện thoại: phủ hết chiều cao, máy quay chạy theo thuyền và phao thay vì thu nhỏ cả vịnh.
  view.scale = compact.matches ? height / H : Math.min(width / W, height / H);
  view.span = width / view.scale;
  view.ox = (width - W * view.scale) / 2;
  view.oy = (height - H * view.scale) / 2;
}
addEventListener('resize', resize);
resize();

function followBoat() {
  if (!compact.matches || view.span >= W) { state.viewX = W / 2; return; }
  const { lure, phase, dir } = state.cast;
  const lead = view.span * 0.3;
  const target = clamp(state.hooked?.x ?? (lure ? lure.x - dir * lead / 2 : state.boat.x + (phase === 'charging' ? dir : state.boat.facing) * lead), view.span / 2, W - view.span / 2);
  state.viewX = state.viewX === undefined ? target : state.viewX + (target - state.viewX) * 0.08;
  view.ox = (view.span / 2 - state.viewX) * view.scale;
}

function say(text) {
  if (status.textContent !== text) status.textContent = text;
}

// Returns the action of the button under a fresh click, if any.
function clickedButton() {
  if (!input.s.mousePressed) return null;
  const { x, y } = input.s.mouse;
  const hit = state.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (hit) input.consumeClick();
  return hit ? hit.action : null;
}

let previousMode = 'fishing';
let nextSave = 0;
function beginPlay() { unlockAudio(); sfx.ui(); state.mode = state.settled ? 'ledger' : 'fishing'; say('Ngày ' + state.day + ' bắt đầu.'); }
function nextDay() { startDay(state); saveProgress(state); sfx.ui(); say('Ngày ' + state.day + ' bắt đầu.'); }
function purchase(id) {
  const item = SHOP_ITEMS.find(i => i.id === id);
  if (item && buyItem(state, item)) { sfx.coin(); saveProgress(state); say('Đã mua ' + item.name); }
}
function pauseGame() {
  if (['fishing', 'card', 'ledger', 'logbook'].includes(state.mode)) {
    previousMode = state.mode; state.mode = 'paused'; input.reset(); mobile.clear(); saveProgress(state);
  }
  suspendAudio();
}
function resumeGame() { unlockAudio(); input.reset(); state.mode = previousMode; }
function mobileAction(action) {
  if (action === 'start' && state.mode === 'title') beginPlay();
  else if (action === 'resume' && state.mode === 'paused') resumeGame();
  else if (action === 'pause') pauseGame();
  else if (action === 'continue') { state.mode = 'fishing'; state.card = null; }
  else if (action === 'nextDay' && state.mode === 'ledger') nextDay();
  else if (action === 'mute') { state.muted = toggleMute(); saveProgress(state); }
  else if (action.startsWith('buy:') && state.mode === 'ledger') purchase(action.slice(4));
}
const mobile = createMobile(mobileAction, resize, unlockAudio);
background(pauseGame);
function update(dt) {
  if (state.mode === 'paused') {
    if (input.was('KeyP') || input.was('Escape')) resumeGame();
    input.endFrame(); return;
  }
  if (state.mode !== 'title' && (input.was('KeyP') || (state.mode === 'fishing' && input.was('Escape')))) { pauseGame(); input.endFrame(); return; }
  state.t += dt;
  if (input.was('KeyM')) { state.muted = toggleMute(); saveProgress(state); }
  const action = clickedButton();
  switch (state.mode) {
    case 'title':
      updateFishes(state, dt, state.rng, []);
      if (input.primaryPressed() || input.was('Enter')) beginPlay();
      break;
    case 'fishing':
      updateFishing(dt, action);
      break;
    case 'card':
      updateFishes(state, dt, state.rng, []);
      if (input.primaryPressed() || input.was('Enter')) { state.mode = 'fishing'; state.card = null; }
      break;
    case 'logbook':
      if (input.was('KeyL') || input.was('Escape') || input.primaryPressed()) state.mode = 'fishing';
      break;
    case 'ledger':
      if (action?.type === 'buy') {
        purchase(action.id);
      }
      if (action?.type === 'nextDay' || input.was('Enter')) nextDay();
      break;
  }
  if (state.mode !== "title" && state.t >= nextSave) { saveProgress(state); nextSave = state.t + 3; }
  updateEffects(state.fx, dt);
  input.endFrame();
}

function updateFishing(dt, action) {
  const c = state.cast;
  const events = [];
  state.hour += dt / SECONDS_PER_HOUR;
  if (action?.type === 'lure' && c.phase === 'idle' && state.gear.owned.has(action.id)) { state.gear.lure = action.id; sfx.ui(); }
  if (input.was('KeyL')) { state.mode = 'logbook'; return; }

  // rowing, only with the line in
  const row = (input.held('KeyA') || input.held('ArrowLeft') ? -1 : 0) + (input.held('KeyD') || input.held('ArrowRight') ? 1 : 0);
  if (c.phase === 'idle' && row) state.boat.facing = row;
  const want = c.phase === 'idle' ? row * 120 : 0;
  state.boat.vx += (want - state.boat.vx) * Math.min(1, dt * 4);
  state.boat.x = clamp(state.boat.x + state.boat.vx * dt, BOAT_MIN_X, BOAT_MAX_X);
  if (c.phase === 'idle') {
    for (const lure of LURES) {
      if (input.was(lure.key) && state.gear.owned.has(lure.id)) { state.gear.lure = lure.id; sfx.ui(); }
    }
  }

  const down = input.primaryDown();
  const pressed = input.primaryPressed();
  switch (c.phase) {
    case 'idle':
      if (pressed) {
        unlockAudio();
        const dir = input.s.viaMouse ? Math.sign(input.s.mouse.x - state.boat.x) || state.boat.facing : state.boat.facing;
        startCharge(state, dir);
      }
      if (input.was('KeyE')) endDay();
      break;
    case 'charging':
      tickCharge(state, dt);
      if (!down) { releaseCast(state); sfx.cast(); }
      break;
    case 'flying':
    case 'waiting': {
      const fish = c.lure?.engaged;
      if (pressed && fish?.state === 'bite') {
        startFight(state, fish);
        sfx.hook();
        shake(state.fx, 4);
        toast(state.fx, `Đã mắc ${fish.sp.name}!`, '#f2c14e', 1.6);
        say(`Đã mắc ${fish.sp.name}. Kéo khi cá nghỉ, nhả khi cá vùng.`);
        break;
      }
      if (pressed && fish?.state === 'nibble') {
        flee(fish, c.lure);
        toast(state.fx, 'Giật quá sớm, cá đã chạy!', '#ffb347');
        say('Giật quá sớm, cá chạy mất.');
      }
      if (input.was('KeyR') || input.s.rightPressed) { retrieve(state); break; }
      updateLure(state, dt, down && c.phase === 'waiting' && !pressed, events);
      break;
    }
    case 'fight': {
      const result = updateFight(state, dt, down, state.rng);
      tickReelSound(dt, down);
      if (state.fight && state.fight.phase === 'run' && state.hooked.y < 420 && state.rng.next() < dt * 8) {
        splash(state.fx, state.hooked.x, surfaceY(state.hooked.x, state.t), 0.3, state.rng);
      }
      if (result === 'landed') landCatch();
      else if (result === 'snap') {
        sfx.snap();
        shake(state.fx, 8);
        toast(state.fx, 'ĐỨT DÂY! Cá đã chạy mất.', '#ff5e57');
        say('Dây đã đứt.');
        state.hooked.state = 'flee';
        flee(state.hooked, null);
        endFight(state);
      } else if (result === 'escape') {
        sfx.escape();
        toast(state.fx, 'Dây quá chùng, cá tuột lưỡi.', '#ffb347');
        say('Cá đã tuột lưỡi.');
        flee(state.hooked, null);
        endFight(state);
      }
      break;
    }
  }

  updateFishes(state, dt, state.rng, events);
  for (const ev of events) {
    if (ev.type === 'splash') { splash(state.fx, ev.x, ev.y, ev.power, state.rng); sfx.plop(); }
    if (ev.type === 'nibble') { ripple(state.fx, ev.x, surfaceY(ev.x, state.t), 0.15); sfx.nibble(); say('Có cá đang rỉa mồi.'); }
    if (ev.type === 'bite') {
      splash(state.fx, ev.x, surfaceY(ev.x, state.t), 0.45, state.rng);
      bubbles(state.fx, ev.fish.x, ev.fish.y, 6, state.rng);
      shake(state.fx, 3);
      sfx.bite();
      say('Cá cắn! Giật ngay.');
    }
    if (ev.type === 'stolen') { toast(state.fx, 'Quá chậm, cá ăn mất mồi.', '#ffb347'); say('Quá chậm, mồi đã mất.'); }
  }
  if (state.hour >= DAY_END_HOUR && c.phase !== 'fight') endDay();
}

function tickReelSound(dt, reeling) {
  state.reelClick -= dt;
  if (state.reelClick <= 0) {
    if (reeling) sfx.reel();
    if (state.fight && state.fight.tension > 0.8) sfx.strain();
    state.reelClick = 0.07;
  }
}

function landCatch() {
  const fish = state.hooked;
  const rec = recordCatch(state, fish);
  rec.len = fish.len;
  state.fishes = state.fishes.filter((f) => f !== fish);
  endFight(state);
  const tip = rodTip(state);
  splash(state.fx, tip.x, surfaceY(tip.x, state.t), Math.min(1, 0.5 + rec.kg / 6), state.rng);
  shake(state.fx, Math.min(10, 3 + rec.kg));
  pop(state.fx, tip.x, tip.y - 20, `+${rec.value}`, '#f2c14e');
  sfx.land();
  setTimeout(sfx.coin, 300);
  state.card = rec;
  state.mode = 'card';
  saveProgress(state);
  say(`Đã bắt ${rec.sp.name}, ${rec.kg.toFixed(2)} kg, giá ${rec.value} xu.`);
}

function endDay() {
  if (state.cast.lure) retrieve(state);
  settleDay(state);
  state.mode = 'ledger';
  saveProgress(state);
  sfx.dayEnd();
  say(`Ngày ${state.day} kết thúc. Đã bán ${state.today.length} cá.`);
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale * view.dpr, 0, 0, view.scale * view.dpr, view.ox * view.dpr, view.oy * view.dpr);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  renderScene(ctx, state);
  if (state.mode === "paused") { ctx.fillStyle = "rgba(0,0,0,.65)"; ctx.fillRect(0,0,W,H); ctx.fillStyle="#fff3d5"; ctx.textAlign="center"; ctx.font="bold 42px Georgia"; ctx.fillText("Tạm dừng · P hoặc Esc để tiếp tục", W/2,H/2); }
  ctx.restore();
}

const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
  draw();
  document.body.dataset.shot = 'ready';
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    mobile.update(state);
    if (canvas.clientWidth) { followBoat(); draw(); }
    requestAnimationFrame(frame);
  };
  window.__gloam = { state };
  if (!matchMedia("(pointer: coarse), (max-width: 700px)").matches) canvas.focus();
  requestAnimationFrame(frame);
}
