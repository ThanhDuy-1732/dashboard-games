// Touch layout: HTML menus replace the canvas menus, and a button pad replaces the HUD.
// Pad buttons send the same key codes as the keyboard, so walking and jumping have one input path.
import { compact, bindKeys, button } from '../../arcade/controls.js';
import { WORLD } from './config.js';
import { BEACONS, SHRINES } from './world-data.js';
import { regionAt } from './terrain.js';
import { activeQuest, litCount, starHint, STAR_RULE, totalStats } from './quests.js';
import { statusText } from './paint-atlas.js';
import { advanceDialogue } from './dialogue.js';
import { endingRows, newRun, toggleMute } from './screens.js';
import { formatTime } from './util.js';
const byId=id=>document.getElementById(id);
const menu=byId('touch-menu'),controls=byId('touch-controls'),status=byId('mobile-status'),talk=byId('touch-talk'),note=byId('touch-note');
function element(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
const beacons=g=>litCount(g)+(g.lit.crown?1:0);

export function createMobile(g,resize){
  let previous='',last=0,stage={top:0,height:window.innerHeight};
  const clear=bindKeys(controls,g.audio.unlock);
  const left=button('←','ArrowLeft',true),right=button('→','ArrowRight',true),jump=button('Nhảy','Space',true),act=button('','KeyE');
  left.setAttribute('aria-label','Sang trái');right.setAttribute('aria-label','Sang phải');
  const run=element('button','Chạy');run.type='button';run.className='run';
  let running=true;
  const setRun=on=>{running=on;run.setAttribute('aria-pressed',String(on));};
  run.onclick=()=>setRun(!running);setRun(true);
  controls.append(run,button('Bản đồ','KeyM'),act,left,right,jump,button('Dừng','KeyP'));

  const pick=(text,action)=>{
    const el=element('button',text);el.type='button';
    el.onclick=()=>{g.audio.unlock();action();};return el;
  };
  const again=text=>pick(g.confirmNew?'Nhấn lần nữa để xóa hành trình cũ':text,()=>newRun(g));
  function drawAtlas(){
    menu.append(element('h1','Bản đồ Xứ Đèn'),pick('Đóng bản đồ',()=>{g.atlasOpen=false;}),element('h2','Tháp đèn'));
    const list=element('ul','');
    for(const b of BEACONS)list.append(element('li',`${b.name} · ${regionAt(b.x).name} · ${statusText(g,b.key)}`));
    menu.append(list,element('h2','Đi nhanh tới lửa trạm'));
    for(const s of SHRINES){
      const lit=g.collected.shrines[s.key],el=pick(lit?s.name:`${s.name} (chưa nhóm)`,()=>g.placeAtShrine(s.key));
      el.disabled=!lit;menu.append(el);
    }
  }
  function drawMenu(screen){
    menu.replaceChildren();
    const s=totalStats(g);
    if(screen==='atlas'){drawAtlas();menu.querySelector('button').classList.add('primary');return;}
    const img=document.createElement('img');img.src='./cover.jpg';img.alt='';menu.append(img);
    if(screen==='pause')menu.append(element('h1','Tạm dừng'),element('p',`Thời gian ${formatTime(g.time)} · Tháp đèn ${beacons(g)}/5 · Đốm sáng ${s.motes}/${s.motesMax}`),element('p',STAR_RULE),
      pick('Đi tiếp',()=>{g.paused=g.confirmNew=false;}),again('Bắt đầu lại'),pick('Về màn hình chính',()=>g.prepareTitle()));
    else if(screen==='ending'){
      const e=g.ending,list=element('ul','');
      for(const[name,value]of endingRows(e.score))list.append(element('li',`${name}: ${value}`));
      menu.append(element('h1','Bình Minh Trở Lại'),element('p','★'.repeat(e.stars)+'☆'.repeat(3-e.stars)+(e.newBest?' · Kỷ lục mới!':'')),element('p',starHint(e.score)),
        element('p',`${e.score.total.toLocaleString('vi-VN')} điểm · Kỷ lục ${g.save.best.toLocaleString('vi-VN')} điểm · Nhanh nhất ${formatTime(g.save.bestTime)}`),list,pick('Chơi lại',()=>g.startRun()));
    }else{
      menu.append(element('h1','Người Thắp Đèn'),element('p','Mặt trời đã lặn dưới rìa thế giới. Đi khắp Xứ Đèn, thắp năm tháp đèn để gọi bình minh về. Giữ nút nhảy khi đang rơi để lượn.'));
      if(g.save.best)menu.append(element('p',`Kỷ lục ${g.save.best.toLocaleString('vi-VN')} điểm · ${'★'.repeat(g.save.stars)}${'☆'.repeat(3-g.save.stars)}${g.save.bestTime?` · Nhanh nhất ${formatTime(g.save.bestTime)}`:''}`));
      menu.append(pick(g.run?`Đi tiếp hành trình (${litCount(g.run)}/5 tháp)`:'Bắt đầu hành trình',()=>g.resumeRun()));
      if(g.run)menu.append(again('Hành trình mới'));
    }
    menu.append(pick(g.audio.isMuted()?'Bật âm thanh':'Tắt âm thanh',()=>toggleMute(g)));
    menu.querySelector('button').classList.add('primary');
  }
  function drawTalk(){
    const d=g.dialogue,end=d.page>=d.lines.length-1;
    talk.replaceChildren(element('h2',d.title),element('small',d.role),element('p',d.lines[d.page]),pick(end?'Đóng':'Tiếp',()=>advanceDialogue(g)));
    talk.lastChild.classList.add('primary');
  }
  compact.addEventListener('change',clear);
  return{
    /** Vertical band left for the canvas; kept while a panel covers the pad, so the view does not jump. */
    stage(){
      if(!controls.hidden){
        const top=status.offsetHeight,bottom=matchMedia('(orientation: landscape)').matches?0:controls.offsetHeight;
        stage={top,height:Math.max(1,window.innerHeight-top-bottom)};
      }else if(stage.top+stage.height>window.innerHeight||menu.hidden===false)stage={top:0,height:window.innerHeight};
      return stage;
    },
    update(){
      g.input.autoRun=compact.matches&&running;
      const screen=g.screen!=='play'?g.screen:g.ending.active?'dawn':g.paused?'pause':g.dialogue?'talk':g.atlasOpen?'atlas':'play';
      const key=[screen,compact.matches,g.audio.isMuted(),g.confirmNew,g.dialogue?.page].join(':');
      if(key!==previous){
        const moved=previous.split(':')[0]!==screen;previous=key;
        document.body.dataset.screen=screen;
        const on=compact.matches;
        controls.hidden=!on||screen!=='play';status.hidden=!on||!['play','talk'].includes(screen);
        talk.hidden=!on||screen!=='talk';menu.hidden=!on||['play','talk','dawn'].includes(screen);
        if(controls.hidden)clear();
        if(!menu.hidden){drawMenu(screen);if(moved)menu.scrollTop=0;}
        if(!talk.hidden)drawTalk();
        resize();
      }
      if(!compact.matches){note.hidden=true;return;}
      if(performance.now()-last<100)return;
      last=performance.now();
      const b=g.bannerFx,toast=g.toasts[g.toasts.length-1],text=toast?toast.text:b?b.title:'';
      note.hidden=!text||!['play','dawn'].includes(screen);
      if(note.textContent!==text)note.textContent=text;
      if(screen!=='play')return;
      const info=activeQuest(g),s=totalStats(g),dx=info.targetX-g.player.x;
      status.replaceChildren(
        element('span',`${regionAt(g.player.x).name} · Tháp ${beacons(g)}/5 · Đốm ${s.motes}/${s.motesMax}`),
        element('span',info.objective),
        element('span',`${dx>30?'→':dx<-30?'←':'◆'} ${info.targetLabel} · ${Math.max(1,Math.round(Math.abs(dx)*WORLD.mPerPx))} m`));
      const label=g.nearest?g.nearest.label:'Tương tác';
      if(act.textContent!==label)act.textContent=label;
      act.disabled=!g.nearest;
      jump.disabled=g.player.mode==='skiff';
    },
  };
}
