// The canvas: sized to the window with letterboxing at any pixel ratio, and the order a fight
// frame is painted in (stage, shadows, fighters, projectiles, effects, HUD, banners, flash),
// shaken a little after heavy hits.
import { compact } from '../../../arcade/controls.js';
import { ARENA, VIEW } from '../config.js';
import { drawFighter, drawShadow } from './fighters.js';
import { SKY_TOP, drawStage } from './stage.js';
import { drawBanner, drawHud } from './hud.js';
import { drawEffects, drawFlash, drawProjectiles } from './effects.js';

const CLOSE = 1.45;

/** Zoom in on the fight, following the midpoint of the two fighters and never past the stage's edges. */
function applyCamera(ctx, match, top) {
  const [a, b] = match.fighters;
  const mid = (a.x + b.x) / 2;
  // On an upright phone there is height to spare: close in as far as both fighters still fit.
  const zoom = Math.max(1.05, Math.min(top < 0 ? 2.2 : CLOSE, VIEW.width / (Math.abs(a.x - b.x) + 360)));
  const offsetX = Math.max(VIEW.width - VIEW.width * zoom, Math.min(0, VIEW.width / 2 - mid * zoom));
  ctx.translate(offsetX, VIEW.height - top - VIEW.height * zoom);
  ctx.scale(zoom, zoom);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let top = 0; // stage y of the canvas top: negative when an upright phone shows more than the stage

  function fit() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || VIEW.width;
    const h = canvas.clientHeight || VIEW.height;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    top = compact.matches ? Math.min(0, (VIEW.height - canvas.height / scale) / 2) : 0;
    if (top > -100) top = 0;
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW.width * scale) / 2, (canvas.height - VIEW.height * scale) / 2);
  }
  fit();
  window.addEventListener('resize', fit);

  function begin() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#07060b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, VIEW.width, VIEW.height - 2 * top);
    ctx.clip();
  }

  function drawFight(match) {
    begin();
    ctx.fillStyle = SKY_TOP;
    ctx.fillRect(0, top, VIEW.width, VIEW.height - 2 * top);
    ctx.save();
    applyCamera(ctx, match, top);
    if (match.shake > 0) {
      const s = match.shake;
      ctx.translate(Math.sin(match.frame * 2.7) * s, Math.cos(match.frame * 3.1) * s * 0.6);
    }
    drawStage(ctx, match.frame);
    const fighters = [...match.fighters].sort((a, b) => (a.state === 'attack') - (b.state === 'attack'));
    for (const f of fighters) drawShadow(ctx, f, ARENA.floor);
    for (const f of fighters) drawFighter(ctx, f);
    drawProjectiles(ctx, match);
    drawEffects(ctx, match.effects);
    ctx.restore();
    ctx.save();
    ctx.translate(0, top);
    drawHud(ctx, match, VIEW.height - 2 * top);
    ctx.restore();
    drawBanner(ctx, match.effects.banner);
    drawFlash(ctx, match.effects);
    ctx.restore();
  }

  /** Draw over the fight frame already painted, without clearing it. */
  function overlay() {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW.width, VIEW.height);
    ctx.clip();
  }

  return { ctx, fit, begin, overlay, end: () => ctx.restore(), drawFight };
}
