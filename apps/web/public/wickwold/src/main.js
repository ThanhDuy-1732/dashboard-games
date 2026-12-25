// Boot: canvas, input, sound, game and screens; fixed 1/60 s simulation ticks; ?shot= staging.
import { VIEW, STEP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createGame } from './game.js';
import { renderFrame } from './render.js';
import { stepScreens } from './screens.js';
import { runShot } from './shots.js';
import { regionAt } from './terrain.js';
import { litCount, starHint } from './quests.js';
import { atlasLayout } from './paint-atlas.js';
import { clamp, damp } from './util.js';
import { createMobile } from './mobile.js';
import { background, compact } from '../../arcade/controls.js';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),statusEl=document.getElementById('status');
const shot=new URLSearchParams(window.location.search).get('shot');
const input=createInput(canvas),game=createGame(input,createAudio(false)),audio=game.audio;
audio.setMuted(game.save.mute);
const view={scale:1,ox:0,oy:0};let focusY=520,dpr=1,mobile=null;
function resize(){
  dpr=Math.min(window.devicePixelRatio||1,2);
  const w=window.innerWidth,{top,height}=mobile&&compact.matches?mobile.stage():{top:0,height:window.innerHeight};
  canvas.style.top=`${top}px`;canvas.style.height=`${height}px`;
  canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
}
function fitView(dt){
  const cw=canvas.width,ch=canvas.height;let cx=VIEW.w/2,cy=VIEW.h/2;
  if(compact.matches){
    // Crop to the land around Aurel so she stays large on a phone, without showing past the frame.
    view.scale=Math.max(cw/VIEW.w,ch/VIEW.h,Math.min(cw/460,ch/480,dpr));
    const p=game.player,hw=cw/view.scale/2,hh=ch/view.scale/2;
    focusY=damp(focusY,p.y-50,5,dt);
    cx=clamp(p.x-game.camera.x+game.camera.look*0.5,hw,VIEW.w-hw);cy=clamp(focusY,hh,VIEW.h-hh);
  }else view.scale=Math.min(cw/VIEW.w,ch/VIEW.h);
  view.ox=cw/2-cx*view.scale;view.oy=ch/2-cy*view.scale;input.setView(view.scale,view.ox,view.oy,dpr);
}
function render(dt){
  fitView(dt);
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#060818';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(view.scale,0,0,view.scale,view.ox,view.oy);renderFrame(ctx,game);
}
function describe(){
  const d=game.dialogue;
  if(game.screen==='title')return'Người Thắp Đèn. '+(game.run?'Nhấn Enter để đi tiếp hành trình.':'Nhấn Enter để bắt đầu.');
  if(game.screen==='ending')return`Bình minh trở lại Xứ Đèn. ${starHint(game.ending.score)} Nhấn R để chơi lại.`;
  if(game.paused)return'Tạm dừng.';
  if(d)return`${d.title}: ${d.lines[d.page]}`;
  if(game.atlasOpen)return'Đang mở bản đồ Xứ Đèn.';
  if(game.nearest)return`${game.nearest.label}: nhấn E.`;
  return`${regionAt(game.player.x).name}. Đã thắp ${litCount(game)+(game.lit.crown?1:0)} trên 5 tháp đèn.`;
}
window.__wickwold={game,input,atlasLayout};
window.addEventListener('resize',resize);
if(shot){
  resize();runShot(game,shot);let n=0;
  const paint=()=>{render(1);n++;if(n<2)requestAnimationFrame(paint);else window.__shotReady=true;};
  requestAnimationFrame(paint);
}else{
  mobile=createMobile(game,resize);resize();
  window.addEventListener('pointerdown',()=>audio.unlock());
  window.addEventListener('keydown',()=>audio.unlock());
  background(()=>{
    // Dialogue and the atlas already hold the game still, so only a walk needs the pause menu.
    if(game.screen==='play'&&!game.ending.active&&!game.dialogue&&!game.atlasOpen)game.paused=true;
    game.saveRun();audio.suspend();
  });
  game.prepareTitle();
  if(!compact.matches)canvas.focus({preventScroll:true});
  let last=performance.now(),acc=0,said='',toast='',wasPaused=false;
  const frame=now=>{
    requestAnimationFrame(frame);
    const dt=Math.min(0.1,Math.max(0,(now-last)/1000));acc+=dt;last=now;
    game.compact=compact.matches;
    let steps=0;
    while(acc>=STEP&&steps<8){stepScreens(game,STEP);input.endFrame();acc-=STEP;steps++;}
    if(steps>=8)acc=0;
    if(game.paused)audio.suspend();else if(wasPaused)audio.unlock();
    wasPaused=game.paused;
    mobile.update();
    const news=game.toasts.length?game.toasts[game.toasts.length-1].text:'',text=describe();
    if(news&&news!==toast)statusEl.textContent=news;else if(text!==said)statusEl.textContent=text;
    toast=news;said=text;
    render(dt);
  };
  requestAnimationFrame(frame);
}
