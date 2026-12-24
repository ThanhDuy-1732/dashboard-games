import { FONT, WORLD } from './config.js';
import { groundAt, npcY } from './terrain.js';
import { NPCS } from './world-data.js';
import { TAU, clamp, drawGlow, roundRect } from './util.js';
const C={cloak:'#e4573d',cdark:'#982b36',clite:'#ff8a5e',cream:'#f7e9cc',tunic:'#f1dfbd',fur:'#e8903f',boot:'#3c2b3a',hood:'#2a4c66',hlite:'#3f7592',wood:'#6b4a34',brass:'#c9954a',ink:'#1c1530'};
function limb(ctx,x1,y1,x2,y2,w,c){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function lantern(ctx,x,y,t,s=1,g=1){
  const fl=0.86+0.14*Math.sin(t*5.2+x*0.1)+0.05*Math.sin(t*11.7);
  drawGlow(ctx,x,y,62*s*fl,'#ffbf66',0.38*g);drawGlow(ctx,x,y,22*s*fl,'#fff0c0',0.42*g);
  ctx.strokeStyle='#3c2a2a';ctx.lineWidth=2*s;ctx.beginPath();ctx.moveTo(x,y-15*s);ctx.lineTo(x,y-9*s);ctx.stroke();
  ctx.fillStyle=C.brass;ctx.fillRect(x-7*s,y-10*s,14*s,3*s);ctx.fillRect(x-6*s,y+8*s,12*s,3*s);
  ctx.fillStyle='#ffe6a8';roundRect(ctx,x-5.5*s,y-7*s,11*s,15*s,3*s);ctx.fill();
  ctx.fillStyle='rgba(255,255,240,0.85)';roundRect(ctx,x-2.6*s,y-3*s,5.2*s,8*s,2*s);ctx.fill();
}
function scarf(ctx,x,y,len,t,sp,up=0){
  for(let k=0;k<3;k++){
    const l=len*(1-k*0.14),w1=Math.sin(t*(4+sp*4)-k*0.9)*(5+sp*5)+up*6,w2=Math.cos(t*(5+sp*3)-k*1.2)*(7+sp*7)+up*10;
    ctx.strokeStyle=k===0?C.cloak:k===1?C.clite:C.cdark;ctx.lineWidth=8-k*1.8;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x,y+k*2);ctx.quadraticCurveTo(x-l*0.55,y+w1*0.5-4+k*3,x-l,y+w2+k*5);ctx.stroke();
  }
}
function head(ctx,t,hx,hy,lean=0){
  ctx.save();ctx.translate(hx,hy);ctx.rotate(lean);
  for(const[ex,ey,a]of[[-9,-13,-0.28],[8,-14,0.24]]){ctx.save();ctx.translate(ex,ey);ctx.rotate(a);ctx.fillStyle=C.fur;ctx.beginPath();ctx.moveTo(-6,4);ctx.lineTo(0,-15);ctx.lineTo(6,4);ctx.closePath();ctx.fill();ctx.restore();}
  ctx.fillStyle=C.hood;ctx.beginPath();ctx.arc(-2,-1,15.5,0.35,Math.PI+1.5);ctx.lineTo(-8,12);ctx.lineTo(-16,6);ctx.closePath();ctx.fill();
  ctx.strokeStyle=C.hlite;ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(-2,-1,14.6,2.2,3.9);ctx.stroke();
  ctx.fillStyle=C.cream;ctx.beginPath();ctx.ellipse(1.5,0,13.5,12.5,0.06,0,TAU);ctx.fill();
  ctx.fillStyle=C.fur;ctx.beginPath();ctx.ellipse(6,1,9,7,0.1,-0.6,1.9);ctx.fill();
  ctx.fillStyle=C.cream;ctx.beginPath();ctx.ellipse(11,4,6.5,5,0.1,-0.8,1.9);ctx.fill();
  ctx.fillStyle=C.ink;
  if(Math.sin(t*0.9+1.3)>0.985)ctx.fillRect(6,-3.5,5,1.6);else{ctx.beginPath();ctx.ellipse(8.4,-3.4,2.3,3,0,0,TAU);ctx.fill();}
  ctx.fillStyle='#2a1a24';ctx.beginPath();ctx.ellipse(16.2,3.2,2.4,1.9,0.2,0,TAU);ctx.fill();
  ctx.fillStyle='rgba(255,140,120,0.35)';ctx.beginPath();ctx.ellipse(5.5,4,3.4,2.2,0,0,TAU);ctx.fill();
  ctx.restore();
}
export function drawAurel(ctx,g){
  const p=g.player,t=g.clock,a=p.anim;
  if(p.mode==='skiff')return;
  if(p.grounded||p.mode==='climb'){ctx.fillStyle='rgba(6,8,24,0.38)';ctx.beginPath();ctx.ellipse(p.x,p.y+3,23,6.5,0,0,TAU);ctx.fill();}
  ctx.save();ctx.translate(p.x,p.y);
  if(p.invuln>0&&Math.floor(p.invuln*16)%2===0)ctx.globalAlpha=0.62;
  if(p.mode==='climb'){
    const c=Math.sin(a.climb),c2=Math.cos(a.climb);
    ctx.strokeStyle=C.wood;ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(8,-6);ctx.lineTo(14,-86);ctx.stroke();lantern(ctx,15,-72,t,0.7,0.9);
    limb(ctx,-3,-28,-7+c*4,-4-Math.max(0,c)*9,9,C.boot);limb(ctx,4,-28,8-c*4,-4-Math.max(0,-c)*9,9,C.boot);
    ctx.fillStyle=C.cloak;roundRect(ctx,-11,-62,22,36,8);ctx.fill();ctx.fillStyle=C.tunic;roundRect(ctx,-6,-58,13,28,6);ctx.fill();
    limb(ctx,-4,-54,-14,-72+c2*7,7,C.cream);limb(ctx,5,-54,14,-66-c2*7,7,C.cream);head(ctx,t,0,-72,0.16);ctx.restore();return;
  }
  const sp=clamp(Math.abs(p.vx)/330,0,1.2),land=p.anim.land>0?p.anim.land/0.22:0;
  const bob=p.grounded?Math.sin(a.phase*2)*1.7*a.walk+Math.sin(a.idle*2.3)*1.1*(1-a.walk):0;
  ctx.save();ctx.scale(p.dir,1);ctx.translate(0,-bob+land*5);ctx.scale(1+land*0.12,1-land*0.16);
  if(p.glide){
    ctx.rotate(0.08+clamp(p.vx*p.dir/1000,-0.18,0.18));ctx.translate(0,-18+Math.sin(t*6)*1.5);
    const sv=Math.sin(t*3.1)*6,wv=Math.sin(t*5)*3;
    ctx.strokeStyle=C.fur;ctx.lineWidth=13;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-8,-22);ctx.quadraticCurveTo(-26,-18,-36,-34+sv*0.4);ctx.stroke();
    ctx.fillStyle=C.cdark;ctx.beginPath();ctx.moveTo(2,-48);ctx.quadraticCurveTo(-46,-58+wv,-84,-34+wv);ctx.quadraticCurveTo(-58,-14,-18,-22);ctx.closePath();ctx.fill();
    ctx.strokeStyle=C.cream;ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(0,-46);ctx.quadraticCurveTo(-46,-50+wv,-80,-34+wv);ctx.stroke();
    ctx.strokeStyle='rgba(255,230,200,0.45)';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-8,-42);ctx.lineTo(-52,-34+wv);ctx.moveTo(-18,-30);ctx.lineTo(-44,-24);ctx.stroke();
    const wg=ctx.createLinearGradient(0,-50,62,-20);wg.addColorStop(0,C.clite);wg.addColorStop(0.6,C.cloak);wg.addColorStop(1,C.cdark);
    ctx.fillStyle=wg;ctx.beginPath();ctx.moveTo(0,-50);ctx.quadraticCurveTo(34,-58+wv*0.6,64,-40+wv*0.5);ctx.quadraticCurveTo(40,-22,6,-30);ctx.closePath();ctx.fill();
    ctx.strokeStyle=C.cream;ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(2,-49);ctx.quadraticCurveTo(34,-54+wv*0.6,62,-40+wv*0.5);ctx.stroke();
    limb(ctx,-4,-26,-20,-8,8.5,C.boot);limb(ctx,2,-26,-12,-2,8.5,C.boot);
    ctx.fillStyle=C.tunic;roundRect(ctx,-8,-56,19,32,8);ctx.fill();ctx.fillStyle='#c9985a';ctx.fillRect(-8,-32,19,4);
    scarf(ctx,-2,-52,42,t,0.7,0.6);head(ctx,t,6,-64,0.14);
    ctx.strokeStyle=C.wood;ctx.lineWidth=4.4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(2,-34);ctx.quadraticCurveTo(28,-44,52,-52);ctx.stroke();
    limb(ctx,4,-44,26,-42,7,C.cream);lantern(ctx,57,-36,t,0.82,0.85);ctx.restore();ctx.restore();return;
  }
  ctx.rotate(p.grounded?clamp(p.vx*p.dir/3600,-0.05,0.07)*a.walk:clamp(-p.vy/5200,-0.08,0.1));
  const sw=Math.sin(t*3.1)*6,lf=p.grounded?0:-14;
  ctx.strokeStyle=C.fur;ctx.lineWidth=13;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-9,-34);ctx.quadraticCurveTo(-27,-30,-37,-46+sw*0.4+lf);ctx.stroke();
  ctx.strokeStyle='#f8ecd4';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-37,-46+sw*0.4+lf);ctx.quadraticCurveTo(-45,-54+lf,-42,-61+sw*0.3+lf);ctx.stroke();
  const air=!p.grounded;
  for(let k=0;k<2;k++){
    const ph=a.phase+k*Math.PI,swg=Math.sin(ph)*13*a.walk,lf2=Math.max(0,Math.cos(ph))*6.5*a.walk,hx=k?5:-5;
    const fx=air?hx+(k?8:-9)+clamp(p.vx/90,-6,6)*(k?1:-0.4):hx+swg,fy=air?(k?-9:-4)-Math.max(0,-p.vy)*0.012:-2-lf2;
    limb(ctx,hx,-31,fx,fy,9.5,k?C.boot:'#2f2230');
    if(!air){ctx.fillStyle=k?C.boot:'#2f2230';ctx.beginPath();ctx.ellipse(fx+3,fy+1,7.5,4.2,0,0,TAU);ctx.fill();}
  }
  const fl=Math.sin(t*6+a.phase)*(2+sp*5)+(air?8:0);
  ctx.fillStyle=C.cdark;ctx.beginPath();ctx.moveTo(-4,-57);ctx.quadraticCurveTo(-20-sp*14,-42+fl*0.4,-26-sp*22,-18-fl);ctx.quadraticCurveTo(-12,-20,-2,-30);ctx.closePath();ctx.fill();
  const tg=ctx.createLinearGradient(-10,-58,12,-28);tg.addColorStop(0,C.cream);tg.addColorStop(1,'#cdb891');ctx.fillStyle=tg;roundRect(ctx,-9,-58,20,32,8);ctx.fill();
  ctx.fillStyle='#b9834c';ctx.fillRect(-9,-34,20,4.5);ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(3,-32,2.4,0,TAU);ctx.fill();
  ctx.fillStyle=C.cloak;ctx.beginPath();ctx.moveTo(-8,-58);ctx.quadraticCurveTo(-16,-46,-18-sp*6,-32+fl*0.4);ctx.quadraticCurveTo(-6,-38,0,-50);ctx.closePath();ctx.fill();
  scarf(ctx,-1,-56,30+sp*22,t,sp,air?0.4:0);head(ctx,t,4,-72,air?-0.06:0.04);
  const hdX=air?13:10+Math.sin(a.phase)*2.5*a.walk,hdY=air?-52:-45+Math.cos(a.phase*2)*1.5*a.walk;
  ctx.strokeStyle=C.wood;ctx.lineWidth=4.6;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(air?15:9,air?-30:-6);ctx.quadraticCurveTo(16,-64,27,-88);ctx.quadraticCurveTo(30,-97,36,-94);ctx.stroke();
  lantern(ctx,36,-82+Math.sin(t*3.4+a.phase)*1.6,t,1,1);
  limb(ctx,3,-52,hdX,hdY,7.5,C.cream);ctx.fillStyle='#3c2b3a';ctx.beginPath();ctx.arc(hdX,hdY,4,0,TAU);ctx.fill();
  ctx.restore();ctx.restore();
}
export function drawSkiff(ctx,g){
  const sk=g.skiff,t=g.clock,x=sk.x,y=WORLD.waterY+sk.bob,riding=sk.riding;
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*1.3)*0.025+sk.rock*0.02*Math.sin(t*9));
  ctx.fillStyle='#7a4c34';ctx.beginPath();ctx.moveTo(-62,-10);ctx.quadraticCurveTo(-50,14,-10,15);ctx.lineTo(28,15);ctx.quadraticCurveTo(58,12,72,-14);ctx.quadraticCurveTo(56,-6,36,-8);ctx.lineTo(-40,-8);ctx.quadraticCurveTo(-54,-8,-62,-10);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#e8c088';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-60,-9);ctx.quadraticCurveTo(-48,4,-12,6);ctx.lineTo(26,6);ctx.quadraticCurveTo(54,4,70,-13);ctx.stroke();
  ctx.strokeStyle='#5a3c2c';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(58,-8);ctx.quadraticCurveTo(68,-28,60,-46);ctx.stroke();lantern(ctx,61,-38,t,0.95,1);
  if(riding){
    const row=Math.sin(t*6.2)*sk.rock;
    ctx.strokeStyle=C.wood;ctx.lineWidth=4.4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-10,-30);ctx.lineTo(-34-row*10,12);ctx.stroke();
    ctx.save();ctx.translate(-6,2);
    ctx.fillStyle=C.tunic;roundRect(ctx,-7,-34,17,28,7);ctx.fill();
    scarf(ctx,-3,-32,24+Math.abs(sk.vx)*0.06,t,0.4,0.2);head(ctx,t,3,-46,0.04);
    ctx.strokeStyle=C.wood;ctx.lineWidth=4.2;ctx.beginPath();ctx.moveTo(10,-4);ctx.lineTo(16,-62);ctx.stroke();lantern(ctx,17,-58,t,0.7,0.8);ctx.restore();
  }
  ctx.restore();
}
function npcFigure(ctx,x,gy,coat,skin,hair,hat,flip=1,t=0){
  ctx.save();ctx.translate(x,gy+2);ctx.scale(flip,1);
  ctx.fillStyle='rgba(6,8,24,0.35)';ctx.beginPath();ctx.ellipse(0,2,24,6,0,0,TAU);ctx.fill();
  const b=Math.sin(t*1.6)*1.2;
  ctx.fillStyle=coat;ctx.beginPath();ctx.moveTo(-16,0);ctx.lineTo(-11+b*0.3,-58);ctx.lineTo(12,-58);ctx.lineTo(18,0);ctx.fill();
  ctx.fillStyle=hair;ctx.beginPath();ctx.arc(1,-72+b,13,Math.PI,0);ctx.fill();
  ctx.fillStyle=skin;ctx.beginPath();ctx.arc(1,-72+b,11.5,0,TAU);ctx.fill();
  ctx.fillStyle='#2c1e30';ctx.beginPath();ctx.arc(8,-73+b,1.9,0,TAU);ctx.fill();
  if(hat){ctx.fillStyle=hat;ctx.beginPath();ctx.arc(1,-82+b,10,Math.PI,0);ctx.fill();ctx.fillRect(-15,-83+b,32,5);}
  limb(ctx,4,-50+b,20,-46+b,7,coat);
  ctx.strokeStyle=C.wood;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(20,-2);ctx.lineTo(20,-72);ctx.quadraticCurveTo(20,-80,28,-78);ctx.stroke();
  lantern(ctx,30,-68,t,0.95,1);ctx.restore();
}
function nameTag(ctx,name,x,y){
  ctx.font=`600 15px ${FONT.serif}`;ctx.textAlign='center';ctx.textBaseline='alphabetic';
  const w=ctx.measureText(name).width+22;
  ctx.fillStyle='rgba(8,10,26,0.62)';roundRect(ctx,x-w/2,y-20,w,24,12);ctx.fill();ctx.strokeStyle='rgba(255,214,150,0.35)';ctx.lineWidth=1;ctx.stroke();
  ctx.fillStyle='#f7ecd6';ctx.fillText(name,x,y-3);
}
function fennel(ctx,t,x,gy){
  const y=gy-88+Math.sin(t*1.4)*2.5;
  ctx.fillStyle='#3a2e3c';ctx.beginPath();ctx.moveTo(x-24,gy+4);ctx.lineTo(x-18,gy-38);ctx.lineTo(x+18,gy-38);ctx.lineTo(x+26,gy+4);ctx.fill();
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='#3f6b5a';ctx.beginPath();ctx.ellipse(0,18,25,27,0,0,TAU);ctx.fill();ctx.fillStyle='#6a9a80';ctx.beginPath();ctx.ellipse(0,12,17,20,0,0,TAU);ctx.fill();
  for(const d of[-1,1]){ctx.beginPath();ctx.moveTo(d*20,-12);ctx.lineTo(d*26,-36);ctx.lineTo(d*8,-22);ctx.closePath();ctx.fillStyle='#3f6b5a';ctx.fill();ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(d*9.5,0,8.4,0,TAU);ctx.fill();ctx.fillStyle='#231a2c';ctx.beginPath();ctx.arc(d*9.5+1,0.5,4,0,TAU);ctx.fill();}
  ctx.fillStyle='#f0a860';ctx.beginPath();ctx.moveTo(-4,7);ctx.lineTo(4,7);ctx.lineTo(0,14);ctx.closePath();ctx.fill();
  ctx.restore();
}
function pike(ctx,t,x,gy){
  ctx.save();ctx.translate(x,gy+2);
  const b=Math.sin(t*1.3)*1.5;
  ctx.strokeStyle='#b98a4c';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-5,-38);ctx.lineTo(-6,-2);ctx.moveTo(6,-38);ctx.lineTo(8,-2);ctx.stroke();
  ctx.fillStyle='#5f7fa8';ctx.beginPath();ctx.ellipse(0,-52+b,21,19,-0.18,0,TAU);ctx.fill();
  ctx.fillStyle='#9fb9d8';ctx.beginPath();ctx.ellipse(4,-48+b,12,12,0,0,TAU);ctx.fill();
  ctx.fillStyle='#3f5a84';ctx.beginPath();ctx.moveTo(-10,-56+b);ctx.quadraticCurveTo(-34,-50+b,-38,-32+b);ctx.quadraticCurveTo(-20,-38+b,-8,-42+b);ctx.fill();
  ctx.strokeStyle='#6f8fb8';ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(10,-62+b);ctx.quadraticCurveTo(26,-74+b,18,-90+b);ctx.quadraticCurveTo(14,-98+b,22,-100+b);ctx.stroke();
  ctx.fillStyle='#7f9fc8';ctx.beginPath();ctx.ellipse(24,-102+b,10,8,0.2,0,TAU);ctx.fill();
  ctx.fillStyle='#f0d080';ctx.beginPath();ctx.moveTo(32,-104+b);ctx.lineTo(58,-98+b);ctx.lineTo(32,-97+b);ctx.closePath();ctx.fill();
  ctx.strokeStyle=C.wood;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-20,0);ctx.lineTo(-22,-72);ctx.quadraticCurveTo(-22,-80,-30,-78);ctx.stroke();lantern(ctx,-32,-68,t,0.9,0.9);
  ctx.restore();
}
export function drawNpcs(ctx,g,pal,v){
  const t=g.clock;
  for(const n of NPCS){
    if(n.x<v.x0-140||n.x>v.x1+140)continue;
    const gy=groundAt(n.x);
    if(n.look==='maren')npcFigure(ctx,n.x,gy,'#2c5e6e','#e9c7a6','#cfc3d6',null,-1,t);
    else if(n.look==='fennel')fennel(ctx,t,n.x,gy);
    else if(n.look==='pike')pike(ctx,t,n.x,gy);
    else npcFigure(ctx,n.x,gy,'#5a4a9e','#f0d2b0','#e8edf7','#3b3184',1,t);
    if(Math.abs(g.player.x-n.x)<230&&!g.ending.active&&g.screen==='play')nameTag(ctx,n.name,n.x,npcY(n)-106);
  }
}
