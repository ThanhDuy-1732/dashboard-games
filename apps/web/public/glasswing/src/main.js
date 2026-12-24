import { readProgress, saveProgress, clearProgress } from './progress.js';
import { mountMobile } from './mobile.js';
import { background } from '../../arcade/controls.js';
// Boot and the one fixed-step loop; ?shot=cover|dial|win|title|lose stages a deterministic scene of the real code, paints twice and sets window.__shotReady.
import { ROOM, STEP, TIMING, SCREEN, SCREEN_TEXT } from './config.js';
import { TOASTS, OBSERVATIONS, LOSE_COPY, WIN_COPY } from './story.js';
import {
  createRoomState, typeKeypadKey, submitCurrentKeypad, turnSeedDial, pressSeedDialHandle, advanceUrnBloom, setMoonGatePhase,
  stepMoonGatePhase, pullGlassGateHandle, socketMoonpetalKey, selectItem, dropItem, starsForEscape, advanceRoomClocks, setToast,
} from './puzzle-chain.js';
import { MOON_PHASES } from './locks/moon-gate.js';
import { activateHotspot, hotspotAt, hotspotLabel, hudButtonAt, hoverVerbFor, ROOM_HOTSPOTS } from './room/hotspots.js';
import { createZoom, zoomHit, clickZoomOverlay, handleZoomKey, handleZoomWheel, ZOOM_KINDS } from './zooms.js';
import { titleLayout, winButtonAt, loseButtonAt, pauseButtonAt } from './screens.js';
import { renderFrame } from './render.js';
import { updateHintStall, isLanternAwake, takeHint } from './hints.js';
import { createAudioEngine } from './audio.js';
import { attachInput } from './input.js';
import { readBestEscape, writeBestEscape, isBetterEscape, readMuted, writeMuted } from './storage.js';
import { SHOT_SCENES, stageShot } from './shots.js';
import { pointInRect, formatMoonset, clamp } from './util.js';
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d'), statusEl = document.getElementById('status');
const shotParam = new URLSearchParams(window.location.search).get('shot');
const SHOT_MODE = Boolean(shotParam && SHOT_SCENES[shotParam]);
function createGame() {
  return {
    screen: SCREEN.title, state: createRoomState(), zoom: null, notesOpen: false, paused: false, hoverHotspot: null, hoverHud: null, hoverSlot: 0,
    hoverTitle: null, hoverWin: null, hoverLose: null, hoverPause: null, focusIndex: -1, pointer: { x: -1, y: -1 }, best: null, muted: false,
    hintCard: null, hintCardTtl: 0, winRecord: null, winT: 0, transition: null, autoCloseT: 0,
  };
}
/** `room`: the open room, drawn larger than an upright phone so it can be panned sideways. */
function fitStage(room = false) {
  if (SHOT_MODE) { canvas.width = 1280; canvas.height = 800; canvas.style.width = '1280px'; canvas.style.height = '800px'; return; }
  const vw = Math.max(320, window.innerWidth || 1280), vh = Math.max(200, window.innerHeight || 800), sc = Math.min(vw / 1280, vh / 800);
  const compact = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  const cw = compact ? Math.min(760, vh > vw ? (room ? Math.max(vw, Math.round(vh * 0.8)) : vw) : Math.min(vw, Math.round(vh * 1.6))) : Math.max(320, Math.round(1280 * sc)), ch = Math.round(cw * 800 / 1280), dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.style.width = `${cw}px`; canvas.style.height = `${ch}px`; canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  const stage = canvas.parentElement; stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
}
function beginFrame() { ctx.setTransform(canvas.width / 1280, 0, 0, canvas.height / 800, 0, 0); }
function runShot(name) {
  const game = createGame();
  stageShot(name, game);
  fitStage();
  let n = 0;
  (function paint() { beginFrame(); renderFrame(ctx, game); n += 1; if (n < 2) requestAnimationFrame(paint); else window.__shotReady = true; })();
}
function runInteractive() {
  const game = createGame(), audio = createAudioEngine();
  game.best = readBestEscape();
  let saved = readProgress();
  game.hasSave = Boolean(saved);
  const persist = () => { if (game.screen === SCREEN.room) { saveProgress(game.state, game.zoom?.kind); saved = readProgress(); game.hasSave = Boolean(saved); } };
  game.muted = readMuted();
  audio.setMuted(game.muted);
  window.__glasswing = game;
  let gestured = false;
  const ensureAudio = () => { if (!gestured) { gestured = true; audio.unlock(); } };
  const announce = (m) => { statusEl.textContent = m; };
  const play = (cue, o) => audio.playCue(cue, o);
  function toggleMute() {
    game.muted = !game.muted; audio.setMuted(game.muted); writeMuted(game.muted);
    if (game.screen === SCREEN.room) setToast(game.state, game.muted ? TOASTS.muted : TOASTS.unmuted, 'info');
    play('tap'); announce(game.muted ? 'Đã tắt tiếng.' : 'Đã bật tiếng.');
  }
  function resetTo(screen) {
    game.state = createRoomState();
    if (screen === SCREEN.room) setToast(game.state, TOASTS.welcome, 'info');
    Object.assign(game, { screen, zoom: null, notesOpen: false, paused: false, hintCard: null, hintCardTtl: 0, transition: null, winRecord: null, winT: 0, focusIndex: -1, autoCloseT: 0, hoverHotspot: null, hoverHud: null, hoverSlot: 0 });
    if (screen === SCREEN.title) game.hoverTitle = null;
    announce(screen === SCREEN.room ? SCREEN_TEXT.roomStart : SCREEN_TEXT.title);
    play(screen === SCREEN.room ? 'zoom' : 'close');
    updateHover();
  }
  const restart = () => { ensureAudio(); clearProgress(); saved = null; game.hasSave = false; resetTo(SCREEN.room); persist(); };
  const startGame = () => {
    ensureAudio();
    if (game.screen !== SCREEN.title || !saved) { restart(); return; }
    resetTo(SCREEN.room);
    game.state = saved.state;
    if (saved.zoom && ZOOM_KINDS.includes(saved.zoom)) game.zoom = createZoom(saved.zoom);
    if (game.state.moonGate.unlocked) revealWin();
    else if (game.state.timeLeftMs <= 0) triggerLose();
    else persist();
  };
  const goTitle = () => { persist(); resetTo(SCREEN.title); };
  const pause = () => { if (game.screen === SCREEN.room) { game.paused = true; persist(); } };
  background(pause);
  function revealWin() {
    clearProgress(); saved = null; game.hasSave = false;
    const s = game.state, rec = { remainingMs: Math.max(0, Math.round(s.timeLeftMs)), stars: starsForEscape(s), hints: s.hintsUsed, falseTurns: s.falseTurns };
    const fresh = !game.best || isBetterEscape(rec, game.best);
    if (fresh) { writeBestEscape(rec); game.best = { ...rec }; }
    game.winRecord = { ...rec, isNewBest: fresh };
    Object.assign(game, { winT: 0, screen: SCREEN.win, zoom: null, transition: null, hoverWin: null, hoverHotspot: null });
    play('win');
    announce(`${WIN_COPY.announce} ${formatMoonset(rec.remainingMs)} còn lại, ${rec.stars} sao, ${rec.hints} gợi ý, ${rec.falseTurns} lần sai.${fresh ? ' Kỷ lục mới.' : ''}`);
  }
  function triggerLose() {
    clearProgress(); saved = null; game.hasSave = false;
    game.state.timeLeftMs = 0;
    Object.assign(game, { screen: SCREEN.lose, zoom: null, paused: false, notesOpen: false, hintCard: null, hintCardTtl: 0, transition: null, hoverLose: null });
    play('lose'); announce(LOSE_COPY.announce);
  }
  const KIND_LABEL = { keypad: 'Khóa số tủ dụng cụ', dial: 'Khóa xoay tủ hạt giống', 'moon-gate': 'Cổng trăng', fanlight: 'Ô cửa trăng', frames: 'Khung hoa ép', rose: 'Cửa hoa hồng' };
  function openZoom(kind) {
    if (!ZOOM_KINDS.includes(kind)) return;
    const s = game.state;
    game.zoom = createZoom(kind); s.stallMs = 0;
    if (kind === 'keypad' && s.keypad.solved) setToast(s, TOASTS.keypadOpenedAgain, 'info');
    if (kind === 'dial' && s.seedDial.solved) setToast(s, TOASTS.dialOpenedAgain, 'info');
    play('zoom'); announce(`${KIND_LABEL[kind]} đã mở. Nhấn Esc để về căn phòng.`);
    game.hoverHotspot = null; updateHover();
  }
  function closeZoom(silent = false) { if (!game.zoom) return; game.zoom = null; game.autoCloseT = 0; if (!silent) play('close'); updateHover(); }
  function keypadKey(key) {
    const s = game.state;
    if (key === 'enter') {
      const r = submitCurrentKeypad(s);
      if (r.event === 'keypad:open') { play('keypad-open'); play('pickup'); game.autoCloseT = TIMING.keypadAutoCloseSeconds; announce('Tủ đã mở. Kéo được thêm vào ô vật phẩm 1.'); }
      else if (r.event === 'keypad:wrong') { play('keypad-wrong'); announce(TOASTS.keypadWrong); }
      else if (r.event === 'keypad:incomplete') { play('refuse'); announce(TOASTS.keypadShort); }
      else play('refuse');
      return;
    }
    if (s.keypad.solved) { play('refuse'); return; }
    if (typeKeypadKey(s, key).ok) play('keypad-key');
  }
  function dialStep(i, d) {
    const r = turnSeedDial(game.state, i, d);
    if (!r.ok) { play('refuse'); return; }
    if (game.zoom) { game.zoom.focusWheel = i; game.zoom.spinT[i] = 0.32; }
    play('dial-notch', { pitch: 210 + i * 46 + r.value * 5 }); announce(`Vòng ${['lá', 'nụ', 'hoa'][i]} ở số ${r.value}.`);
  }
  function dialHandle() {
    const r = pressSeedDialHandle(game.state);
    if (r.event === 'dial:open') { play('dial-open'); play('pickup'); game.autoCloseT = TIMING.dialAutoCloseSeconds; announce('Tủ đã mở. Bình tưới được thêm vào ô vật phẩm 2.'); }
    else if (r.event === 'dial:wrong') { if (game.zoom) game.zoom.wobble = 1; play('dial-wrong'); announce(TOASTS.dialWrong); }
    else play('refuse');
  }
  function socketKey() {
    const s = game.state;
    if (s.moonGate.unlocked || s.moonGate.socketed) { play('refuse'); return; }
    if (s.selectedItem !== 'moonpetal_key' || !s.inventory.moonpetal_key) {
      const line = s.inventory.moonpetal_key && !s.used.moonpetal_key ? TOASTS.gateNeedKeySelected : TOASTS.gateHollow;
      setToast(s, line, 'info'); announce(line); play('refuse'); return;
    }
    if (socketMoonpetalKey(s).ok) { play('socket'); play('key-take'); announce(TOASTS.gateSocketed); }
  }
  function afterPhase(r) {
    if (r.ok) {
      if (r.kind === 'phase') { play('phase-tick', { phase: r.phase }); announce(`Vòng trăng xoay đến ${MOON_PHASES[r.phase].name}.`); if (r.phase === 4) setToast(game.state, TOASTS.gateReady, 'info'); }
    } else if (r.kind === 'hollow') { play('refuse'); announce(TOASTS.gateDormant); }
  }
  const setPhase = (i) => afterPhase(setMoonGatePhase(game.state, i));
  const stepPhase = (d) => afterPhase(stepMoonGatePhase(game.state, d));
  function pullHandle() {
    const r = pullGlassGateHandle(game.state);
    if (r.ok) { play('gate-open'); game.zoom = null; game.transition = { kind: 'opening', t: 0 }; game.hoverHotspot = null; game.hoverHud = null; game.hoverSlot = 0; announce(TOASTS.gateOpened); }
    else if (r.event === 'gate:wrong') { if (game.zoom) game.zoom.shiver = 1; play('gate-wrong'); announce(TOASTS.gateWrongPhase); }
    else { play('gate-wrong'); announce(TOASTS.gateHollow); }
  }
  const act = { closeZoom: () => closeZoom(false), keypadKey, dialStep, dialFocus: (i) => { if (game.zoom) game.zoom.focusWheel = clamp(i, 0, 2); }, dialHandle, socketKey, stepPhase, setPhase, pullHandle };
  function requestHint() {
    const s = game.state;
    if (game.zoom) { setToast(s, TOASTS.hintZoom, 'info'); play('hint-refuse'); return; }
    if (game.paused || game.notesOpen || game.hintCardTtl > 0 || game.transition) return;
    if (!isLanternAwake(s)) { setToast(s, TOASTS.hintAsleep, 'info'); play('hint-refuse'); announce(TOASTS.hintAsleep); return; }
    const h = takeHint(s);
    if (h.ok) { game.hintCard = { title: h.title, text: h.text, stage: h.stage, rung: h.rung }; game.hintCardTtl = TIMING.hintCardSeconds; play('hint-ping'); announce(`Gợi ý: ${h.text}`); updateHover(); }
  }
  function handleHud(b) {
    if (b === 'mute') { toggleMute(); return; }
    if (b === 'notes') {
      if (game.zoom) { setToast(game.state, 'Đóng ổ khóa rồi mở sổ ghi chép.', 'info'); play('refuse'); return; }
      game.notesOpen = !game.notesOpen; play('tap'); announce(game.notesOpen ? 'Đã mở ghi chép.' : 'Đã đóng ghi chép.'); updateHover(); return;
    }
    requestHint();
  }
  function slotAt(x, y) {
    const inv = ROOM.inventory;
    for (let i = 0; i < 6; i += 1) if (pointInRect(x, y, { x: inv.x + i * 188, y: inv.y, w: inv.w, h: inv.h })) return i + 1;
    return 0;
  }
  function handleSlot(slot) {
    const s = game.state, r = selectItem(s, slot);
    if (r.ok) {
      if (r.kind === 'selected') { play('select'); setToast(s, `${r.item.short} — ${r.item.verb}.`, 'info'); announce(`Đã chọn ${r.item.name}. ${r.item.verb}.`); }
      else { play('deselect'); announce('Đã cất vật phẩm.'); }
    } else if (r.kind === 'used') { play('refuse'); setToast(s, `${r.item.short} đã được dùng.`, 'info'); }
    else if (r.kind === 'missing') play('refuse');
    else if (s.selectedItem) { dropItem(s); play('deselect'); announce('Đã cất vật phẩm.'); }
    else play('tap');
    updateHover();
  }
  function handleHotspot(id) {
    const s = game.state, r = activateHotspot(s, id), ev = r.event;
    if (ev.startsWith('zoom:')) { if (r.zoom && ZOOM_KINDS.includes(r.zoom)) openZoom(r.zoom); else { play('tap'); const n = OBSERVATIONS[ev.slice(5)]; if (n) announce(n.note); } updateHover(); return; }
    if (ev === 'observe:tag' || ev === 'observe:urnDry') { play('tap'); announce(OBSERVATIONS[ev === 'observe:tag' ? 'tag' : 'urnDry'].note); }
    else if (ev === 'vine:refuse') { play('refuse'); announce(TOASTS.vineRefuse); }
    else if (ev === 'vine:cut') { play('snip'); play('vine-fall'); announce(`${TOASTS.vineCut} Khóa xoay đã lộ ra.`); }
    else if (ev === 'urn:pour') { play('pour'); announce(TOASTS.pourPour); }
    else if (ev === 'key:taken') { play('pickup'); announce(`${TOASTS.keyTaken} Dùng chìa ở cổng trăng.`); }
    else { play('refuse'); if (s.toast) announce(s.toast.text); }
    updateHover();
  }
  function updateHover() {
    const { x, y } = game.pointer;
    game.hoverHotspot = null; game.hoverHud = null; game.hoverSlot = 0;
    if (game.screen === 'title') { game.hoverTitle = null; if (x >= 0) { const l = titleLayout(); if (pointInRect(x, y, l.mute)) game.hoverTitle = 'mute'; else if (pointInRect(x, y, l.start)) game.hoverTitle = 'start'; } return; }
    if (game.screen === 'win') { game.hoverWin = x >= 0 && game.winT > 0.55 ? winButtonAt(x, y) : null; return; }
    if (game.screen === 'lose') { game.hoverLose = x >= 0 ? loseButtonAt(x, y) : null; return; }
    if (x < 0) { if (game.zoom) game.zoom.hover = null; return; }
    if (game.paused) { game.hoverPause = pauseButtonAt(x, y); return; }
    if (game.notesOpen || game.hintCardTtl > 0 || game.transition) return;
    const hud = hudButtonAt(x, y);
    if (hud) { game.hoverHud = hud; if (game.zoom) game.zoom.hover = null; return; }
    const slot = slotAt(x, y);
    if (slot) game.hoverSlot = slot;
    if (game.zoom) { game.zoom.hover = zoomHit(game, x, y); return; }
    game.hoverHotspot = hotspotAt(x, y);
  }
  function updateCursor() {
    let cur = 'default';
    if (game.screen === 'title') cur = game.hoverTitle ? 'pointer' : 'default';
    else if (game.screen === 'win') cur = game.hoverWin ? 'pointer' : 'default';
    else if (game.screen === 'lose') cur = game.hoverLose ? 'pointer' : 'default';
    else if (game.paused) cur = game.hoverPause ? 'pointer' : 'default';
    else if (!game.notesOpen && game.hintCardTtl <= 0 && !game.transition) {
      if (game.hoverHud || game.hoverSlot || (game.zoom && game.zoom.hover) || (!game.zoom && (game.hoverHotspot || game.focusIndex >= 0))) cur = 'pointer';
      else if (game.state.selectedItem) cur = 'crosshair';
    }
    if (canvas.style.cursor !== cur) canvas.style.cursor = cur;
  }
  function update(dt) {
    const s = game.state;
    if (game.hintCardTtl > 0) { game.hintCardTtl = Math.max(0, game.hintCardTtl - dt); if (game.hintCardTtl === 0) game.hintCard = null; }
    if (game.zoom) {
      const z = game.zoom;
      if (z.wobble > 0) z.wobble = Math.max(0, z.wobble - dt * 2.4);
      if (z.shiver > 0) z.shiver = Math.max(0, z.shiver - dt * 2.4);
      for (let i = 0; i < 3; i += 1) if (z.spinT[i] > 0) z.spinT[i] = Math.max(0, z.spinT[i] - dt);
    }
    if (game.screen === SCREEN.room) {
      advanceRoomClocks(s, dt);
      if (game.transition) {
        game.transition.t += dt; s.gateOpenT = game.transition.t;
        if (game.transition.t >= TIMING.doorOpenMs / 1000) { game.transition = null; revealWin(); }
        return;
      }
      if (game.autoCloseT > 0) {
        game.autoCloseT = Math.max(0, game.autoCloseT - dt);
        if (game.autoCloseT === 0 && game.zoom && ((game.zoom.kind === 'keypad' && s.keypad.solved) || (game.zoom.kind === 'dial' && s.seedDial.solved))) closeZoom(true);
      }
      if (!game.zoom && !game.paused && !game.notesOpen && game.hintCardTtl <= 0) {
        s.timeLeftMs = Math.max(0, s.timeLeftMs - dt * 1000);
        updateHintStall(s, dt);
        if (advanceUrnBloom(s, dt) === 'urn:bloom') { play('bloom'); setToast(s, TOASTS.bloom, 'good'); announce(`${TOASTS.bloom} Chạm chìa khóa trong nhụy.`); s.stallMs = 0; }
        if (s.timeLeftMs <= 0) triggerLose();
      }
    } else if (game.screen === SCREEN.win) {
      advanceRoomClocks(s, dt); s.gateOpenT += dt;
      const before = game.winT;
      game.winT += dt;
      for (let i = 0; i < 3; i += 1) { const at = 0.15 + i * 0.3; if (before < at && game.winT >= at && game.winRecord && i < game.winRecord.stars) play('star-pop', { index: i }); }
    } else { advanceRoomClocks(s, dt); if (game.screen === SCREEN.lose) s.gateOpenT = 0; }
  }
  function handleDown(x, y) {
    ensureAudio();
    game.pointer = { x, y };
    updateHover();
    if (game.screen === SCREEN.title) { if (pointInRect(x, y, titleLayout().mute)) toggleMute(); else startGame(); return; }
    if (game.screen === SCREEN.win) { if (game.winT < 0.55) return; const h = winButtonAt(x, y); if (h === 'again') startGame(); else if (h === 'title') goTitle(); return; }
    if (game.screen === SCREEN.lose) { const h = loseButtonAt(x, y); if (h === 'again') startGame(); else if (h === 'title') goTitle(); return; }
    if (game.transition) return;
    if (game.hintCardTtl > 0) { game.hintCard = null; game.hintCardTtl = 0; play('tap'); updateHover(); return; }
    if (game.notesOpen) { game.notesOpen = false; play('close'); updateHover(); return; }
    if (game.paused) { const h = pauseButtonAt(x, y); if (h === 'resume') { game.paused = false; play('tap'); updateHover(); } else if (h === 'restart') startGame(); else if (h === 'title') goTitle(); return; }
    const hud = hudButtonAt(x, y);
    if (hud) { handleHud(hud); updateHover(); return; }
    const slot = slotAt(x, y);
    if (slot) { handleSlot(slot); return; }
    if (game.zoom) {
      clickZoomOverlay(game, x, y, act); updateHover(); return;
    }
    if (game.hoverHotspot) { handleHotspot(game.hoverHotspot); return; }
    if (game.state.selectedItem) { dropItem(game.state); play('deselect'); announce('Đã cất vật phẩm.'); }
    updateHover();
  }
  function handleWheel(x, y, dy) {
    if (game.screen !== SCREEN.room || game.paused || game.notesOpen || game.hintCardTtl > 0 || game.transition || !game.zoom) return;
    game.pointer = { x, y }; handleZoomWheel(game, x, y, dy, act); updateHover();
  }
  function cycleFocus(dir) {
    const n = ROOM_HOTSPOTS.length;
    game.focusIndex = game.focusIndex < 0 ? (dir > 0 ? 0 : n - 1) : (game.focusIndex + dir + n) % n;
    const e = ROOM_HOTSPOTS[game.focusIndex];
    game.hoverHotspot = null; play('hover'); announce(`${hotspotLabel(e.id)}. ${hoverVerbFor(game.state, e.id)}. Nhấn Enter.`);
  }
  function handleKey(key, code, ev) {
    ensureAudio();
    if (ev.target instanceof HTMLButtonElement && ['Enter', ' ', 'Tab'].includes(key)) return;
    const prev = () => ev.preventDefault();
    if (code === 'KeyM') { prev(); toggleMute(); return; }
    if (game.screen === SCREEN.title) { if (key === 'Enter' || key === ' ') { prev(); startGame(); } return; }
    if (game.screen === SCREEN.win) { if (game.winT < 0.55) return; if (key === 'Enter' || code === 'KeyR') { prev(); startGame(); } else if (code === 'KeyT' || key === 'Escape') { prev(); goTitle(); } return; }
    if (game.screen === SCREEN.lose) { if (key === 'Enter' || code === 'KeyR') { prev(); startGame(); } else if (code === 'KeyT' || key === 'Escape') { prev(); goTitle(); } return; }
    if (game.transition) return;
    if (game.hintCardTtl > 0) { if (code === 'KeyH' || key === 'Escape' || key === 'Enter') { prev(); game.hintCard = null; game.hintCardTtl = 0; play('tap'); updateHover(); } return; }
    if (game.notesOpen) { if (code === 'KeyN' || key === 'Escape' || key === 'Enter') { prev(); game.notesOpen = false; play('close'); updateHover(); } return; }
    if (game.paused) { if (key === 'Enter' || code === 'KeyP' || key === 'Escape') { prev(); game.paused = false; play('tap'); updateHover(); } else if (code === 'KeyR') { prev(); startGame(); } else if (code === 'KeyT') { prev(); goTitle(); } return; }
    if (game.zoom) {
      if (ev.repeat && !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return;
      if (handleZoomKey(game, key, code, act)) { prev(); updateHover(); }
      return;
    }
    if (code === 'KeyP') { prev(); game.paused = true; play('tap'); announce(TOASTS.paused); updateHover(); return; }
    if (code === 'KeyN') { prev(); game.notesOpen = true; play('tap'); announce('Đã mở ghi chép.'); updateHover(); return; }
    if (code === 'KeyH') { prev(); requestHint(); return; }
    if (key === 'Tab') { prev(); cycleFocus(ev.shiftKey ? -1 : 1); return; }
    if (key === 'Escape') { prev(); if (game.state.selectedItem) { dropItem(game.state); play('deselect'); announce('Đã cất vật phẩm.'); } else if (game.focusIndex >= 0) game.focusIndex = -1; updateHover(); return; }
    if (key >= '1' && key <= '6') { prev(); handleSlot(Number(key)); return; }
    if ((key === 'Enter' || key === ' ') && game.focusIndex >= 0) { prev(); const e = ROOM_HOTSPOTS[game.focusIndex]; if (e) handleHotspot(e.id); updateHover(); }
  }
  function handleContext() {
    if (game.screen !== SCREEN.room || game.transition) return;
    if (game.zoom) { if (game.state.selectedItem) { dropItem(game.state); play('deselect'); } else closeZoom(false); updateHover(); return; }
    if (game.state.selectedItem) { dropItem(game.state); play('deselect'); updateHover(); }
  }
  function onMove(x, y) {
    const ph = game.hoverHotspot, pd = game.hoverHud;
    game.pointer = { x, y }; updateHover();
    if (game.screen === SCREEN.room && !game.zoom && (game.hoverHotspot !== ph || game.hoverHud !== pd) && (game.hoverHotspot || game.hoverHud)) play('hover');
  }
  const refreshMobile = mountMobile(game, {
    startGame, restart: () => { if (confirm('Bắt đầu lại và xóa lượt chơi hiện tại?')) restart(); },
    goTitle, pause, resume: () => { game.paused = false; },
    select: handleSlot, hotspot: id => { handleHotspot(id); if (["fanlight", "frames", "rose", "tag"].includes(id)) game.notesOpen = true; }, hud: handleHud, close: () => { game.notesOpen = false; game.hintCardTtl = 0; game.hintCard = null; closeZoom(); },
    ...act, toggleMute,
  }, () => { ensureAudio(); persist(); });
  const withSave = (fn) => (...args) => { fn(...args); persist(); };
  attachInput(canvas, {
    onMove, onDown: withSave(handleDown), onWheel: withSave(handleWheel), onKey: withSave(handleKey), onContext: withSave(handleContext),
    onBlur() { game.pointer = { x: -1, y: -1 }; updateHover(); },
    onVisibility(hidden) { if (hidden && game.screen === SCREEN.room && !game.zoom && !game.transition) game.paused = true; },
  });
  let roomOpen = false;
  window.addEventListener('resize', () => fitStage(roomOpen));
  fitStage();
  announce(SCREEN_TEXT.title);
  let last = performance.now(), acc = 0, lastSave = last;
  (function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    let n = 0;
    while (acc >= STEP && n < 8) { update(STEP); acc -= STEP; n += 1; }
    if (n >= 8) acc = 0;
    const open = game.screen === SCREEN.room && !game.zoom && !game.paused && !game.notesOpen;
    if (open !== roomOpen) { roomOpen = open; fitStage(open); window.scrollTo(0, 0); }
    updateHover(); updateCursor(); beginFrame(); renderFrame(ctx, game); refreshMobile();
    if (now - lastSave >= 1500) { persist(); lastSave = now; }
  })(last);
}
if (SHOT_MODE) runShot(shotParam);
else runInteractive();
