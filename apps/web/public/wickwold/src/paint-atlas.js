import { FONT, BEACON_STYLE } from './config.js';
import { BEACONS, SHRINES, NPCS, REGIONS, COLLECTIBLES, LAKE, WAYSTONES } from './world-data.js';
import { groundAt } from './terrain.js';
import { questInfo, activeQuest, totalStats, litCount } from './quests.js';
import { roundRect, drawGlow, rgba, clamp, TAU, hash1, spacedText } from './util.js';
const P={x:46,y:30,w:1188,h:740},M={x:76,y:108,w:790,h:556},R={x:884,y:108,w:322,h:556},MX0=106,SW=730/15400,MB=464,WY=496;
const mapX=wx=>MX0+wx*SW,elev=wx=>MB-(560-Math.min(groundAt(wx),611))*0.72;
const SANS=FONT.sans,OLD=FONT.serif;
export function atlasLayout(){
  return{shrines:SHRINES.map(s=>({key:s.key,name:s.name,sx:mapX(s.x),sy:elev(s.x)-14})),beacons:BEACONS.map(b=>({key:b.key,name:b.name,sx:mapX(b.x),sy:elev(b.x)-24}))};
}
export function atlasShrineAt(g,x,y){
  let best=null,bd=19;
  for(const s of atlasLayout().shrines)if(g.collected.shrines[s.key]){const d=Math.hypot(x-s.sx,y-s.sy);if(d<bd){bd=d;best={...s,lit:true};}}
  return best;
}
function txt(ctx,s,x,y,font,c,al='left'){ctx.font=font;ctx.fillStyle=c;ctx.textAlign=al;ctx.textBaseline='alphabetic';ctx.fillText(s,x,y);}
export function statusText(g,key){
  if(key==='crown')return g.lit.crown?'Đã sáng ✓':litCount(g)>=4?'Sẵn sàng thắp':`Đang đợi ${litCount(g)}/4`;
  const i=questInfo(g,key);
  return i.phase==='lit'?'Đã sáng ✓':i.phase==='kindle'?'Sẵn sàng thắp':i.phase==='awaken'?`Tới ${i.targetLabel}`:i.phase==='gather'?`Đã có ${i.count}/${i.need}`:`Tìm ${i.targetLabel}`;
}
export function paintAtlas(ctx,g){
  const t=g.clock,p=g.player,lay=atlasLayout(),s=totalStats(g),info=activeQuest(g),hover=atlasShrineAt(g,g.input.mouse.x,g.input.mouse.y);
  ctx.save();ctx.fillStyle='rgba(4,6,18,0.8)';ctx.fillRect(0,0,1280,800);drawGlow(ctx,640,400,620,'#3a3f9a',0.14,false);
  const bg=ctx.createLinearGradient(0,P.y,0,P.y+P.h);bg.addColorStop(0,'#141a42');bg.addColorStop(0.5,'#0e1334');bg.addColorStop(1,'#0a0e28');
  roundRect(ctx,P.x,P.y,P.w,P.h,24);ctx.fillStyle=bg;ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.55)';ctx.lineWidth=2;ctx.stroke();
  roundRect(ctx,P.x+8,P.y+8,P.w-16,P.h-16,18);ctx.strokeStyle='rgba(255,214,150,0.16)';ctx.lineWidth=1;ctx.stroke();
  for(const[cx,cy]of[[P.x+22,P.y+22],[P.x+P.w-22,P.y+22],[P.x+22,P.y+P.h-22],[P.x+P.w-22,P.y+P.h-22]]){ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.PI/4);ctx.fillStyle='#ffd27a';ctx.fillRect(-4,-4,8,8);ctx.restore();}
  txt(ctx,'Bản đồ Xứ Đèn',86,82,`600 34px ${OLD}`,'#fff3dc');
  drawGlow(ctx,66,70,20,'#ffd27a',0.5,false);ctx.save();ctx.translate(66,70);ctx.rotate(Math.PI/4);ctx.strokeStyle='#ffd27a';ctx.lineWidth=2;ctx.strokeRect(-6,-6,12,12);ctx.restore();
  ctx.font=`700 13.5px ${SANS}`;ctx.fillStyle='#ffd27a';spacedText(ctx,'NGƯỜI THẮP ĐÈN  ·  HOÀNG HÔN DÀI',1206,70,1.6,'right');
  txt(ctx,'Mọi con đường bạn đi đều được ghi lại ở đây.',1206,90,`500 13.5px ${SANS}`,'rgba(220,216,240,0.72)','right');
  ctx.strokeStyle='rgba(255,214,150,0.35)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(84,98);ctx.lineTo(1196,98);ctx.stroke();
  // map
  ctx.save();roundRect(ctx,M.x,M.y,M.w,M.h,14);ctx.clip();
  const mg=ctx.createLinearGradient(0,M.y,0,M.y+M.h);mg.addColorStop(0,'#131b4c');mg.addColorStop(0.6,'#101844');mg.addColorStop(1,'#0c1234');ctx.fillStyle=mg;ctx.fillRect(M.x,M.y,M.w,M.h);
  ctx.fillStyle='rgba(255,214,150,0.9)';ctx.font=`700 13.5px ${SANS}`;spacedText(ctx,'CON ĐƯỜNG THẮP ĐÈN',M.x+26,M.y+30,1.8,'left');
  txt(ctx,'Từ làng Bếp Lửa phía tây đến Đồi Sao Rơi phía đông, băng qua Hồ Gương',M.x+26,M.y+48,`500 13.5px ${SANS}`,'rgba(224,220,244,0.7)');
  ctx.strokeStyle='rgba(255,214,150,0.22)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(M.x+26,M.y+58);ctx.lineTo(M.x+M.w-26,M.y+58);ctx.stroke();
  for(let gx=M.x+48;gx<M.x+M.w;gx+=60){ctx.fillStyle='rgba(170,190,255,0.06)';ctx.fillRect(gx,M.y,1,M.h);}
  for(let i=0;i<26;i++){ctx.fillStyle=`rgba(210,224,255,${0.12+0.25*hash1(i*3+5)})`;ctx.beginPath();ctx.arc(M.x+14+hash1(i*7.3+1)*(M.w-28),M.y+12+hash1(i*11.1+2)*360,0.7+hash1(i)*1.1,0,TAU);ctx.fill();}
  REGIONS.forEach((rg,i)=>{
    const x0=mapX(rg.x0),x1=mapX(rg.x1);
    ctx.fillStyle=i%2?'rgba(255,255,255,0.022)':'rgba(120,140,255,0.03)';ctx.fillRect(x0,M.y,x1-x0,M.h);
    ctx.strokeStyle='rgba(255,214,150,0.1)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x0,M.y+14);ctx.lineTo(x0,M.y+M.h-14);ctx.stroke();
    txt(ctx,{fields:'ĐỒNG ĐÈN',gorge:'HẺM'}[rg.id]||rg.name.toUpperCase(),(x0+x1)/2,M.y+M.h-(i%2?48:26),`700 13.5px ${SANS}`,rgba(rg.tint,0.88),'center');
  });
  const pts=[];for(let wx=0;wx<=15400;wx+=40){let sum=0;for(let k=-3;k<=3;k++)sum+=elev(clamp(wx+k*55,0,15400));pts.push([mapX(wx),sum/7]);}
  ctx.beginPath();ctx.moveTo(MX0,520);for(const[x,y]of pts)ctx.lineTo(x,y);ctx.lineTo(MX0+SW*15400,520);ctx.closePath();
  const lg=ctx.createLinearGradient(0,280,0,520);lg.addColorStop(0,'#2b6f6c');lg.addColorStop(0.45,'#1d4a5e');lg.addColorStop(1,'#132a4a');ctx.fillStyle=lg;ctx.fill();
  ctx.save();ctx.clip();ctx.strokeStyle='rgba(160,240,200,0.1)';ctx.lineWidth=1.4;
  for(let k=1;k<=3;k++){ctx.beginPath();pts.forEach(([x,y],i)=>{const yy=y+k*13+Math.sin(x*0.05+k)*4;ctx[i?'lineTo':'moveTo'](x,yy);});ctx.stroke();}
  ctx.restore();
  const lx0=mapX(LAKE.x0),lx1=mapX(LAKE.x1);
  ctx.fillStyle='rgba(64,136,224,0.85)';ctx.fillRect(lx0,WY,lx1-lx0,28);
  const wg=ctx.createLinearGradient(0,WY,0,524);wg.addColorStop(0,'rgba(160,220,255,0.65)');wg.addColorStop(0.3,'rgba(70,150,235,0.25)');wg.addColorStop(1,'rgba(20,50,110,0.4)');ctx.fillStyle=wg;ctx.fillRect(lx0,WY,lx1-lx0,28);
  ctx.fillStyle='rgba(210,240,255,0.85)';ctx.fillRect(lx0,WY-1,lx1-lx0,1.8);
  ctx.fillStyle='#245a66';ctx.beginPath();ctx.ellipse((mapX(8972)+mapX(9285))/2,WY+1,(mapX(9285)-mapX(8972))/2+2,4,0,0,TAU);ctx.fill();
  const gx0=mapX(6350),gx1=mapX(7250),gg=ctx.createLinearGradient(0,440,0,520);gg.addColorStop(0,'rgba(150,160,235,0)');gg.addColorStop(1,'rgba(170,180,245,0.55)');ctx.fillStyle=gg;ctx.fillRect(gx0,452,gx1-gx0,68);
  const bY=wx=>elev(558)+10-Math.sin((wx-6330)/940*Math.PI)*6;
  ctx.strokeStyle='#f0bd80';ctx.lineWidth=2.4;ctx.beginPath();for(let wx=6330;wx<=7270;wx+=70){const x=mapX(wx),y=bY(wx);ctx[wx===6330?'moveTo':'lineTo'](x,y);}ctx.stroke();
  ctx.fillStyle='#ffe0a0';for(let k=0;k<6;k++)ctx.fillRect(mapX(6470+k*140)-1,bY(6470+k*140)+1,2,3);
  ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle='#9ff0c4';ctx.lineWidth=2.2;ctx.lineJoin='round';ctx.shadowColor='rgba(140,240,200,0.55)';ctx.shadowBlur=6;ctx.stroke();ctx.shadowBlur=0;
  {const x=mapX(5112),y=elev(5112);ctx.fillStyle='#1c5a55';ctx.beginPath();ctx.ellipse(x,y-30,26,16,0,0,TAU);ctx.fill();ctx.fillStyle='#4a3540';ctx.fillRect(x-4,y-22,8,22);drawGlow(ctx,x,y-12,9,'#ffcf7a',0.7,false);}
  {const x=mapX(12335),y=elev(12335);ctx.fillStyle='#d9d4f0';ctx.beginPath();ctx.arc(x,y-9,8,Math.PI,0);ctx.fill();ctx.fillStyle='#5c5680';ctx.fillRect(x-7,y-9,14,9);drawGlow(ctx,x+10,y-16,8,'#bfeaff',0.8,false);}
  {const x=mapX(14660),y=elev(14660);ctx.fillStyle='#4a4670';ctx.beginPath();ctx.moveTo(x-30,y+4);ctx.lineTo(x-12,y-24);ctx.lineTo(x+2,y-6);ctx.lineTo(x+16,y-30);ctx.lineTo(x+34,y+4);ctx.closePath();ctx.fill();}
  const tr=g.trail||[];
  if(tr.length>1){ctx.strokeStyle='rgba(255,220,150,0.55)';ctx.lineWidth=2.2;ctx.setLineDash([3,5]);ctx.lineCap='round';ctx.beginPath();tr.forEach((wx,i)=>{const x=mapX(wx),y=elev(wx)-3;ctx[i?'lineTo':'moveTo'](x,y);});ctx.stroke();ctx.setLineDash([]);}
  const c=g.collected;
  const glim=(wx,wy,col,on)=>{if(!on)return;const x=mapX(wx),y=wy===null?elev(wx)-12:clamp(elev(wx)-(560-wy)*0.72,M.y+40,500);drawGlow(ctx,x,y,8,col,0.7,false);ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,2.2,0,TAU);ctx.fill();};
  c.tinder.forEach((d,i)=>glim(COLLECTIBLES.tinder[i].x,null,'#ffb347',!d));
  c.chime.forEach((d,i)=>glim(COLLECTIBLES.chime[i].x,COLLECTIBLES.chime[i].y,'#ffe6a8',!d));
  c.buoy.forEach((d,i)=>glim(COLLECTIBLES.buoy[i].x,610,'#8fd8ff',!d));
  c.shard.forEach((d,i)=>glim(COLLECTIBLES.shard[i].x,COLLECTIBLES.shard[i].y,'#d8c4ff',!d));
  c.motes.forEach((d,i)=>{if(!d)return;const[wx,wy]=COLLECTIBLES.motes[i];ctx.fillStyle='rgba(255,236,170,0.85)';ctx.beginPath();ctx.arc(mapX(wx),clamp(elev(wx)-(560-wy)*0.72,M.y+30,500),1.5,0,TAU);ctx.fill();});
  WAYSTONES.forEach(w=>{ctx.fillStyle=c.lore[w.key]?'rgba(127,224,200,0.85)':'rgba(200,196,230,0.7)';ctx.fillRect(mapX(w.x)-2.4,elev(w.x)-12,4.8,6);});
  for(const n of NPCS){
    const x=mapX(n.x),y=elev(n.x)-9,wants=questInfo(g,{maren:'ember',fennel:'root',pike:'tide',wren:'gale'}[n.key]).phase==='meet';
    ctx.fillStyle=wants?'#ffd27a':'#e8dcc0';ctx.beginPath();ctx.arc(x,y,3,0,TAU);ctx.fill();
    if(wants){drawGlow(ctx,x,y,10+3*Math.sin(t*4),'#ffd27a',0.8,false);ctx.strokeStyle='rgba(255,224,150,0.8)';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x,y,6,0,TAU);ctx.stroke();}
  }
  if(g.screen==='play'&&!g.ending.active){
    const ox=mapX(info.targetX),oy=clamp(elev(info.targetX)-26,M.y+30,470),px=mapX(p.x),py=elev(p.x)-12;
    ctx.strokeStyle='rgba(255,214,130,0.5)';ctx.lineWidth=1.6;ctx.setLineDash([2,5]);ctx.beginPath();ctx.moveTo(px,py);ctx.quadraticCurveTo((px+ox)/2,Math.min(py,oy)-46,ox,oy);ctx.stroke();ctx.setLineDash([]);
  }
  for(const b of lay.beacons){
    const st=g.lit[b.key]?'lit':b.key==='crown'?(litCount(g)>=4?'awake':'dormant'):questInfo(g,b.key).phase==='kindle'?'awake':'dormant',col=BEACON_STYLE[b.key];
    if(b.key==='crown'){
      ctx.save();ctx.translate(b.sx,b.sy-2);ctx.fillStyle=st==='dormant'?'#5a5884':'#ffd98a';ctx.beginPath();ctx.moveTo(-9,8);ctx.lineTo(-9,-3);ctx.lineTo(-4.5,2);ctx.lineTo(0,-8);ctx.lineTo(4.5,2);ctx.lineTo(9,-3);ctx.lineTo(9,8);ctx.closePath();ctx.fill();
      if(st!=='dormant')drawGlow(ctx,0,0,22,'#ffd98a',0.85,false);ctx.restore();
    }else{
      ctx.save();ctx.translate(b.sx,b.sy+8);ctx.fillStyle=st==='dormant'?'#55547e':'#8a84b4';ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-4,-13);ctx.lineTo(4,-13);ctx.lineTo(6,0);ctx.closePath();ctx.fill();
      ctx.fillStyle=st==='lit'?'#fff3d0':st==='awake'?'#ffd27a':'#2f3360';ctx.fillRect(-3.6,-21,7.2,8);ctx.fillStyle=st==='dormant'?'#43426e':'#d9b46a';ctx.beginPath();ctx.moveTo(-7,-21);ctx.lineTo(0,-29);ctx.lineTo(7,-21);ctx.closePath();ctx.fill();
      if(st!=='dormant')drawGlow(ctx,0,-18,st==='lit'?24:16,st==='lit'?col.glow:col.main,st==='lit'?0.9:0.5+0.3*Math.sin(t*3),false);ctx.restore();
    }
    txt(ctx,BEACONS.find(x=>x.key===b.key).short,b.sx,b.sy-26,`700 13.5px ${SANS}`,st==='lit'?'#ffe6ad':'rgba(240,236,224,0.88)','center');
  }
  for(const sh of lay.shrines){
    const on=!!g.collected.shrines[sh.key],hov=on&&hover&&hover.key===sh.key;
    if(on){
      drawGlow(ctx,sh.sx,sh.sy,hov?24:15,'#ffd98a',0.85,false);ctx.fillStyle='#fff3d0';ctx.save();ctx.translate(sh.sx,sh.sy);ctx.rotate(Math.PI/4);ctx.fillRect(-4.2,-4.2,8.4,8.4);ctx.restore();
      ctx.strokeStyle=`rgba(255,220,150,${hov?0.95:0.5+0.25*Math.sin(t*3+sh.sx)})`;ctx.lineWidth=hov?2.2:1.4;ctx.beginPath();ctx.arc(sh.sx,sh.sy,hov?13:9.5,0,TAU);ctx.stroke();
    }else{ctx.strokeStyle='rgba(190,190,225,0.55)';ctx.lineWidth=1.4;ctx.save();ctx.translate(sh.sx,sh.sy);ctx.rotate(Math.PI/4);ctx.strokeRect(-3.4,-3.4,6.8,6.8);ctx.restore();}
  }
  {
    const px=mapX(p.x),py=elev(p.x)-12;
    drawGlow(ctx,px,py,22,'#ffe6a8',0.8,false);ctx.strokeStyle='rgba(255,236,190,0.85)';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(px,py,9+3*Math.sin(t*3),0,TAU);ctx.stroke();
    ctx.fillStyle='#fff6dc';ctx.strokeStyle='#2a2030';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(px,py,6.4,0,TAU);ctx.fill();ctx.stroke();ctx.fillStyle='#b2302f';ctx.beginPath();ctx.arc(px,py,2.8,0,TAU);ctx.fill();
    txt(ctx,'Aurel',px,py-16,`700 13.5px ${SANS}`,'#fff3d8','center');
  }
  {
    const cx=M.x+M.w-46,cy=M.y+48;ctx.save();ctx.translate(cx,cy);
    ctx.strokeStyle='rgba(255,214,150,0.55)';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,22,0,TAU);ctx.stroke();
    ctx.fillStyle='rgba(255,214,150,0.9)';ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(4,-4);ctx.lineTo(0,19);ctx.lineTo(-4,-4);ctx.closePath();ctx.fill();
    txt(ctx,'B',0,-27,`700 13.5px ${SANS}`,'#ffe6b0','center');ctx.restore();
  }
  if(hover){
    const label=`${hover.name}: bấm để đi`,tw=230,tx=clamp(hover.sx-tw/2,M.x+8,M.x+M.w-tw-8),ty=hover.sy-44;
    roundRect(ctx,tx,ty,tw,26,13);ctx.fillStyle='rgba(10,12,32,0.95)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.7)';ctx.lineWidth=1.2;ctx.stroke();
    txt(ctx,label,tx+tw/2,ty+17,`600 13.5px ${SANS}`,'#ffe9b8','center');
  }
  ctx.restore();
  // right column
  roundRect(ctx,R.x,R.y,R.w,R.h,16);ctx.fillStyle='rgba(9,13,36,0.72)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.28)';ctx.lineWidth=1.2;ctx.stroke();
  const rx=R.x+22,rw=R.w-44,head=(label,y)=>{ctx.font=`700 13.5px ${SANS}`;ctx.fillStyle='#ffd27a';spacedText(ctx,label,rx,y,1.8,'left');ctx.fillStyle='rgba(255,214,150,0.25)';ctx.fillRect(rx,y+8,rw,1);};
  head('NHẬT KÝ',R.y+32);
  txt(ctx,'Hoàng Hôn Dài',rx,R.y+66,`600 21px ${OLD}`,'#fff3dc');
  txt(ctx,'Thắp năm tháp đèn để gọi bình minh về.',rx,R.y+84,`500 13.5px ${SANS}`,'rgba(218,214,236,0.78)');
  BEACONS.forEach((b,i)=>{
    const rowY=R.y+102+i*34,active=info.key===b.key&&!g.lit[b.key],st=b.key==='crown'?(g.lit.crown?'lit':litCount(g)>=4?'awake':'dormant'):g.lit[b.key]?'lit':questInfo(g,b.key).phase==='kindle'?'awake':'dormant',col=BEACON_STYLE[b.key];
    if(active){roundRect(ctx,rx-8,rowY-4,rw+16,32,9);ctx.fillStyle='rgba(255,214,150,0.1)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.3)';ctx.lineWidth=1;ctx.stroke();}
    if(b.key==='crown'){ctx.save();ctx.translate(rx+4,rowY+14);ctx.strokeStyle=rgba(col.main,st==='dormant'?0.6:1);ctx.lineWidth=1.5;ctx.fillStyle='#ffd98a';ctx.beginPath();ctx.moveTo(-7,5);ctx.lineTo(-7,-3);ctx.lineTo(-3.5,1);ctx.lineTo(0,-6);ctx.lineTo(3.5,1);ctx.lineTo(7,-3);ctx.lineTo(7,5);ctx.closePath();if(st!=='dormant')ctx.fill();ctx.stroke();ctx.restore();}
    else{ctx.save();ctx.translate(rx+4,rowY+14);ctx.scale(1.05,1.05);ctx.beginPath();ctx.moveTo(0,-10);ctx.bezierCurveTo(5.5,-4.5,7.5,-1,5,3.5);ctx.quadraticCurveTo(0,8,-5,3.5);ctx.bezierCurveTo(-7.5,-1,-3,-4,0,-10);ctx.closePath();if(st==='lit'){ctx.fillStyle=col.main;ctx.fill();ctx.strokeStyle=rgba('#fff6d8',0.8);ctx.lineWidth=1.1;ctx.stroke();}else{ctx.strokeStyle=rgba(col.main,0.55+0.35*Math.sin(t*3+i));ctx.lineWidth=1.6;ctx.stroke();}ctx.restore();}
    txt(ctx,b.name,rx+22,rowY+19,`600 15.5px ${OLD}`,st==='lit'?'#ffe6ad':'#f4eedf');
    txt(ctx,statusText(g,b.key),rx+rw,rowY+19,`600 13.5px ${SANS}`,st==='lit'?'#a8f0c8':st==='awake'?'#ffd27a':'rgba(200,198,224,0.72)','right');
  });
  const py=R.y+282;head('HÀNH TRANG',py);
  ['ember','root','tide','gale'].forEach((k,i)=>{
    const ex=rx+22+i*68,ey=py+34,on=g.lit[k];
    drawGlow(ctx,ex,ey,on?18:8,BEACON_STYLE[k].glow,on?0.8:0,false);
    ctx.fillStyle=on?BEACON_STYLE[k].main:'rgba(20,24,56,0.9)';ctx.beginPath();ctx.arc(ex,ey,9.5,0,TAU);ctx.fill();ctx.strokeStyle=rgba(BEACON_STYLE[k].glow,on?0.95:0.4);ctx.lineWidth=1.6;ctx.stroke();
    txt(ctx,BEACONS[i].short,ex,ey+24,`600 13.5px ${SANS}`,on?'#ffe6ad':'rgba(200,198,224,0.6)','center');
  });
  txt(ctx,`Đốm sáng ${s.motes}/${s.motesMax} · Bia đá ${s.lore}/${s.loreMax} · Lửa trạm ${s.shrines}/${s.shrineMax}`,rx,py+82,`600 13.5px ${SANS}`,'#e6dfd0');
  txt(ctx,'Áo choàng diều  ·  Gậy đèn  ·  Thuyền sậy',rx,py+102,`500 13.5px ${SANS}`,'rgba(210,206,232,0.75)');
  const ly=R.y+412;head('CHÚ GIẢI  ·  ĐI NHANH',ly);
  txt(ctx,'Bấm vào lửa trạm đã nhóm để đi tới đó.',rx,ly+28,`500 13.5px ${SANS}`,'rgba(226,222,240,0.85)');
  [['Tháp đèn đã sáng','#fff3d0'],['Lửa trạm','#ffd27a'],['Bia đá','#c8c4e6'],['Vật cần tìm','#ffb347'],['Đốm sáng','#ffe28a']].forEach(([name,col],i)=>{
    const lx=rx+8+(i%2)*152,yy=ly+60+Math.floor(i/2)*26;
    drawGlow(ctx,lx,yy-1,7,col,0.6,false);ctx.fillStyle=col;ctx.beginPath();ctx.arc(lx,yy-1,2.6,0,TAU);ctx.fill();
    txt(ctx,name,lx+12,yy+3,`500 13.5px ${SANS}`,'rgba(226,222,240,0.85)');
  });
    txt(ctx,'[M] Đóng bản đồ',P.x+P.w-40,P.y+P.h-18,`600 13.5px ${SANS}`,'#ffd27a','right');
  ctx.restore();
}
