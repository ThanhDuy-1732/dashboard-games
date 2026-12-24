// Frame composition in logical 1280x800 space: sky, world layers, post finish, then the HUD,
// dialogue, Atlas, pause menu, title card or ending card.
import { VIEW } from './config.js';
import { paintSky } from './paint-sky.js';
import { paintBackdrop, paintScenery } from './paint-scenery.js';
import { paintTerrain, paintDecks } from './paint-terrain.js';
import { paintAmbient, paintFx, paintPost } from './paint-effects.js';
import { paintLandmarks, paintWorldLabels } from './paint-landmarks.js';
import { drawAurel, drawNpcs, drawSkiff } from './paint-actor.js';
import { paintHud, paintBanner, paintOverlays } from './hud.js';
import { paintAtlas } from './paint-atlas.js';
import { paintTitle, paintPause, paintEnding } from './screens.js';
function drawWorld(ctx,g,pal){
  const c=g.camera,sh=g.camShake(),cx=c.x+sh.x,v={x0:cx,x1:cx+VIEW.w};
  paintBackdrop(ctx,g,pal);
  ctx.save();ctx.translate(-cx,sh.y);
  paintTerrain(ctx,g,pal,v);
  paintScenery(ctx,g,pal,v);
  paintDecks(ctx,g,pal,v);
  paintAmbient(ctx,g,pal,v);
  paintLandmarks(ctx,g,pal,v);
  drawNpcs(ctx,g,pal,v);
  if(g.skiff.x>v.x0-120&&g.skiff.x<v.x1+120)drawSkiff(ctx,g,pal);
  drawAurel(ctx,g,pal);
  paintFx(ctx,g,v);
  paintWorldLabels(ctx,g,v);
  ctx.restore();
}
export function renderFrame(ctx,g){
  ctx.save();ctx.beginPath();ctx.rect(0,0,VIEW.w,VIEW.h);ctx.clip();ctx.fillStyle='#060818';ctx.fillRect(0,0,VIEW.w,VIEW.h);
  const pal=paintSky(ctx,g);
  drawWorld(ctx,g,pal);
  paintPost(ctx,g);
  // Phones get readable HTML panels (mobile.js) in place of the canvas HUD and menus.
  if(g.compact){ctx.restore();return;}
  if(g.screen==='title')paintTitle(ctx,g);
  else if(g.screen==='ending')paintEnding(ctx,g);
  else if(!g.ending.active){
    paintHud(ctx,g,pal);paintBanner(ctx,g);paintOverlays(ctx,g,pal);
    if(g.atlasOpen)paintAtlas(ctx,g,pal);else if(g.paused)paintPause(ctx,g);
  }
  ctx.restore();
}
