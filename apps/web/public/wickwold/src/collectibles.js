// Touch-collectibles: tinder-sprigs, wind chimes, tide buoys, star-shards and lumen motes.
// They own their bob/swing state; what has been gathered lives in game.collected.
import { COLLECTIBLES } from './world-data.js';
import { SKIFF, WORLD } from './config.js';
import { groundAt } from './terrain.js';
export function createCollectibles(){
  return{
    tinder:COLLECTIBLES.tinder.map((c,i)=>({x:c.x,y:groundAt(c.x)-18,ph:i*1.7})),
    chime:COLLECTIBLES.chime.map((c,i)=>({x:c.x,y:c.y,ph:i*2.1,swing:0,swingDir:i%2?1:-1})),
    buoy:COLLECTIBLES.buoy.map((c,i)=>({x:c.x,y:WORLD.waterY,ph:i*1.3,flash:0})),
    shard:COLLECTIBLES.shard.map((c,i)=>({x:c.x,y:c.y,ph:i*2.4})),
    motes:COLLECTIBLES.motes.map(([x,y],i)=>({x,y,ph:i*1.11}))};
}
const dist=(ax,ay,bx,by)=>Math.hypot(ax-bx,ay-by);
function burstAt(g,kind,x,y){const c={tinder:'#ffb347',chime:'#ffe6a8',buoy:'#7fd4ff',shard:'#d8c4ff'}[kind];
  g.burst(x,y,{color:c,count:14,speed:120,life:0.7,size:3});g.burst(x,y,{color:'#fff6d8',count:6,speed:60,life:0.9,size:2});}
function gather(g,kind,i,x,y){
  if(g.collected[kind][i])return false;
  g.collected[kind][i]=true;const n=g.collected[kind].filter(Boolean).length;
  burstAt(g,kind,x,y);g.sfx(kind==='tinder'?'collect':'star');
  g.toast(`Đã nhặt cành mồi lửa (${n}/3)`,'gold',2.2);
  if(n>=3)g.delayedToast('Đủ ba cành mồi lửa. Hãy thắp Tháp Lửa trên đồi làng.','gold',1.4,3.6);
  return true;
}
export function updateCollectibles(g,dt){
  const c=g.collectibles,p=g.player,sailing=g.skiff.riding;
  const px=sailing?g.skiff.x:p.x,py=sailing?WORLD.waterY-34:p.y-39;
  const lx=sailing?px:p.x+p.dir*16,ly=py-(sailing?2:12);
  for(let i=0;i<3;i++){
    const t=c.tinder[i];t.ph+=dt;
    if(!g.collected.tinder[i]&&!sailing&&dist(lx,ly,t.x,t.y-6)<40)gather(g,'tinder',i,t.x,t.y-8);
  }
  for(let i=0;i<3;i++){
    const ch=c.chime[i];ch.ph+=dt;if(ch.swing>0)ch.swing=Math.max(0,ch.swing-dt*0.55);
    const cy=ch.y+8;
    if(!g.collected.chime[i]&&!sailing&&(dist(lx,ly,ch.x,cy)<36||dist(px,py,ch.x,cy)<42)){
      g.collected.chime[i]=true;ch.swing=1;ch.swingDir=p.dir||1;
      const n=g.collected.chime.filter(Boolean).length;
      g.sfx('chime');g.ring(ch.x,ch.y+24,'#ffe6a8');burstAt(g,'chime',ch.x,ch.y+24);
      g.toast(`Đã rung chuông gió (${n}/3)`,'gold',2.2);
      if(n>=3)g.delayedToast('Cây Cổ Thụ cất tiếng hát. Hãy thắp Tháp Rễ ở bãi trống phía đông.','gold',1.4,3.6);
    }
  }
  for(let i=0;i<3;i++){
    const b=c.buoy[i];b.ph+=dt;if(b.flash>0)b.flash=Math.max(0,b.flash-dt);
    if(!g.collected.buoy[i]&&sailing&&Math.abs(g.skiff.x-b.x)<46){
      g.collected.buoy[i]=true;b.flash=1;const n=g.collected.buoy.filter(Boolean).length;
      g.sfx('buoy');g.ring(b.x,b.y-38,'#9fe0ff');burstAt(g,'buoy',b.x,b.y-38);
      g.toast(`Đã thắp phao đèn (${n}/3)`,'gold',2.2);
      if(n>=3)g.delayedToast('Nước hồ xao động. Hãy lên đảo nhỏ rung Chuông Triều.','gold',1.4,3.6);
    }
  }
  for(let i=0;i<3;i++){
    const s=c.shard[i];s.ph+=dt;
    if(!g.collected.shard[i]&&!sailing&&(dist(lx,ly,s.x,s.y)<38||dist(px,py,s.x,s.y)<34)){
      g.collected.shard[i]=true;const n=g.collected.shard.filter(Boolean).length;
      g.sfx('star');g.ring(s.x,s.y,'#d8c4ff');burstAt(g,'shard',s.x,s.y);
      g.toast(`Đã bắt mảnh sao (${n}/3)`,'gold',2.2);
      if(n>=3)g.delayedToast('Đủ ba mảnh sao. Hãy gắn vào Cỗ Máy Sao.','gold',1.4,3.6);
    }
  }
  let got=0;
  for(let i=0;i<c.motes.length;i++){
    const m=c.motes[i];m.ph+=dt;
    if(g.collected.motes[i]){got++;continue;}
    if(dist(px,py,m.x,m.y)<(sailing?48:40)){
      g.collected.motes[i]=true;got++;g.sfx('collect');
      g.burst(m.x,m.y,{color:'#ffe28a',count:10,speed:90,life:0.6,size:2.4});g.popText(m.x,m.y-8,'+1 đốm sáng','#ffe9a8');
      if(got===6||got===12)g.toast(`Đã nhặt đốm sáng (${got}/${c.motes.length})`,'teal',2.2);
      if(got===c.motes.length)g.toast('Đã nhặt hết đốm sáng của Xứ Đèn!','teal',3.2);
    }
  }
}
/** Landing under the skiff, if it floats near a dock, with the step-ashore x. */
export function dockFor(sx){
  if(sx>=SKIFF.docks[0].x0&&sx<=SKIFF.docks[0].x1)return{x:7434,label:'bến tây'};
  if(sx>=SKIFF.docks[1].x0&&sx<=SKIFF.docks[1].x1)return sx<9120?{x:8984,label:'đảo nhỏ'}:{x:9268,label:'đảo nhỏ'};
  if(sx>=SKIFF.docks[2].x0&&sx<=SKIFF.docks[2].x1)return{x:10058,label:'bến đông'};
  return null;
}
