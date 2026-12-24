import { mulberry32, clamp01, lerp } from './util.js';
const CH=[[146.83,220,329.63,440],[123.47,185,293.66,369.99],[98,146.83,246.94,392],[110,164.81,277.18,440]],PE=[587.33,659.25,739.99,880,987.77,1174.66,1318.51,1479.98],ME=[0,2,4,3,5,4,2,3,1,3,2,4,0,4,3,2,5,4,3,4,2,1,0,2];
export function createAudio(initialMute=false){
  let ctx=null,master=null,padOsc=[],muted=!!initialMute,chordT=0,chordIdx=0,noteT=0.4,noteStep=0;
  const last={};
  function nb(sec,seed){const len=Math.floor(ctx.sampleRate*sec),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0),r=mulberry32(seed||7);for(let i=0;i<len;i++)d[i]=r()*2-1;return buf;}
  function unlock(){
    if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return;}
    try{
      const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      ctx=new AC();master=ctx.createGain();master.gain.value=muted?0:0.8;master.connect(ctx.destination);
      const pg=ctx.createGain();pg.gain.value=0.045;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=560;lp.Q.value=0.7;pg.connect(lp);lp.connect(master);
      const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=0.06;lg.gain.value=180;lfo.connect(lg);lg.connect(lp.frequency);lfo.start();
      CH[0].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=i%2?'triangle':'sawtooth';o.frequency.value=f;o.detune.value=(i-1.5)*4;g.gain.value=i===0?0.33:0.2;o.connect(g);g.connect(pg);o.start();padOsc.push(o);});
      const wind=ctx.createBufferSource();wind.buffer=nb(2.5,11);wind.loop=true;const bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=460;bp.Q.value=0.6;
      const wg=ctx.createGain();wg.gain.value=0.035;wind.connect(bp);bp.connect(wg);wg.connect(master);wind.start();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }catch{ctx=null;}
  }
  function tone(freq,dur,o={}){
    if(!ctx)return;const{type='sine',vol=0.1,slide=0,attack=0.008,delay=0}=o,t0=ctx.currentTime+delay,os=ctx.createOscillator(),gn=ctx.createGain();
    os.type=type;os.frequency.setValueAtTime(Math.max(20,freq),t0);if(slide)os.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t0+dur);
    gn.gain.setValueAtTime(0.0001,t0);gn.gain.linearRampToValueAtTime(vol,t0+attack);gn.gain.exponentialRampToValueAtTime(0.0001,t0+attack+dur);
    os.connect(gn);gn.connect(master);os.start(t0);os.stop(t0+dur+attack+0.05);
  }
  function noise(dur,o={}){
    if(!ctx)return;const{vol=0.08,freq=800,q=0.7,type='bandpass',slide=0,delay=0}=o,t0=ctx.currentTime+delay,src=ctx.createBufferSource();
    src.buffer=nb(Math.max(0.08,dur+0.05),3);const f=ctx.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(freq,t0);if(slide)f.frequency.exponentialRampToValueAtTime(Math.max(40,slide),t0+dur);f.Q.value=q;
    const gn=ctx.createGain();gn.gain.setValueAtTime(0.0001,t0);gn.gain.linearRampToValueAtTime(vol,t0+0.012);gn.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    src.connect(f);f.connect(gn);gn.connect(master);src.start(t0);src.stop(t0+dur+0.06);
  }
  function pluck(freq,vol,dur=1.05){
    if(!ctx)return;const t0=ctx.currentTime,o=ctx.createOscillator(),gn=ctx.createGain();
    o.type='triangle';o.frequency.value=freq;gn.gain.setValueAtTime(0.0001,t0);gn.gain.linearRampToValueAtTime(vol,t0+0.012);gn.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    o.connect(gn);gn.connect(master);o.start(t0);o.stop(t0+dur+0.05);
  }
  const arp=(fs,dur,vol,gap=0.06,type='triangle')=>fs.forEach((f,i)=>tone(f,dur,{type,vol,delay:i*gap}));
  function sfx(name,rate=1){
    if(!ctx||muted)return;const now=ctx.currentTime,gap={row:0.34,talk:0.06,climb:0.18,land:0.08,jump:0.08,collect:0.05,glide:0.4,ui:0.04,star:0.06}[name]||0.02;
    if(now-(last[name]||-9)<gap)return;last[name]=now;
    switch(name){
      case'jump':tone(310,0.16,{vol:0.11,slide:540});break;
      case'land':tone(96,0.1,{vol:0.14,slide:60});noise(0.08,{vol:0.07,freq:320,type:'lowpass'});break;
      case'collect':tone(880,0.1,{vol:0.1});tone(1318.5,0.2,{vol:0.09,delay:0.07});break;
      case'star':arp([1174.7,1568,2349.3],0.2,0.08,0.07);break;
      case'chime':arp([1046.5,1568,2093,2637],0.8,0.08,0.03,'sine');break;
      case'buoy':tone(523.3,0.18,{vol:0.09,slide:784});noise(0.25,{vol:0.06,freq:1200,slide:500});break;
      case'bell':arp([196,392,587.3,784,1174.7,1568],2.2,0.11,0.015,'sine');noise(0.4,{vol:0.05,freq:600,type:'lowpass'});break;
      case'shrine':arp([440,554.4,659.3,880],0.8,0.06,0.05);break;
      case'kindle':tone(220,0.7,{type:'sawtooth',vol:0.06,slide:880});noise(0.9,{vol:0.09,freq:300,slide:2600});arp([293.7,370,440,587.3,740,880],1.9,0.075,0.06);break;
      case'dawn':arp([293.7,370,440,587.3,740,880,1174.7,1480,1760],2.8,0.085,0.16);arp([146.8,220,293.7,370,440],4.5,0.07,0.1,'sine');noise(2.6,{vol:0.05,freq:900,slide:3200,delay:0.4});break;
      case'quest':tone(587.3,0.16,{type:'triangle',vol:0.085});tone(880,0.3,{type:'triangle',vol:0.085,delay:0.11});break;
      case'talk':tone(620,0.05,{type:'triangle',vol:0.05});break;
      case'ui':tone(820,0.05,{vol:0.06});break;
      case'glide':noise(0.35,{vol:0.055,freq:700,slide:1300,q:1.4});break;
      case'climb':noise(0.05,{vol:0.045,freq:1300,q:2});break;
      case'row':noise(0.22,{vol:0.05*(0.5+0.5*rate),freq:380+rate*260,slide:190,q:1.1});break;
      case'board':noise(0.28,{vol:0.08,freq:520,slide:260});tone(180,0.2,{vol:0.07,slide:120});break;
      case'fall':tone(520,0.55,{vol:0.09,slide:120});noise(0.5,{vol:0.07,freq:900,slide:240});break;
      case'travel':arp([523.3,659.3,784,1046.5],0.6,0.07,0.06,'sine');noise(0.6,{vol:0.06,freq:500,slide:2400});break;
    }
  }
  function tick(g,dt){
    if(!ctx)return;
    chordT-=dt;
    if(chordT<=0){chordT=8.5;chordIdx=(chordIdx+1)%CH.length;const tm=ctx.currentTime;padOsc.forEach((o,k)=>o.frequency.setTargetAtTime(CH[chordIdx][k],tm,1.4));}
    if(muted)return;
    noteT-=dt;if(noteT>0)return;
    const st=clamp01(g.stage/5)*5;noteT=st<=0.05?1.35:lerp(0.72,0.32,(st-1)/4);noteStep++;
    if(st<=0.05){if(noteStep%2===0)pluck(PE[(noteStep/2)%4]*0.5,0.02,1.6);return;}
    const idx=ME[noteStep%ME.length],vol=0.026+st*0.006;
    pluck(PE[idx],vol);if(st>=1.9&&noteStep%2===1)pluck(PE[(idx+2)%6]*0.5,vol*0.55,1.3);if(st>=3.9&&noteStep%4===2)pluck(PE[idx]*2,vol*0.4,0.8);
  }
  const setMuted=m=>{muted=!!m;if(master&&ctx)master.gain.setTargetAtTime(muted?0:0.8,ctx.currentTime,0.04);};
  const suspend=()=>{if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{});};
  return{unlock,suspend,state:()=>ctx?ctx.state:null,tick,sfx,sfxRate:sfx,setMuted,toggle(){setMuted(!muted);return muted;},isMuted:()=>muted};
}
