import { HUD, FONT, VIEW, WORLD, STAGE_NAMES, BEACON_STYLE } from './config.js';
import { BEACONS, SHRINES } from './world-data.js';
import { groundAt, regionAt, bridgeY } from './terrain.js';
import { activeQuest, totalStats, litCount } from './quests.js';
import { roundRect, drawGlow, rgba, clamp, clamp01, TAU, spacedText } from './util.js';
function txt(ctx,s,x,y,font,color,align='left'){ctx.font=font;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(s,x,y);}
function icon(ctx,x,y,s,color,lit,p=1,crown=false){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.beginPath();
  if(crown){ctx.moveTo(-7,5);ctx.lineTo(-7,-2);ctx.lineTo(-3.5,1);ctx.lineTo(0,-6);ctx.lineTo(3.5,1);ctx.lineTo(7,-2);ctx.lineTo(7,5);ctx.closePath();}
  else{ctx.moveTo(0,-11);ctx.bezierCurveTo(6,-5,8,-1,5.5,4);ctx.quadraticCurveTo(0,9,-5.5,4);ctx.bezierCurveTo(-8,-1,-3,-4,0,-11);ctx.closePath();}
  if(lit){ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='rgba(255,246,220,0.8)';ctx.lineWidth=1.1;ctx.stroke();if(!crown){ctx.fillStyle='rgba(255,250,230,0.85)';ctx.beginPath();ctx.ellipse(0,1.5,1.8,3,0,0,TAU);ctx.fill();}}
  else{ctx.strokeStyle=rgba(color,0.55+0.3*p);ctx.lineWidth=1.6;ctx.stroke();}
  ctx.restore();
}
export function drawMinimap(ctx,g,cx,cy,r){
  const p=g.player,sk=g.skiff,t=g.clock,fx=p.mode==='skiff'?sk.x:p.x,ly0=p.mode==='skiff'?610:p.y,fy=clamp(ly0-70,360,590),span=560,k=r/span;
  const mx=wx=>cx+(wx-fx)*k,my=wy=>cy+(wy-fy)*k*1.3,lake=wx=>wx>7404&&wx<10082&&groundAt(wx)>606;
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.clip();
  const bg=ctx.createLinearGradient(0,cy-r,0,cy+r);bg.addColorStop(0,'#131a40');bg.addColorStop(0.6,'#1c2656');bg.addColorStop(1,'#141c44');ctx.fillStyle=bg;ctx.fillRect(cx-r,cy-r,r*2,r*2);
  const wx0=fx-span*1.15,wx1=fx+span*1.15;
  ctx.beginPath();let st=false;
  for(let wx=wx0;wx<=wx1;wx+=22){const gy=lake(wx)?611:Math.min(groundAt(wx),690),sx=mx(wx),sy=my(gy);ctx[st?'lineTo':'moveTo'](sx,sy);st=true;}
  ctx.lineTo(mx(wx1),cy+r+2);ctx.lineTo(mx(wx0),cy+r+2);ctx.closePath();
  const tg=ctx.createLinearGradient(0,cy-r,0,cy+r);tg.addColorStop(0,'rgba(56,128,112,0.9)');tg.addColorStop(1,'rgba(20,52,66,0.95)');ctx.fillStyle=tg;ctx.fill();
  const lx0=Math.max(wx0,7404),lx1=Math.min(wx1,10082);
  if(lx1>lx0){
    const wt=my(610),wg=ctx.createLinearGradient(0,wt,0,wt+62);wg.addColorStop(0,'rgba(120,196,255,0.92)');wg.addColorStop(0.35,'rgba(62,132,224,0.9)');wg.addColorStop(1,'rgba(22,54,120,0.92)');
    ctx.fillStyle=wg;ctx.fillRect(mx(lx0),wt,mx(lx1)-mx(lx0),r*2);ctx.fillStyle='rgba(210,238,255,0.9)';ctx.fillRect(mx(lx0),wt-1,mx(lx1)-mx(lx0),1.6);
  }
  ctx.beginPath();st=false;
  for(let wx=wx0;wx<=wx1;wx+=22){if(lake(wx)){st=false;continue;}const sx=mx(wx),sy=my(groundAt(wx));ctx[st?'lineTo':'moveTo'](sx,sy);st=true;}
  ctx.strokeStyle='#9ff0c4';ctx.lineWidth=2.2;ctx.lineJoin='round';ctx.stroke();
  if(fx>5500&&fx<8100){ctx.strokeStyle='#f0bd80';ctx.lineWidth=2.4;ctx.beginPath();for(let wx=6330;wx<=7270;wx+=90){const sx=mx(wx),sy=my(bridgeY(wx));ctx[wx===6330?'moveTo':'lineTo'](sx,sy);}ctx.stroke();}
  for(const s of SHRINES)if(Math.abs(s.x-fx)<=span){const on=!!g.collected.shrines[s.key],sy=my(groundAt(s.x)-20);if(on)drawGlow(ctx,mx(s.x),sy,10,'#ffd98a',0.85);ctx.fillStyle=on?'#ffe6a8':'rgba(200,200,230,0.45)';ctx.beginPath();ctx.arc(mx(s.x),sy,on?3:1.8,0,TAU);ctx.fill();}
  for(const b of BEACONS){
    if(Math.abs(b.x-fx)>span*1.08)continue;const bx=mx(b.x),by=my(groundAt(b.x)-44),on=g.lit[b.key],col=BEACON_STYLE[b.key].main;
    drawGlow(ctx,bx,by,on?15:7,on?'#ffd98a':col,on?0.95:0.5);ctx.fillStyle=on?'#ffe6a8':'rgba(26,32,74,0.92)';ctx.strokeStyle=on?'#fff6d8':rgba(col,0.9);ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(bx,by-4.5);ctx.lineTo(bx+4.5,by);ctx.lineTo(bx,by+4.5);ctx.lineTo(bx-4.5,by);ctx.closePath();ctx.fill();ctx.stroke();
  }
  if(Math.abs(sk.x-fx)<span){ctx.fillStyle='#f0bd80';ctx.beginPath();ctx.ellipse(mx(sk.x),my(610),5,2,0,0,TAU);ctx.fill();}
  if(g.screen==='play'&&!g.ending.active){
    const info=activeQuest(g),ox=clamp(info.targetX,fx-span*0.92,fx+span*0.92);
    const high=info.phase==='gather'&&['chime','shard'].includes(info.def.collect),oy=clamp(high?my(330):my(groundAt(info.targetX)-44),cy-r+12,cy+r-12),pu=0.6+0.4*Math.sin(t*4);
    drawGlow(ctx,mx(ox),oy,11+pu*4,'#ffd27a',0.9);ctx.fillStyle='#fff3cc';ctx.beginPath();ctx.arc(mx(ox),oy,3.4,0,TAU);ctx.fill();
  }
  const px=mx(fx),py=my(ly0-30);
  drawGlow(ctx,px,py,11,'#fff0c0',0.7);ctx.save();ctx.translate(px,py);ctx.scale(p.dir||1,1);ctx.fillStyle='#fff6dc';ctx.strokeStyle='#2a2030';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(7.5,0);ctx.lineTo(-5,-5);ctx.lineTo(-2.2,0);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  ctx.restore();
  ctx.save();ctx.strokeStyle='rgba(8,10,26,0.8)';ctx.lineWidth=7;ctx.beginPath();ctx.arc(cx,cy,r+2,0,TAU);ctx.stroke();
  const rim=ctx.createLinearGradient(cx-r,cy-r,cx+r,cy+r);rim.addColorStop(0,'#ffe2a8');rim.addColorStop(0.5,'#c9954a');rim.addColorStop(1,'#8a5f34');ctx.strokeStyle=rim;ctx.lineWidth=3.4;ctx.beginPath();ctx.arc(cx,cy,r+2,0,TAU);ctx.stroke();
  ctx.fillStyle='#ffe6b0';ctx.save();ctx.translate(cx,cy-r-2);ctx.rotate(Math.PI/4);ctx.fillRect(-3.2,-3.2,6.4,6.4);ctx.restore();ctx.restore();
}
export function drawHudButtons(ctx,g){
  for(const[key,pos]of[['pause',HUD.pause],['mute',HUD.mute]]){
    const hov=Math.hypot(g.input.mouse.x-pos.x,g.input.mouse.y-pos.y)<pos.r+4;
    ctx.save();ctx.fillStyle=hov?'rgba(40,46,92,0.92)':'rgba(10,14,34,0.72)';ctx.beginPath();ctx.arc(pos.x,pos.y,pos.r,0,TAU);ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.45)';ctx.lineWidth=1.3;ctx.stroke();
    ctx.fillStyle='#f6efdf';ctx.strokeStyle='#f6efdf';ctx.lineWidth=2;ctx.lineCap='round';
    if(key==='pause'){ctx.fillRect(pos.x-4,pos.y-5,3,10);ctx.fillRect(pos.x+1,pos.y-5,3,10);}
    else{ctx.beginPath();ctx.moveTo(pos.x-7,pos.y-2);ctx.lineTo(pos.x-3,pos.y-2);ctx.lineTo(pos.x+2,pos.y-6);ctx.lineTo(pos.x+2,pos.y+6);ctx.lineTo(pos.x-3,pos.y+2);ctx.lineTo(pos.x-7,pos.y+2);ctx.closePath();ctx.fill();
      ctx.beginPath();if(g.audio.isMuted()){ctx.moveTo(pos.x+4,pos.y-3);ctx.lineTo(pos.x+9,pos.y+3);ctx.moveTo(pos.x+9,pos.y-3);ctx.lineTo(pos.x+4,pos.y+3);}else{ctx.arc(pos.x+3,pos.y,5,-0.8,0.8);}ctx.stroke();}
    ctx.restore();
  }
}
export function paintHud(ctx,g){
  const t=g.clock,p=g.player,reg=regionAt(p.x),info=activeQuest(g),SANS=FONT.sans;
  ctx.save();ctx.shadowColor='rgba(6,8,22,0.75)';ctx.shadowBlur=8;ctx.shadowOffsetY=2;txt(ctx,reg.name,32,52,`600 31px ${FONT.serif}`,'#fff6e2');ctx.restore();
  ctx.save();ctx.font=`700 13.5px ${SANS}`;ctx.fillStyle='#ffd9a0';spacedText(ctx,`${reg.sub.toUpperCase()}  ·  ${STAGE_NAMES[Math.min(5,Math.round(g.stage))].toUpperCase()}`,34,74,1.15,'left');ctx.restore();
  ctx.fillStyle='#ffd27a';ctx.save();ctx.translate(20,41);ctx.rotate(Math.PI/4);ctx.fillRect(-5,-5,10,10);ctx.restore();
  // quest card, as wide as its longest line
  ctx.font=`600 22px ${FONT.serif}`;const tw0=ctx.measureText(info.title).width;ctx.font=`500 15px ${SANS}`;const qw=Math.max(300,tw0+44,ctx.measureText(info.objective).width+44);
  roundRect(ctx,28,92,qw,86,14);ctx.fillStyle='rgba(8,11,28,0.68)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.36)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.save();roundRect(ctx,28,92,qw,86,14);ctx.clip();const ag=ctx.createLinearGradient(28,0,178,0);ag.addColorStop(0,'rgba(255,205,120,0.22)');ag.addColorStop(1,'rgba(255,205,120,0)');ctx.fillStyle=ag;ctx.fillRect(28,92,150,86);ctx.restore();
  ctx.fillStyle='#ffd27a';ctx.fillRect(29,104,3.4,62);
  txt(ctx,info.key==='ember'&&info.phase==='meet'&&!g.quests.lamp?'NHIỆM VỤ · THẮP ĐÈN':{lit:'HOÀN THÀNH',kindle:'NHIỆM VỤ · THẮP THÁP',awaken:'NHIỆM VỤ · ĐÁNH THỨC',gather:'NHIỆM VỤ · THU THẬP',meet:'NHIỆM VỤ · TÌM NGƯỜI CHỈ ĐƯỜNG'}[info.phase],48,116,`700 13.5px ${SANS}`,'#ffd27a');
  txt(ctx,info.title,48,141,`600 22px ${FONT.serif}`,'#fbf3e2');txt(ctx,info.objective,48,163,`500 15px ${SANS}`,'#e2dcc8');
  // waybeacon tracker + compass line
  const tw=344,tx=640-tw/2;
  roundRect(ctx,tx,16,tw,42,21);ctx.fillStyle='rgba(8,11,28,0.66)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.34)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.font=`700 13.5px ${SANS}`;ctx.fillStyle='#ffd27a';spacedText(ctx,'THÁP ĐÈN',tx+22,42,1.2,'left');
  let ix=tx+128;for(const b of BEACONS){const on=g.lit[b.key],col=BEACON_STYLE[b.key].main,pu=0.5+0.5*Math.sin(t*3+ix*0.1);icon(ctx,ix,b.key==='crown'?39:38,b.key==='crown'?1.05:1,col,on,pu,b.key==='crown');if(on)drawGlow(ctx,ix,37,15,col,0.5);ix+=27;}
  txt(ctx,`${litCount(g)+(g.lit.crown?1:0)} / 5`,tx+tw-20,42,`700 13.5px ${SANS}`,'#fbf3e2','right');
  if(g.screen==='play'&&!g.ending.active){
    const dist=Math.abs(info.targetX-p.x)*WORLD.mPerPx,arrow=info.targetX>p.x+30?'→':info.targetX<p.x-30?'←':'◆';
    const text=info.phase==='lit'?'Đường lên Đồi Sao Rơi':`${info.targetLabel}  ·  ${Math.max(1,Math.round(dist))} m ${arrow}`;
    roundRect(ctx,490,65,300,24,12);ctx.fillStyle='rgba(8,11,28,0.5)';ctx.fill();
    ctx.fillStyle='#ffd27a';ctx.save();ctx.translate(506,77);ctx.rotate(Math.PI/4);ctx.fillRect(-3,-3,6,6);ctx.restore();
    txt(ctx,text,648,81,`600 13.5px ${SANS}`,'#f3e7c8','center');
  }
  drawMinimap(ctx,g,HUD.minimap.x,HUD.minimap.y,HUD.minimap.r);
  txt(ctx,'M · Bản đồ',HUD.minimap.x,HUD.minimap.y+HUD.minimap.r+19,`600 13.5px ${SANS}`,'rgba(240,230,205,0.72)','center');
  // inventory chips
  const s=totalStats(g);
  roundRect(ctx,28,744,372,32,16);ctx.fillStyle='rgba(8,11,28,0.6)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.26)';ctx.lineWidth=1.2;ctx.stroke();
  drawGlow(ctx,50,760,13,'#ffe28a',0.75);ctx.fillStyle='#fff6d0';ctx.beginPath();ctx.arc(50,760,4,0,TAU);ctx.fill();
  txt(ctx,`Đốm ${s.motes}/${s.motesMax}`,64,765,`600 13.5px ${SANS}`,'#f3ead6');
  ctx.fillStyle='rgba(180,190,230,0.3)';ctx.fillRect(160,752,1,16);
  ctx.fillStyle='#8f88b8';ctx.beginPath();ctx.moveTo(177,766);ctx.lineTo(178,756);ctx.quadraticCurveTo(182,752,186,756);ctx.lineTo(187,766);ctx.closePath();ctx.fill();ctx.fillStyle='#7fe0c8';ctx.fillRect(181,756,2,8);
  txt(ctx,`Bia đá ${s.lore}/${s.loreMax}`,192,765,`600 13.5px ${SANS}`,'#f3ead6');
  ctx.fillStyle='rgba(180,190,230,0.3)';ctx.fillRect(274,752,1,16);
  drawGlow(ctx,293,761,11,'#ffd27a',0.7);icon(ctx,293,760,0.72,'#ffd27a',s.shrines>0);
  txt(ctx,`Lửa ${s.shrines}/${s.shrineMax}`,310,765,`600 13.5px ${SANS}`,'#f3ead6');
  drawHudButtons(ctx,g);
  if(!g.dialogue){ctx.save();ctx.shadowColor='rgba(4,6,16,0.85)';ctx.shadowBlur=5;txt(ctx,p.mode==='skiff'?'A/D chèo  ·  E lên bờ  ·  M bản đồ  ·  P tạm dừng':'A/D đi  ·  Shift chạy  ·  Space nhảy, giữ để lượn  ·  E tương tác  ·  M bản đồ  ·  P tạm dừng',640,792,`500 13.5px ${SANS}`,'rgba(238,232,215,0.68)','center');ctx.restore();}
}
export function paintOverlays(ctx,g){
  const t=g.clock,SANS=FONT.sans;
  for(let i=g.toasts.length-1;i>=0;i--){
    const to=g.toasts[i],a=clamp01(Math.min(to.life/0.35,(to.max-to.life)/0.25)),col=to.tone==='gold'?'#ffe0a0':to.tone==='teal'?'#a8f0dc':'#d6d4e8';
    ctx.save();ctx.globalAlpha=a;ctx.font=`600 15px ${SANS}`;
    const w=ctx.measureText(to.text).width+52,yy=664-(g.toasts.length-1-i)*38;
    roundRect(ctx,640-w/2,yy-15,w,30,15);ctx.fillStyle='rgba(8,11,28,0.78)';ctx.fill();ctx.strokeStyle=rgba(col,0.45);ctx.lineWidth=1.1;ctx.stroke();
    drawGlow(ctx,640-w/2+19,yy,10,col,0.9);ctx.fillStyle=col;ctx.beginPath();ctx.arc(640-w/2+19,yy,3.4,0,TAU);ctx.fill();
    ctx.fillStyle='#f6efdf';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(to.text,640-w/2+32,yy+1);ctx.restore();
  }
  if(g.screen==='play'&&!g.paused&&!g.atlasOpen&&!g.dialogue&&!g.ending.active&&g.nearest){
    const opt=g.nearest,pulse=0.85+0.15*Math.sin(t*4);
    ctx.save();ctx.font=`600 17px ${SANS}`;const tw=ctx.measureText(opt.label).width,w=tw+66,x=640-w/2,y=700;
    roundRect(ctx,x,y,w,38,19);ctx.fillStyle='rgba(8,11,28,0.82)';ctx.fill();ctx.strokeStyle=rgba('#ffd27a',0.55*pulse+0.2);ctx.lineWidth=1.4;ctx.stroke();
    roundRect(ctx,x+8,y+6,28,26,8);ctx.fillStyle='#ffd27a';ctx.fill();txt(ctx,'E',x+22,y+25,`800 16px ${SANS}`,'#231a2e','center');
    txt(ctx,opt.label,x+46,y+25,`600 16.5px ${SANS}`,'#fbf3e2');ctx.restore();
  }
  if(g.dialogue){
    const d=g.dialogue,x=232,y=592,w=816,h=178;
    ctx.save();ctx.fillStyle='rgba(4,6,16,0.45)';ctx.fillRect(0,540,VIEW.w,VIEW.h-540);
    roundRect(ctx,x,y,w,h,20);ctx.fillStyle='rgba(9,12,32,0.93)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.55)';ctx.lineWidth=1.6;ctx.stroke();
    roundRect(ctx,x+8,y+8,w-16,h-16,14);ctx.strokeStyle='rgba(255,214,150,0.18)';ctx.lineWidth=1;ctx.stroke();
    const c2={maren:'#ffd9a0',fennel:'#ffd27a',pike:'#bfe8ff',wren:'#ffe08a',stone:'#7fe0c8',sign:'#ffd27a'}[d.kind==='npc'?d.key:d.kind]||'#ffd27a',px=x+66,py=y+70;
    drawGlow(ctx,px,py,58,c2,0.28);ctx.fillStyle='#33406e';ctx.beginPath();ctx.arc(px,py,40,0,TAU);ctx.fill();ctx.strokeStyle=c2;ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle=c2;ctx.beginPath();ctx.arc(px,py-4,12,0,TAU);ctx.fill();
    if(d.kind==='npc'){ctx.beginPath();ctx.moveTo(px-15,py-10);ctx.lineTo(px-12,py-28);ctx.lineTo(px-2,py-17);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(px+15,py-10);ctx.lineTo(px+12,py-28);ctx.lineTo(px+2,py-17);ctx.closePath();ctx.fill();}
    txt(ctx,d.title,x+128,y+48,`600 23px ${FONT.serif}`,'#ffe6b4');
    if(d.role)txt(ctx,d.role.toUpperCase(),x+130,y+66,`700 13.5px ${SANS}`,'rgba(255,214,150,0.8)');
    ctx.font=`500 17.5px ${SANS}`;ctx.fillStyle='#f7f0df';ctx.textAlign='left';ctx.textBaseline='alphabetic';
    const words=(d.lines[d.page]||'').split(' ');let row='',yy=y+98;const maxW=w-170;
    for(const word of words){const test=row?`${row} ${word}`:word;if(ctx.measureText(test).width>maxW&&row){ctx.fillText(row,x+128,yy);row=word;yy+=25;}else row=test;}
    if(row)ctx.fillText(row,x+128,yy);
    txt(ctx,d.page>=d.lines.length-1?'[E] Đóng':'[E] Tiếp ▸',x+w-34,y+h-24,`600 15px ${SANS}`,rgba('#ffd27a',0.6+0.4*Math.sin(g.clock*4)),'right');
    for(let i=0;i<d.lines.length;i++){ctx.fillStyle=i===d.page?'#ffd27a':'rgba(200,200,230,0.3)';ctx.beginPath();ctx.arc(x+130+i*14,y+h-29,3.2,0,TAU);ctx.fill();}
    ctx.restore();
  }
}
export function paintBanner(ctx,g){
  const b=g.bannerFx;if(!b)return;
  const k=b.t/b.dur,a=k<0.12?k/0.12:k>0.82?(1-k)/0.18:1;if(a<=0)return;
  const y=232,SANS=FONT.sans;ctx.save();ctx.globalAlpha=clamp01(a);
  const gr=ctx.createLinearGradient(0,y-64,0,y+46);gr.addColorStop(0,'rgba(6,8,22,0)');gr.addColorStop(0.45,'rgba(6,8,22,0.55)');gr.addColorStop(1,'rgba(6,8,22,0)');ctx.fillStyle=gr;ctx.fillRect(180,y-66,920,114);
  ctx.shadowColor='rgba(4,6,18,0.92)';ctx.shadowBlur=14;let size=42;ctx.font=`600 ${size}px ${FONT.serif}`;let tw=ctx.measureText(b.title.toUpperCase()).width;
  if(tw>760){size=Math.max(26,Math.floor(size*760/tw));ctx.font=`600 ${size}px ${FONT.serif}`;tw=ctx.measureText(b.title.toUpperCase()).width;}
  ctx.fillStyle='#fff6e2';ctx.textAlign='center';spacedText(ctx,b.title.toUpperCase(),640,y,clamp((760-tw)/Math.max(1,b.title.length)*0.6,1.2,4),'center');
  ctx.shadowBlur=6;ctx.strokeStyle='rgba(255,214,150,0.75)';ctx.lineWidth=1.6;const rw=Math.min(420,Math.max(190,tw*0.5+40));
  ctx.beginPath();ctx.moveTo(640-rw,y+13);ctx.lineTo(624,y+13);ctx.moveTo(656,y+13);ctx.lineTo(640+rw,y+13);ctx.stroke();
  ctx.fillStyle='#ffd27a';ctx.save();ctx.translate(640,y+13);ctx.rotate(Math.PI/4);ctx.fillRect(-4.5,-4.5,9,9);ctx.restore();
  if(b.sub){ctx.font=`700 15px ${SANS}`;ctx.fillStyle='rgba(255,226,170,0.92)';spacedText(ctx,b.sub.toUpperCase(),640,y+38,2.2,'center');}
  ctx.restore();
}
