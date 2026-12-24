import { FONT, VIEW } from './config.js';
import { groundAt } from './terrain.js';
import { TAU, clamp01, hash1, wrap, rgba, drawGlow, makeCanvas, mulberry32 } from './util.js';
const flyCol=x=>x>3900&&x<6350?'#9ff0c8':x>7250&&x<10600?'#9fd8ff':x>13300?'#ffd9a0':'#ffe08a';
export function paintAmbient(ctx,g,pal,v){
  const t=g.clock;
  for(let x=Math.floor((v.x0-80)/88)*88;x<v.x1+80;x+=88){
    const h=hash1(x*0.173+9.1);if(h<0.45)continue;
    const gy=groundAt(x);if(gy>700&&!(x>7400&&x<10100))continue;
    const by=x>7400&&x<10100?612-h*70:gy-18-hash1(x*0.37+2)*100;
    const fx=x+Math.sin(t*0.5+h*20)*26+Math.sin(t*0.21+x)*10,fy=by+Math.sin(t*0.8+h*31)*13,a=0.35+0.45*(0.5+0.5*Math.sin(t*(1.4+h)+h*40));
    drawGlow(ctx,fx,fy,12+h*8,flyCol(x),a);ctx.fillStyle=`rgba(255,252,230,${a})`;ctx.beginPath();ctx.arc(fx,fy,1.5,0,TAU);ctx.fill();
  }
  if(v.x1>3900&&v.x0<6350)for(let i=0;i<12;i++){
    const x=wrap(Math.floor((v.x0-60)/150)*150+(i*150)%900+Math.sin(t*0.5+i*2)*30+(v.x0-60),v.x0-80,v.x1+80),gy=groundAt(x);
    if(gy>660)continue;const ph=(t*0.09+hash1(i*7.7+3))%1,y=gy-250+ph*240;
    ctx.fillStyle=i%3?'rgba(127,224,180,0.55)':'rgba(255,205,130,0.5)';ctx.beginPath();ctx.ellipse(x+Math.sin(t*0.8+i*1.7)*26,y,6,2.6,Math.sin(t*1.6+i),0,TAU);ctx.fill();
  }
  if(v.x1>10550&&v.x0<13320){
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(let i=0;i<7;i++){
      const wx=10550+((i*337+t*(120+i*14))%2760);if(wx<v.x0-80||wx>v.x1+80)continue;
      const wy=210+(i*53)%260+Math.sin(t*0.9+i)*16,len=46+(i%3)*22;
      ctx.strokeStyle=`rgba(220,232,255,${0.12+0.1*Math.sin(t*2+i)})`;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(wx-len,wy);ctx.quadraticCurveTo(wx-len*0.4,wy-9,wx,wy);ctx.quadraticCurveTo(wx+len*0.3,wy+5,wx+len*0.6,wy-4);ctx.stroke();
    }
    ctx.restore();
  }
}
export function paintFx(ctx,g,v){
  for(const r of g.rings){
    const a=clamp01(r.life/r.maxLife)*0.9;ctx.save();ctx.globalCompositeOperation='lighter';
    ctx.strokeStyle=rgba(r.color,a*0.85);ctx.lineWidth=3.2*(0.5+a*0.5);ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,TAU);ctx.stroke();
    ctx.strokeStyle=rgba('#fff6e0',a*0.5);ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(r.x,r.y,r.r*0.72,0,TAU);ctx.stroke();ctx.restore();
  }
  for(const p of g.particles){
    if(p.x<v.x0-60||p.x>v.x1+60)continue;
    const k=clamp01(p.life/p.max);
    if(p.kind==='confetti'){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.spin);ctx.globalAlpha=Math.min(1,k*2.2);ctx.fillStyle=p.color;ctx.fillRect(-p.size*0.6,-p.size*0.35,p.size*1.2,p.size*0.7);ctx.restore();}
    else if(p.kind==='puff'){ctx.fillStyle=rgba(p.color,0.26*k);ctx.beginPath();ctx.arc(p.x,p.y,p.size*(1.6-k*0.6),0,TAU);ctx.fill();}
    else if(p.kind==='drop'){ctx.fillStyle=rgba(p.color,0.7*k);ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,TAU);ctx.fill();}
    else if(p.add){drawGlow(ctx,p.x,p.y,p.size*5.5,p.color,k*0.85);ctx.fillStyle=rgba('#fffbe8',k*0.9);ctx.beginPath();ctx.arc(p.x,p.y,p.size*0.55,0,TAU);ctx.fill();}
  }
  ctx.save();ctx.font=`600 16px ${FONT.sans}`;ctx.textAlign='center';
  for(const p of g.popups){const k=clamp01(p.life/p.max);ctx.fillStyle=rgba(p.color,k);ctx.strokeStyle=`rgba(8,10,26,${0.55*k})`;ctx.lineWidth=3;ctx.strokeText(p.text,p.x,p.y);ctx.fillText(p.text,p.x,p.y);}
  ctx.restore();
}
let grain=null,vignette=null;
export function paintPost(ctx,g){
  if(!vignette){vignette=ctx.createRadialGradient(640,360,300,640,400,820);vignette.addColorStop(0,'rgba(4,6,18,0)');vignette.addColorStop(0.72,'rgba(4,6,18,0.16)');vignette.addColorStop(1,'rgba(4,6,18,0.52)');}
  ctx.fillStyle=vignette;ctx.fillRect(0,0,VIEW.w,VIEW.h);
  if(!grain){
    const c=makeCanvas(160,160),x=c.getContext('2d'),rnd=mulberry32(0x9e11);
    for(let i=0;i<2200;i++){const v=rnd();x.fillStyle=v>0.5?'rgba(255,246,230,0.05)':'rgba(6,8,20,0.06)';x.fillRect(Math.floor(rnd()*160),Math.floor(rnd()*160),1,1);}
    grain=ctx.createPattern(c,'repeat');
  }
  ctx.save();ctx.globalAlpha=0.55;ctx.fillStyle=grain;ctx.fillRect(0,0,VIEW.w,VIEW.h);ctx.restore();
  if(g.flashFx.a>0){ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=rgba(g.flashFx.color,g.flashFx.a*0.5);ctx.fillRect(0,0,VIEW.w,VIEW.h);ctx.restore();}
  if(g.fade.a>0){ctx.fillStyle=`rgba(6,7,20,${clamp01(g.fade.a)})`;ctx.fillRect(0,0,VIEW.w,VIEW.h);}
}
