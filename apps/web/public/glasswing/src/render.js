// Frame compositor: paints the whole single-frame room in depth order, then the overlays,
// HUD, guides and cards — or hands over to the title, win and lose scenes.
import { ROOM, SCREEN } from './config.js';
import { paintGlasshouseBackdrop, paintForegroundFerns } from './room/paint-glasshouse.js';
import { paintPressedFrames, paintSeedCabinet } from './room/paint-cabinet.js';
import { paintPottingBench, paintPottingLocker, paintMoonpetalUrn } from './room/paint-bench.js';
import { paintFanlightClue, paintRoseWindow, paintGlassGate } from './room/paint-gate.js';
import { paintHudTop, paintToast, paintJournalRibbon, paintInventoryBar, paintHotspotGuides } from './room/paint-hud.js';
import { drawZoomOverlay } from './zooms.js';
import { drawTitleScreen, drawWinCard, drawLoseCard, drawPauseOverlay, drawNotesOverlay, drawHintCard } from './screens.js';
/** The room itself, back to front, without any HUD or overlays. */
export function drawRoomBackdrop(ctx, state) {
  paintGlasshouseBackdrop(ctx, state);
  paintSeedCabinet(ctx, state);
  paintPressedFrames(ctx, state);
  paintFanlightClue(ctx, state);
  paintRoseWindow(ctx, state);
  paintPottingBench(ctx, state);
  paintPottingLocker(ctx, state);
  paintMoonpetalUrn(ctx, state);
  paintGlassGate(ctx, state);
  paintForegroundFerns(ctx, state);
}
export function drawOverlayDim(ctx, alpha = 0.68) {
  ctx.fillStyle = `rgba(3,9,16,${alpha})`;
  ctx.fillRect(0, 0, ROOM.width, ROOM.height);
}
function drawRoomScene(ctx, game) {
  const state = game.state;
  drawRoomBackdrop(ctx, state);
  if (game.transition) {
    ctx.fillStyle = 'rgba(3,9,16,.18)';
    ctx.fillRect(0, 0, ROOM.width, ROOM.height);
    return;
  }
  if (game.zoom) { drawZoomOverlay(ctx, game); return; }
  paintJournalRibbon(ctx, state);
  paintHudTop(ctx, game);
  paintInventoryBar(ctx, game);
  paintToast(ctx, state);
  paintHotspotGuides(ctx, game);
  if (game.paused) drawPauseOverlay(ctx, game);
  else if (game.notesOpen) drawNotesOverlay(ctx, game);
  else if (game.hintCardTtl > 0 && game.hintCard) drawHintCard(ctx, game);
}
export function renderFrame(ctx, game) {
  ctx.save();
  if (game.screen === SCREEN.title) drawTitleScreen(ctx, game);
  else if (game.screen === SCREEN.win) {
    drawRoomBackdrop(ctx, game.state);
    ctx.fillStyle = 'rgba(3,10,16,.32)';
    ctx.fillRect(0, 0, ROOM.width, ROOM.height);
    drawWinCard(ctx, game);
  } else if (game.screen === SCREEN.lose) {
    drawRoomBackdrop(ctx, game.state);
    drawLoseCard(ctx, game);
  } else drawRoomScene(ctx, game);
  ctx.restore();
}
