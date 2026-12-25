import { COTTAGES, WINDMILL, HORNBEAM, OBSERVATORY } from './world-data.js';
import { groundAt } from './terrain.js';
import { TAU, hash1, rgba, rgbCss, mixRgb, drawGlow, roundRect } from './util.js';
const vis=(v,x,p=120)=>x>v.x0-p&&x<v.x1+p;
const LAMPS=[560,1360,1800,2260,2480,2960,3360,3980,5730,6160,10140,10560,10860,13250,13350,14240,14690];
const ridgeH=(w,base,amp)=>{const h=(0.5+0.5*Math.sin(w*0.0019+1.3))*0.55+(0.5+0.5*Math.sin(w*0.0051+0.4))*0.3+(0.5+0.5*Math.sin(w*0.013+2.1))*0.15;return base-h*amp*(w>7240&&w<10240?0.12:w>6320&&w<7280?0.35:1);};
export function lampPost(ctx,x,t,lit,scale=1){
  ctx.save();ctx.translate(x,groundAt(x));ctx.scale(scale,scale);
  ctx.strokeStyle='#3c2a2e';ctx.lineWidth=4.5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,2);ctx.lineTo(0,-50);ctx.quadraticCurveTo(0,-62,12,-62);ctx.stroke();
  if(lit)drawGlow(ctx,13,-52,52*(0.85+0.15*Math.sin(t*4.2+x)),'#ffc56e',0.5);
  ctx.fillStyle=lit?'#ffdf9a':'#4c5a8c';roundRect(ctx,7,-60,12,15,3);ctx.fill();ctx.fillStyle='#7a4a30';ctx.fillRect(5,-63,16,4);ctx.restore();
}
export function paintBackdrop(ctx,g,pal){
  const cam=g.camera.x,t=g.clock;
  [[0.28,602,66,0.72],[0.46,606,44,0.9]].forEach(([p,base,amp,al],li)=>{
    ctx.save();ctx.globalAlpha=al;
    const gr=ctx.createLinearGradient(0,500,0,640);gr.addColorStop(0,rgbCss(mixRgb(pal[2],'#1a1d52',0.5),0.86));gr.addColorStop(1,rgbCss(mixRgb(pal[1],'#121640',0.45),0.94));
    ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(-20,820);for(let x=-20;x<=1300;x+=26)ctx.lineTo(x,ridgeH((x-640)/p+cam,base,amp));ctx.lineTo(1300,820);ctx.fill();
    if(li===1){
      const dk=rgbCss(mixRgb(pal[2],'#10123c',0.55));
      for(let wx=Math.floor((cam-760)/70)*70;wx<cam+760;wx+=70){
        if(wx<20||wx>15380||(wx>7280&&wx<10260))continue;
        const x=640+(wx-cam)*p,h=hash1(wx*0.37+5),y=ridgeH(wx,base,amp)+3;ctx.fillStyle=dk;
        if(h>0.62){const th=18+h*30;ctx.beginPath();ctx.arc(x,y-th*0.72,th*0.52,0,TAU);ctx.fill();ctx.fillRect(x-2,y-th*0.35,4,th*0.42);if(h>0.86)drawGlow(ctx,x+4,y-th*0.5,14,'#ffce7a',0.5);}
        else if(wx<2300||(wx>7000&&wx<7400)){ctx.fillRect(x-14,y-18,28,22);ctx.beginPath();ctx.moveTo(x-19,y-18);ctx.lineTo(x,y-36);ctx.lineTo(x+19,y-18);ctx.fill();drawGlow(ctx,x+2,y-12,12,'#ffce7a',0.6+0.1*Math.sin(t*2+wx));}
      }
    }
    ctx.restore();
  });
  ctx.fillStyle=rgba(rgbCss(mixRgb(pal[4],pal[2],0.4)),0.16);ctx.fillRect(0,520,1280,110);
}
function house(ctx,g,h){
  const gy=groundAt(h.x)+5,x0=h.x-h.w/2,top=gy-h.h,chX=x0+h.w*0.76;
  ctx.fillStyle='#6a5560';ctx.fillRect(chX-11,top-56,22,54);
  const wg=ctx.createLinearGradient(0,top,0,gy);wg.addColorStop(0,rgbCss(mixRgb(h.wall,'#ffe2b0',0.16)));wg.addColorStop(1,rgbCss(mixRgb(h.wall,'#4a3f66',0.5)));
  ctx.fillStyle=wg;ctx.fillRect(x0,top,h.w,h.h);
  ctx.strokeStyle='rgba(58,38,44,0.8)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x0,top);ctx.lineTo(x0,gy);ctx.moveTo(x0+h.w,top);ctx.lineTo(x0+h.w,gy);ctx.moveTo(x0,top+h.h*0.42);ctx.lineTo(x0+h.w,top+h.h*0.42);ctx.stroke();
  const rh=h.h*0.5,rg=ctx.createLinearGradient(0,top-rh,0,top+6);rg.addColorStop(0,rgbCss(mixRgb(h.roof,'#ffd0a0',0.28)));rg.addColorStop(0.55,h.roof);rg.addColorStop(1,rgbCss(mixRgb(h.roof,'#1c1430',0.55)));
  ctx.fillStyle=rg;ctx.beginPath();ctx.moveTo(x0-16,top+5);ctx.lineTo(x0+h.w*0.22,top-rh);ctx.lineTo(x0+h.w*0.78,top-rh);ctx.lineTo(x0+h.w+16,top+5);ctx.fill();
  const dx=x0+h.w*h.door;
  ctx.fillStyle='#59352c';roundRect(ctx,dx-17,gy-58,34,58,15);ctx.fill();ctx.fillStyle='#7d4c38';roundRect(ctx,dx-13,gy-53,26,53,12);ctx.fill();
  for(const w of[0.26,0.74]){
    const wx=x0+h.w*w,wy=top+h.h*0.3;
    if(g.quests.lamp)drawGlow(ctx,wx,wy+18,40,'#ffbf66',0.42);ctx.fillStyle=g.quests.lamp?'#ffdf9c':'#3a3558';roundRect(ctx,wx-15,wy,30,36,6);ctx.fill();
    ctx.strokeStyle='#4a2f28';ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(wx,wy);ctx.lineTo(wx,wy+36);ctx.moveTo(wx-15,wy+18);ctx.lineTo(wx+15,wy+18);ctx.strokeRect(wx-15,wy,30,36);ctx.stroke();
  }
}
function mill(ctx,x,gy){
  const t=ctx._t;
  ctx.fillStyle='#8a7a8a';ctx.beginPath();ctx.moveTo(x-50,gy);ctx.lineTo(x-34,gy-146);ctx.lineTo(x+34,gy-146);ctx.lineTo(x+50,gy);ctx.fill();
  ctx.fillStyle='#ffd98a';roundRect(ctx,x-8,gy-106,16,22,5);ctx.fill();
  ctx.fillStyle='#6f3f58';ctx.beginPath();ctx.moveTo(x-42,gy-144);ctx.quadraticCurveTo(x,gy-192,x+42,gy-144);ctx.fill();
  ctx.save();ctx.translate(x,gy-150);ctx.rotate(t*0.42);
  for(let k=0;k<4;k++){ctx.save();ctx.rotate(k*Math.PI/2);ctx.fillStyle='#4a3034';ctx.fillRect(0,-3.2,102,6.4);ctx.fillStyle='rgba(247,236,212,0.86)';ctx.fillRect(48,5,54,24);ctx.restore();}
  ctx.restore();
}
function flower(ctx,t,x,y,s,col,gl){
  const hx=x+Math.sin(t*1.5+x*0.05)*4*s,hy=y-26*s;
  ctx.strokeStyle='#3f7d68';ctx.lineWidth=2.2*s;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(hx,hy);ctx.stroke();
  ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(hx-6*s,hy);ctx.quadraticCurveTo(hx-7*s,hy+10*s,hx,hy+12*s);ctx.quadraticCurveTo(hx+7*s,hy+10*s,hx+6*s,hy);ctx.fill();
  drawGlow(ctx,hx,hy+5*s,22*s,gl,0.5+0.14*Math.sin(t*2.8+x));
}
function tree(ctx,t,x,s,tone=0,lit='#ffce8a'){
  const gr=groundAt(x)+3,top=gr-96*s,sw=Math.sin(t*0.5+x*0.01)*3*s;
  ctx.fillStyle='#3a2a38';ctx.fillRect(x-7*s,top,14*s,gr-top);
  const cols=tone===0?['#1d4f52','#2a6e62','#4fa27c']:['#26425e','#33607c','#5d9aa8'];
  for(let p=0;p<3;p++){ctx.fillStyle=cols[p];for(const[dx,dy,r]of[[-30,-8,36],[0,-34,44],[32,-10,36],[-12,-52,28],[18,-50,26]]){const rr=r*s*(1-p*0.2);ctx.beginPath();ctx.ellipse(x+dx*s+sw*(1+p*0.15),top+dy*s+(p===0?5*s:0),rr,rr*0.86,0,0,TAU);ctx.fill();}}
  ctx.strokeStyle=rgba(lit,0.32);ctx.lineWidth=2.2*s;ctx.beginPath();ctx.arc(x+sw+6*s,top-38*s,34*s,-2.4,-0.7);ctx.stroke();
}
function pine(ctx,x,s,tone=0){
  const gr=groundAt(x)+3;ctx.fillStyle='#33283c';ctx.fillRect(x-4*s,gr-44*s,8*s,46*s);
  const cols=tone?['#143c46','#1c5556','#2e7868']:['#12343f','#18484e','#2a6c60'];
  for(let k=0;k<3;k++){const w=(36-k*9)*s,y=gr-(40+k*30)*s;ctx.fillStyle=cols[k];ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x,y-44*s);ctx.lineTo(x+w,y);ctx.fill();}
}
function mushroom(ctx,t,x,y,s,hue){
  ctx.strokeStyle='#d8d2e6';ctx.lineWidth=3*s;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-12*s);ctx.stroke();
  ctx.fillStyle=hue;ctx.beginPath();ctx.moveTo(x-12*s,y-11*s);ctx.quadraticCurveTo(x,y-28*s,x+12*s,y-11*s);ctx.fill();drawGlow(ctx,x,y-14*s,24*s,hue,0.36+0.1*Math.sin(t*2.2+x));
}
function reeds(ctx,t,x,y,n){
  for(let i=0;i<n;i++){const rx=x+i*7+Math.sin(i*3.1)*3,h=26+hash1(i*7+x)*30,sw=Math.sin(t*1.3+rx*0.04)*6;ctx.strokeStyle=i%3?'#3f7d6a':'#57967c';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(rx,y+4);ctx.quadraticCurveTo(rx+sw*0.4,y-h*0.5,rx+sw,y-h);ctx.stroke();}
}
function lily(ctx,t,x,y,s,i){
  ctx.fillStyle='#1f5a56';ctx.beginPath();ctx.ellipse(x,y,17*s,5.5*s,0,0,TAU);ctx.fill();
  if(i%2===0){ctx.fillStyle='#ffd0e0';ctx.beginPath();ctx.arc(x,y-6*s,5.5*s,0,TAU);ctx.fill();ctx.fillStyle='#ffe9a0';ctx.beginPath();ctx.arc(x,y-6*s,2.4*s,0,TAU);ctx.fill();drawGlow(ctx,x,y-7*s,18*s,'#ffc8dd',0.4*(0.7+0.3*Math.sin(t*1.8+i)));}
}
function forestTree(ctx,t,x,tone=0,big=1){
  const gr=groundAt(x)+2,h=(150+hash1(x*0.71)*90)*big,w=11*big;
  ctx.fillStyle=tone?'#1c2138':'#2a2338';ctx.beginPath();ctx.moveTo(x-w,gr);ctx.quadraticCurveTo(x-w*0.45,gr-h*0.5,x-w*0.36,gr-h);ctx.lineTo(x+w*0.36,gr-h);ctx.quadraticCurveTo(x+w*0.45,gr-h*0.5,x+w,gr);ctx.fill();
  const cols=tone?['#0f2d3a','#164249','#22595a']:['#0f3340','#184a4e','#2a6a5e'];
  for(let p=0;p<3;p++){ctx.fillStyle=cols[p];ctx.globalAlpha=p===2?0.5:0.95;for(const[dx,dy,r]of[[-34*big,-h+16,44*big],[24*big,-h-6,50*big],[-4*big,-h-40*big,46*big],[44*big,-h+26,34*big],[-48*big,-h-12,32*big]]){ctx.beginPath();ctx.ellipse(x+dx,gr+dy+(p===0?6:0),r*(1-p*0.18),r*0.8*(1-p*0.18),0,0,TAU);ctx.fill();}}
  ctx.globalAlpha=1;if(hash1(x*0.33)>0.5)drawGlow(ctx,x+10,gr-h-10,14,'#9ff0d0',0.28+0.12*Math.sin(t*1.4+x));
}
function hornbeam(ctx,g,pal){
  const t=g.clock,hx=HORNBEAM.x;
  for(const[dx,dy,rx,ry]of[[-560,268,168,88],[-350,196,220,112],[-100,152,250,132],[150,168,245,122],[400,214,215,102],[565,276,142,72],[50,98,190,88]]){
    const gr=ctx.createRadialGradient(hx+dx-rx*0.25,dy-ry*0.45,8,hx+dx,dy,rx);
    gr.addColorStop(0,rgbCss(mixRgb('#2f8f78',pal[3],0.25),0.96));gr.addColorStop(0.55,'#1c5a58');gr.addColorStop(1,rgbCss(mixRgb('#123a48',pal[1],0.35),0.96));
    ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(hx+dx,dy+Math.sin(t*0.5+dx*0.01)*2.5,rx,ry,0,0,TAU);ctx.fill();
  }
  for(let i=0;i<8;i++){const lx=hx-400+hash1(i*11+4)*800,ly=150+hash1(i*13+7)*150;drawGlow(ctx,lx,ly,15,'#c8ffd9',0.55+0.3*Math.sin(t*1.5+i*1.7));ctx.fillStyle='#f2ffe6';ctx.beginPath();ctx.arc(lx,ly,2.6,0,TAU);ctx.fill();}
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<3;i++){const bx=hx-260+i*260+Math.sin(t*0.3+i)*14,gr=ctx.createLinearGradient(bx,210,bx-90,556);gr.addColorStop(0,'rgba(190,255,220,0.16)');gr.addColorStop(1,'rgba(190,255,220,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(bx-30,210);ctx.lineTo(bx+34,210);ctx.lineTo(bx-40,556);ctx.lineTo(bx-150,556);ctx.fill();}
  ctx.restore();
  for(const[a,b,c,w]of[[[hx-30,432],[hx-250,402],[hx-470,376],30],[[hx+26,396],[hx+200,386],[hx+370,380],28],[[hx+18,340],[hx+260,322],[hx+540,314],24]]){
    ctx.strokeStyle='#3a2b3c';ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo(b[0],b[1],c[0],c[1]);ctx.stroke();
    ctx.strokeStyle='rgba(255,205,155,0.28)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(a[0],a[1]-w*0.35);ctx.quadraticCurveTo(b[0],b[1]-w*0.35,c[0],c[1]-w*0.35);ctx.stroke();
  }
  ctx.fillStyle='#33263a';for(const d of[-1,1]){ctx.beginPath();ctx.moveTo(hx+130*d,556);ctx.quadraticCurveTo(hx+190*d,538,hx+247*d,562);ctx.quadraticCurveTo(hx+170*d,566,hx+108*d,570);ctx.fill();}
  ctx.beginPath();ctx.moveTo(hx-118,552);ctx.quadraticCurveTo(hx-66,470,hx-44,360);ctx.quadraticCurveTo(hx-34,240,hx-26,140);ctx.lineTo(hx+26,140);ctx.quadraticCurveTo(hx+34,240,hx+46,360);ctx.quadraticCurveTo(hx+72,474,hx+132,556);ctx.quadraticCurveTo(hx+60,566,hx,568);ctx.quadraticCurveTo(hx-66,566,hx-118,552);ctx.fill();
  const tg=ctx.createLinearGradient(hx-120,0,hx+130,0);tg.addColorStop(0,rgbCss(mixRgb('#4a3540',pal[4],0.3)));tg.addColorStop(0.45,'#3a2b3c');tg.addColorStop(1,'#231c30');ctx.fillStyle=tg;ctx.fill();
  ctx.strokeStyle='rgba(18,10,26,0.4)';ctx.lineWidth=4;ctx.lineCap='round';
  for(let i=0;i<4;i++){const bx=hx-58+i*38;ctx.beginPath();ctx.moveTo(bx,552);ctx.quadraticCurveTo(bx+Math.sin(i*2.1)*14,420,bx*0.6+hx*0.4,190);ctx.stroke();}
  drawGlow(ctx,hx,462,74,'#ffbf66',0.5+0.1*Math.sin(t*2));
  ctx.fillStyle='#2a1c2c';ctx.beginPath();ctx.arc(hx,464,26,0,TAU);ctx.fill();ctx.fillStyle='#f7c36e';ctx.beginPath();ctx.arc(hx,464,20,0,TAU);ctx.fill();
  ctx.strokeStyle='#5c3a2a';ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(hx,445);ctx.lineTo(hx,483);ctx.moveTo(hx-19,464);ctx.lineTo(hx+19,464);ctx.stroke();
}
function observatory(ctx,x,base){
  ctx.fillStyle='#4c3a3e';ctx.fillRect(x-122,base-58,60,58);drawGlow(ctx,x-92,base-36,30,'#ffc56e',0.5);ctx.fillStyle='#ffdf9c';ctx.fillRect(x-100,base-42,16,16);
  ctx.fillStyle='#5c5578';ctx.fillRect(x-58,base-128,116,128);
  ctx.strokeStyle='rgba(20,16,40,0.32)';ctx.lineWidth=2;for(let r=0;r<4;r++){ctx.beginPath();ctx.moveTo(x-58,base-20-r*28);ctx.lineTo(x+58,base-20-r*28);ctx.stroke();}
  drawGlow(ctx,x,base-90,30,'#ffc56e',0.5);ctx.fillStyle='#ffdf9c';roundRect(ctx,x-8,base-102,16,24,6);ctx.fill();
  ctx.fillStyle='#2f8a80';ctx.beginPath();ctx.ellipse(x,base-128,66,56,0,Math.PI,0);ctx.fill();
  ctx.strokeStyle='#d9a458';ctx.lineWidth=11;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x+8,base-160);ctx.lineTo(x+84,base-212);ctx.stroke();drawGlow(ctx,x+88,base-214,24,'#bfeaff',0.6);
}
function crystal(ctx,t,x,y,s,hue){
  const co=hue===0?['#d8c4ff','#8f6bff','#4a3a9a']:['#fff0b8','#ffc45c','#a05a3c'];
  drawGlow(ctx,x,y-22*s,50*s,co[1],0.36*(0.6+0.25*Math.sin(t*1.7+x))+0.16);
  for(const[dx,dy,w,h,a]of[[0,0,14,46,-0.12],[-11,4,9,28,-0.42],[12,3,10,32,0.36]]){
    ctx.save();ctx.translate(x+dx*s,y+dy*s);ctx.rotate(a);
    const gr=ctx.createLinearGradient(0,0,0,-h*s);gr.addColorStop(0,co[2]);gr.addColorStop(0.55,co[1]);gr.addColorStop(1,co[0]);
    ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(-w*s,0);ctx.lineTo(-w*s*0.6,-h*s*0.72);ctx.lineTo(0,-h*s);ctx.lineTo(w*s*0.7,-h*s*0.66);ctx.lineTo(w*s,0);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.4)';ctx.beginPath();ctx.moveTo(-w*s*0.5,-2);ctx.lineTo(-w*s*0.3,-h*s*0.68);ctx.lineTo(0,-h*s*0.94);ctx.lineTo(-w*s*0.05,-2);ctx.fill();ctx.restore();
  }
}
export function paintScenery(ctx,g,pal,v){
  const t=g.clock;ctx._t=t;
  if(v.x0<2400){
    for(let x=70;x<250;x+=56)tree(ctx,t,x,0.72+hash1(x)*0.25,0,'#ffcf8a');
    for(const c of COTTAGES)if(vis(v,c.x,160))house(ctx,g,c);
    for(const bx of[1240,1640,2320])tree(ctx,t,bx,0.62+hash1(bx)*0.2,1,'#ffd9a0');
    if(vis(v,WINDMILL.x,130))mill(ctx,WINDMILL.x,groundAt(WINDMILL.x)+4);
  }
  if(v.x0<3950&&v.x1>2320){
    for(let x=2380;x<3900;x+=124){if(!vis(v,x,60))continue;const h=hash1(x*0.61+3);tree(ctx,t,x+h*30,0.55+h*0.3,h>0.5?1:0,'#ffd27a');}
    for(let x=2470;x<3880;x+=150){if(!vis(v,x,40))continue;for(let k=0;k<4;k++){const fx=x+k*13+38;flower(ctx,t,fx,groundAt(fx)-1,0.78+0.3*hash1(x+k),k===1?'#ffe08a':'#ffcf7a','#ffc45c');}}
  }
  if(v.x0<6420&&v.x1>3840){
    for(let x=3910;x<6350;x+=116){const h=hash1(x*0.27+9);if((x>4660&&x<5560)||(x>5810&&x<6030)||!vis(v,x,130))continue;if(h<0.66)forestTree(ctx,t,x+h*30,h<0.3?1:0,0.85+h*0.35);}
    for(let x=3960;x<6330;x+=86){if((x>4700&&x<5520)||!vis(v,x,30))continue;const h=hash1(x*0.83+5);if(h>0.5)mushroom(ctx,t,x,groundAt(x)+1,0.7+h*0.5,h>0.8?'#7fe0d0':'#9f8bff');}
    if(vis(v,HORNBEAM.x,620))hornbeam(ctx,g,pal);
    for(const[sx,sh]of[[5790,62],[5850,44],[5990,50],[6050,70]]){
      if(!vis(v,sx,40))continue;const gy=groundAt(sx)+2;
      ctx.fillStyle='#4a4766';ctx.beginPath();ctx.moveTo(sx-12,gy);ctx.lineTo(sx-9,gy-sh);ctx.lineTo(sx+2,gy-sh-8);ctx.lineTo(sx+12,gy-sh*0.9);ctx.lineTo(sx+13,gy);ctx.fill();drawGlow(ctx,sx,gy-sh*0.55,16,'#9ff0c8',0.24);
    }
  }
  if(v.x0<10660&&v.x1>7180){
    for(const[rx,n]of[[7258,4],[10086,4],[10150,3]])if(vis(v,rx,50))reeds(ctx,t,rx,groundAt(rx)-2,n);
    for(let i=0;i<16;i++){const lx=7600+hash1(i*7.7+1)*2300;if(!vis(v,lx,40)||groundAt(lx)<613)continue;lily(ctx,t,lx,618+hash1(i*3.1)*24,0.8+hash1(i*5)*0.5,i);}
    if(vis(v,9100,260)){pine(ctx,9040,0.9,1);pine(ctx,9200,1.1,0);tree(ctx,t,9235,0.6,1,'#9fe0ff');}
  }
  if(v.x0<13420&&v.x1>10440){
    for(const rx of[10580,10895,11090,11280,11420,11560,11720,12130,12500,12640,12760,13060,13220]){
      if(!vis(v,rx,40))continue;const gy=groundAt(rx);ctx.strokeStyle='#4a3a42';ctx.lineWidth=3.4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(rx,gy);ctx.lineTo(rx,gy-28);ctx.stroke();
    }
    if(vis(v,OBSERVATORY.x,170))observatory(ctx,OBSERVATORY.x,320);
    for(const sx of[10910,11360])if(vis(v,sx,30))crystal(ctx,t,sx,groundAt(sx)+1,0.42,0);
  }
  if(v.x0<15260&&v.x1>13240){
    for(let px=13520;px<15000;px+=118){
      if(!vis(v,px,30))continue;const gy=groundAt(px)+2;
      ctx.fillStyle='#5a5478';ctx.fillRect(px-7,gy-26,14,26);ctx.fillStyle='#7d76a0';ctx.fillRect(px-10,gy-31,20,6);drawGlow(ctx,px,gy-34,9,'#ffe6a8',0.3);
    }
    for(const ax of[13430,13990]){
      if(!vis(v,ax,100))continue;const gy=groundAt(ax)+2;
      ctx.fillStyle='#5c5680';ctx.fillRect(ax-58,gy-116,20,116);ctx.fillRect(ax+40,gy-84,20,84);
      ctx.beginPath();ctx.moveTo(ax-66,gy-112);ctx.quadraticCurveTo(ax-4,gy-168,ax+34,gy-132);ctx.lineTo(ax+34,gy-112);ctx.quadraticCurveTo(ax-2,gy-142,ax-46,gy-104);ctx.fill();
    }
    for(const[cx,s,h]of[[13720,1,1],[14130,0.9,0],[14520,0.85,1],[14760,1,0]])if(vis(v,cx,60))crystal(ctx,t,cx,groundAt(cx)+2,s,h);
    for(const bx of[13560,13860,14210,14500]){
      if(!vis(v,bx,40))continue;const gy=groundAt(bx)+2,sw=Math.sin(t*2+bx)*8;
      ctx.strokeStyle='#4a3c60';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(bx,gy);ctx.lineTo(bx,gy-96);ctx.stroke();
      ctx.fillStyle='#4a3f9a';ctx.beginPath();ctx.moveTo(bx,gy-92);ctx.quadraticCurveTo(bx+24,gy-88+sw*0.3,bx+40,gy-82+sw);ctx.lineTo(bx+34,gy-56+sw);ctx.lineTo(bx+38,gy-36+sw*1.2);ctx.lineTo(bx,gy-44);ctx.fill();
      ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(bx+17,gy-66+sw*0.5,5,0,TAU);ctx.fill();
    }
  }
  for(const lx of LAMPS)if(vis(v,lx,60))lampPost(ctx,lx,t,true);
}
