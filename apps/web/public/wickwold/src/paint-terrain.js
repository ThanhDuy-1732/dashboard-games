import { WORLD } from './config.js';
import { PLATFORMS, LADDERS, BRIDGE, LAKE } from './world-data.js';
import { groundAt, bridgeY } from './terrain.js';
import { TAU, clamp, hash1, wrap, rgba, rgbCss, mixRgb, drawGlow, roundRect } from './util.js';
const BELLS=[6410,6600,6790,6975,7160,7240];
function soil(ctx,v,pal,x0,x1){
  const t=v.t,pts=[];for(let x=x0;x<=x1+10;x+=12)pts.push([x,groundAt(x)]);
  const g=ctx.createLinearGradient(0,380,0,820);g.addColorStop(0,rgbCss(mixRgb(pal[1],'#1d2648',0.55)));g.addColorStop(0.35,'#182040');g.addColorStop(0.75,'#0d122c');g.addColorStop(1,'#070a1c');
  ctx.beginPath();ctx.moveTo(pts[0][0],840);for(const[x,y]of pts)ctx.lineTo(x,y);ctx.lineTo(pts[pts.length-1][0],840);ctx.closePath();ctx.fillStyle=g;ctx.fill();
  ctx.save();ctx.clip();
  for(let y=470,k=0;y<820;y+=48,k++){ctx.strokeStyle=k%2?'rgba(255,255,255,0.035)':'rgba(0,0,0,0.12)';ctx.lineWidth=2;ctx.beginPath();for(let x=x0;x<=x1;x+=42){const yy=y+Math.sin(x*0.008+k*1.7)*9;ctx[x===x0?'moveTo':'lineTo'](x,yy);}ctx.stroke();}
  for(let i=0;i<24;i++){const x=x0+hash1(i*7+3)*(x1-x0),y=480+hash1(i*11+5)*290,r=2.5+hash1(i*13+2)*5;ctx.fillStyle=i%3?'rgba(255,235,200,0.05)':'rgba(0,0,0,0.14)';ctx.beginPath();ctx.ellipse(x,y,r*1.5,r,0,0,TAU);ctx.fill();}
  ctx.restore();
  const st=(w,c,dy)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y+dy):ctx.moveTo(x,y+dy));ctx.stroke();};
  st(18,'#22334c',5);st(10,'#2f6b62',1.5);st(4.5,'#5fb088',-1);st(1.8,rgba(rgbCss(mixRgb(pal[4],'#c9ffd8',0.4)),0.75),-3);
  ctx.lineCap='round';
  for(let gx=Math.floor(x0/24)*24;gx<x1;gx+=24){
    const gy=groundAt(gx);if(gy>650)continue;
    const h1=hash1(gx*0.37+11),h2=hash1(gx*0.91+5),sw=Math.sin(t*1.4+gx*0.021)*(1.2+h1*1.4);
    ctx.strokeStyle=h2>0.72?'#8fd6a4':h2>0.35?'#54a482':'#3a7d72';ctx.lineWidth=2;
    for(let k=0;k<3;k++){const bx=gx+(k-1)*4.2,len=6+h1*7+k*2;ctx.beginPath();ctx.moveTo(bx,gy+1);ctx.quadraticCurveTo(bx+sw*0.4,gy-len*0.5,bx+(k-1)*3+sw,gy-len);ctx.stroke();}
  }
}
function path(ctx,g,pal,x0,x1){
  const top=[],bot=[],t=g.clock;
  for(let x=x0;x<=x1+12;x+=14){
    const y=groundAt(x);if(y>625||(x>6340&&x<7262)||Math.abs((groundAt(x+6)-groundAt(x-6))/12)>0.8)continue;
    top.push([x,y-2]);bot.push([x,y+17]);
  }
  if(top.length<2)return;
  const gr=ctx.createLinearGradient(0,380,0,640);gr.addColorStop(0,'#e7c48f');gr.addColorStop(0.5,'#cfa574');gr.addColorStop(1,'#a67a55');
  ctx.fillStyle=gr;ctx.beginPath();top.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));for(let i=bot.length-1;i>=0;i--)ctx.lineTo(bot[i][0],bot[i][1]);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(90,55,40,0.45)';ctx.lineWidth=2;ctx.beginPath();bot.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
  ctx.strokeStyle='rgba(255,240,205,0.55)';ctx.lineWidth=2;ctx.beginPath();top.forEach(([x,y],i)=>i?ctx.lineTo(x,y-1):ctx.moveTo(x,y-1));ctx.stroke();
  for(let x=Math.floor(x0/30)*30;x<x1;x+=30){
    const y=groundAt(x);if(y>625||(x>6340&&x<7262)||Math.abs((groundAt(x+6)-groundAt(x-6))/12)>0.8)continue;
    const h=hash1(x*0.73+2);ctx.fillStyle=h>0.5?'rgba(255,238,200,0.5)':'rgba(110,75,52,0.35)';ctx.beginPath();ctx.ellipse(x+h*10,y+8,5+h*4,2.2+h*1.2,0,0,TAU);ctx.fill();
    if(x%240<30){drawGlow(ctx,x,y+8,18,'#ffd98a',0.22+0.08*Math.sin(t*2+x*0.05));ctx.strokeStyle=`rgba(255,235,180,${0.4+0.15*Math.sin(t*2+x*0.05)})`;ctx.lineWidth=2.2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-4,y+5);ctx.lineTo(x+2,y+9);ctx.lineTo(x-4,y+13);ctx.stroke();}
  }
}
function reflect(ctx,x,color,str,t){
  if(str<=0.02)return;ctx.save();ctx.globalCompositeOperation='lighter';
  for(let k=0;k<9;k++){const yy=616+k*9,w=(20-k*1.5)*(0.7+str*0.6),a=(0.3-k*0.028)*str*(0.72+0.28*Math.sin(t*2.1+k*1.33+x*0.02));if(a<=0)continue;
    ctx.fillStyle=rgba(color,a);ctx.beginPath();ctx.ellipse(x+Math.sin(t*1.5+k*1.2+x*0.04)*(4+k*0.5),yy,w,3.1,0,0,TAU);ctx.fill();}
  ctx.restore();
}
function water(ctx,g,pal,v){
  const x0=Math.max(LAKE.x0,v.x0-30),x1=Math.min(LAKE.x1,v.x1+30);if(x1<=x0)return;
  const t=g.clock,sk=g.skiff,p=g.player;
  ctx.save();ctx.beginPath();ctx.rect(x0,596,x1-x0,240);ctx.clip();
  const gr=ctx.createLinearGradient(0,604,0,820);
  gr.addColorStop(0,rgbCss(mixRgb(pal[4],pal[5],0.35),0.93));gr.addColorStop(0.09,rgbCss(mixRgb(pal[3],pal[4],0.4),0.93));gr.addColorStop(0.28,rgbCss(mixRgb(pal[2],'#2a2668',0.4),0.95));gr.addColorStop(0.6,'#131a40');gr.addColorStop(1,'#080c22');
  ctx.fillStyle=gr;ctx.fillRect(x0,596,x1-x0,250);
  ctx.save();ctx.globalCompositeOperation='lighter';const sh=ctx.createLinearGradient(x0,0,x1,0);
  sh.addColorStop(0,rgbCss(pal[5],0));sh.addColorStop(0.45,rgbCss(pal[5],0.14));sh.addColorStop(1,rgbCss(pal[5],0));ctx.fillStyle=sh;ctx.fillRect(x0,608,x1-x0,60);ctx.restore();
  const c=g.collectibles;
  for(let i=0;i<3;i++){const b=c.buoy[i];if(b.x>=x0-30&&b.x<=x1+30)reflect(ctx,b.x,g.collected.buoy[i]?'#ffd27a':'#6f9fd8',g.collected.buoy[i]?1:0.25,t);}
  if(sk.x>x0-40&&sk.x<x1+40)reflect(ctx,sk.x,'#ffcf7a',0.85,t);
  reflect(ctx,9120,g.quests.bell?'#9fe0ff':'#5576a8',g.quests.bell?1.1:0.3,t);
  if(g.lit.tide)reflect(ctx,Math.min(10022,x1-8),'#ffb347',1.25,t);
  if(p.mode==='foot'&&p.x>7320&&p.x<10120)reflect(ctx,clamp(p.x,x0+12,x1-12),'#ffcf7a',0.5,t);
  for(let i=0;i<26;i++){
    const gx=wrap(hash1(i*5+2)*2600+t*(3+hash1(i)*6)+x0*0.35,x0,x1),gy=616+hash1(i*9+4)*170,a=(0.1+0.12*Math.sin(t*1.6+i*1.9))*(1-(gy-616)/240);
    if(a>0){ctx.fillStyle=`rgba(230,238,255,${a})`;ctx.fillRect(gx,gy,14+hash1(i*3)*26,1.6);}
  }
  const ln=ctx.createLinearGradient(x0,0,x1,0);ln.addColorStop(0,rgbCss(pal[5],0.25));ln.addColorStop(0.5,rgbCss(mixRgb(pal[5],'#ffffff',0.3),0.8));ln.addColorStop(1,rgbCss(pal[5],0.25));ctx.fillStyle=ln;ctx.fillRect(x0,609,x1-x0,2.2);
  for(const r of g.ripples){if(r.x<x0-60||r.x>x1+60)continue;const k=1-r.life/r.maxLife;ctx.strokeStyle=`rgba(225,240,255,${0.42*(1-k)})`;ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(r.x,611,r.r,r.r*0.22,0,0,TAU);ctx.stroke();}
  ctx.restore();
}
function gorge(ctx,g,v){
  if(v.x1<6300||v.x0>7300)return;
  const t=g.clock;ctx.save();ctx.beginPath();ctx.rect(6348,548,904,320);ctx.clip();
  const dg=ctx.createLinearGradient(0,604,0,860);dg.addColorStop(0,'rgba(14,16,48,0)');dg.addColorStop(0.55,'rgba(12,14,42,0.55)');dg.addColorStop(1,'rgba(6,8,26,0.92)');ctx.fillStyle=dg;ctx.fillRect(6348,548,904,320);
  for(let i=0;i<7;i++)drawGlow(ctx,6460+i*124+Math.sin(t*0.24+i*1.3)*46,716+(i%3)*24,180,'#a9b8ff',0.15+0.04*Math.sin(t*0.7+i));
  const mg=ctx.createLinearGradient(0,640,0,820);mg.addColorStop(0,'rgba(176,190,246,0)');mg.addColorStop(1,'rgba(198,206,250,0.45)');ctx.fillStyle=mg;ctx.fillRect(6348,640,904,230);
  ctx.strokeStyle='#2c6b5e';ctx.lineWidth=2.4;ctx.lineCap='round';
  for(let i=0;i<7;i++){const vx=6350+i*4.4,len=24+hash1(i*7)*56,sx=Math.sin(t*0.8+i)*6;ctx.beginPath();ctx.moveTo(vx,566);ctx.quadraticCurveTo(vx+8,566+len*0.6,vx+sx,566+len);ctx.stroke();if(i%3===0)drawGlow(ctx,vx+sx,566+len,8,'#9fe6d0',0.45);}
  ctx.restore();
}
function decks(ctx,g,pal,v){
  const t=g.clock;
  for(const p of PLATFORMS){
    if(p.x1<v.x0-60||p.x0>v.x1+60)continue;
    const{x0,x1,y,kind}=p;
    if(kind==='plank'){
      ctx.fillStyle='#7a5138';ctx.fillRect(x0,y,x1-x0,9);ctx.fillStyle='#c08a5c';ctx.fillRect(x0,y,x1-x0,3);
      for(const px of[x0+6,x1-6]){ctx.strokeStyle='#d8b48a';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(px,y+2);ctx.lineTo(px,y-26);ctx.stroke();drawGlow(ctx,px,y-28,16,'#ffcf7a',0.6);ctx.fillStyle='#ffe2a0';ctx.beginPath();ctx.arc(px,y-28,3,0,TAU);ctx.fill();}
      ctx.strokeStyle='rgba(216,180,138,0.85)';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(x0+6,y-24);ctx.quadraticCurveTo((x0+x1)/2,y-12,x1-6,y-24);ctx.stroke();
    }else if(kind==='bough'){
      const w=x1-x0,g2=ctx.createLinearGradient(0,y,0,y+24);g2.addColorStop(0,'#5b4632');g2.addColorStop(1,'rgba(40,30,42,0)');ctx.fillStyle=g2;
      ctx.beginPath();ctx.moveTo(x0-8,y+2);ctx.quadraticCurveTo(x0+w*0.3,y+24,(x0+x1)/2,y+20);ctx.quadraticCurveTo(x1-w*0.25,y+22,x1+10,y+1);ctx.lineTo(x1,y-4);ctx.lineTo(x0,y-4);ctx.fill();
      ctx.fillStyle='#4f8f6f';ctx.beginPath();ctx.moveTo(x0-6,y+1);for(let x=x0-6;x<=x1+6;x+=10)ctx.lineTo(x,y-2+Math.sin(x*0.07)*1.4);ctx.lineTo(x1+6,y+5);ctx.lineTo(x0-6,y+5);ctx.fill();
      ctx.strokeStyle='#a3e6b6';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x0-6,y);for(let x=x0;x<=x1+6;x+=10)ctx.lineTo(x,y-2+Math.sin(x*0.07)*1.4);ctx.stroke();
      for(let i=0;i<6;i++){
        const lx=i===0?x0-10:i===5?x1+10:x0+hash1(i*5+x0)*w,ly=i===0||i===5?y+1:y-3,s=i===0||i===5?15:9;
        ctx.fillStyle=i%2?'#2f7a62':'#3f9a78';ctx.beginPath();ctx.ellipse(lx,ly,s,s*0.55,-0.3+i*0.2,0,TAU);ctx.fill();
        ctx.fillStyle='rgba(180,245,200,0.45)';ctx.beginPath();ctx.ellipse(lx-2,ly-2,s*0.5,s*0.25,-0.3,0,TAU);ctx.fill();
      }
      const vx=x1-24,vl=30+Math.sin(t*1.1+x1)*4;ctx.strokeStyle='#3b8a6c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(vx,y+4);ctx.quadraticCurveTo(vx+8,y+vl*0.6,vx+Math.sin(t*0.9+x1)*6,y+vl);ctx.stroke();ctx.fillStyle='#9fe6b3';ctx.beginPath();ctx.arc(vx+Math.sin(t*0.9+x1)*6,y+vl,3.2,0,TAU);ctx.fill();
    }else if(kind==='dock'){
      const w=x1-x0;
      for(const px of[x0+8,(x0+x1)/2,x1-8]){ctx.fillStyle='#3c2a26';ctx.fillRect(px-3.5,y+2,7,44);ctx.fillStyle='rgba(210,230,255,0.22)';ctx.fillRect(px-9+Math.sin(t*1.5+px)*2,612,18,2);}
      ctx.fillStyle='#6b4a34';ctx.fillRect(x0,y-1,w,8);ctx.fillStyle='#b9885c';ctx.fillRect(x0,y-1,w,2.6);
      const lx=p.id==='dockE'?x0+6:x1-6;
      ctx.fillStyle='#4d3830';ctx.fillRect(lx-2,y-44,4,44);ctx.fillStyle='#ffd98a';roundRect(ctx,lx-6,y-56,12,14,3);ctx.fill();
      ctx.fillStyle='#c98a45';ctx.fillRect(lx-7,y-58,14,3);drawGlow(ctx,lx,y-50,36+Math.sin(t*3+lx)*3,'#ffcf7a',0.6);
    }else{
      const x0b=BRIDGE.x0,x1b=BRIDGE.x1,sw=x=>Math.sin(t*0.9+x*0.006)*1.2;
      const dg=ctx.createLinearGradient(0,560,0,620);dg.addColorStop(0,'#7b5139');dg.addColorStop(1,'#3a2622');
      ctx.beginPath();for(let x=x0b;x<=x1b;x+=14){const yy=bridgeY(x)+sw(x);ctx[x===x0b?'moveTo':'lineTo'](x,yy);}ctx.lineTo(x1b,bridgeY(x1b)+12);ctx.lineTo(x0b,bridgeY(x0b)+12);ctx.closePath();ctx.fillStyle=dg;ctx.fill();
      ctx.strokeStyle='#e0b17a';ctx.lineWidth=2.6;ctx.beginPath();for(let x=x0b;x<=x1b;x+=14){const yy=bridgeY(x)+sw(x);ctx[x===x0b?'moveTo':'lineTo'](x,yy);}ctx.stroke();
      const railY=(x,off,ex)=>bridgeY(x)-off-ex*Math.sin(Math.PI*(x-x0b)/(x1b-x0b))+sw(x);
      ctx.strokeStyle='#8a6248';ctx.lineWidth=5;ctx.lineCap='round';
      for(const px of[x0b+16,6560,6800,7030,x1b-16]){const by=bridgeY(px)+2;ctx.beginPath();ctx.moveTo(px,by);ctx.lineTo(px,by-46);ctx.stroke();}
      for(const[off,ex,w,col]of[[40,6,3.2,'#d8b48a'],[22,3,2.2,'#b08a68']]){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();for(let x=x0b+4;x<=x1b-4;x+=16){const yy=railY(x,off,ex);ctx[x===x0b+4?'moveTo':'lineTo'](x,yy);}ctx.stroke();}
      ctx.strokeStyle='rgba(216,180,138,0.7)';ctx.lineWidth=1.6;for(let x=x0b+22;x<x1b-10;x+=48){ctx.beginPath();ctx.moveTo(x,railY(x,40,6));ctx.lineTo(x,railY(x,0,0));ctx.stroke();}
      for(const bx of BELLS){
        const by=railY(bx,40,6)+7+Math.sin(t*2.2+bx)*2;
        ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.moveTo(bx-4.5,by+4);ctx.quadraticCurveTo(bx-5,by-4,bx,by-5);ctx.quadraticCurveTo(bx+5,by-4,bx+4.5,by+4);ctx.closePath();ctx.fill();
        drawGlow(ctx,bx,by,15,'#ffd27a',0.34+0.16*Math.sin(t*2.4+bx));
      }
      for(const[gx,d]of[[x0b-2,1],[x1b+2,-1]]){
        ctx.fillStyle='#4b332b';ctx.fillRect(gx-7,494,14,86);ctx.fillStyle='#6b4a35';ctx.fillRect(gx-9,492,18,6);ctx.fillStyle='#3a2824';ctx.fillRect(gx-13+(d>0?0:4),478,26,14);
        ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(gx,498,5,0,TAU);ctx.fill();drawGlow(ctx,gx,498,34,'#ffcf7a',0.62);
      }
    }
  }
  for(const l of LADDERS){
    if(l.x<=v.x0-60||l.x>=v.x1+60)continue;
    const yb=groundAt(l.x),yt=l.yTop;
    ctx.strokeStyle='#6b4a34';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(l.x-8,yb);ctx.lineTo(l.x-8,yt);ctx.moveTo(l.x+8,yb);ctx.lineTo(l.x+8,yt);ctx.stroke();
    ctx.strokeStyle='#c99a6a';ctx.lineWidth=2;for(let y=yt+12;y<yb;y+=18){ctx.beginPath();ctx.moveTo(l.x-9,y);ctx.lineTo(l.x+9,y);ctx.stroke();}
  }
}
export function paintTerrain(ctx,g,pal,v){v.t=g.clock;gorge(ctx,g,v);const x0=Math.max(0,v.x0-24),x1=Math.min(WORLD.width,v.x1+24);soil(ctx,v,pal,x0,x1);path(ctx,g,pal,Math.max(0,v.x0-20),x1);water(ctx,g,pal,v);}
export function paintDecks(ctx,g,pal,v){decks(ctx,g,pal,v);}
