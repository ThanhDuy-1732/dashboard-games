import { SKIFF, VIEW, WORLD } from './config.js';
import { clamp, damp, mulberry32 } from './util.js';
import { groundAt, regionAt, platformNear, platformY } from './terrain.js';
import { COLLECTIBLES, SHRINES, ENDING_VIEW_X } from './world-data.js';
import { createPlayer, resetPlayer, updatePlayer, placePlayer } from './player.js';
import { createSkiff, resetSkiff, updateSkiff, boardSkiff } from './skiff.js';
import { createCollectibles, updateCollectibles, dockFor } from './collectibles.js';
import { createCamera, updateCamera, snapCamera, frameCamera, shakeOffset, CAM_MAX_X } from './camera.js';
import { createQuestState, progressStage, computeScore } from './quests.js';
import { nearestInteraction } from './landmarks.js';
import { loadSave, writeSave, loadRun, parseRun, writeRun } from './storage.js';
const FRESH=()=>({lit:{ember:false,root:false,tide:false,gale:false,crown:false},collected:{tinder:[false,false,false],chime:[false,false,false],buoy:[false,false,false],shard:[false,false,false],motes:COLLECTIBLES.motes.map(()=>false),lore:{},shrines:{}}});
export function createGame(input,audio){
  const g={input,audio,save:loadSave(),run:loadRun(),runT:0,confirmNew:false,compact:false,screen:'title',paused:false,atlasOpen:false,dialogue:null,time:0,clock:0,stage:0,titleMode:false,regionId:'hearthglen',player:createPlayer(),skiff:createSkiff(),camera:createCamera(),collectibles:createCollectibles(),quests:createQuestState(),...FRESH(),particles:[],ripples:[],rings:[],popups:[],toasts:[],delayed:[],bannerFx:null,flashFx:{a:0,color:'#fff6d8'},fade:{a:0,target:0,speed:3,cb:null},ending:{active:false,t:0,cardShown:false,score:null,stars:0,newBest:false},stats:{jumps:0,falls:0},trail:[],nearest:null,endClock:0};
  const rnd=mulberry32(0x51f15e),R=()=>rnd();
  const push=(x,y,vx,vy,life,size,color,grav,drag,add,kind)=>g.particles.push({x,y,vx,vy,life,max:life,size,color,grav,drag,add,kind});
  g.sfx=name=>audio.sfx(name);
  g.toast=(text,tone='muted',dur=2.8)=>{
    if(g.toasts.length>=4)g.toasts.shift();
    if(g.toasts.length&&g.toasts[g.toasts.length-1].text===text)return;
    g.toasts.push({text,tone,life:dur,max:dur});
  };
  g.delayedToast=(text,tone,delay,dur=3)=>g.delayed.push({text,tone,delay,dur});
  g.banner=(title,sub='',dur=3.4)=>{g.bannerFx={title,sub,t:0,dur};};
  g.flash=(a,color='#fff6d8')=>{g.flashFx.a=Math.max(g.flashFx.a,a);g.flashFx.color=color;};
  g.shake=(amp,dur=0.5)=>{const c=g.camera;c.shake=Math.max(c.shake,amp);c.shakeT=Math.max(c.shakeT,dur);c.shakeDur=dur;};
  g.burst=(x,y,o={})=>{
    for(let i=0,n=o.count||12;i<n&&g.particles.length<420;i++){const a=R()*TAU,sp=(0.3+R()*0.7)*(o.speed||120),lf=(o.life||0.8)*(0.6+R()*0.5);
      push(x,y,Math.cos(a)*sp,Math.sin(a)*sp-(o.up||0)*(0.4+R()*0.6),lf,(o.size||3)*(0.6+R()*0.7),o.color||'#ffd27a',o.grav??160,o.drag??1.2,o.add!==false,o.kind||'dot');}
  };
  const TAU=Math.PI*2;
  g.ring=(x,y,color='#ffd27a',sc=1)=>{const lf=0.9*Math.sqrt(sc);g.rings.push({x,y,color,r:10,max:120*sc,life:lf,maxLife:lf});};
  g.ripple=(x,y,s=1)=>{const lf=1.1+0.4*s;g.ripples.push({x,y,r:6,max:46+42*s,life:lf,maxLife:lf});};
  g.spray=(x,y,dx)=>{for(let i=0;i<2&&g.particles.length<420;i++)push(x+(R()-0.5)*10,y,dx*(0.4+R()*0.8)+(R()-0.5)*60,-(60+R()*110),0.5+R()*0.3,2+R()*2,'#cdeeff',420,0.4,false,'drop');};
  g.dust=(x,y,n=4,s=1)=>{for(let i=0;i<n&&g.particles.length<420;i++)push(x+(R()-0.5)*14,y-2,(i%2?1:-1)*(10+R()*40)*s,-(8+R()*26),0.35+R()*0.25,3+R()*4,'#e9d4b4',-20,2.4,false,'puff');};
  g.popText=(x,y,text,color='#ffe9a8')=>g.popups.push({x,y,text,color,life:1.2,max:1.2});
  g.confetti=(n=26)=>{
    const cols=['#ffd27a','#ff8a6b','#7fe0d0','#f7ecd4','#b99cff','#ffb0c8'];
    for(let i=0;i<n&&g.particles.length<420;i++){const p={x:g.camera.x+R()*VIEW.w,y:-20-R()*120,vx:(R()-0.5)*70,vy:60+R()*90,life:4.6+R()*1.6,max:6,size:5+R()*5,color:cols[Math.floor(R()*cols.length)],grav:26,drag:0.3,add:false,kind:'confetti',spin:R()*6,spinV:(R()-0.5)*9};g.particles.push(p);}
  };
  g.resetRun=()=>{
    const f=FRESH();g.lit=f.lit;g.collected=f.collected;g.quests=createQuestState();
    g.time=0;g.stage=0;g.paused=false;g.atlasOpen=false;g.dialogue=null;
    for(const k of['particles','ripples','rings','popups','toasts','delayed','trail'])g[k].length=0;
    g.bannerFx=null;g.flashFx.a=0;g.ending={active:false,t:0,cardShown:false,score:null,stars:0,newBest:false};
    resetPlayer(g.player);resetSkiff(g.skiff);g.collectibles=createCollectibles();
    g.camera.free=false;g.camera.look=0;g.camera.shake=0;g.camera.shakeT=0;snapCamera(g.camera,0);
    g.regionId='hearthglen';g.titleMode=false;g.confirmNew=false;g.stats={jumps:0,falls:0};g.nearest=null;
  };
  // The title backdrop fakes lit beacons, so only a run in play is ever stored.
  g.saveRun=()=>{if(g.screen!=='play'||g.ending.active)return;g.runT=0;g.run=writeRun(g);};
  g.prepareTitle=()=>{
    g.saveRun();g.resetRun();g.screen='title';g.titleMode=true;g.lit.ember=g.lit.root=g.lit.tide=true;g.stage=3;
    g.quests.talked={maren:true,fennel:true,pike:true,wren:true};
    g.collected.motes[0]=g.collected.motes[1]=g.collected.motes[2]=g.collected.motes[3]=true;
    placePlayer(g,10205,groundAt(10205),{dir:1,invuln:0});frameCamera(g.camera,9930);
  };
  g.startRun=()=>{
    g.resetRun();g.screen='play';snapCamera(g.camera,0);g.fade.a=1;g.fade.target=0;g.fade.speed=1.6;
    g.banner('Làng Bếp Lửa','Nơi ngọn đèn cuối còn cháy',3.6);
    g.toast('Hoàng hôn dài đã phủ xuống. Hãy thắp ngọn đèn bên đường.','gold',4);
    g.saveRun();
  };
  g.resumeRun=()=>{
    const r=g.run;if(!r){g.startRun();return;}
    g.resetRun();g.screen='play';g.time=r.time;
    const copy=parseRun(r);g.lit=copy.lit;g.collected=copy.collected;g.quests=copy.quests;
    g.trail=[...r.trail];g.stage=progressStage(g);
    g.skiff.x=clamp(r.sky,SKIFF.minX,SKIFF.maxX);
    if(r.riding)boardSkiff(g);
    else{
      if(!dockFor(g.skiff.x))resetSkiff(g.skiff);
      const pf=platformNear(r.x,r.y,12),gy=groundAt(r.x),ok=pf||(Math.abs(gy-r.y)<4&&gy<WORLD.waterY),x=ok?r.x:730;
      placePlayer(g,x,ok&&pf?platformY(pf,x):groundAt(x),{platform:ok&&pf?pf.id:null});
    }
    const x=r.riding?g.skiff.x:g.player.x;g.player.x=x;
    g.regionId=regionAt(x).id;snapCamera(g.camera,x-VIEW.w/2+80);
    g.fade.a=1;g.fade.target=0;g.fade.speed=1.6;g.banner(regionAt(x).name,regionAt(x).sub,3.2);
    g.toast('Đi tiếp hành trình đang dở.','gold',3);
  };
  g.placeAtShrine=key=>{
    const s=SHRINES.find(x=>x.key===key);if(!s||!g.collected.shrines[key])return false;
    g.skiff.riding=false;
    // Bring the skiff to the traveller's side of the mere, or it could be stranded for good.
    g.skiff.vx=0;g.skiff.x=s.x<SKIFF.minX?7494:10026;
    g.atlasOpen=false;g.dialogue=null;placePlayer(g,s.x,groundAt(s.x),{dir:1,invuln:1});snapCamera(g.camera,s.x-VIEW.w/2+80);
    g.sfx('travel');g.flash(0.5,'#ffe4a8');g.ring(s.x,groundAt(s.x)-46,'#ffe4a8',1.6);
    g.toast(`Ngọn lửa đưa bạn tới ${s.name}`,'gold',2.8);return true;
  };
  g.respawn=(p,msg)=>{
    g.stats.falls++;placePlayer(g,p.safeX,p.safeY,{invuln:1.3});
    const pf=platformNear(p.x,p.y,12);if(pf){p.y=platformY(pf,p.x);p.onPlatform=pf.id;}
    g.sfx('fall');g.flash(0.32,'#9fb6ff');g.toast(msg||'Màn sương đưa bạn trở lại đường.','muted',2.8);
  };
  g.finishRun=()=>{
    if(g.ending.score)return;
    const sc=computeScore(g),sv=g.save,nb=sc.total>sv.best;
    sv.best=Math.max(sv.best,sc.total);sv.stars=Math.max(sv.stars,sc.stars);
    if(!sv.bestTime||g.time<sv.bestTime)sv.bestTime=g.time;
    sv.runs=(sv.runs||0)+1;writeSave(sv);writeRun(null);g.run=null;
    g.ending.score=sc;g.ending.stars=sc.stars;g.ending.newBest=nb;g.ending.cardShown=true;g.endClock=g.clock;g.screen='ending';
  };
  const updStage=dt=>{const t=g.titleMode?3:progressStage(g);g.stage=damp(g.stage,t,2.2,dt);if(Math.abs(g.stage-t)<0.002)g.stage=t;};
  const updFx=dt=>{
    const ps=g.particles;
    for(let i=ps.length-1;i>=0;i--){const p=ps[i];p.life-=dt;if(p.life<=0){ps.splice(i,1);continue;}
      p.vy+=(p.grav||0)*dt;p.vx*=Math.exp(-(p.drag||0)*dt);p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.kind==='confetti'){p.spin+=p.spinV*dt;p.x+=Math.sin(g.clock*2+p.spin)*22*dt;}}
    for(const k of['ripples','rings','popups'])for(let i=g[k].length-1;i>=0;i--){const o=g[k][i];o.life-=dt;if(o.life<=0){g[k].splice(i,1);continue;}if(k==='ripples')o.r+=(o.max-o.r)*Math.min(1,dt*2.2);else if(k==='rings')o.r+=(o.max-o.r)*Math.min(1,dt*4);else o.y-=26*dt;}
  };
  const ticks=dt=>{
    for(let i=g.delayed.length-1;i>=0;i--){const d=g.delayed[i];d.delay-=dt;if(d.delay<=0){g.toast(d.text,d.tone,d.dur);g.delayed.splice(i,1);}}
    for(let i=g.toasts.length-1;i>=0;i--){g.toasts[i].life-=dt;if(g.toasts[i].life<=0)g.toasts.splice(i,1);}
    if(g.bannerFx){g.bannerFx.t+=dt;if(g.bannerFx.t>g.bannerFx.dur)g.bannerFx=null;}
    if(g.flashFx.a>0)g.flashFx.a=Math.max(0,g.flashFx.a-dt*1.9);
  };
  g.tickStaged=dt=>{
    g.clock+=dt;ticks(dt);
    if(g.dialogue)g.dialogue.t+=dt;
    if(g.ending.active)g.ending.t+=dt;
    updFx(dt);
  };
  g.update=dt=>{
    g.clock+=dt;const cam=g.camera;ticks(dt);
    if(g.dialogue)g.dialogue.t+=dt;
    if(g.fade.a!==g.fade.target){
      g.fade.a=clamp(g.fade.a+Math.sign(g.fade.target-g.fade.a)*g.fade.speed*dt,0,1);
      if(g.fade.a===g.fade.target&&g.fade.cb){const cb=g.fade.cb;g.fade.cb=null;cb();}
    }
    if(g.screen==='title'){
      if(g.titleMode)cam.x=clamp(9930+Math.sin(g.clock*0.07)*36,0,CAM_MAX_X);
      updFx(dt);if(g.bannerFx)g.bannerFx.t=0;updStage(dt);return;
    }
    if(g.screen==='ending'){
      cam.x=damp(cam.x,ENDING_VIEW_X,1.2,dt);if(Math.sin(g.clock*3.1)>0.86)g.confetti(3);
      updFx(dt);updStage(dt);audio.tick(g,dt);return;
    }
    if(g.ending.active){
      g.ending.t+=dt;cam.free=true;cam.x=damp(cam.x,ENDING_VIEW_X,1.5,dt);if(g.ending.t>0.4&&Math.sin(g.clock*2.6)>0.55)g.confetti(2);
      if(g.ending.t>=3.5)g.finishRun();updFx(dt);updStage(dt);audio.tick(g,dt);return;
    }
    if(g.dialogue){g.nearest=null;updFx(dt);updStage(dt);audio.tick(g,dt);return;}
    if(g.paused||g.atlasOpen){g.nearest=null;updFx(dt);updStage(dt);return;}
    g.time+=dt;g.runT+=dt;
    const inp=g.input,axis=inp.axis();inp.axisCache=axis;
    const ctrl={move:axis,run:inp.held('run'),jump:inp.held('jump'),jumpPressed:inp.pressed('jump')};
    if(ctrl.jumpPressed&&g.player.grounded)g.stats.jumps++;
    updatePlayer(g,ctrl,dt);updateSkiff(g,axis,dt);updateCollectibles(g,dt);updStage(dt);updateCamera(cam,g,dt);
    const reg=regionAt(g.player.x);
    if(reg.id!==g.regionId){g.regionId=reg.id;if(!g.ending.active)g.banner(reg.name,reg.sub,3.2);}
    updFx(dt);audio.tick(g,dt);
    if(!g.ending.active){
      g.nearest=nearestInteraction(g);const tl=g.trail;
      if(g.player.grounded&&(tl.length===0||Math.abs(tl[tl.length-1]-g.player.x)>46)&&tl.length<420)tl.push(g.player.x);
      if(g.runT>=1)g.saveRun();
    }else g.nearest=null;
  };
  g.camShake=()=>shakeOffset(g.camera,g.clock);
  return g;
}
