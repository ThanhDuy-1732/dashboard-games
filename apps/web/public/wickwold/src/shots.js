import { ENDING_VIEW_X, COVER_CAM_X } from './world-data.js';
import { groundAt } from './terrain.js';
import { computeScore } from './quests.js';
import { placePlayer } from './player.js';
import { frameCamera } from './camera.js';
import { nearestInteraction } from './landmarks.js';
import { atlasLayout } from './paint-atlas.js';
const T=s=>s.split(' ').map(Number);
function settle(g,sec){const n=Math.round(sec*60);for(let i=0;i<n;i++)g.tickStaged(1/60);}
function toast1(g,text,tone='gold'){g.toasts.length=0;g.toasts.push({text,tone,life:2.4,max:3});}
function base(g){g.screen='play';g.titleMode=false;g.paused=false;g.atlasOpen=false;g.dialogue=null;g.bannerFx=null;g.fade.a=0;g.fade.target=0;g.flashFx.a=0;g.camera.free=true;g.camera.shake=0;g.camera.shakeT=0;g.toasts.length=0;}
function pose(g,x,dir=1,o={}){
  placePlayer(g,x,o.y??groundAt(x),{dir,invuln:0});
  const p=g.player,a=p.anim;
  p.vx=o.vx??0;p.vy=o.vy??0;p.grounded=o.grounded??true;p.glide=!!o.glide;p.mode='foot';p.onPlatform=null;
  a.walk=o.walk??0;a.phase=o.phase??0.6;a.idle=o.idle??1.2;a.air=o.glide?1:0;a.land=0;
}
function collect(g,c){
  g.collected={tinder:[false,false,false],chime:[false,false,false],buoy:[false,false,false],shard:[false,false,false],
    motes:g.collected.motes.map((_,i)=>i<c.motes),lore:Object.fromEntries(c.lore.map(k=>[k,true])),shrines:Object.fromEntries(c.shrines.map(k=>[k,true]))};
}
// 1. COVER: Glass Mere shore, Tide Beacon blazing, skiff at the dock, Wren waiting by Skybridge Cliffs
function shotCover(g){
  base(g);Object.assign(g.lit,{ember:true,root:true,tide:true});g.stage=3;
  g.quests.talked={maren:true,fennel:true,pike:true,wren:false};g.quests.bell=true;
  collect(g,{motes:11,lore:['mile','vow'],shrines:['hearth','wood','mere']});
  g.collected.tinder=[true,true,true];g.collected.chime=[true,true,true];g.collected.buoy=[true,true,true];g.collected.shard=[true,false,false];
  g.skiff.x=10026;g.skiff.riding=false;
  pose(g,10200,1,{vx:118,walk:1,phase:1.22,idle:0.3});frameCamera(g.camera,COVER_CAM_X);g.regionId='mere';
  g.trail=T('730 1210 1455 1860 2215 3100 3990 4700 5040 5920 6800 7305 7434 7600 7880 8320 8690 8984 9120 9270 9900 10056 10200');
  settle(g,0.8);g.nearest=nearestInteraction(g);toast1(g,'Đã thắp Tháp Triều (3/4)');
}
// 2. WHISPERWOOD: Aurel glides between the Hornbeam's boughs as her lantern rings a wind chime
function shotChime(g){
  base(g);Object.assign(g.lit,{ember:true,root:false,tide:false,gale:false,crown:false});g.stage=1;
  g.quests.talked={maren:true,fennel:true,pike:false,wren:false};
  collect(g,{motes:6,lore:['mile','vow'],shrines:['hearth','wood']});
  g.collected.tinder=[true,true,true];g.collected.chime=[true,true,false];g.skiff.x=7494;
  const c2=g.collectibles.chime[1];c2.swing=1;c2.swingDir=1;
  pose(g,5532,1,{y:290,grounded:false,glide:true,vx:236,vy:48});frameCamera(g.camera,4800);g.regionId='whisperwood';
  g.trail=T('730 1210 1455 1860 2215 2660 3300 3990 4110 4280 4700 4820 5040 5072 5330 5560');
  settle(g,0.7);g.ring(5620,246,'#ffe6a8',0.55);g.burst(5620,236,{color:'#ffe6a8',count:14,speed:130,life:0.9,size:2.4,up:20});
  settle(g,0.2);g.nearest=null;toast1(g,'Đã rung chuông gió (2/3)');
}
// 3. THE ATLAS: strip map, journal, pack and legend with the cursor resting on a lit wayfire
function shotAtlas(g){
  base(g);Object.assign(g.lit,{ember:true,root:true,tide:true,gale:false,crown:false});g.stage=3;
  g.quests.talked={maren:true,fennel:true,pike:true,wren:true};g.quests.bell=true;
  collect(g,{motes:11,lore:['mile','vow'],shrines:['hearth','wood','mere','cliff']});
  g.collected.tinder=[true,true,true];g.collected.chime=[true,true,true];g.collected.buoy=[true,true,true];g.collected.shard=[true,false,true];
  g.skiff.x=10030;pose(g,11640,1,{y:330,idle:0.5});g.time=742;frameCamera(g.camera,10820);g.regionId='skybridge';
  g.trail=T('730 1210 1455 1500 1860 2215 2660 3100 3600 3990 4110 4280 4700 5040 5072 5460 5000 5920 6060 6278 6330 6800 7250 7305 7434 7600 7880 8320 8690 8984 9120 9270 9500 9900 10056 10340 10572 10620 10690 11066 11200 11330 11470 11530 11640');
  g.atlasOpen=true;settle(g,0.5);
  const sh=atlasLayout(g).shrines.find(s=>s.key==='cliff');g.input.mouse.x=sh.sx;g.input.mouse.y=sh.sy;g.nearest=null;
}
// 4. ENDING: all five Waybeacons burn; dawn breaks behind the score card
function shotEnding(g){
  base(g);Object.assign(g.lit,{ember:true,root:true,tide:true,gale:true,crown:true});g.stage=5;
  g.quests.talked={maren:true,fennel:true,pike:true,wren:true};g.quests.bell=true;g.quests.orrery=true;
  collect(g,{motes:16,lore:['mile','vow','mirror'],shrines:['hearth','wood','mere','cliff']});
  g.collected.tinder=[true,true,true];g.collected.chime=[true,true,true];g.collected.buoy=[true,true,true];g.collected.shard=[true,true,true];
  g.time=872;g.skiff.x=10030;pose(g,13920,1,{vx:96,walk:1,phase:0.8,idle:0.4});frameCamera(g.camera,ENDING_VIEW_X);g.regionId='starfall';
  g.trail=T('730 1210 1455 1860 2215 2660 3100 3600 3990 4280 4700 5040 5072 5460 5920 6330 6800 7250 7434 7880 8320 8690 8984 9120 9270 9900 10056 10340 10572 10620 10690 11066 11330 11470 11530 11650 11978 12170 12245 12880 13250 13375 13780 14020 14300 13920');
  g.ending={active:true,t:4,cardShown:true,score:null,stars:3,newBest:true};g.save.best=1680;g.save.stars=2;g.save.bestTime=1010;g.screen='ending';
  settle(g,0.5);g.ending.score=computeScore(g);g.ending.stars=3;g.ending.newBest=true;
  for(let k=0;k<3;k++){g.confetti(16);settle(g,1.15);}
  g.endClock=g.clock-2.6;g.nearest=null;
}
function shotTitle(g){g.prepareTitle();g.input.mouse.x=-1;g.input.mouse.y=-1;settle(g,0.6);}
const SHOTS={cover:shotCover,chime:shotChime,atlas:shotAtlas,ending:shotEnding,title:shotTitle};
export function runShot(g,name){g.resetRun();(SHOTS[name]||SHOTS.cover)(g);g.shotName=name;}
