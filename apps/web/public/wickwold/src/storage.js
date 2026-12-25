// Best score and the run in progress, kept in this browser's localStorage.
import { SAVE_KEY, RUN_KEY, WORLD } from './config.js';
import { COLLECTIBLES, SHRINES, WAYSTONES } from './world-data.js';
import { clamp } from './util.js';
const read=key=>{try{return JSON.parse(window.localStorage.getItem(key)||'null');}catch{return null;}};
const write=(key,value)=>{try{if(value)window.localStorage.setItem(key,JSON.stringify(value));else window.localStorage.removeItem(key);}catch{/* storage off or full: play on without saving */}};
const count=v=>Number.isFinite(v)&&v>0?v:0;
export function loadSave(){
  const d=read(SAVE_KEY)||{};
  return{best:count(d.best),bestTime:count(d.bestTime),stars:Math.min(3,Math.floor(count(d.stars))),mute:d.mute===true,runs:count(d.runs)};
}
export const writeSave=s=>write(SAVE_KEY,s);
const flags=(o,keys)=>Object.fromEntries(keys.filter(k=>o?.[k]===true).map(k=>[k,true]));
const bools=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o?.[k]===true]));
/** Stored data is only trusted field by field; anything unusable means there is no run to continue. */
export function parseRun(d){
  if(d?.v!==1||![d.time,d.x,d.y,d.sky].every(Number.isFinite)||d.time<0||d.lit?.crown)return null;
  const list=k=>COLLECTIBLES[k].map((_,i)=>d.collected?.[k]?.[i]===true);
  return{v:1,time:d.time,x:clamp(d.x,WORLD.minX,WORLD.maxX),y:d.y,sky:d.sky,riding:d.riding===true,
    lit:bools(d.lit,['ember','root','tide','gale','crown']),
    collected:{...Object.fromEntries(Object.keys(COLLECTIBLES).map(k=>[k,list(k)])),lore:flags(d.collected?.lore,WAYSTONES.map(w=>w.key)),shrines:flags(d.collected?.shrines,SHRINES.map(s=>s.key))},
    quests:{talked:bools(d.quests?.talked,['maren','fennel','pike','wren']),lamp:d.quests?.lamp===true,bell:d.quests?.bell===true,orrery:d.quests?.orrery===true},
    trail:Array.isArray(d.trail)?d.trail.filter(Number.isFinite).slice(0,420):[]};
}
export const loadRun=()=>parseRun(read(RUN_KEY));
/** Stores the last safe footing rather than the live position, so a run never resumes in mid-air. */
export function writeRun(g){
  if(!g){write(RUN_KEY,null);return null;}
  const p=g.player,run=parseRun({v:1,time:g.time,x:p.safeX,y:p.safeY,sky:g.skiff.x,riding:g.skiff.riding,lit:g.lit,collected:g.collected,quests:g.quests,trail:g.trail.map(Math.round)});
  write(RUN_KEY,run);return run;
}
