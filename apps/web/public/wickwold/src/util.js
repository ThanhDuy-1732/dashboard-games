// Shared maths, seeded randomness, colour mixing, canvas paths, text and glow sprites.
export const TAU=Math.PI*2;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const clamp01=v=>v<0?0:v>1?1:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const easeOut=t=>{t=clamp01(t);return 1-(1-t)*(1-t);};
export const easeBack=t=>{t=clamp01(t);const c=1.70158;return 1+(c+1)*(t-1)**3+c*(t-1)**2;};
export function mulberry32(s){let a=s|0;return()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
export function hash1(n){let x=Math.imul((n|0)^0x9e3779b9,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);x^=x>>>16;return(x>>>0)/4294967296;}
export function noise1(x,seed=0){const i=Math.floor(x),f=x-i,a=hash1(i*131+seed*977),b=hash1((i+1)*131+seed*977);return lerp(a,b,f*f*(3-2*f))*2-1;}
export function wrap(v,lo,hi){const s=hi-lo;return lo+(((v-lo)%s)+s)%s;}
export function formatTime(sec){const s=Math.max(0,Math.floor(sec));return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}
export function rgba(hex,a){const h=hex.replace('#','');const n=parseInt(h.length===3?h.split('').map(c=>c+c).join(''):h,16);return`rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;}
export function rgbCss(c,a=1){return a>=1?`rgb(${c[0]},${c[1]},${c[2]})`:`rgba(${c[0]},${c[1]},${c[2]},${a})`;}
export function mixRgb(c1,c2,t){
  const p=h=>{h=h.replace('#','');const n=parseInt(h,16);return[(n>>16)&255,(n>>8)&255,n&255];};
  const a=typeof c1==='string'?p(c1):c1,b=typeof c2==='string'?p(c2):c2;
  return[Math.round(lerp(a[0],b[0],t)),Math.round(lerp(a[1],b[1],t)),Math.round(lerp(a[2],b[2],t))];
}
export function skyPalette(stage,stops){
  const s=clamp(stage,0,5),i=Math.min(4,Math.floor(s)),t=s-i,cols=[];
  for(let k=0;k<6;k++)cols.push(mixRgb(stops[i][k],stops[i+1][k],t));
  return cols;
}
export function roundRect(ctx,x,y,w,h,r){
  const rr=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rr,y);
  ctx.arcTo(x+w,y,x+w,y+h,rr);ctx.arcTo(x+w,y+h,x,y+h,rr);ctx.arcTo(x,y+h,x,y,rr);ctx.arcTo(x,y,x+w,y,rr);ctx.closePath();
}
export const inRect=(px,py,r)=>px>=r.x&&px<=r.x+r.w&&py>=r.y&&py<=r.y+r.h;
export function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
const glows=new Map();
export function drawGlow(ctx,x,y,r,color,a=1,lighter=true){
  if(a<=0||r<=0)return;
  let sp=glows.get(color);
  if(!sp){
    sp=makeCanvas(128,128);const g=sp.getContext('2d'),n=parseInt(color.replace('#',''),16),R=(n>>16)&255,G=(n>>8)&255,B=n&255;
    const gr=g.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,`rgba(${R},${G},${B},0.95)`);gr.addColorStop(0.28,`rgba(${R},${G},${B},0.55)`);gr.addColorStop(0.62,`rgba(${R},${G},${B},0.16)`);gr.addColorStop(1,`rgba(${R},${G},${B},0)`);
    g.fillStyle=gr;g.fillRect(0,0,128,128);glows.set(color,sp);
  }
  ctx.save();if(lighter)ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=a;ctx.drawImage(sp,x-r,y-r,r*2,r*2);ctx.restore();
}
export function drawBeam(ctx,x,y,w,h,color,alpha=0.5,bands=12){
  ctx.save();ctx.globalCompositeOperation='lighter';
  const n=parseInt(color.replace('#',''),16),R=(n>>16)&255,G=(n>>8)&255,B=n&255,bh=h/bands;
  for(let i=0;i<bands;i++){const t=i/bands,ww=w*(1-0.42*t),a=alpha*(1-t)**1.6*0.36;ctx.fillStyle=`rgba(${R},${G},${B},${a})`;ctx.fillRect(x-ww,y-(i+1)*bh,ww*2,bh+1);}
  ctx.restore();
}
export function spacedText(ctx,text,x,y,sp,align='center'){
  const cs=[...text];let tot=0;const ws=cs.map(c=>{const w=ctx.measureText(c).width;tot+=w+sp;return w;});tot-=sp;
  let cx=align==='center'?x-tot/2:align==='right'?x-tot:x;ctx.textAlign='left';
  for(let i=0;i<cs.length;i++){ctx.fillText(cs[i],cx,y);cx+=ws[i]+sp;}
  return tot;
}
