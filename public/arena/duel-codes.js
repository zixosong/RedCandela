import {variant,variants} from './card-variants.js';
import {best} from './progression.js';
const FORMAT='RC1.';
export function createCode(state){
 const deck=state.decks[state.active];
 const record={
  name:state.name||'',motto:state.motto||'',featured:state.featured,
  collected:Object.keys(state.cards).length,floors:best(state),
  ...Object.fromEntries(['attack','support'].map(role=>[role,deck[role].map(id=>id===null?null:[id,state.cards[id].level])]))
 };
 const bytes=new TextEncoder().encode(JSON.stringify(record));
 return FORMAT+btoa(String.fromCharCode(...bytes));
}
export function parseCode(value){
 if(typeof value!=='string')return null;
 const code=value.trim();
 if(!code.startsWith(FORMAT)||code.length>2048)return null;
 try{
  const record=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.slice(FORMAT.length)),c=>c.charCodeAt(0))));
  if(!record||typeof record.name!=='string'||record.name.length>24||typeof record.motto!=='string'||record.motto.length>60||!variant(record.featured))return null;
  if(!Number.isInteger(record.collected)||record.collected<1||record.collected>variants.length||!Number.isInteger(record.floors)||record.floors<0||record.floors>300)return null;
  const cards={},deck={};
  for(const role of ['attack','support']){
   if(!Array.isArray(record[role])||record[role].length!==4)return null;
   const bases=new Map();
   deck[role]=record[role].map(slot=>{
    if(slot===null)return null;
    if(!Array.isArray(slot)||slot.length!==2)throw Error();
    const [id,level]=slot,c=variant(id);
    if(!c||!Number.isInteger(level)||level<1||level>35)throw Error();
    if(role==='support'&&c.role==='attack')return null;
    if(c.role!==role)throw Error();
    const count=(bases.get(c.baseId)??0)+1;
    if(count>2||(cards[id]&&cards[id].level!==level))throw Error();
    bases.set(c.baseId,count);
    cards[id]={level,copies:(cards[id]?.copies??0)+1};return id;
   });
  }
  return {code,record,deck,cards};
 }catch{return null}
}
