// Keyboard and pointer: held keys as axes, discrete presses queued once per tick, pointer
// mapped into the logical 1280x800 view.
const KEYMAP={left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],up:['KeyW','ArrowUp'],down:['KeyS','ArrowDown'],jump:['Space','KeyW','ArrowUp'],run:['ShiftLeft','ShiftRight'],interact:['KeyE'],atlas:['KeyM'],pause:['KeyP','Escape'],mute:['KeyN'],confirm:['Enter','Space'],restart:['KeyR'],help:['KeyH']};
const ACT={};for(const[a,cs]of Object.entries(KEYMAP))for(const c of cs)(ACT[c]||=[]).push(a);
const BLOCK=new Set(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
export function createInput(canvas){
  const held=new Set(),pressed=new Set(),view={scale:1,ox:0,oy:0,dpr:1};
  const mouse={x:-1,y:-1,down:false,clicked:false,moved:false};let any=false;
  const pt=e=>{const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
    const cx=(e.clientX-r.left)*(canvas.width/r.width),cy=(e.clientY-r.top)*(canvas.height/r.height);
    mouse.x=(cx-view.ox)/view.scale;mouse.y=(cy-view.oy)/view.scale;mouse.moved=true;};
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('button'))return;const as=ACT[e.code];if(BLOCK.has(e.code))e.preventDefault();if(!as)return;
    any=true;if(!e.repeat)for(const a of as)pressed.add(a);held.add(e.code);
  });
  window.addEventListener('keyup',e=>{held.delete(e.code);});
  window.addEventListener('blur',()=>{held.clear();mouse.down=false;});
  canvas.addEventListener('pointermove',pt);
  canvas.addEventListener('pointerdown',e=>{pt(e);mouse.down=true;mouse.clicked=true;any=true;});
  window.addEventListener('pointerup',()=>{mouse.down=false;});
  const isHeld=a=>(a==='run'&&input.autoRun)||KEYMAP[a].some(c=>held.has(c));
  const input={
    autoRun:false,mouse,view,anyKey:()=>any,
    setView(scale,ox,oy,dpr){view.scale=scale;view.ox=ox;view.oy=oy;view.dpr=dpr;},
    held:isHeld,pressed:a=>pressed.has(a),
    endFrame(){pressed.clear();mouse.clicked=false;mouse.moved=false;any=false;},
    axis(){return(isHeld('right')?1:0)-(isHeld('left')?1:0);},
    axisCache:0,
  };
  return input;
}
