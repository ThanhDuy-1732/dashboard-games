// Quest logic: one thread per Waybeacon, HUD focus, journal totals, scoring and star rating.
import { BEACONS, SHRINES, WAYSTONES, FIRST_LAMP } from './world-data.js';
import { regionAt } from './terrain.js';
export const QUESTS=[
  {key:'ember',region:'hearthglen',giver:'maren',beacon:'ember',collect:'tinder',need:3,title:'Thắp Tháp Lửa',gather:'Nhặt cành mồi lửa',meet:'Tìm Maren ở sân làng Bếp Lửa',kindle:'Thắp Tháp Lửa trên đồi làng',done:'Tháp Lửa đã sáng trên làng Bếp Lửa.',ember:'Hòn Than Lửa'},
  {key:'root',region:'whisperwood',giver:'fennel',beacon:'root',collect:'chime',need:3,title:'Đánh thức Tháp Rễ',gather:'Rung chuông gió',meet:'Tìm cú rêu Fennel ở Rừng Thì Thầm',kindle:'Thắp Tháp Rễ ở bãi trống trong rừng',done:'Tháp Rễ đã sáng ở Rừng Thì Thầm.',ember:'Hòn Than Rễ'},
  {key:'tide',region:'mere',giver:'pike',beacon:'tide',collect:'buoy',need:3,title:'Đánh thức Tháp Triều',gather:'Chèo thuyền qua các phao đèn',special:'bell',specialDo:'Rung Chuông Triều trên đảo nhỏ',meet:'Tìm Pike lái đò ở bến Hồ Gương',kindle:'Thắp Tháp Triều ở bờ đông',done:'Tháp Triều đã sáng trên Hồ Gương.',ember:'Hòn Than Triều'},
  {key:'gale',region:'skybridge',giver:'wren',beacon:'gale',collect:'shard',need:3,title:'Đánh thức Tháp Gió',gather:'Bắt các mảnh sao trong gió',special:'orrery',specialDo:'Gắn mảnh sao vào Cỗ Máy Sao',meet:'Tìm Wren ở chân Vách Cầu Mây',kindle:'Thắp Tháp Gió trên đỉnh vách',done:'Tháp Gió đã sáng trên tầng mây.',ember:'Hòn Than Gió'}];
