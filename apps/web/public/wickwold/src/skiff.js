// The reed skiff moored on Glass Mere: drift, bob, wake, boarding and stepping ashore.
import { SKIFF, WORLD } from './config.js';
import { groundAt, platformNear, platformY } from './terrain.js';
import { dockFor } from './collectibles.js';
export const createSkiff=()=>({x:7494,vx:0,riding:false,bob:0,wakeT:0,rock:0});
export const resetSkiff=s=>{s.x=7494;s.vx=0;s.riding=false;s.bob=0;s.wakeT=0;s.rock=0;};
export function canBoard(g){
  const p=g.player,s=g.skiff;
  return p.mode==='foot'&&p.grounded&&Math.abs(p.x-s.x)<88&&Math.abs(p.y-603)<46&&dockFor(s.x)!==null;
}
export function boardSkiff(g){
  const p=g.player,s=g.skiff;s.riding=true;p.mode='skiff';p.vx=0;p.vy=0;p.grounded=false;p.onPlatform=null;p.glide=false;
  g.sfx('board');g.ripple(s.x,WORLD.waterY+3,1);
}
export function leaveSkiff(g){
  const p=g.player,s=g.skiff,d=dockFor(s.x);if(!d)return false;
  s.riding=false;s.vx=0;
  const pl=platformNear(d.x,604,10);
  p.mode='foot';p.x=d.x;p.y=pl?platformY(pl,d.x):groundAt(d.x);p.onPlatform=pl?pl.id:null;p.vx=0;p.vy=0;p.grounded=true;p.invuln=0.4;p.dir=1;
  p.safeX=p.x;p.safeY=p.y;p.safeT=0;g.sfx('land');g.ripple(s.x,WORLD.waterY+3,0.8);return true;
}
export function updateSkiff(g,move,dt){
  const s=g.skiff,p=g.player;s.bob=Math.sin(g.clock*1.7)*2.4+Math.sin(g.clock*0.83+1.2)*1.3;
  if(s.riding){
    if(move!==0){s.vx+=move*SKIFF.accel*dt;s.rock=Math.min(1,s.rock+dt*2.4);g.audio.sfxRate('row',s.rock);}else s.rock=Math.max(0,s.rock-dt*1.8);
    s.vx*=Math.exp(-(move!==0?0.5:1.6)*dt);s.vx=Math.max(-SKIFF.max,Math.min(SKIFF.max,s.vx));s.x+=s.vx*dt;
    if(s.x<SKIFF.minX){s.x=SKIFF.minX;s.vx=0;}if(s.x>SKIFF.maxX){s.x=SKIFF.maxX;s.vx=0;}
    s.wakeT-=dt;
    if(Math.abs(s.vx)>26&&s.wakeT<=0){
      s.wakeT=0.075;const dir=Math.sign(s.vx);
      g.ripple(s.x-dir*34,WORLD.waterY+4,0.55+Math.abs(s.vx)/500);
      if(Math.abs(s.vx)>140)g.spray(s.x-dir*38,WORLD.waterY-2,-dir*40);
    }
    p.x=s.x;p.y=WORLD.waterY+s.bob;
    if(s.vx>12)p.dir=1;else if(s.vx<-12)p.dir=-1;
  }else{s.vx*=Math.exp(-3*dt);s.x+=s.vx*dt;}
}
