// Everything Aurel can press E on, and what kindling a beacon does to the world.
import { BEACONS, SHRINES, NPCS, SIGNPOSTS, WAYSTONES, FIRST_LAMP } from './world-data.js';
import { BEACON_STYLE, WORLD } from './config.js';
import { groundAt, npcY } from './terrain.js';
import { questDef, questInfo, isAwake, litCount } from './quests.js';
import { openNpcDialogue, openFlavor } from './dialogue.js';
import { ladderOption, startClimb, placePlayer } from './player.js';
import { canBoard, leaveSkiff, boardSkiff } from './skiff.js';
import { dockFor } from './collectibles.js';
export function beaconStatus(g,key){
  if(g.lit[key])return'lit';
  if(key==='crown')return litCount(g)>=4?'awake':'dormant';
  return isAwake(g,questDef(key))?'awake':'dormant';
}
export function kindleBeacon(g,key){
  if(g.lit[key])return;
  const def=questDef(key),b=BEACONS.find(x=>x.key===key),st=BEACON_STYLE[key],gy=groundAt(b.x);
  g.lit[key]=true;
  g.flash(0.85,st.glow);g.ring(b.x,gy-150,st.glow,2.2);
  g.burst(b.x,gy-150,{color:st.main,count:46,speed:260,life:1.6,size:4,up:90});
  g.burst(b.x,gy-140,{color:'#fff6d8',count:24,speed:150,life:1.9,size:3,up:120});
  g.shake(10,0.55);
  if(key==='crown'){
    g.sfx('dawn');g.toast('Tháp Bình Minh rực sáng. Bình minh trở lại Xứ Đèn!','gold',4);
    placePlayer(g,13920,groundAt(13920),{dir:1,invuln:0});
    g.ending.active=true;g.ending.t=0;g.ending.cardT=0;
  }else{
    g.sfx('kindle');
    const n=litCount(g);
    g.toast(`Đã thắp ${b.name} (${n}/4)`,'gold',3);
    g.banner(`${b.name} đã sáng`,`Bạn mang theo ${def.ember}`);
    if(n>=4)g.delayedToast('Bốn tháp đèn đã sáng. Tháp Bình Minh thức dậy trên Đồi Sao Rơi.','gold',2.2,3.8);
  }
}
function lightShrine(g,s){
  g.collected.shrines[s.key]=true;g.sfx('shrine');
  g.ring(s.x,groundAt(s.x)-46,'#ffd98a',1.2);
  g.burst(s.x,groundAt(s.x)-46,{color:'#ffd98a',count:18,speed:110,life:0.9,size:2.6,up:40});
  g.toast(`Đã nhóm ${s.name}. Mở Bản đồ để đi nhanh tới đây.`,'gold',3);
}
function lightFirstLamp(g){
  const x=FIRST_LAMP.x,y=groundAt(x)-74;
  g.quests.lamp=true;g.toasts.length=0;g.sfx('shrine');g.flash(0.3,'#ffd98a');g.ring(x,y,'#ffd98a',1.4);
  g.burst(x,y,{color:'#ffd98a',count:26,speed:130,life:1.1,size:3,up:60});
  g.toast('Cả làng sáng đèn rồi! Maren đang chờ bạn.','gold',3.2);
}
function ringBell(g){
  g.quests.bell=true;g.sfx('bell');g.ring(9120,groundAt(9120)-62,'#9fe0ff',2.4);
  g.burst(9120,groundAt(9120)-62,{color:'#9fe0ff',count:30,speed:170,life:1.4,size:3.4,up:40});
  g.shake(6,0.4);g.banner('Chuông Triều ngân vang','Tháp Triều thức dậy ở bờ đông');
}
function setOrrery(g){
  g.quests.orrery=true;g.sfx('star');g.sfx('kindle');
  g.ring(12245,264,'#d8c4ff',2);g.burst(12245,264,{color:'#d8c4ff',count:34,speed:190,life:1.5,size:3.2,up:70});
  g.flash(0.4,'#d8c4ff');g.banner('Cỗ Máy Sao chuyển động','Tháp Gió thức dậy trên đỉnh vách');
}
export function interactOptions(g){
  const p=g.player,out=[],px=p.x,py=p.y-39;
  if(p.mode==='skiff'){const d=dockFor(g.skiff.x);if(d)out.push({label:`Lên bờ ở ${d.label}`,d:0,run:()=>leaveSkiff(g)});return out;}
  if(p.mode!=='foot'||!p.grounded)return out;
  const add=(x,y,range,label,run,prio=0)=>{const d=Math.hypot(px-x,py-y);if(d<=range)out.push({label,run,d:d-prio*20});};
  for(const n of NPCS){
    const gy=groundAt(n.x),ay=p.y<gy-110?npcY(n)-26:gy-40;
    add(n.x,ay,86,`Nói chuyện với ${n.name}`,()=>openNpcDialogue(g,n),g.quests.talked[n.key]?1:2.4);
  }
  for(const b of BEACONS){
    const gy=groundAt(b.x),st=beaconStatus(g,b.key);if(st==='lit')continue;
    if(b.key==='crown')add(b.x,gy-48,104,st==='awake'?'Thắp Tháp Bình Minh':'Xem Tháp Bình Minh',()=>{
      if(st==='awake')kindleBeacon(g,'crown');else{g.sfx('talk');g.toast('Tháp Bình Minh còn ngủ. Hãy thắp đủ bốn tháp đèn trước.','gold',3);}
    },1);
    else if(st==='awake')add(b.x,gy-48,100,`Thắp ${b.name}`,()=>kindleBeacon(g,b.key),1);
    else add(b.x,gy-48,100,`Xem ${b.name}`,()=>{g.sfx('talk');g.toast(`${b.name} còn ngủ. ${questInfo(g,b.key).objective}.`,'muted',3);},1);
  }
  if(!g.quests.lamp)add(FIRST_LAMP.x,groundAt(FIRST_LAMP.x)-44,75,'Thắp ngọn đèn',()=>lightFirstLamp(g),4);
  for(const s of SHRINES)if(!g.collected.shrines[s.key])add(s.x,groundAt(s.x)-44,78,`Nhóm ${s.name}`,()=>lightShrine(g,s),0.8);
  for(const w of WAYSTONES)add(w.x,groundAt(w.x)-46,82,'Đọc bia đá',()=>openFlavor(g,'stone',w.title,w.lines,w.key),0.5);
  for(const sp of SIGNPOSTS)add(sp.x,groundAt(sp.x)-46,82,'Đọc biển chỉ đường',()=>openFlavor(g,'sign',sp.title,sp.lines),0.5);
  const nb=g.collected.buoy.filter(Boolean).length;
  add(9120,groundAt(9120)-58,92,g.quests.bell?'Chạm Chuông Triều':nb>=3?'Rung Chuông Triều':'Xem Chuông Triều',()=>{
    if(g.quests.bell){g.sfx('bell');g.toast('Chuông Triều ngân khe khẽ.','muted',2);}
    else if(nb>=3)ringBell(g);else{g.sfx('talk');g.toast('Chuông Triều im lặng. Hãy thắp ba phao đèn trước.','muted',3);}
  },1);
  const ns=g.collected.shard.filter(Boolean).length;
  add(12245,268,96,g.quests.orrery?'Ngắm Cỗ Máy Sao':ns>=3?'Gắn mảnh sao vào Cỗ Máy Sao':'Xem Cỗ Máy Sao',()=>{
    if(g.quests.orrery){g.sfx('talk');g.toast('Cỗ Máy Sao quay đều, hát về những vì sao.','muted',2);}
    else if(ns>=3)setOrrery(g);else{g.sfx('talk');g.toast(`Cỗ Máy Sao cần ba mảnh sao (${ns}/3).`,'muted',3);}
  },1);
  if(canBoard(g))add(g.skiff.x,WORLD.waterY-20,110,'Lên thuyền sậy',()=>boardSkiff(g),2);
  const lad=ladderOption(g);
  if(lad)add(lad.ladder.x,lad.dir==='up'?lad.yBottom-20:lad.ladder.yTop-20,70,lad.dir==='up'?'Leo thang lên':'Leo thang xuống',()=>startClimb(g,p,lad.ladder,lad.dir,lad.yBottom),1.5);
  out.sort((a,b)=>a.d-b.d);return out;
}
export function nearestInteraction(g){const o=interactOptions(g);return o.length?o[0]:null;}
