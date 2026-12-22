// Deterministic screenshot scenes behind ?shot=cover|dial|win|title|lose: the real chain run from a fresh room, then fixed clocks. No storage, audio or input.
import { SOLUTION, SCREEN } from './config.js';
import { TOASTS } from './story.js';
import {
  createRoomState, observeClue, enterKeypadCode, snipNightshadeVine, turnSeedDial, pressSeedDialHandle, waterMoonpetal, advanceUrnBloom,
  takeMoonpetalKey, socketMoonpetalKey, setMoonGatePhase, pullGlassGateHandle, selectItem, starsForEscape,
} from './puzzle-chain.js';
import { phaseTargetAngle } from './locks/moon-gate.js';
import { createZoom } from './zooms.js';
const observeAll = (s) => { for (const id of ['fanlight', 'frames', 'rose', 'tag', 'urnDry']) observeClue(s, id); };
function settle(s) {
  Object.assign(s.keypad, { solvedAt: 2, successGlow: 0, wrongShake: 0 });
  s.vineCutT = 1; s.cabinetOpenT = s.seedDial.solved ? 1 : 0;
  Object.assign(s.seedDial, { wrongShake: 0, boltSlide: 0, spinPulse: [0, 0, 0] });
  Object.assign(s.moonGate, { ringAngle: phaseTargetAngle(s.moonGate.phase), keySlide: 0, socketPulse: 0, wrongShiver: 0 });
}
function firstLock(s) { enterKeypadCode(s, SOLUTION.keypadCode); selectItem(s, 'shears'); snipNightshadeVine(s); }
function seedDial(s) { const a = SOLUTION.seedDial; turnSeedDial(s, 0, a[0]); turnSeedDial(s, 1, a[1]); turnSeedDial(s, 2, a[2]); pressSeedDialHandle(s); }
function bloom(s) { selectItem(s, 'watering_can'); waterMoonpetal(s); advanceUrnBloom(s, 10); }
function keyAndSocket(s) { takeMoonpetalKey(s); selectItem(s, 'moonpetal_key'); socketMoonpetalKey(s); }
const base = (state) => ({ state, zoom: null, hoverHotspot: null, hoverHud: null, hoverSlot: 0, focusIndex: -1, pointer: { x: -1, y: -1 }, paused: false, notesOpen: false, hintCard: null, hintCardTtl: 0, transition: null, winRecord: null, winT: 0, best: null, muted: false });
function stageCover(game) {
  const s = createRoomState();
  observeAll(s); firstLock(s); seedDial(s); bloom(s); keyAndSocket(s); setMoonGatePhase(s, 4); settle(s);
  s.timeLeftMs = 580000; s.animT = 16.4; s.stallMs = 0; s.toast = { text: TOASTS.gateReady, kind: 'info' }; s.toastTtl = 999;
  Object.assign(game, base(s), { screen: SCREEN.room, hoverHotspot: 'gate' });
}
function stageDial(game) {
  const s = createRoomState();
  for (const id of ['fanlight', 'frames', 'rose']) observeClue(s, id);
  firstLock(s); turnSeedDial(s, 0, 4); turnSeedDial(s, 1, 2); turnSeedDial(s, 2, 7); settle(s);
  s.keypad.solvedAt = 2; s.timeLeftMs = 642000; s.animT = 11.2; s.stallMs = 0; s.toast = null; s.toastTtl = 0;
  const zoom = createZoom('dial');
  zoom.focusWheel = 2; zoom.spinT = [0, 0.1, 0.24]; zoom.hover = 'handle';
  Object.assign(game, base(s), { screen: SCREEN.room, zoom });
}
function stageWin(game) {
  const s = createRoomState();
  observeAll(s); firstLock(s); seedDial(s); bloom(s); keyAndSocket(s); setMoonGatePhase(s, 4); pullGlassGateHandle(s); settle(s);
  s.gateOpenT = 5.2; s.timeLeftMs = 352000; s.animT = 22.6; s.stallMs = 0; s.toast = null; s.toastTtl = 0;
  Object.assign(game, base(s), {
    screen: SCREEN.win, winT: 2.4, hoverWin: null,
    winRecord: { remainingMs: s.timeLeftMs, stars: starsForEscape(s), hints: s.hintsUsed, falseTurns: s.falseTurns, isNewBest: true },
  });
}
function stageTitle(game) { const s = createRoomState(); s.animT = 9.5; Object.assign(game, base(s), { screen: SCREEN.title, hoverTitle: null }); }
function stageLose(game) { const s = createRoomState(); s.animT = 6.2; s.timeLeftMs = 0; s.stallMs = 0; Object.assign(game, base(s), { screen: SCREEN.lose, hoverLose: null }); }
export const SHOT_SCENES = {
  cover: { query: '?shot=cover', stage: stageCover }, dial: { query: '?shot=dial', stage: stageDial }, win: { query: '?shot=win', stage: stageWin },
  title: { query: '?shot=title', stage: stageTitle }, lose: { query: '?shot=lose', stage: stageLose },
};
export const SHOT_NAMES = Object.keys(SHOT_SCENES);
export function stageShot(name, game) { const scene = SHOT_SCENES[name]; if (!scene) return null; scene.stage(game); return scene; }
