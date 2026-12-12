import {harborAction} from './harbor.js';
import * as E from './progression.js';
import {battleAdventure,startTower} from './adventure.js';
import {fuse,variant} from './card-variants.js';

export function applyAction(s,action,args={},rng=Math.random){
 switch(action){
  case 'draw':return E.draw(s,args.pack,args.count,rng);
  case 'ticket-draw':return E.draw(s,0,25,rng,true);
  case 'tower':return {next:startTower(s)};
  case 'adventure':return battleAdventure(s,args.mode,args.number,rng,args.difficulty);
  case 'protect-card':
   if(!variant(args.id)||!s.cards[args.id])return null;
   s.cards[args.id].locked=!s.cards[args.id].locked;return {};
  case 'fuse':{const next=fuse(s,args.id);return next===null?null:{next}}
  case 'upgrade':return E.upgrade(s,args.id,Number.isInteger(args.count)?Math.min(35,args.count):1)?{}:null;
  case 'unlock':return E.openPack(s,args.id)?{}:null;
  case 'daily':return E.daily(s)?{}:null;
  case 'claim':return E.claim(s,args.id)||E.claimMission(s,args.id)?{}:null;
  case 'purchase':return E.purchase(s,args.id)?{}:null;
  case 'slot':return E.setSlot(s,args.id,args.role,args.slot)?{}:null;
  case 'auto':E.autoDeck(s);return {};
  case 'preset':
   if(!Number.isInteger(args.id)||args.id<0||args.id>=s.decks.length)return null;
   s.active=args.id;return {};
  case 'guide':s.tutorial=true;return {};
  case 'profile':
   if(typeof args.name!=='string'||typeof args.motto!=='string')return null;
   s.name=args.name.trim().slice(0,24);
   s.motto=args.motto.trim().slice(0,60);
   if(variant(args.featured)&&s.cards[args.featured])s.featured=args.featured;
   s.shareProfile=args.share!==false;
   return {};
  default:return harborAction(s,action,args,rng);
 }
}
