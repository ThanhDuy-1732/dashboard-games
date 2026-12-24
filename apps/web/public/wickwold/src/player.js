// Aurel on foot: weighted walk/run, buffered variable jumps, coyote time, kite-cloak glide,
// one-way decks, cliffs, buildings-free walls, ladders and soft respawns.
import { PHYS, WORLD } from './config.js';
import { clamp, damp } from './util.js';
import { groundAt, platformY, platformNear, platformStepAt, landingAt, ladderNear, isLake } from './terrain.js';
export function createPlayer(){
  return{x:730,y:groundAt(730),vx:0,vy:0,dir:1,grounded:true,onPlatform:null,mode:'foot',glide:false,jumping:false,coyote:0,jumpBuf:0,climb:null,invuln:0,safeX:730,safeY:groundAt(730),safeT:0,
    anim:{phase:0,walk:0,idle:0,land:0,climb:0,air:0}};
}
export function resetPlayer(p){
  Object.assign(p,{x:730,y:groundAt(730),vx:0,vy:0,dir:1,grounded:true,onPlatform:null,mode:'foot',glide:false,jumping:false,coyote:0,jumpBuf:0,climb:null,invuln:0,safeX:730,safeY:groundAt(730),safeT:0});
  Object.assign(p.anim,{phase:0,walk:0,idle:0,land:0,climb:0,air:0});
}
export function startClimb(g,p,ladder,dir,yBottom){
  p.mode='climb';p.climb={ladder,dir:(dir==='up'||dir===-1||dir<0)?-1:1,yBottom};
  p.x=ladder.x;p.vx=0;p.vy=0;p.grounded=false;p.onPlatform=null;p.glide=false;p.dir=1;g.sfx('climb');
}
const approach=(v,t,d)=>v<t?Math.min(t,v+d):Math.max(t,v-d);
function landOn(g,p,y,pl){
  const imp=p.vy;p.y=y;p.vy=0;p.grounded=true;p.onPlatform=pl?pl.id:null;p.glide=false;p.jumping=false;
  if(imp>330){p.anim.land=0.22;g.sfx('land');g.dust(p.x,p.y,imp>620?6:3,imp>620?1.1:0.7);}
}
export function updatePlayer(g,ctrl,dt){
  const p=g.player;
  if(p.invuln>0)p.invuln=Math.max(0,p.invuln-dt);
  if(p.anim.land>0)p.anim.land=Math.max(0,p.anim.land-dt);
  p.anim.idle+=dt;
  if(p.mode==='skiff')return;
  if(p.mode==='climb'){
    const c=p.climb;p.anim.climb+=dt*7.5;
    if(c.dir<0){
      p.y-=172*dt;
      if(p.y<=c.ladder.yTop){
        p.y=c.ladder.yTop;p.x=c.ladder.exitX;p.mode='foot';p.climb=null;p.grounded=true;p.onPlatform=null;p.vx=0;p.vy=0;
        const pl=platformStepAt(p.x,p.y,6,6);if(pl)p.onPlatform=pl.id;g.sfx('land');
      }
    }else{
      p.y+=172*dt;
      if(p.y>=c.yBottom){p.mode='foot';p.climb=null;p.x=c.ladder.x-16;p.y=groundAt(p.x);p.grounded=true;p.onPlatform=null;p.vx=0;p.vy=0;}
    }
    return;
  }
  const move=ctrl.move,ms=ctrl.run?PHYS.run:PHYS.walk;
  if(move!==0){
    p.dir=move;
    if(p.grounded)p.vx=approach(p.vx,move*ms,PHYS.accel*dt);
    else if(p.glide)p.vx=approach(p.vx,move*PHYS.glideSpeed,PHYS.glideAccel*dt);
    else p.vx=approach(p.vx,move*Math.max(ms,Math.abs(p.vx)),PHYS.airAccel*dt);
  }else if(p.grounded)p.vx=approach(p.vx,0,PHYS.brake*dt);
  else if(!p.glide)p.vx=approach(p.vx,0,240*dt);
  p.jumpBuf=Math.max(0,p.jumpBuf-dt);p.coyote=p.grounded?PHYS.coyote:Math.max(0,p.coyote-dt);
  if(ctrl.jumpPressed)p.jumpBuf=PHYS.buffer;
  if(p.jumpBuf>0&&(p.grounded||p.coyote>0)){
    p.vy=-PHYS.jump;p.grounded=false;p.onPlatform=null;p.coyote=0;p.jumpBuf=0;p.jumping=true;p.glide=false;g.sfx('jump');g.dust(p.x,p.y,3,0.6);
  }
  if(p.jumping&&!ctrl.jump&&p.vy<-PHYS.jumpCut){p.vy=-PHYS.jumpCut;p.jumping=false;}
  if(p.vy>=0)p.jumping=false;
  if(!p.grounded&&!p.jumping&&p.vy>20&&ctrl.jump){if(!p.glide)g.sfx('glide');p.glide=true;}
  else if(p.grounded||p.jumping||!ctrl.jump)p.glide=false;
  const nx=clamp(p.x+p.vx*dt,WORLD.minX,WORLD.maxX);
  if(p.grounded){
    const gy=groundAt(nx),docked=platformNear(nx,p.y,36);
    if(gy>WORLD.waterY-1&&!docked)p.vx=0;
    else if(gy<p.y-PHYS.maxUp){
      const pl=platformStepAt(nx,p.y,PHYS.maxUp,6);
      if(pl){p.x=nx;p.y=platformY(pl,nx);p.onPlatform=pl.id;}else p.vx=0;
    }else{
      const pl=platformStepAt(nx,p.y,PHYS.maxUp,10);
      if(pl&&Math.abs(platformY(pl,nx)-p.y)<=10&&gy>p.y+10){p.x=nx;p.y=platformY(pl,nx);p.onPlatform=pl.id;}
      else if(gy<=p.y+10){p.x=nx;p.y=gy;p.onPlatform=null;}
      else{p.x=nx;p.grounded=false;p.vy=0;p.coyote=0;}
    }
  }else{
    const gy=groundAt(nx);
    if(gy<p.y-1.5||(gy>WORLD.waterY-1&&!platformNear(nx,p.y,44)))p.vx=0;else p.x=nx;
  }
  if(!p.grounded){
    if(p.glide){p.vy+=(PHYS.glideFall-p.vy)*Math.min(1,9*dt);if(p.vy<0)p.vy=Math.min(0,p.vy+400*dt);}
    else p.vy=Math.min(1150,p.vy+PHYS.gravity*dt);
    const py=p.y,ny=p.y+p.vy*dt,gy=groundAt(p.x);
    if(p.vy>=0&&ny>=gy&&gy<=WORLD.waterY)landOn(g,p,gy,null);
    else{
      const hit=p.vy>=0?landingAt(p.x,py,ny):null;
      if(hit){p.y=ny;landOn(g,p,hit.y,hit.platform);}else p.y=ny;
    }
  }
  const sp=Math.abs(p.vx);
  if(p.grounded)p.anim.phase+=sp*dt*0.052;
  p.anim.walk=damp(p.anim.walk,p.grounded&&sp>24?clamp(sp/PHYS.walk,0,1.45):0,12,dt);
  p.anim.air=damp(p.anim.air,p.grounded?0:1,9,dt);
  p.safeT+=dt;
  if(p.grounded&&p.onPlatform===null&&p.safeT>0.25&&p.y<900&&!isLake(p.x)&&!(p.x>6340&&p.x<7280)){p.safeX=p.x;p.safeY=p.y;p.safeT=0;}
  if(p.y>WORLD.fallY)g.respawn(p,'Màn sương đưa bạn trở lại đường.');
}
export function placePlayer(g,x,y,o={}){
  const p=g.player;
  Object.assign(p,{x:clamp(x,WORLD.minX,WORLD.maxX),y,vx:0,vy:0,mode:'foot',climb:null,glide:false,jumping:false,grounded:true,onPlatform:o.platform||null,dir:o.dir||p.dir,invuln:o.invuln??0.8,safeX:clamp(x,WORLD.minX,WORLD.maxX),safeY:y,safeT:0});
  p.anim.walk=0;p.anim.air=0;
}
export function ladderOption(g){
  const p=g.player;
  return p.mode==='foot'&&p.grounded?ladderNear(p.x,p.y):null;
}
