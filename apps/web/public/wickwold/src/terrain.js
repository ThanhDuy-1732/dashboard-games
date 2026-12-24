// The land: a sampled heightfield built from the authored profile, plus queries for ground,
// bridge deck, platforms, ladders, NPCs, water and regions used by simulation and painters.
import { WORLD } from './config.js';
import { REGIONS, SEG, PLATFORMS, BRIDGE, LADDERS } from './world-data.js';
import { clamp, lerp } from './util.js';
const STEP=4,N=Math.floor(WORLD.width/STEP)+2,H=new Float32Array(N);
function raw(x){
  let lo=0,hi=SEG.length-1;
  while(lo<hi){const m=(lo+hi+1)>>1;if(SEG[m][0]<=x)lo=m;else hi=m-1;}
  const g=SEG[lo],t=clamp((x-g[0])/(g[1]-g[0]),0,1);let y=lerp(g[2],g[3],t);
  if(g[4])y+=g[4]*Math.sin((x-g[0])*g[5]*Math.PI*2+g[6])*Math.sin(t*Math.PI)**0.35;
  return y;
}
for(let i=0;i<N;i++)H[i]=raw(Math.min(WORLD.width,i*STEP));
export function groundAt(x){const f=clamp(x/STEP,0,N-1.001),i=Math.floor(f);return lerp(H[i],H[i+1],f-i);}
export function bridgeY(x){const t=clamp((x-BRIDGE.x0)/(BRIDGE.x1-BRIDGE.x0),0,1);return BRIDGE.yEnd+(BRIDGE.sag+1)*Math.sin(Math.PI*t)**0.92;}
export function platformY(p,x){return p.kind==='rope'?bridgeY(x):p.y;}
export function regionAt(x){for(let i=0;i<REGIONS.length;i++)if(x<REGIONS[i].x1)return REGIONS[i];return REGIONS[REGIONS.length-1];}
export function platformNear(x,y,tol){
  for(let i=0;i<PLATFORMS.length;i++){const p=PLATFORMS[i];if(x>=p.x0&&x<=p.x1&&Math.abs(platformY(p,x)-y)<=tol)return p;}
  return null;
}
export function landingAt(x,py0,ny){
  let best=null,by=Infinity;
  for(let i=0;i<PLATFORMS.length;i++){
    const p=PLATFORMS[i];if(x<p.x0||x>p.x1)continue;
    const py=platformY(p,x);if(py0<=py+0.6&&ny>=py&&py<by){best=p;by=py;}
  }
  return best?{platform:best,y:by}:null;
}
export function platformStepAt(x,y,maxUp=24,maxDown=8){
  let best=null,bd=Infinity;
  for(let i=0;i<PLATFORMS.length;i++){
    const p=PLATFORMS[i];if(x<p.x0||x>p.x1)continue;
    const d=platformY(p,x)-y;if(d<=maxUp&&d>=-maxDown&&Math.abs(d)<bd){best=p;bd=Math.abs(d);}
  }
  return best;
}
export function ladderNear(x,y){
  for(let i=0;i<LADDERS.length;i++){
    const l=LADDERS[i],b=groundAt(l.x);
    if(Math.abs(x-l.x)<34&&Math.abs(y-b)<24)return{ladder:l,dir:'up',yBottom:b};
    if(Math.abs(x-l.exitX)<44&&Math.abs(y-l.yTop)<20)return{ladder:l,dir:'down',yBottom:b};
  }
  return null;
}
export const npcY=n=>groundAt(n.x)-(n.perch||0);
export const isLake=x=>x>7404&&x<10082&&groundAt(x)>WORLD.waterY-1;