const CROWN={key:'crown',region:'starfall',giver:null,beacon:'crown',special:'crown',title:'Thắp Tháp Bình Minh',meet:'Thắp bốn tháp đèn rồi lên Đồi Sao Rơi',gather:'Thắp bốn tháp đèn rồi lên Đồi Sao Rơi',specialDo:'Thắp bốn tháp đèn rồi lên Đồi Sao Rơi',kindle:'Thắp Tháp Bình Minh trên Đồi Sao Rơi',done:'Bình minh đã trở lại Xứ Đèn.',ember:'Bình Minh'};
const BY=Object.fromEntries(QUESTS.map(q=>[q.key,q]));
const SPOTS={tinder:[[180,1210,2215],'Cành mồi lửa'],chime:[[5020,5620,4650],'Chuông gió'],buoy:[[7880,8320,8690],'Phao đèn'],shard:[[11330,12170,11985],'Mảnh sao']};
// Chimes hang above the boughs, out of reach from the ground, so walkers are sent to the ladder first.
const CANOPY={y:440,ladderX:5040,label:'Thang lên tán cây',gather:'Leo thang rồi rung chuông gió'};
const GIVERS={maren:['ember',866,'Maren'],fennel:['root',4280,'Fennel'],pike:['tide',7320,'Pike'],wren:['gale',10690,'Wren']};
export const createQuestState=()=>({talked:{maren:false,fennel:false,pike:false,wren:false},lamp:false,bell:false,orrery:false});
export const questDef=key=>key==='crown'?CROWN:BY[key];
export function litCount(g){let n=0;for(const q of QUESTS)if(g.lit[q.beacon])n++;return n;}
export function isAwake(g,def){
  if(g.collected[def.collect].filter(Boolean).length<def.need)return false;
  if(def.special==='bell')return g.quests.bell;
  if(def.special==='orrery')return g.quests.orrery;
  return true;
}
export function questInfo(g,key){
  if(key==='crown'){
    const n=litCount(g),lit=g.lit.crown;
    return{key,def:CROWN,phase:lit?'lit':n>=4?'kindle':'meet',count:n,need:4,title:CROWN.title,objective:lit?CROWN.done:n>=4?CROWN.kindle:`Thắp bốn tháp đèn (${n}/4) rồi lên Đồi Sao Rơi`,targetX:14300,targetLabel:'Tháp Bình Minh'};
  }
  const def=BY[key],b=BEACONS.find(x=>x.key===def.beacon),list=g.collected[def.collect],count=list.filter(Boolean).length;
  let phase,objective,targetX,targetLabel;
  if(g.lit[def.beacon]){phase='lit';objective=def.done;targetX=b.x;targetLabel=b.name;}
  else if(isAwake(g,def)){phase='kindle';objective=def.kindle;targetX=b.x;targetLabel=b.name;}
  else if(count>=def.need){
    if(def.special==='bell'){phase='awaken';objective=def.specialDo;targetX=9120;targetLabel='Chuông Triều';}
    else if(def.special==='orrery'){phase='awaken';objective=def.specialDo;targetX=12245;targetLabel='Cỗ Máy Sao';}
    else{phase='kindle';objective=def.kindle;targetX=b.x;targetLabel=b.name;}
  }else if(!g.quests.talked[def.giver]){
    const [,x,label]=GIVERS[def.giver];phase='meet';objective=def.meet;targetX=x;targetLabel=label;
    if(key==='ember'&&!g.quests.lamp){objective='Thắp ngọn đèn bên đường';targetX=FIRST_LAMP.x;targetLabel='Ngọn đèn bên đường';}
  }else{
    phase='gather';const [xs]=SPOTS[def.collect];let bi=null,bd=Infinity;
    xs.forEach((x,i)=>{if(list[i])return;const d=Math.abs(x-g.player.x);if(d<bd){bd=d;bi=i;}});
    objective=`${def.gather}  (${count}/${def.need})`;
    targetX=bi===null?b.x:xs[bi];targetLabel=bi===null?b.name:SPOTS[def.collect][1];
    if(def.collect==='chime'&&g.player.y>CANOPY.y){objective=`${CANOPY.gather}  (${count}/${def.need})`;targetX=CANOPY.ladderX;targetLabel=CANOPY.label;}
  }
  return{key,def,phase,count,need:def.need,title:def.title,objective,targetX,targetLabel,beacon:b};
}
export function activeQuest(g){
  const map={hearthglen:'ember',fields:'ember',whisperwood:'root',gorge:'root',mere:'tide',skybridge:'gale',starfall:'crown'};
  let key=map[regionAt(g.player.x).id];
  // The last hill has nothing to do until four towers burn, so point back at a missing one.
  if(key==='crown'?litCount(g)<4:g.lit[key]){
    const prio={kindle:4,awaken:3,gather:2,meet:1,lit:0};let best=null,bs=-1;
    for(const q of QUESTS){
      if(g.lit[q.beacon])continue;const info=questInfo(g,q.key);
      const sc=prio[info.phase]*100000-Math.abs(info.targetX-g.player.x)*0.05;
      if(sc>bs){bs=sc;best=q.key;}
    }
    key=best||'crown';
  }
  return questInfo(g,key);
}
export function totalStats(g){
  return{lit:litCount(g),crown:g.lit.crown,motes:g.collected.motes.filter(Boolean).length,motesMax:g.collected.motes.length,
    lore:Object.values(g.collected.lore).filter(Boolean).length,loreMax:WAYSTONES.length,
    shrines:Object.values(g.collected.shrines).filter(Boolean).length,shrineMax:SHRINES.length};
}
const STAR={two:12,three:16,time:1080};
export const STAR_RULE=`2 sao: ${STAR.two} đốm sáng  ·  3 sao: ${STAR.three} đốm sáng trong ${STAR.time/60} phút`;
export function starHint(sc){
  if(sc.stars>=3)return'Đủ ba sao. Xứ Đèn sẽ còn nhắc tên bạn!';
  if(sc.motes<STAR.two)return`Nhặt thêm ${STAR.two-sc.motes} đốm sáng để được 2 sao.`;
  const need=[];
  if(sc.motes<STAR.three)need.push(`nhặt thêm ${STAR.three-sc.motes} đốm sáng`);
  if(sc.time>STAR.time)need.push(`về đích trong ${STAR.time/60} phút`);
  return`Để được 3 sao: ${need.join(' và ')}.`;
}
export function computeScore(g){
  const s=totalStats(g),beaconPts=s.lit*200+(s.crown?200:0),motePts=s.motes*50,lorePts=s.lore*40;
  const timePts=s.crown?Math.max(0,Math.round((1200-g.time)*0.8)):0;
  let stars=0;
  if(s.crown){stars=1;if(s.motes>=STAR.two)stars++;if(s.motes>=STAR.three&&g.time<=STAR.time)stars++;}
  return{total:beaconPts+motePts+lorePts+timePts,beaconPts,motePts,lorePts,timePts,stars,time:g.time,...s};
}
export const progressStage=g=>litCount(g)+(g.lit.crown?1:0);
