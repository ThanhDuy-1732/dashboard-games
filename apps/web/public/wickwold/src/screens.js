import { FONT, HUD as H } from './config.js';
import { clamp01, easeBack, drawGlow, roundRect, spacedText, formatTime, inRect } from './util.js';
import { advanceDialogue } from './dialogue.js';
import { totalStats, litCount, starHint, STAR_RULE } from './quests.js';
import { atlasShrineAt } from './paint-atlas.js';
import { writeSave } from './storage.js';
export const TITLE_BEGIN={x:96,y:712,w:360,h:56},TITLE_NEW={x:476,y:712,w:300,h:56},ENDING_BTN={x:238,y:628,w:300,h:48};
const BTNS=[['resume','Đi tiếp','P / Esc'],['restart','Bắt đầu lại','R'],['mute','Âm thanh','N'],['title','Về màn hình chính','']];
const over=(mx,my,p)=>Math.hypot(mx-p.x,my-p.y)<=p.r+5;
// A new run erases the stored one, so it takes a second press.
export function newRun(g){g.audio.sfx('ui');if(g.run&&!g.confirmNew){g.confirmNew=true;return;}g.startRun();}
export function toggleMute(g){const m=g.audio.toggle();g.save.mute=m;writeSave(g.save);if(!m)g.audio.sfx('ui');}
export function stepScreens(g,dt){
  const inp=g.input,ms=inp.mouse,hudClick=ms.clicked&&!g.compact;
  if(inp.anyKey()||ms.clicked||inp.pressed('jump'))g.audio.unlock();
  if(inp.pressed('mute')||(hudClick&&over(ms.x,ms.y,H.mute))){toggleMute(g);g.update(dt);return;}
  const pauseHit=hudClick&&over(ms.x,ms.y,H.pause);
  if(g.screen==='title'){
    if(g.run&&(inp.pressed('restart')||(hudClick&&inRect(ms.x,ms.y,TITLE_NEW))))newRun(g);
    else if(inp.pressed('confirm')||inp.pressed('interact')||hudClick){g.audio.sfx('ui');g.resumeRun();}
    g.update(dt);return;
  }
  if(g.screen==='ending'){
    // Space is also jump: a late press must not throw the results away.
    if(inp.pressed('restart')||(inp.pressed('confirm')&&!inp.pressed('jump'))||(hudClick&&inRect(ms.x,ms.y,ENDING_BTN))){g.audio.sfx('ui');g.startRun();}
    g.update(dt);return;
  }
  if(g.ending.active){g.update(dt);return;}
  if(g.paused){
    if(inp.pressed('pause')||inp.pressed('atlas')){g.paused=g.confirmNew=false;g.audio.sfx('ui');}
    else if(inp.pressed('restart'))newRun(g);
    else if(hudClick){
      for(let i=0;i<BTNS.length;i++)if(inRect(ms.x,ms.y,{x:430,y:344+i*60,w:420,h:50})){
        const id=BTNS[i][0];
        if(id==='resume'){g.paused=g.confirmNew=false;g.audio.sfx('ui');}
        else if(id==='restart')newRun(g);
        else if(id==='mute')toggleMute(g);
        else{g.audio.sfx('ui');g.prepareTitle();}
        break;
      }
    }
    g.update(dt);return;
  }
  if(g.dialogue){
    if(pauseHit||inp.pressed('pause')){g.paused=true;g.audio.sfx('ui');g.update(dt);return;}
    if(inp.pressed('interact')||inp.pressed('confirm')||ms.clicked)advanceDialogue(g);
    g.update(dt);return;
  }
  if(g.atlasOpen){
    if(inp.pressed('atlas')||inp.pressed('pause')){g.atlasOpen=false;g.audio.sfx('ui');}
    else if(hudClick){
      const hit=atlasShrineAt(g,ms.x,ms.y);
      if(hit)g.placeAtShrine(hit.key);
      else if(inRect(ms.x,ms.y,{x:1040,y:746,w:170,h:30})){g.atlasOpen=false;g.audio.sfx('ui');}
      else g.audio.sfx('ui');
    }
    g.update(dt);return;
  }
  if(inp.pressed('atlas')||inp.pressed('pause')||pauseHit){
    if(inp.pressed('atlas'))g.atlasOpen=true;else g.paused=true;
    g.audio.sfx('ui');g.nearest=null;g.update(dt);return;
  }
  if(hudClick&&Math.hypot(ms.x-H.minimap.x,ms.y-H.minimap.y)<H.minimap.r+4){g.atlasOpen=true;g.audio.sfx('ui');g.nearest=null;g.update(dt);return;}
  if(inp.pressed('interact')&&g.nearest)g.nearest.run();
  g.update(dt);
}
function cap(ctx,label,x,y){
  const S=FONT.sans;ctx.font=`700 13.5px ${S}`;const w=Math.max(26,ctx.measureText(label).width+16);
  roundRect(ctx,x,y,w,24,7);ctx.fillStyle='rgba(255,226,170,0.12)';ctx.fill();ctx.strokeStyle='rgba(255,220,160,0.6)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='#ffe6b8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x+w/2,y+13);ctx.textBaseline='alphabetic';ctx.textAlign='left';return w;
}
export function paintTitle(ctx,g){
  const t=g.clock,S=FONT.sans,txt=(s,x,y,font,c,al='left')=>{ctx.font=font;ctx.fillStyle=c;ctx.textAlign=al;ctx.textBaseline='alphabetic';ctx.fillText(s,x,y);};
  ctx.save();
  const lg=ctx.createLinearGradient(0,0,860,0);lg.addColorStop(0,'rgba(5,7,20,0.86)');lg.addColorStop(0.56,'rgba(5,7,20,0.46)');lg.addColorStop(1,'rgba(5,7,20,0)');ctx.fillStyle=lg;ctx.fillRect(0,0,1280,800);
  const tg=ctx.createLinearGradient(0,0,0,180);tg.addColorStop(0,'rgba(4,6,18,0.7)');tg.addColorStop(1,'rgba(4,6,18,0)');ctx.fillStyle=tg;ctx.fillRect(0,0,1280,180);
  const bg=ctx.createLinearGradient(0,560,0,800);bg.addColorStop(0,'rgba(4,6,18,0)');bg.addColorStop(1,'rgba(4,6,18,0.78)');ctx.fillStyle=bg;ctx.fillRect(0,560,1280,240);
  ctx.fillStyle='#ffd27a';ctx.save();ctx.translate(76,128);ctx.rotate(Math.PI/4);ctx.fillRect(-5,-5,10,10);ctx.restore();
  ctx.fillStyle='#ffd27a';spacedText(ctx,'CUỘC PHIÊU LƯU THẾ GIỚI MỞ',96,133,3.2,'left');
  ctx.save();ctx.shadowColor='rgba(255,180,90,0.35)';ctx.shadowBlur=42;const t2=ctx.createLinearGradient(0,160,0,262);
  t2.addColorStop(0,'#fff9ea');t2.addColorStop(0.55,'#ffe6b4');t2.addColorStop(1,'#f0b76a');ctx.font=`600 66px ${FONT.serif}`;ctx.fillStyle=t2;spacedText(ctx,'NGƯỜI THẮP ĐÈN',92,246,2,'left');ctx.restore();
  ctx.strokeStyle='rgba(255,214,150,0.75)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(96,282);ctx.lineTo(520,282);ctx.stroke();
  ctx.fillStyle='#ffd27a';ctx.save();ctx.translate(536,282);ctx.rotate(Math.PI/4);ctx.fillRect(-4,-4,8,8);ctx.restore();
  txt('Hoàng Hôn Dài',96,332,`italic 600 38px ${FONT.serif}`,'#ffd9a0');
  txt('Mặt trời đã lặn dưới rìa thế giới. Hãy thắp năm tháp đèn để gọi bình minh.',96,368,`500 16.5px ${S}`,'rgba(238,232,218,0.92)');
  const px=72,py=426,pw=512,ph=226;
  roundRect(ctx,px,py,pw,ph,18);ctx.fillStyle='rgba(8,11,30,0.78)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.42)';ctx.lineWidth=1.3;ctx.stroke();
  ctx.font=`700 13.5px ${S}`;ctx.fillStyle='#ffd27a';spacedText(ctx,'CÁCH CHƠI',px+26,py+32,2,'left');
  ctx.fillStyle='rgba(255,214,150,0.22)';ctx.fillRect(px+26,py+42,pw-52,1);
  let ry=py+62,kx=px+26;
  const say=(s,gap=16)=>{txt(s,kx,ry+17,`500 14px ${S}`,'#f3ecdc');kx+=ctx.measureText(s).width+gap;};
  kx+=cap(ctx,'A',kx,ry)+4;kx+=cap(ctx,'D',kx,ry)+8;say('Đi');
  kx+=cap(ctx,'Shift',kx,ry)+8;say('Chạy');
  kx+=cap(ctx,'Space',kx,ry)+8;say('Nhảy, giữ để lượn');
  ry+=38;kx=px+26;kx+=cap(ctx,'E',kx,ry)+10;say('Nói chuyện, thắp đèn, leo thang, đọc bia, lên thuyền');
  ry+=38;kx=px+26;kx+=cap(ctx,'M',kx,ry)+8;say('Bản đồ và đi nhanh');
  kx+=cap(ctx,'P',kx,ry)+8;say('Tạm dừng');
  kx+=cap(ctx,'N',kx,ry)+8;say('Âm thanh');
  ry+=40;ctx.fillStyle='rgba(255,214,150,0.18)';ctx.fillRect(px+26,ry-8,pw-52,1);
  txt('Chuột: bấm lửa trạm đã nhóm trên bản đồ để đi tới đó',px+26,ry+14,`500 13.5px ${S}`,'rgba(226,222,238,0.82)');
  const pulse=0.72+0.28*Math.sin(t*2.6);
  drawGlow(ctx,TITLE_BEGIN.x+TITLE_BEGIN.w/2,TITLE_BEGIN.y+28,150,'#ffcf7a',0.22+0.12*pulse);
  const bgn=ctx.createLinearGradient(0,TITLE_BEGIN.y,0,TITLE_BEGIN.y+TITLE_BEGIN.h);bgn.addColorStop(0,'#ffe9b8');bgn.addColorStop(0.55,'#ffcf7a');bgn.addColorStop(1,'#e09a4a');
  roundRect(ctx,TITLE_BEGIN.x,TITLE_BEGIN.y,TITLE_BEGIN.w,TITLE_BEGIN.h,28);ctx.fillStyle=bgn;ctx.fill();ctx.strokeStyle=`rgba(255,246,224,${0.7+0.3*pulse})`;ctx.lineWidth=2;ctx.stroke();
  ctx.font=`700 19px ${FONT.serif}`;ctx.fillStyle='#2a1a20';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(g.run?'Đi tiếp hành trình':'Bắt đầu hành trình',TITLE_BEGIN.x+TITLE_BEGIN.w/2,TITLE_BEGIN.y+29);
  ctx.beginPath();ctx.moveTo(TITLE_BEGIN.x+TITLE_BEGIN.w-42,TITLE_BEGIN.y+21);ctx.lineTo(TITLE_BEGIN.x+TITLE_BEGIN.w-28,TITLE_BEGIN.y+29);ctx.lineTo(TITLE_BEGIN.x+TITLE_BEGIN.w-42,TITLE_BEGIN.y+37);ctx.fill();
  ctx.textBaseline='alphabetic';if(g.run){
    const b=TITLE_NEW,hov=inRect(g.input.mouse.x,g.input.mouse.y,b);roundRect(ctx,b.x,b.y,b.w,b.h,28);ctx.fillStyle=hov?'rgba(60,66,112,0.92)':'rgba(8,11,30,0.82)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.6)';ctx.lineWidth=1.6;ctx.stroke();
    txt(g.confirmNew?'Nhấn lần nữa để xóa hành trình cũ':'Hành trình mới  (R)',b.x+b.w/2,b.y+33,`600 15px ${S}`,g.confirmNew?'#ffb9a0':'#fff3dc','center');
  }else txt('hoặc nhấn Enter',TITLE_BEGIN.x+TITLE_BEGIN.w+18,TITLE_BEGIN.y+33,`500 13.5px ${S}`,'rgba(238,232,218,0.85)');
  const sv=g.save;
  if(sv.best>0){
    roundRect(ctx,940,30,300,54,16);ctx.fillStyle='rgba(8,11,30,0.72)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.4)';ctx.lineWidth=1.2;ctx.stroke();
    ctx.font=`700 13.5px ${S}`;ctx.fillStyle='#ffd27a';spacedText(ctx,'KỶ LỤC',962,52,1.6,'left');
    txt(`${sv.best.toLocaleString('vi-VN')} điểm`,962,74,`600 20px ${FONT.serif}`,'#fff3dc');
    txt('★'.repeat(sv.stars)+'☆'.repeat(3-sv.stars),1222,75,`600 17px ${S}`,'#ffd27a','right');
    if(sv.bestTime)txt(`Nhanh nhất ${formatTime(sv.bestTime)}`,1222,52,`600 13.5px ${S}`,'#ffd9a0','right');
  }
  txt('Chơi được khi không có mạng',1230,778,`500 13.5px ${S}`,'rgba(226,222,238,0.6)','right');
  ctx.restore();
}
export function paintPause(ctx,g){
  const s=totalStats(g),S=FONT.sans,ms=g.input.mouse;
  ctx.save();ctx.fillStyle='rgba(4,6,18,0.72)';ctx.fillRect(0,0,1280,800);
  roundRect(ctx,370,132,540,520,24);ctx.fillStyle='rgba(11,15,38,0.95)';ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.55)';ctx.lineWidth=1.8;ctx.stroke();
  ctx.textAlign='center';ctx.font=`600 44px ${FONT.serif}`;ctx.fillStyle='#fff3dc';ctx.fillText('Tạm dừng',640,202);
  ctx.font=`600 13.5px ${S}`;ctx.fillStyle='#ffd9a0';ctx.fillText(`Thời gian ${formatTime(g.time)}  ·  Tháp đèn ${litCount(g)+(g.lit.crown?1:0)}/5  ·  Đốm sáng ${s.motes}/${s.motesMax}`,640,236);
  ctx.fillStyle='rgba(226,222,238,0.86)';ctx.fillText(STAR_RULE,640,272);
  BTNS.forEach(([id,label,key],i)=>{
    const y=344+i*60,r={x:430,y,w:420,h:50},hov=inRect(ms.x,ms.y,r);
    roundRect(ctx,r.x,y,r.w,r.h,14);ctx.fillStyle=hov?'rgba(255,214,150,0.2)':'rgba(24,30,66,0.8)';ctx.fill();ctx.strokeStyle=hov?'rgba(255,226,170,0.8)':'rgba(255,214,150,0.34)';ctx.lineWidth=1.3;ctx.stroke();
    ctx.font=`600 18px ${S}`;ctx.fillStyle='#fbf3e2';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(id==='mute'?(g.audio.isMuted()?'Âm thanh: Tắt':'Âm thanh: Bật'):id==='restart'&&g.confirmNew?'Nhấn lần nữa để xóa':label,640,y+26);
    if(key){ctx.font=`600 13.5px ${S}`;roundRect(ctx,r.x+r.w-74,y+13,60,24,7);ctx.fillStyle='rgba(255,226,170,0.1)';ctx.fill();ctx.fillStyle='rgba(255,226,170,0.85)';ctx.fillText(key,r.x+r.w-44,y+26);}
    ctx.textBaseline='alphabetic';
  });
  ctx.font=`500 13.5px ${S}`;ctx.fillStyle='rgba(200,198,224,0.6)';ctx.fillText('Hành trình được tự động lưu trên thiết bị này.',640,630);
  ctx.restore();
}
function star(ctx,x,y,r,filled,rot=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.beginPath();
  for(let i=0;i<10;i++){const rr=i%2===0?r:r*0.44,a=-Math.PI/2+i*Math.PI/5;ctx[i?'lineTo':'moveTo'](Math.cos(a)*rr,Math.sin(a)*rr);}
  ctx.closePath();
  if(filled){const g=ctx.createLinearGradient(0,-r,0,r);g.addColorStop(0,'#fff3cf');g.addColorStop(0.5,'#ffd27a');g.addColorStop(1,'#e09a3e');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='rgba(255,246,220,0.9)';ctx.lineWidth=1.6;ctx.stroke();}
  else{ctx.strokeStyle='rgba(255,214,150,0.32)';ctx.lineWidth=2;ctx.stroke();}ctx.restore();
}
export const endingRows=sc=>[['Thời gian',formatTime(sc.time)],['Tháp đèn đã thắp',`${sc.lit+(sc.crown?1:0)} / 5`],['Đốm sáng đã nhặt',`${sc.motes} / ${sc.motesMax}`],['Bia đá đã đọc',`${sc.lore} / ${sc.loreMax}`],['Lửa trạm đã nhóm',`${sc.shrines} / ${sc.shrineMax}`]];
export function paintEnding(ctx,g){
  const e=g.ending;if(!e.score)return;
  const sc=e.score,t=g.clock,ms=g.input.mouse,x=88,y=84,w=600,h=632,ap=clamp01((t-(g.endClock||0))/0.6),sx=x+w/2,S=FONT.sans;
  ctx.save();ctx.globalAlpha=0.4+0.6*ap;
  const lg=ctx.createLinearGradient(0,0,760,0);lg.addColorStop(0,'rgba(5,7,20,0.72)');lg.addColorStop(0.82,'rgba(5,7,20,0.35)');lg.addColorStop(1,'rgba(5,7,20,0)');ctx.fillStyle=lg;ctx.fillRect(0,0,760,800);
  ctx.save();ctx.shadowColor='rgba(255,180,90,0.28)';ctx.shadowBlur=46;const cg=ctx.createLinearGradient(0,y,0,y+h);cg.addColorStop(0,'rgba(18,22,54,0.93)');cg.addColorStop(0.55,'rgba(11,14,38,0.93)');cg.addColorStop(1,'rgba(8,10,28,0.95)');roundRect(ctx,x,y,w,h,26);ctx.fillStyle=cg;ctx.fill();ctx.restore();
  ctx.strokeStyle='rgba(255,214,150,0.7)';ctx.lineWidth=2;roundRect(ctx,x,y,w,h,26);ctx.stroke();
  ctx.strokeStyle='rgba(255,214,150,0.2)';ctx.lineWidth=1;roundRect(ctx,x+9,y+9,w-18,h-18,18);ctx.stroke();
  for(const[cx,cy]of[[x+24,y+24],[x+w-24,y+24],[x+24,y+h-24],[x+w-24,y+h-24]]){ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.PI/4);ctx.fillStyle='#ffd27a';ctx.fillRect(-4,-4,8,8);ctx.restore();}
  ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.font=`700 13.5px ${S}`;ctx.fillStyle='#ffd27a';spacedText(ctx,'HOÀNG HÔN DÀI ĐÃ KẾT THÚC',x+44,y+58,2.2,'left');
  ctx.save();ctx.shadowColor='rgba(255,190,100,0.45)';ctx.shadowBlur=26;const tg=ctx.createLinearGradient(0,y+76,0,y+140);tg.addColorStop(0,'#fff8e8');tg.addColorStop(0.6,'#ffe2ab');tg.addColorStop(1,'#f2b96a');ctx.font=`600 50px ${FONT.serif}`;ctx.fillStyle=tg;ctx.fillText('Bình Minh Trở Lại',x+42,y+126);ctx.restore();
  ctx.font=`500 14.5px ${S}`;ctx.fillStyle='rgba(236,230,216,0.9)';ctx.fillText(starHint(sc),x+44,y+156);
  for(let i=0;i<3;i++){
    const filled=i<e.stars,k=clamp01((t-(g.endClock||0)-0.2-i*0.16)/0.35);
    if(filled){drawGlow(ctx,sx+(i-1)*68,y+200,40*k,'#ffd27a',0.55*k);if(k>0)star(ctx,sx+(i-1)*68,y+200,27*(0.4+0.6*easeBack(k)),true,Math.sin(t*1.4+i)*0.05);}else star(ctx,sx+(i-1)*68,y+200,27,false);
  }
  ctx.strokeStyle='rgba(255,214,150,0.28)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x+44,y+242);ctx.lineTo(x+w-44,y+242);ctx.stroke();
  endingRows(sc).forEach(([a,b],i)=>{
    const ry=y+276+i*31;ctx.textAlign='left';ctx.font=`500 14.5px ${S}`;ctx.fillStyle='rgba(226,222,238,0.86)';ctx.fillText(a,x+48,ry);ctx.textAlign='right';ctx.font=`700 15px ${S}`;ctx.fillStyle='#fbf3e2';ctx.fillText(b,x+w-48,ry);
    ctx.strokeStyle='rgba(255,255,255,0.06)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+48,ry+9);ctx.lineTo(x+w-48,ry+9);ctx.stroke();
  });
  ctx.textAlign='center';ctx.font=`700 13.5px ${S}`;ctx.fillStyle='#ffd27a';spacedText(ctx,'TỔNG ĐIỂM',sx,y+444,2.4,'center');ctx.textAlign='center';
  ctx.save();ctx.shadowColor='rgba(255,190,100,0.4)';ctx.shadowBlur=20;ctx.font=`600 54px ${FONT.serif}`;ctx.fillStyle='#ffe6b4';ctx.fillText(sc.total.toLocaleString('vi-VN'),sx,y+496);ctx.restore();
  ctx.font=`500 13.5px ${S}`;ctx.fillStyle='rgba(214,210,236,0.72)';ctx.fillText(`Tháp đèn +${sc.beaconPts}  ·  Đốm sáng +${sc.motePts}  ·  Bia đá +${sc.lorePts}  ·  Về sớm +${sc.timePts}`,sx,y+526);
  if(e.newBest){ctx.save();ctx.translate(x+w-92,y+42);ctx.rotate(0.14+Math.sin(t*2.2)*0.02);ctx.fillStyle='#ffb347';roundRect(ctx,-62,-15,124,30,8);ctx.fill();ctx.strokeStyle='#fff3d0';ctx.lineWidth=1.6;ctx.stroke();ctx.font=`800 13.5px ${S}`;ctx.fillStyle='#2a1a20';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('KỶ LỤC MỚI',0,1);ctx.textBaseline='alphabetic';ctx.restore();}
  const hov=inRect(ms.x,ms.y,ENDING_BTN),pulse=0.7+0.3*Math.sin(t*2.8);
  drawGlow(ctx,ENDING_BTN.x+ENDING_BTN.w/2,ENDING_BTN.y+24,140,'#ffcf7a',(hov?0.4:0.2)+0.1*pulse);
  const bgn=ctx.createLinearGradient(0,ENDING_BTN.y,0,ENDING_BTN.y+ENDING_BTN.h);bgn.addColorStop(0,'#ffe9b8');bgn.addColorStop(0.55,'#ffcf7a');bgn.addColorStop(1,'#e09a4a');
  roundRect(ctx,ENDING_BTN.x,ENDING_BTN.y,ENDING_BTN.w,ENDING_BTN.h,24);
  ctx.fillStyle=bgn;ctx.fill();ctx.strokeStyle=`rgba(255,246,224,${0.7+0.3*pulse})`;ctx.lineWidth=2;ctx.stroke();
  ctx.font=`700 19px ${FONT.serif}`;ctx.fillStyle='#2a1a20';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('Chơi lại',sx,ENDING_BTN.y+26);
  ctx.textBaseline='alphabetic';ctx.font=`500 13.5px ${S}`;ctx.fillStyle='rgba(226,222,238,0.72)';ctx.fillText(`Nhấn R hoặc Enter để chơi lại  ·  Kỷ lục ${g.save.best.toLocaleString('vi-VN')} điểm  ·  Nhanh nhất ${formatTime(g.save.bestTime)}`,sx,y+h-16);
  ctx.restore();
}
