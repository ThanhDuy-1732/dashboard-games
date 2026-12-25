import { BEACONS, SHRINES, WAYSTONES, SIGNPOSTS, BELL, ORRERY, FIRST_LAMP } from './world-data.js';
import { BEACON_STYLE, FONT, WORLD } from './config.js';
import { groundAt } from './terrain.js';
import { lampPost } from './paint-scenery.js';
import { beaconStatus } from './landmarks.js';
import { activeQuest, litCount } from './quests.js';
import { TAU, rgba, drawGlow, roundRect, drawBeam } from './util.js';
const OLD=`600 16px ${FONT.serif}`,SANS=`600 13.5px ${FONT.sans}`;
function tear(ctx,w,h,sw,ln){ctx.beginPath();ctx.moveTo(-w,0);ctx.bezierCurveTo(-w*1.16,-h*0.42,-w*0.36+sw*0.4,-h*0.62,ln+sw,-h);ctx.bezierCurveTo(w*0.36+sw*0.5,-h*0.62,w*1.16,-h*0.42,w,0);ctx.quadraticCurveTo(0,w*0.56,-w,0);ctx.closePath();}
function flame(ctx,x,y,s,t,main,glow){
  const a=Math.sin(t*6.3+x*0.05)*5,b=Math.sin(t*8.1+x*0.07+1)*4;
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.fillStyle='rgba(30,16,52,0.32)';tear(ctx,27.5,73,a*1.1,a*0.6);ctx.fill();
  ctx.fillStyle=main;tear(ctx,24,68,a*1.1,a*0.6);ctx.fill();
  ctx.fillStyle=glow;tear(ctx,16,48,a*0.8+b*0.3,a*0.4);ctx.fill();
  ctx.fillStyle='#fff6d8';tear(ctx,8.5,29,a*0.5,a*0.2);ctx.fill();ctx.restore();
}
function glyph(ctx,style,x,y,r,color){
  ctx.save();ctx.translate(x,y);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2.4;ctx.lineCap='round';ctx.beginPath();
  if(style==='flame'){ctx.moveTo(0,-r);ctx.quadraticCurveTo(r,-r*0.1,0,r);ctx.quadraticCurveTo(-r,-r*0.1,0,-r);ctx.fill();}
  else if(style==='leaf'){ctx.moveTo(0,-r);ctx.quadraticCurveTo(r,0,0,r);ctx.quadraticCurveTo(-r,0,0,-r);ctx.stroke();}
  else if(style==='wave'){for(let k=-1;k<=1;k++){ctx.moveTo(-r,k*r*0.55);ctx.quadraticCurveTo(-r*0.4,k*r*0.55-r*0.5,0,k*r*0.55);ctx.quadraticCurveTo(r*0.4,k*r*0.55+r*0.5,r,k*r*0.55);}ctx.stroke();}
  else if(style==='star'){ctx.moveTo(0,-r);ctx.quadraticCurveTo(r*0.25,-r*0.25,r,0);ctx.quadraticCurveTo(r*0.25,r*0.25,0,r);ctx.quadraticCurveTo(-r*0.25,r*0.25,-r,0);ctx.quadraticCurveTo(-r*0.25,-r*0.25,0,-r);ctx.fill();}
  else{ctx.moveTo(-r,r*0.7);ctx.lineTo(-r,-r*0.4);ctx.lineTo(-r*0.4,r*0.1);ctx.lineTo(0,-r);ctx.lineTo(r*0.4,r*0.1);ctx.lineTo(r,-r*0.4);ctx.lineTo(r,r*0.7);ctx.fill();}
  ctx.restore();
}
function beacon(ctx,g,b,st,t){
  const gy=groundAt(b.x),sy=BEACON_STYLE[b.key],act=st!=='dormant',lit=st==='lit',pu=0.72+0.28*Math.sin(t*2.6),stn=act?['#8d86ae','#5a5482','#363258']:['#5d5a80','#3d3a60','#262444'];
  ctx.save();ctx.translate(b.x,gy);
  if(act){ctx.save();ctx.globalCompositeOperation='lighter';const pg=ctx.createRadialGradient(0,2,4,0,2,190);pg.addColorStop(0,rgba(sy.glow,lit?0.42:0.22));pg.addColorStop(1,rgba(sy.glow,0));ctx.fillStyle=pg;ctx.beginPath();ctx.ellipse(0,2,190,34,0,0,TAU);ctx.fill();ctx.restore();}
  ctx.fillStyle=stn[1];ctx.beginPath();ctx.moveTo(-62,4);ctx.lineTo(-54,-14);ctx.lineTo(54,-14);ctx.lineTo(62,4);ctx.fill();ctx.fillStyle=stn[0];ctx.fillRect(-54,-16,108,5);
  ctx.fillStyle=stn[1];ctx.beginPath();ctx.moveTo(-46,-16);ctx.lineTo(-38,-32);ctx.lineTo(38,-32);ctx.lineTo(46,-16);ctx.fill();ctx.fillStyle=stn[0];ctx.fillRect(-38,-34,76,5);
  ctx.fillStyle=stn[1];ctx.beginPath();ctx.moveTo(-25,-34);ctx.lineTo(-17,-126);ctx.lineTo(17,-126);ctx.lineTo(25,-34);ctx.fill();
  ctx.fillStyle='#1c1a3a';roundRect(ctx,-6,-120,12,78,6);ctx.fill();ctx.fillStyle=rgba(sy.rune,act?(lit?1:0.55*pu):0.2);
  for(let k=0;k<4;k++){const ry=-112+k*17;ctx.beginPath();ctx.moveTo(-2.6,ry);ctx.lineTo(2.6,ry+6);ctx.lineTo(-2.6,ry+12);ctx.lineTo(2.6,ry+12);ctx.closePath();ctx.fill();}
  if(act)drawGlow(ctx,0,-80,44,sy.rune,lit?0.6:0.36*pu);
  ctx.fillStyle=stn[0];ctx.beginPath();ctx.moveTo(-32,-124);ctx.lineTo(32,-124);ctx.lineTo(26,-138);ctx.lineTo(-26,-138);ctx.fill();
  ctx.fillStyle=act?'#2c2a56':'#22203e';ctx.beginPath();ctx.arc(0,-131,11,0,TAU);ctx.fill();glyph(ctx,b.style,0,-131,7,act?sy.glow:'#6f6b92');
  const gl=ctx.createLinearGradient(0,-184,0,-140);
  if(lit){gl.addColorStop(0,'#ffe7ac');gl.addColorStop(0.5,sy.glow);gl.addColorStop(1,sy.main);}else if(act){gl.addColorStop(0,'#ffe6b0');gl.addColorStop(1,'#b8743c');}else{gl.addColorStop(0,'#3a3f70');gl.addColorStop(1,'#20244a');}
  ctx.fillStyle=gl;roundRect(ctx,-19,-184,38,44,5);ctx.fill();ctx.strokeStyle=act?'#e0b872':'#4e4b78';ctx.lineWidth=4;ctx.strokeRect(-22,-186,44,48);
  ctx.strokeStyle=act?'rgba(72,44,36,0.75)':'rgba(20,16,44,0.65)';ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(0,-186);ctx.lineTo(0,-138);ctx.moveTo(-20,-162);ctx.lineTo(20,-162);ctx.stroke();
  const rf=ctx.createLinearGradient(0,-220,0,-184);rf.addColorStop(0,act?'#5d69a8':'#3f4478');rf.addColorStop(1,act?'#262c58':'#1c2046');
  ctx.fillStyle=rf;ctx.beginPath();ctx.moveTo(-48,-180);ctx.quadraticCurveTo(-36,-190,-28,-188);ctx.lineTo(-14,-202);ctx.lineTo(0,-214);ctx.lineTo(14,-202);ctx.lineTo(28,-188);ctx.quadraticCurveTo(36,-190,48,-180);ctx.quadraticCurveTo(34,-178,26,-184);ctx.lineTo(-26,-184);ctx.quadraticCurveTo(-34,-178,-48,-180);ctx.fill();
  ctx.strokeStyle=act?rgba(sy.glow,0.7):'rgba(150,150,200,0.4)';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-46,-181);ctx.quadraticCurveTo(-12,-190,0,-212);ctx.quadraticCurveTo(12,-190,46,-181);ctx.stroke();
  ctx.fillStyle=act?'#ffd27a':'#55528a';ctx.beginPath();ctx.arc(0,-219,4.6,0,TAU);ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-214);ctx.lineTo(0,-230);ctx.stroke();
  if(act)drawGlow(ctx,0,-164,lit?76:64,sy.glow,lit?0.42:0.38*pu);
  if(lit){
    drawBeam(ctx,0,-206,46,560,sy.glow,0.56);drawBeam(ctx,0,-206,17,430,'#fff6d8',0.46);drawGlow(ctx,0,-206,54,sy.glow,0.5+0.08*Math.sin(t*6));
    flame(ctx,0,-190,1.32,t,sy.main,sy.glow);flame(ctx,-14,-182,0.6,t+1.3,sy.main,sy.glow);flame(ctx,15,-183,0.68,t+2.1,sy.main,sy.glow);
    for(let k=0;k<3;k++){const ph=(t*0.5+k*0.33)%1;drawGlow(ctx,Math.sin(k*2.4+t*0.6)*(20+ph*26),-210-ph*100,6.5*(1-ph*0.5),sy.glow,0.7*(1-ph));}
  }else if(act)flame(ctx,0,-160,0.6+0.05*Math.sin(t*5),t,sy.main,'#fff0c8');
  else{ctx.strokeStyle='rgba(170,180,230,0.28)';ctx.lineWidth=3;ctx.lineCap='round';const sw=Math.sin(t*1.2+b.x)*6;ctx.beginPath();ctx.moveTo(0,-186);ctx.quadraticCurveTo(8+sw,-204,sw*0.6,-228);ctx.stroke();}
  ctx.restore();
}
function crown(ctx,g,st,t){
  const gy=groundAt(14300),n=litCount(g),aw=st!=='dormant',lit=st==='lit',stn=['#b1a6c8','#6f6796','#3d3866'];
  ctx.save();ctx.translate(14300,gy);
  for(const[w,h]of[[128,14],[96,28]]){ctx.fillStyle=stn[1];ctx.beginPath();ctx.moveTo(-w,h);ctx.lineTo(-w+10,h-14);ctx.lineTo(w-10,h-14);ctx.lineTo(w,h);ctx.fill();ctx.fillStyle=stn[0];ctx.fillRect(-w+10,h-17,(w-10)*2,4);}
  for(let k=0;k<4;k++){
    const sx=-56+k*37,key=['ember','root','tide','gale'][k],on=g.lit[key],col=BEACON_STYLE[key].glow;
    ctx.fillStyle='#26244a';ctx.beginPath();ctx.arc(sx,-22,8,0,TAU);ctx.fill();
    if(on){ctx.fillStyle=col;ctx.beginPath();ctx.arc(sx,-22,5.4,0,TAU);ctx.fill();drawGlow(ctx,sx,-22,30,col,0.75+0.2*Math.sin(t*3+k));}else{ctx.fillStyle='#141430';ctx.beginPath();ctx.arc(sx,-22,5,0,TAU);ctx.fill();}
  }
  const bg=ctx.createLinearGradient(-70,0,70,0);bg.addColorStop(0,stn[0]);bg.addColorStop(0.5,stn[1]);bg.addColorStop(1,stn[2]);
  ctx.fillStyle=bg;ctx.beginPath();ctx.moveTo(-44,-42);ctx.quadraticCurveTo(-52,-76,-84,-86);ctx.lineTo(84,-86);ctx.quadraticCurveTo(52,-76,44,-42);ctx.fill();
  ctx.fillStyle='#e6c07a';ctx.fillRect(-86,-91,172,8);ctx.fillStyle='#20204a';ctx.beginPath();ctx.ellipse(0,-92,74,11,0,0,TAU);ctx.fill();
  for(const d of[-1,1]){
    ctx.beginPath();ctx.moveTo(d*76,-88);ctx.quadraticCurveTo(d*108,-128,d*86,-178);ctx.quadraticCurveTo(d*78,-196,d*66,-184+Math.sin(t*1.4+d)*2);ctx.quadraticCurveTo(d*82,-134,d*48,-94);ctx.closePath();ctx.fillStyle=bg;ctx.fill();
    ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.arc(d*72,-186,5,0,TAU);ctx.fill();drawGlow(ctx,d*72,-186,20,'#ffe08a',0.5+0.2*Math.sin(t*2+d));
  }
  if(aw||lit){drawGlow(ctx,0,-104,lit?108:84,'#ffd98a',lit?0.4:0.36+0.14*Math.sin(t*2.2));flame(ctx,0,-98,lit?2.05:0.95,t,'#ff8a3c','#ffc75e');if(lit){flame(ctx,-27,-96,0.95,t+1.1,'#ff8a3c','#ffc75e');flame(ctx,29,-96,1.05,t+2.3,'#ff8a3c','#ffc75e');}}
  if(lit){drawBeam(ctx,0,-140,74,620,'#ffe6a8',0.6);drawBeam(ctx,0,-140,28,520,'#fff6d8',0.45);
    for(let k=0;k<5;k++){const ph=(t*0.45+k*0.2)%1;drawGlow(ctx,Math.sin(k*2.2+t*0.5)*(40+ph*70),-140-ph*190,9*(1-ph*0.5),'#ffe8b0',0.8*(1-ph));}
  }else if(!aw){drawGlow(ctx,0,-110,46,'#8f9be8',0.3+0.12*Math.sin(t*1.8));ctx.fillStyle='rgba(190,200,255,0.5)';ctx.font=OLD;ctx.textAlign='center';ctx.fillText(`${n} / 4`,0,-104);}
  ctx.restore();
}
function shrine(ctx,g,s,t){
  const gy=groundAt(s.x),lit=!!g.collected.shrines[s.key];
  ctx.save();ctx.translate(s.x,gy+2);
  ctx.fillStyle='#5a567e';ctx.beginPath();ctx.ellipse(0,0,30,9,0,0,TAU);ctx.fill();
  ctx.fillStyle='#75709c';ctx.beginPath();ctx.ellipse(-6,-10,20,12,0,0,TAU);ctx.fill();
  ctx.fillStyle='#3c3960';ctx.beginPath();ctx.ellipse(2,-30,16,7,0,0,TAU);ctx.fill();
  if(lit){drawGlow(ctx,2,-46,86,'#ffd98a',0.55+0.12*Math.sin(t*2.4+s.x));flame(ctx,2,-30,0.56,t,'#ffcf7a','#e8fbff');}
  else{ctx.fillStyle='#2d2a4c';ctx.beginPath();ctx.ellipse(2,-32,9,4,0,0,TAU);ctx.fill();ctx.strokeStyle='rgba(180,190,235,0.3)';ctx.lineWidth=2.4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(2,-34);ctx.quadraticCurveTo(8+Math.sin(t*1.4+s.x)*5,-48,2+Math.sin(t+s.x)*4,-58);ctx.stroke();}
  ctx.restore();
}
function waystone(ctx,g,w,t){
  const read=!!g.collected.lore[w.key],gc=read?'#7fd4c0':'#ffe08a',a=read?0.55:0.6+0.3*Math.sin(t*2.4+w.x);
  ctx.save();ctx.translate(w.x,groundAt(w.x)+2);
  ctx.fillStyle='#6c6690';ctx.beginPath();ctx.moveTo(-18,2);ctx.lineTo(-15,-58);ctx.quadraticCurveTo(0,-84,15,-58);ctx.lineTo(18,2);ctx.fill();
  drawGlow(ctx,0,-42,44,gc,0.32*a+0.1);ctx.strokeStyle=rgba(gc,a);ctx.lineWidth=2.6;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(0,-66);ctx.lineTo(0,-24);ctx.moveTo(-8,-56);ctx.lineTo(0,-48);ctx.lineTo(8,-56);ctx.moveTo(-8,-40);ctx.lineTo(8,-40);ctx.stroke();ctx.restore();
}
function signpost(ctx,g,sp){
  const x=sp.x,gy=groundAt(x)+2;
  ctx.strokeStyle='#5a3f38';ctx.lineWidth=5.5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,gy);ctx.lineTo(x,gy-62);ctx.stroke();
  for(const d of[1,-1]){const yy=d>0?gy-56:gy-40;ctx.fillStyle='#8a5a3e';ctx.beginPath();ctx.moveTo(x-d*8,yy-8);ctx.lineTo(x+d*42,yy-8);ctx.lineTo(x+d*52,yy);ctx.lineTo(x+d*42,yy+8);ctx.lineTo(x-d*8,yy+8);ctx.closePath();ctx.fill();drawGlow(ctx,x+d*28,yy,14,'#ffd98a',0.4);}
}
function tideShrine(ctx,g,t){
  const gy=groundAt(BELL.x),rung=g.quests.bell,aw=g.collected.buoy.filter(Boolean).length>=3,sw=rung?Math.sin(t*5.5)*0.09*Math.max(0,0.4+0.6*Math.sin(t*0.9)):Math.sin(t*1.1)*0.025;
  ctx.save();ctx.translate(BELL.x,gy+2);
  ctx.fillStyle='#4c486e';ctx.beginPath();ctx.ellipse(0,2,56,11,0,0,TAU);ctx.fill();ctx.fillStyle='#6a6590';ctx.fillRect(-34,-8,68,9);
  ctx.strokeStyle='#7a5a48';ctx.lineWidth=9;ctx.lineCap='round';for(const d of[-1,1]){ctx.beginPath();ctx.moveTo(d*40,-6);ctx.quadraticCurveTo(d*46,-54,d*36,-96);ctx.stroke();}
  ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(-52,-90);ctx.quadraticCurveTo(0,-112,52,-90);ctx.stroke();
  ctx.strokeStyle='#e2c690';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-34,-84);ctx.quadraticCurveTo(0,-74,34,-84);ctx.stroke();
  ctx.save();ctx.translate(0,-86);ctx.rotate(sw);
  ctx.strokeStyle='#3c3044';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,14);ctx.stroke();
  ctx.fillStyle='#d9a458';ctx.beginPath();ctx.moveTo(-10,14);ctx.quadraticCurveTo(-20,20,-21,44);ctx.lineTo(21,44);ctx.quadraticCurveTo(20,20,10,14);ctx.closePath();ctx.fill();
  ctx.fillStyle='#ffe9b8';ctx.fillRect(-23,43,46,5);drawGlow(ctx,0,34,rung?86:40,rung?'#9fe0ff':aw?'#bfefff':'#5576a8',rung?0.6+0.2*Math.sin(t*3):aw?0.35:0.2);ctx.restore();
  for(const d of[-1,1]){drawGlow(ctx,d*38,-92,32,aw?'#9fe0ff':'#6f8fd0',aw?0.55:0.28);ctx.fillStyle=aw?'#c8f0ff':'#7f9fd8';roundRect(ctx,d*38-6,-100,12,16,5);ctx.fill();}
  ctx.restore();
}
function orrery(ctx,g,t){
  const set=g.quests.orrery,n=g.collected.shard.filter(Boolean).length,cy=-84,sp=set?1.6:0.5;
  ctx.save();ctx.translate(ORRERY.x,322);
  ctx.fillStyle='#7d76a4';ctx.fillRect(-17,-46,34,36);ctx.fillStyle='#d9b46e';ctx.fillRect(-21,-52,42,7);
  drawGlow(ctx,0,cy,set?110:52,set?'#ffe6a8':'#b9a8ff',(set?0.7:0.34)+0.12*Math.sin(t*2.4));
  ctx.strokeStyle='#d9b46e';ctx.lineWidth=3.2;for(let k=0;k<2;k++){const a=t*sp*(0.7+k*0.3)+k*1.1;ctx.beginPath();ctx.ellipse(0,cy,36-k*8,(36-k*8)*(0.34+0.26*Math.abs(Math.cos(a))),a,0,TAU);ctx.stroke();}
  ctx.fillStyle=set?'#fff3cf':n>0?'#cfc0ff':'#6f7ab8';ctx.beginPath();ctx.arc(0,cy,8+(set?2:0),0,TAU);ctx.fill();
  for(let k=0;k<Math.max(n,set?3:0);k++){const a=t*sp*1.4+k*(TAU/3),px=Math.cos(a)*34,py=cy+Math.sin(a)*13;ctx.fillStyle=set?'#fff6d8':'#cfc0ff';ctx.beginPath();ctx.arc(px,py,4.5,0,TAU);ctx.fill();}
  if(set)drawBeam(ctx,0,cy-20,30,260,'#ffe6a8',0.5);ctx.restore();
}
function sprig(ctx,g,c,i,t){
  if(g.collected.tinder[i])return;
  const x=c.x,y=c.y+Math.sin(t*2+c.ph)*1.6;
  drawGlow(ctx,x,y-6,36,'#ffb347',0.46+0.12*Math.sin(t*3+i));
  ctx.strokeStyle='#8a6a3c';ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(x,y+12);ctx.lineTo(x,y-8);ctx.stroke();
  ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(x-7,y-6,5,0,TAU);ctx.arc(x+7,y-3,5,0,TAU);ctx.arc(x,y-13,4.5,0,TAU);ctx.fill();
  ctx.fillStyle='#fff6d8';ctx.beginPath();ctx.arc(x,y-12,2.2,0,TAU);ctx.fill();
}
function chime(ctx,g,c,i,t){
  const rung=g.collected.chime[i],env=c.swing>0?c.swing*Math.sin(t*12)*0.34*c.swingDir:0,ang=Math.sin(t*1.7+c.ph)*0.09+env,x=c.x,y=c.y;
  drawGlow(ctx,x,y+26,rung?46:36,'#ffe6a8',rung?0.42+0.14*Math.sin(t*4+i):0.3+0.12*Math.sin(t*2.4+i));
  ctx.strokeStyle='#3a2c3a';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x+10,y-46);ctx.quadraticCurveTo(x+2,y-42,x,y-34);ctx.stroke();
  ctx.save();ctx.translate(x,y-34);ctx.rotate(ang);
  ctx.strokeStyle='#e2c690';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,12);ctx.stroke();
  ctx.fillStyle='#8a5a3e';roundRect(ctx,-15,12,30,7,3);ctx.fill();
  const cols=[['#ffe6a8','#b98a44'],['#d8f0ff','#6f8fb8'],['#ffd0c8','#b8706a'],['#e6dcff','#7f6fb8']];
  for(let k=0;k<4;k++){const tx=-11+k*7.4,len=22+(k%2)*9,gr=ctx.createLinearGradient(tx-2,19,tx+2,19+len);gr.addColorStop(0,cols[k][0]);gr.addColorStop(1,cols[k][1]);ctx.fillStyle=gr;roundRect(ctx,tx-2.5,19,5,len,2.5);ctx.fill();}
  ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(0,20,3.4,0,TAU);ctx.fill();
  ctx.strokeStyle='#ff9fb8';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(0,22);ctx.quadraticCurveTo(6,32,2+Math.sin(t*3)*3,42);ctx.stroke();ctx.restore();
  if(!rung){ctx.fillStyle=`rgba(255,246,220,${0.5+0.3*Math.sin(t*3+i)})`;ctx.beginPath();ctx.arc(x+3,y+8,2,0,TAU);ctx.fill();}
}
function glowBox(ctx,x,y,w,h,r,fill,stroke,lw=1){roundRect(ctx,x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}}
function buoy(ctx,g,c,i,t){
  const lit=g.collected.buoy[i],y=c.y+Math.sin(t*1.9+c.ph)*3,x=c.x,ly=y-46;
  ctx.fillStyle='#8a5a3e';ctx.beginPath();ctx.ellipse(x,y-1,20,6,0,0,TAU);ctx.fill();ctx.fillStyle='#5a4038';ctx.fillRect(x-3,y-34,6,32);
  drawGlow(ctx,x,ly,lit?104+12*Math.sin(t*3):40,lit?'#ffd27a':'#6fa8e8',lit?0.75:0.3);
  if(lit)drawBeam(ctx,x,ly,28,280,'#ffe1a0',0.5);
  glowBox(ctx,x-11,ly-12,22,24,6,lit?'#fff0c0':'#3c4c7c',lit?'#ffd27a':'#4c5a8c',3);
  if(lit){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,ly,6,0,TAU);ctx.fill();}
}
function shard(ctx,g,c,i,t){
  if(g.collected.shard[i])return;
  const x=c.x,y=c.y+Math.sin(t*1.8+c.ph)*5;
  drawGlow(ctx,x,y,54+8*Math.sin(t*2.6+i),'#d8c4ff',0.6);
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*0.9+c.ph)*0.35);
  ctx.fillStyle='#d8c4ff';ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(12,-4);ctx.lineTo(0,22);ctx.lineTo(-12,-4);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.7)';ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(4,-4);ctx.lineTo(0,22);ctx.lineTo(-2,-4);ctx.closePath();ctx.fill();ctx.restore();
}
function mote(ctx,g,c,i,t){
  if(g.collected.motes[i])return;
  const x=c.x+Math.sin(t*0.9+c.ph)*9,y=c.y+Math.sin(t*1.7+c.ph*1.3)*7,pu=0.62+0.38*Math.sin(t*3+c.ph);
  drawGlow(ctx,x,y,30+8*pu,'#ffe28a',0.5+0.2*pu);drawGlow(ctx,x,y,12,'#fffbe6',0.9);
  ctx.fillStyle='#fff8d8';ctx.beginPath();ctx.arc(x,y,3.6,0,TAU);ctx.fill();
}
function objective(ctx,g,t){
  const info=activeQuest(g),tx=info.targetX;if(Math.abs(tx-g.player.x)<46)return;
  let ty;
  if(info.phase==='meet')ty=groundAt(tx)-132;
  else if(info.phase==='gather'){
    const c=info.def.collect,ix=c==='chime'?[5020,5620,4650].indexOf(tx):c==='shard'?[11330,12170,11985].indexOf(tx):0;
    ty=c==='chime'?[310,214,268][ix]-62:c==='shard'?[332,228,210][ix]-54:c==='buoy'?WORLD.waterY-118:groundAt(tx)-92;
  }else if(info.phase==='awaken')ty=groundAt(tx)-(info.def.special==='bell'?150:140);
  else if(info.phase==='kindle')ty=groundAt(tx)-(info.key==='crown'?292:262);
  else ty=groundAt(tx)-180;
  if(ty>700)return;
  const y=ty+Math.sin(t*2.4)*6,pu=0.6+0.4*Math.sin(t*3.2);
  drawGlow(ctx,tx,y,34+pu*8,'#ffd27a',0.55);
  ctx.save();ctx.translate(tx,y);ctx.fillStyle='#fff0b8';ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(8,0);ctx.lineTo(0,11);ctx.lineTo(-8,0);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#ffd27a';ctx.lineWidth=2;ctx.globalAlpha=0.7;ctx.beginPath();ctx.arc(0,0,17+pu*4,0,TAU);ctx.stroke();ctx.restore();
}
export function paintLandmarks(ctx,g,pal,v){
  const t=g.clock;
  if(FIRST_LAMP.x>v.x0-90&&FIRST_LAMP.x<v.x1+90)lampPost(ctx,FIRST_LAMP.x,t,g.quests.lamp,1.45);
  for(const s of SHRINES)if(s.x>v.x0-70&&s.x<v.x1+70)shrine(ctx,g,s,t);
  for(const w of WAYSTONES)if(w.x>v.x0-60&&w.x<v.x1+60)waystone(ctx,g,w,t);
  for(const sp of SIGNPOSTS)if(sp.x>v.x0-60&&sp.x<v.x1+60)signpost(ctx,g,sp,t);
  if(v.x0<9220&&v.x1>9020)tideShrine(ctx,g,t);
  if(v.x0<12340&&v.x1>12150)orrery(ctx,g,t);
  for(const b of BEACONS){if(b.x<v.x0-120||b.x>v.x1+120)continue;if(b.key==='crown')crown(ctx,g,beaconStatus(g,'crown'),t);else beacon(ctx,g,b,beaconStatus(g,b.key),t);}
  const c=g.collectibles;
  for(let i=0;i<3;i++){
    if(c.tinder[i].x>v.x0-60&&c.tinder[i].x<v.x1+60)sprig(ctx,g,c.tinder[i],i,t);
    if(c.chime[i].x>v.x0-80&&c.chime[i].x<v.x1+80)chime(ctx,g,c.chime[i],i,t);
    if(c.buoy[i].x>v.x0-80&&c.buoy[i].x<v.x1+80)buoy(ctx,g,c.buoy[i],i,t);
    if(c.shard[i].x>v.x0-60&&c.shard[i].x<v.x1+60)shard(ctx,g,c.shard[i],i,t);
  }
  for(let i=0;i<c.motes.length;i++)if(c.motes[i].x>v.x0-50&&c.motes[i].x<v.x1+50)mote(ctx,g,c.motes[i],i,t);
  if(!g.ending.active&&g.screen==='play')objective(ctx,g,t);
}
export function paintWorldLabels(ctx,g,v){
  if(g.ending.active||(g.screen!=='play'&&!g.atlasOpen))return;
  for(const b of BEACONS){
    if(b.x<v.x0-100||b.x>v.x1+100||Math.abs(b.x-g.player.x)>640)continue;
    const st=beaconStatus(g,b.key);
    if(st==='lit'&&Math.abs(b.x-g.player.x)>380)continue;
    const text=b.name,sub=st==='awake'?'Đã thức, thắp được rồi':'',x=b.x,y=groundAt(b.x)-(b.key==='crown'?318:st==='lit'?300:262),color=st==='lit'?'#ffe6ad':'#f7ecd6';
    ctx.save();ctx.font=OLD;ctx.textAlign='center';ctx.textBaseline='alphabetic';
    const w=Math.max(ctx.measureText(text).width,sub?ctx.measureText(sub).width:0)+52;
    ctx.fillStyle='rgba(8,10,26,0.55)';roundRect(ctx,x-w/2,y-21,w,sub?40:27,12);ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.32)';ctx.lineWidth=1;ctx.stroke();
    ctx.fillStyle=color;ctx.fillText(text,x,y-2);
    ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.moveTo(x-w/2+12,y-11);ctx.lineTo(x-w/2+17,y-6);ctx.lineTo(x-w/2+12,y-1);ctx.lineTo(x-w/2+7,y-6);ctx.closePath();ctx.fill();
    if(sub){ctx.font=SANS;ctx.fillStyle='rgba(255,226,170,0.85)';ctx.fillText(sub,x,y+12);}ctx.restore();
  }
}
