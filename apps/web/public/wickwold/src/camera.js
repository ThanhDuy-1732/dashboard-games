// Travelling camera: leads Aurel's facing and speed, glides with soft lag, carries damped shake.
import { VIEW, WORLD } from './config.js';
import { clamp, damp } from './util.js';
export const CAM_MAX_X=WORLD.width-VIEW.w;
export function createCamera(){return{x:0,look:0,shake:0,shakeT:0,shakeDur:0.4,free:false};}
export function snapCamera(c,x){c.x=clamp(x,0,CAM_MAX_X);}
export function frameCamera(c,x){c.free=true;c.x=clamp(x,0,CAM_MAX_X);}
export function updateCamera(c,g,dt){
  if(c.shakeT>0)c.shakeT=Math.max(0,c.shakeT-dt);
  if(c.free)return;
  const p=g.player,sk=g.skiff;let px=p.x,lead=p.dir*66+p.vx*0.17;
  if(p.mode==='skiff'){px=sk.x;lead=sk.vx*0.3+(g.input.axisCache||0)*20;}
  if(p.mode==='climb')lead=20;
  c.look=damp(c.look,clamp(lead,-160,170),2.6,dt);
  const t=clamp(px-VIEW.w/2+c.look,0,CAM_MAX_X);
  c.x=damp(c.x,t,4.6,dt);
  if(Math.abs(c.x-t)>900)c.x=t;
}
export function shakeOffset(c,clk){
  if(c.shakeT<=0)return{x:0,y:0};
  const k=(c.shakeT/c.shakeDur)**1.5*c.shake;
  return{x:Math.sin(clk*71.3)*k,y:Math.cos(clk*53.7)*k*0.7};
}
