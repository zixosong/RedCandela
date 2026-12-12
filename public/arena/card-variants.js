import {roster,packs} from './roster.js';

export const starMax=6;
export const fusionCosts=[0,12,14,16,18,20];
export const starColors=['','#9296a2','#d7e2ed','#efba5a','#42e5a6','#87e6ff','#ff445a'];
const gradeGrowth=4;

const legacySize=300;
const legacyEnd=legacySize*starMax;
const catalog=new Map(roster.map(c=>[c.id,c]));
export function variant(id){
 if(!Number.isSafeInteger(id)||id<0)return null;
 const offset=id<legacyEnd?Math.floor(id/legacySize):(id-legacyEnd)%starMax;
 const base=catalog.get(id<legacyEnd?id%legacySize:id-offset);
 return base?{...base,id,baseId:base.id,stars:offset+1}:null;
}
export const variantId=(baseId,stars=1)=>baseId+(stars-1)*(baseId<legacyEnd?legacySize:1);

const common=[2,6,19,48,100,170,250,420,690,1000,1700,2400];
const packLineups=packs.map(({id})=>roster.filter(c=>c.pack===id).sort((a,b)=>a.n-b.n||a.id-b.id));
const denominators=new Map(packLineups.flatMap(lineup=>[
 ...lineup.filter(card=>card.id<legacyEnd).map((card,index)=>[card.id,common[index]??card.n]),
 ...lineup.filter(card=>card.id>=legacyEnd).map(card=>[card.id,card.n]),
]));
export const denominator=c=>denominators.get(c.baseId)*10**(c.stars-1);
export const variantOdds=c=>1/denominator(c);
const variantLineups=packLineups.map(lineup=>Array.from({length:starMax},(_,i)=>lineup.map(c=>variant(variantId(c.id,i+1)))).flat().sort((a,b)=>variantOdds(a)-variantOdds(b)));
export const variantsInPack=id=>variantLineups[id]??[];
export const variants=variantLineups.flat().sort((a,b)=>a.id-b.id);

const baseStatGrowth=Math.log(7_500_000/7)/Math.log(1_000_000_000_000/2);
export const rarityPower=oddsDenominator=>(oddsDenominator/2)**baseStatGrowth;
export function stats(c,level=1){
 const baseRarity=denominators.get(c.baseId??c.id);
 const rarity=rarityPower(baseRarity);
 const gradeScale=gradeGrowth**((c.stars??1)-1);
 const levelScale=1+(level-1)*.025;
 const roleScale=c.role==='support'?.38:1;
 const baseAttack=Math.max(1,Math.round(7*rarity*roleScale*levelScale));
 const baseHealth=Math.max(2,Math.round(14*rarity*roleScale*levelScale));
 return {atk:baseAttack*gradeScale,hp:baseHealth*gradeScale};
}
export const totalCopies=(s,id)=>s.cards[id]?.copies??0;
export const addCard=(s,id,count=1)=>{
 s.cards[id]??={level:1,copies:0};
 s.cards[id].copies+=count;
};
export function protectedCopies(s,id){
 const card=variant(id);
 if(!card)return 0;
 if(s.cards[id]?.locked)return totalCopies(s,id);
 return Math.max(0,...s.decks.map(d=>d[card.role].filter(value=>value===id).length),s.featured===id?1:0);
}
export const freeCopies=(s,id)=>Math.max(0,totalCopies(s,id)-protectedCopies(s,id));
export function removeCopies(s,id,count){
 if(!Number.isSafeInteger(count)||count<1||freeCopies(s,id)<count)return false;
 s.cards[id].copies-=count;
 if(!s.cards[id].copies){delete s.cards[id];if(s.harbor?.imprints)delete s.harbor.imprints[id]}
 return true;
}
export function fuse(s,id){
 const c=variant(id),cost=c&&fusionCosts[c.stars];
 if(!cost||!removeCopies(s,id,cost))return null;
 const next=variantId(c.baseId,c.stars+1);
 addCard(s,next);
 s.recent=[next,...s.recent].slice(0,12);
 return next;
}
export function canEquip(s,deck,id,role,slot){
 const c=variant(id);
 if(!c||c.role!==role)return false;
 const placed=deck[role].filter((other,i)=>i!==slot&&other!==null);
 return placed.filter(other=>variant(other)?.baseId===c.baseId).length<2&&
  placed.filter(other=>other===id).length<totalCopies(s,id);
}
