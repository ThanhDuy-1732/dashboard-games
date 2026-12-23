// One frame, back to front: sky, water, fish, tackle, surface, boat and line, spray, then HUD and panels.
import { WATER_Y } from '../config.js';
import { skyPalette, periodOf } from '../clock.js';
import { drawSky } from './sky.js';
import { drawUnderwater, drawSurface, drawReeds } from './water.js';
import { drawBoat, drawRod, drawLine, drawTackle, drawCastAim, drawHeldFish, lanternX } from './boat.js';
import { drawFish } from './fishArt.js';
import { drawHud } from './hud.js';
import { drawTitle, drawCatchCard, drawLedger, drawLogbook } from './panels.js';
import { drawRipples, drawSpray } from '../effects.js';

export function renderScene(ctx, state) {
  const pal = skyPalette(state.hour);
  const t = state.t;
  ctx.save();
  if (state.fx.shake > 0) ctx.translate(Math.sin(t * 90) * state.fx.shake, Math.cos(t * 77) * state.fx.shake * 0.6);
  drawSky(ctx, pal, state.hour, t);
  drawUnderwater(ctx, pal, t);
  drawFishes(ctx, state, pal);
  drawTackle(ctx, state, pal);
  drawSurface(ctx, pal, state.hour, t, lanternX(state));
  drawReeds(ctx, pal, t);
  drawRipples(ctx, state.fx);
  drawBoat(ctx, state, pal);
  drawLine(ctx, state);
  drawRod(ctx, state);
  drawHeldFish(ctx, state);
  drawCastAim(ctx, state);
  drawSpray(ctx, state.fx);
  ctx.restore();

  state.buttons = [];
  if (state.mode === 'title') { drawTitle(ctx, state); return; }
  drawHud(ctx, state);
  if (state.mode === 'card') drawCatchCard(ctx, state);
  if (state.mode === 'ledger') drawLedger(ctx, state);
  if (state.mode === 'logbook') drawLogbook(ctx, state);
}

// Fish fade into the dark with depth and night; the glowing eels do not.
function drawFishes(ctx, state, pal) {
  const night = periodOf(state.hour) === 'night' ? 1 : 1 - pal.light;
  for (const fish of state.fishes) {
    const depth = Math.min(1, (fish.y - WATER_Y) / 420);
    const glows = fish.sp.look.pattern === 'glow';
    const hooked = fish.state === 'hooked';
    const thrash = hooked ? (state.fight?.phase === 'run' ? 1 : 0.45) : fish.state === 'bite' ? 0.8 : fish.state === 'flee' ? 0.6 : 0;
    drawFish(ctx, fish.sp, fish.x, fish.y, fish.len, {
      facing: fish.facing, t: fish.phase, alpha: fish.alpha * (hooked ? 1 : 0.95), thrash,
      dark: glows ? 0 : hooked ? depth * 0.2 : depth * 0.35 + night * 0.3, glow: night,
      angle: hooked ? -0.25 * fish.facing * (state.fight?.phase === 'run' ? -1 : 1) : 0,
    });
  }
}
