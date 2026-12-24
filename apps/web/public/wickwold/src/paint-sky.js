import { SKY_STOPS } from './config.js';
import { TAU, clamp, clamp01, hash1, noise1, wrap, rgba, rgbCss, mixRgb, drawGlow, skyPalette } from './util.js';
const ST=[0,0.27,0.5,0.7,0.84,1];
const CL=Array.from({length:9},(_,i)=>({w:2500+hash1(i*3+1)*2700,y:250+hash1(i*5+2)*190,s:0.52+hash1(i*7+3)*0.85,p:Array.from({length:6},(_,k)=>({dx:(k-2.5)*30+(hash1(i*31+k)-0.5)*22,dy:-Math.sin(k/5*Math.PI)*15+(hash1(i*37+k)-0.5)*9,r:22+hash1(i*41+k)*24}))}));
const fx=(w,c,p)=>640+(w-640-c)*p;
function stars(ctx,g){
  const f=clamp01(1-g.stage/5.2),t=g.clock,cx=g.camera.x;if(f<=0.01)return;
  for(let i=0;i<64;i++){
    const x=wrap(hash1(i*13+1)*1400-cx*0.012,-20,1300),y=8+hash1(i*17+2)**1.35*400,big=i<7;
    const a=(big?0.95:0.3+hash1(i*23+4)*0.55)*f*(0.62+0.38*Math.sin(t*(0.7+hash1(i*5)*1.8)+i*1.7));
    ctx.fillStyle=i%9===0?`rgba(255,232,190,${a})`:`rgba(214,228,255,${a})`;ctx.beginPath();ctx.arc(x,y,big?2.1:0.8+hash1(i*29+5)*1.1,0,TAU);ctx.fill();
    if(big){ctx.strokeStyle=`rgba(255,244,220,${a*0.6})`;ctx.lineWidth=0.9;ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.moveTo(x,y-7);ctx.lineTo(x,y+7);ctx.stroke();}
  }
  const b=ctx.createLinearGradient(0,60,0,300);b.addColorStop(0,'rgba(160,170,255,0)');b.addColorStop(0.5,`rgba(180,180,255,${0.07*f})`);b.addColorStop(1,'rgba(160,170,255,0)');ctx.fillStyle=b;ctx.fillRect(0,0,1280,320);
}
function aurora(ctx,g){
  const f=clamp01(1-g.stage*0.16),co=['#58e0c8','#8f7bff','#ff86b8'],t=g.clock;
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  for(let i=0;i<3;i++){
    const gr=ctx.createLinearGradient(0,0,1280,0);gr.addColorStop(0,rgba(co[i],0));gr.addColorStop(0.3,rgba(co[(i+1)%3],0.11*f));gr.addColorStop(0.62,rgba(co[i],0.15*f));gr.addColorStop(1,rgba(co[(i+2)%3],0));
    ctx.strokeStyle=gr;ctx.lineWidth=30-i*5;ctx.beginPath();
    for(let x=-40;x<=1320;x+=36){const y=62+i*40+Math.sin(x*0.0052+t*0.11+i*2.1)*34+Math.sin(x*0.012-t*0.07+i)*13;ctx[x===-40?'moveTo':'lineTo'](x,y);}
    ctx.stroke();
  }
  ctx.restore();
}
function orb(ctx,g){
  const t=clamp01((g.stage-3.05)/1.95),mf=clamp01(1-g.stage/5)**1.3;
  if(mf>0.01){
    const mx=232-g.camera.x*0.006,my=126;drawGlow(ctx,mx,my,150,'#ffe9c0',0.34*mf);
    ctx.save();ctx.globalAlpha=mf;ctx.fillStyle='#f6e8c8';ctx.beginPath();ctx.arc(mx,my,33,0,TAU);ctx.fill();
    ctx.fillStyle='rgba(180,150,140,0.35)';ctx.beginPath();ctx.arc(mx-10,my-6,7,0,TAU);ctx.arc(mx+9,my+9,5,0,TAU);ctx.fill();
    ctx.strokeStyle='rgba(255,236,200,0.35)';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(mx,my,54,17,-0.28,0,TAU);ctx.stroke();ctx.restore();
  }
  if(t>0.01){
    const sx=clamp(1092-(g.camera.x-13460)*0.02,780,1250),sy=632-t*336,r=44+t*26;
    drawGlow(ctx,sx,sy,230+t*170,'#ffca78',0.36*t);drawGlow(ctx,sx,sy,118,'#fff0c0',0.55*t);
    ctx.save();ctx.globalAlpha=clamp01(t*2);const sg=ctx.createRadialGradient(sx-r*0.25,sy-r*0.25,2,sx,sy,r);
    sg.addColorStop(0,'#fffbe8');sg.addColorStop(0.55,'#ffe9a8');sg.addColorStop(1,'#ffb95c');ctx.fillStyle=sg;ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();
    ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,230,170,0.22)';ctx.lineWidth=3;
    for(let i=0;i<12;i++){const a=i*TAU/12+0.2+Math.sin(g.clock*0.2+i)*0.03;ctx.beginPath();ctx.moveTo(sx+Math.cos(a)*(r+18),sy+Math.sin(a)*(r+18));ctx.lineTo(sx+Math.cos(a)*(r+70+(i%2)*34),sy+Math.sin(a)*(r+70+(i%2)*34));ctx.stroke();}
    ctx.restore();
  }
}
function clouds(ctx,g,pal){
  const t=g.clock,cx=g.camera.x;
  for(const c of CL){
    const x=wrap(c.w-cx*0.05-t*(3+c.s*3),-420,1700),s=c.s,y=c.y;ctx.save();ctx.beginPath();
    for(const p of c.p){const px=x+p.dx*s,py=y+p.dy*s,rx=p.r*s*1.35,ry=p.r*s*0.72;ctx.moveTo(px+rx,py);ctx.ellipse(px,py,rx,ry,0,0,TAU);}
    ctx.ellipse(x,y+9*s,118*s,9*s,0,0,TAU);
    const gr=ctx.createLinearGradient(0,y-42*s,0,y+22*s);
    gr.addColorStop(0,rgbCss(mixRgb(pal[2],'#12143c',0.25),0.8));gr.addColorStop(0.55,rgbCss(mixRgb(pal[3],pal[2],0.35),0.82));gr.addColorStop(0.84,rgbCss(mixRgb(pal[4],pal[3],0.3),0.82));gr.addColorStop(1,rgbCss(mixRgb(pal[4],pal[5],0.5),0.72));
    ctx.fillStyle=gr;ctx.fill();ctx.restore();
  }
}
function ranges(ctx,g,pal){
  const cx=g.camera.x;
  const r1=x=>470-(noise1((x+cx*0.05)*0.0021,3)*0.5+0.5)*105-(noise1((x+cx*0.05)*0.007,8)*0.5+0.5)*38;
  const g1=ctx.createLinearGradient(0,380,0,630);g1.addColorStop(0,rgbCss(mixRgb(pal[2],'#1a1848',0.28),0.72));g1.addColorStop(1,rgbCss(mixRgb(pal[4],'#5a3f80',0.55),0.82));
  ctx.fillStyle=g1;ctx.beginPath();ctx.moveTo(-20,820);for(let x=-20;x<=1300;x+=26)ctx.lineTo(x,r1(x));ctx.lineTo(1300,820);ctx.fill();
  const r2=x=>525-(noise1((x+cx*0.1)*0.003,17)*0.5+0.5)*62-(noise1((x+cx*0.1)*0.01,23)*0.5+0.5)*16;
  const g2=ctx.createLinearGradient(0,470,0,640);g2.addColorStop(0,rgbCss(mixRgb(pal[1],'#0e1234',0.3),0.88));g2.addColorStop(1,rgbCss(mixRgb(pal[3],'#2a2458',0.55),0.92));
  ctx.fillStyle=g2;ctx.beginPath();ctx.moveTo(-20,820);for(let x=-20;x<=1300;x+=26)ctx.lineTo(x,r2(x));ctx.lineTo(1300,820);ctx.fill();
}
function spindle(ctx,g,pal){
  const sx=fx(7800,g.camera.x,0.08);if(sx<-220||sx>1500)return;
  const dk=ctx.createLinearGradient(0,150,0,566);dk.addColorStop(0,rgbCss(mixRgb(pal[2],'#0c1034',0.2),0.6));dk.addColorStop(0.6,rgbCss(mixRgb(pal[1],'#10123a',0.3),0.84));dk.addColorStop(1,rgbCss(mixRgb(pal[1],'#161a48',0.2),0.92));
  ctx.save();ctx.fillStyle=dk;ctx.beginPath();
  ctx.moveTo(sx-40,568);ctx.quadraticCurveTo(sx-19,470,sx-11,352);ctx.quadraticCurveTo(sx-6,258,sx-2,150);ctx.lineTo(sx+2,150);ctx.quadraticCurveTo(sx+6,258,sx+11,352);ctx.quadraticCurveTo(sx+19,470,sx+40,568);ctx.fill();
  ctx.strokeStyle=rgba(rgbCss(mixRgb(pal[4],'#ffe0b0',0.35)),0.45);ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(sx-11,352);ctx.quadraticCurveTo(sx-19,470,sx-40,568);ctx.stroke();
  ctx.strokeStyle=rgba(rgbCss(mixRgb(pal[4],'#ffe6b8',0.45)),0.6);ctx.lineWidth=4.5;ctx.lineCap='round';
  for(const[a,b]of[[-2.75,-1.62],[-1.35,-0.3],[0.1,0.95],[1.3,2.15]]){ctx.beginPath();ctx.ellipse(sx,330,62,17,-0.2,a,b);ctx.stroke();}
  drawGlow(ctx,sx,148,54,'#ffe8b0',0.62+0.22*Math.sin(g.clock*1.1));ctx.fillStyle='#fff6d8';ctx.beginPath();ctx.arc(sx,148,3.6,0,TAU);ctx.fill();ctx.restore();
}
function isles(ctx,g,pal){
  const t=g.clock,cx=g.camera.x,dk=rgbCss(mixRgb(pal[2],'#161640',0.4)),lit=rgba(rgbCss(mixRgb(pal[4],'#ffe0a8',0.3)),0.55);
  [[2650,180,0.9],[8850,215,1.15],[13000,165,0.85]].forEach(([wx,wy,s],i)=>{
    const x=fx(wx,cx,0.14),y=wy+Math.sin(t*0.32+i*2)*7;if(x<-160||x>1440)return;
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle=dk;ctx.globalAlpha=0.85;
    ctx.beginPath();ctx.moveTo(-62,0);ctx.quadraticCurveTo(0,14,64,0);ctx.quadraticCurveTo(40,20,20,44);ctx.lineTo(4,74);ctx.lineTo(-10,48);ctx.quadraticCurveTo(-34,26,-62,0);ctx.fill();
    ctx.fillStyle=rgbCss(mixRgb(pal[3],'#2c2c60',0.4));ctx.globalAlpha=0.9;ctx.beginPath();ctx.ellipse(0,-2,64,11,0,0,TAU);ctx.fill();
    ctx.strokeStyle=lit;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-3,62,9,0,Math.PI*1.05,Math.PI*1.95);ctx.stroke();
    ctx.fillStyle=dk;for(const[tx,th]of[[-26,26],[8,34],[34,22]]){ctx.beginPath();ctx.moveTo(tx-9,-6);ctx.lineTo(tx,-6-th);ctx.lineTo(tx+9,-6);ctx.fill();}
    ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(190,225,255,0.32)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(14,22);ctx.quadraticCurveTo(15,48,12,82);ctx.stroke();ctx.restore();
  });
}
function silhouettes(ctx,g,pal){
  const cx=g.camera.x,dk=rgbCss(mixRgb(pal[2],'#1c1c50',0.42),0.6),rim=rgba(rgbCss(mixRgb(pal[4],'#ffe2b0',0.35)),0.5);
  let x=fx(12100,cx,0.2);
  if(x>-420&&x<1700){
    ctx.save();ctx.fillStyle=dk;ctx.beginPath();ctx.moveTo(x-300,590);ctx.lineTo(x-210,512);ctx.lineTo(x-120,498);ctx.lineTo(x-50,442);ctx.lineTo(x+40,436);ctx.lineTo(x+110,392);ctx.lineTo(x+190,388);ctx.lineTo(x+270,448);ctx.lineTo(x+350,520);ctx.lineTo(x+390,590);ctx.fill();
    ctx.beginPath();ctx.moveTo(x+110,392);ctx.lineTo(x+110,356);ctx.quadraticCurveTo(x+142,326,x+174,356);ctx.lineTo(x+174,392);ctx.fill();ctx.strokeStyle=dk;ctx.lineWidth=4.5;ctx.beginPath();ctx.moveTo(x+164,354);ctx.lineTo(x+204,330);ctx.stroke();
    ctx.strokeStyle=rim;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-50,442);ctx.lineTo(x+40,436);ctx.lineTo(x+110,392);ctx.lineTo(x+190,388);ctx.stroke();drawGlow(ctx,x+142,364,14,'#ffd98a',0.5);ctx.restore();
  }
  x=fx(14300,cx,0.2);
  if(x>-360&&x<1760){
    ctx.save();ctx.fillStyle=dk;ctx.beginPath();ctx.moveTo(x-230,580);ctx.quadraticCurveTo(x-120,500,x-78,420);ctx.lineTo(x-46,330);ctx.lineTo(x-14,268);ctx.lineTo(x+14,268);ctx.lineTo(x+46,330);ctx.lineTo(x+78,420);ctx.quadraticCurveTo(x+120,500,x+230,580);ctx.fill();
    for(let k=-2;k<=2;k++){ctx.beginPath();ctx.moveTo(x+k*9-3,268);ctx.lineTo(x+k*12,240-Math.abs(k)*5);ctx.lineTo(x+k*9+3,268);ctx.fill();}
    drawGlow(ctx,x,252,22,'#ffe2a0',0.5+0.25*Math.sin(g.clock*0.9));ctx.restore();
  }
}
export function paintSky(ctx,g){
  const pal=skyPalette(g.stage,SKY_STOPS),gr=ctx.createLinearGradient(0,0,0,800);
  for(let i=0;i<6;i++)gr.addColorStop(ST[i],rgbCss(pal[i]));
  ctx.fillStyle=gr;ctx.fillRect(0,0,1280,800);
  const bt=0.36+g.stage*0.05,bl=ctx.createRadialGradient(880,640,30,880,640,720);
  bl.addColorStop(0,rgbCss(mixRgb(pal[5],'#fff0c8',0.3),bt*0.72+0.1));bl.addColorStop(0.45,rgbCss(pal[4],bt*0.3));bl.addColorStop(1,rgbCss(pal[4],0));
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=bl;ctx.fillRect(0,0,1280,800);ctx.restore();
  stars(ctx,g);aurora(ctx,g);orb(ctx,g);clouds(ctx,g,pal);ranges(ctx,g,pal);spindle(ctx,g,pal);silhouettes(ctx,g,pal);isles(ctx,g,pal);
  const hz=ctx.createLinearGradient(0,470,0,650);hz.addColorStop(0,rgbCss(pal[4],0));hz.addColorStop(0.75,rgbCss(mixRgb(pal[4],pal[5],0.4),0.34));hz.addColorStop(1,rgbCss(pal[5],0.1));ctx.fillStyle=hz;ctx.fillRect(0,470,1280,190);
  ctx.strokeStyle='rgba(20,22,52,0.55)';ctx.lineWidth=1.7;ctx.lineCap='round';
  for(let i=0;i<7;i++){const x=wrap(g.clock*(12+i*2.2)+i*197,-60,1380),y=205+(i%4)*34+Math.sin(g.clock*0.6+i*1.9)*10,w=5+(i%3)*1.6,f=Math.sin(g.clock*7+i*1.3)*2.8;ctx.beginPath();ctx.moveTo(x-w,y+f);ctx.quadraticCurveTo(x-w*0.4,y-2,x,y);ctx.quadraticCurveTo(x+w*0.4,y-2,x+w,y+f);ctx.stroke();}
  return pal;
}
